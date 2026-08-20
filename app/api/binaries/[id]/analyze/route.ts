import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "node:fs/promises";
import path from "node:path";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function detectBinaryFormat(buffer: Buffer) {
  if (
    buffer.length >= 2 &&
    buffer[0] === 0x4d &&
    buffer[1] === 0x5a
  ) {
    return "PE";
  }

  if (
    buffer.length >= 4 &&
    buffer[0] === 0x7f &&
    buffer[1] === 0x45 &&
    buffer[2] === 0x4c &&
    buffer[3] === 0x46
  ) {
    return "ELF";
  }

  if (
    buffer.length >= 4 &&
    buffer[0] === 0xca &&
    buffer[1] === 0xfe &&
    buffer[2] === 0xba &&
    buffer[3] === 0xbe
  ) {
    return "Mach-O";
  }

  return null;
}

function detectSourceLanguage(
  name: string,
  content: string,
) {
  const extension =
    path.extname(name).toLowerCase();

  const languages: Record<string, string> = {
    ".ts": "TypeScript",
    ".tsx": "TypeScript React",
    ".js": "JavaScript",
    ".jsx": "JavaScript React",
    ".py": "Python",
    ".java": "Java",
    ".go": "Go",
    ".rs": "Rust",
    ".cpp": "C++",
    ".cc": "C++",
    ".c": "C",
    ".h": "C/C++ Header",
    ".cs": "C#",
    ".php": "PHP",
    ".rb": "Ruby",
    ".swift": "Swift",
    ".kt": "Kotlin",
    ".sql": "SQL",
  };

  if (languages[extension]) {
    return languages[extension];
  }

  if (
    content.includes("import ") &&
    content.includes("from ")
  ) {
    return "JavaScript / TypeScript";
  }

  if (
    content.includes("def ") &&
    content.includes("import ")
  ) {
    return "Python";
  }

  return null;
}

function getSourceStats(content: string) {
  const lines = content.split(/\r?\n/);

  const nonEmptyLines =
    lines.filter(
      (line) => line.trim().length > 0,
    ).length;

  const commentLines =
    lines.filter((line) => {
      const value = line.trim();

      return (
        value.startsWith("//") ||
        value.startsWith("#") ||
        value.startsWith("/*") ||
        value.startsWith("*")
      );
    }).length;

  return {
    totalLines: lines.length,
    nonEmptyLines,
    commentLines,
    characters: content.length,
  };
}

function reviewSource(
  content: string,
) {
  const findings: {
    severity: "critical" | "warning" | "info";
    title: string;
    message: string;
    line?: number;
  }[] = [];

  const lines =
    content.split(/\r?\n/);

  lines.forEach((line, index) => {
    const lineNumber = index + 1;

    if (
      /\beval\s*\(/.test(line)
    ) {
      findings.push({
        severity: "critical",
        title: "Dynamic code execution",
        message:
          "eval() can execute dynamically constructed code and should be avoided unless there is a strong reason.",
        line: lineNumber,
      });
    }

    if (
      /dangerouslySetInnerHTML/.test(line)
    ) {
      findings.push({
        severity: "warning",
        title: "Raw HTML injection",
        message:
          "Review the source of this HTML carefully. Unsanitized content can introduce XSS vulnerabilities.",
        line: lineNumber,
      });
    }

    if (
      /console\.(log|debug|info)\s*\(/.test(
        line,
      )
    ) {
      findings.push({
        severity: "info",
        title: "Debug logging",
        message:
          "Debug logging is present. Consider removing unnecessary logs before production.",
        line: lineNumber,
      });
    }

    if (
      /\bTODO\b|\bFIXME\b/.test(line)
    ) {
      findings.push({
        severity: "info",
        title: "Pending work",
        message:
          "This line contains a TODO or FIXME marker.",
        line: lineNumber,
      });
    }

    if (
      /(password|api[_-]?key|secret|token)\s*[:=]\s*["'][^"']+["']/i.test(
        line,
      )
    ) {
      findings.push({
        severity: "critical",
        title: "Possible hardcoded secret",
        message:
          "A value that looks like a credential or secret may be hardcoded in the source.",
        line: lineNumber,
      });
    }

    if (
      /\bany\b/.test(line) &&
      /:\s*any\b|<any>/.test(line)
    ) {
      findings.push({
        severity: "warning",
        title: "Explicit any type",
        message:
          "Using any removes TypeScript's type safety. Prefer a specific type when possible.",
        line: lineNumber,
      });
    }
  });

  return findings.slice(0, 50);
}

function analyzePE(
  buffer: Buffer,
) {
  if (buffer.length < 64) {
    return {
      sections: [],
      entryPoint: null,
    };
  }

  const peOffset =
    buffer.readUInt32LE(0x3c);

  if (
    peOffset + 24 > buffer.length ||
    buffer
      .subarray(
        peOffset,
        peOffset + 4,
      )
      .toString("ascii") !==
      "PE\u0000\u0000"
  ) {
    return {
      sections: [],
      entryPoint: null,
    };
  }

  const sectionCount =
    buffer.readUInt16LE(
      peOffset + 6,
    );

  const optionalHeaderSize =
    buffer.readUInt16LE(
      peOffset + 20,
    );

  const optionalHeaderOffset =
    peOffset + 24;

  let entryPoint: number | null =
    null;

  if (
    optionalHeaderOffset + 20 <=
    buffer.length
  ) {
    entryPoint =
      buffer.readUInt32LE(
        optionalHeaderOffset + 16,
      );
  }

  const sectionTable =
    optionalHeaderOffset +
    optionalHeaderSize;

  const sections: string[] = [];

  for (
    let i = 0;
    i < sectionCount;
    i++
  ) {
    const offset =
      sectionTable + i * 40;

    if (
      offset + 40 >
      buffer.length
    ) {
      break;
    }

    const name =
      buffer
        .subarray(
          offset,
          offset + 8,
        )
        .toString("ascii")
        .replace(/\0/g, "")
        .trim();

    if (name) {
      sections.push(name);
    }
  }

  return {
    sections,
    entryPoint,
  };
}

function detectArchitecture(
  buffer: Buffer,
  format: string | null,
) {
  if (
    format === "ELF" &&
    buffer.length >= 20
  ) {
    const machine =
      buffer.readUInt16LE(18);

    if (machine === 0x3e) return "x86_64";
    if (machine === 0x03) return "x86";
    if (machine === 0xb7) return "ARM64";
    if (machine === 0x28) return "ARM";
  }

  if (
    format === "PE" &&
    buffer.length >= 64
  ) {
    const peOffset =
      buffer.readUInt32LE(0x3c);

    if (
      peOffset + 6 <= buffer.length &&
      buffer
        .subarray(
          peOffset,
          peOffset + 4,
        )
        .toString("ascii") ===
        "PE\u0000\u0000"
    ) {
      const machine =
        buffer.readUInt16LE(
          peOffset + 4,
        );

      if (machine === 0x8664) return "x86_64";
      if (machine === 0x14c) return "x86";
      if (machine === 0xaa64) return "ARM64";
    }
  }

  return "Unknown";
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    const binary =
      await prisma.binary.findUnique({
        where: { id },
      });

    if (!binary) {
      return NextResponse.json(
        { error: "Binary not found." },
        { status: 404 },
      );
    }

    const directory =
      path.join(
        process.cwd(),
        "storage",
        "binaries",
        binary.projectId,
      );

    let files: string[];

    try {
      files = await fs.readdir(
        directory,
      );
    } catch {
      return NextResponse.json(
        {
          error:
            "Stored file is missing. Please upload the file again.",
        },
        { status: 404 },
      );
    }

    const storedFile = files.find(
      (file) =>
        file.startsWith(
          `${binary.id}-`,
        ),
    );

    if (!storedFile) {
      return NextResponse.json(
        {
          error:
            "Stored file is missing. Please upload the file again.",
        },
        { status: 404 },
      );
    }

    const filePath =
      path.join(
        directory,
        storedFile,
      );

    const buffer =
      await fs.readFile(filePath);

    const binaryFormat =
      detectBinaryFormat(buffer);

    const text =
      buffer.toString("utf8");

    const sourceLanguage =
      detectSourceLanguage(
        binary.name,
        text,
      );

    const isSource =
      !binaryFormat &&
      sourceLanguage !== null;

    const sourceStats = isSource
      ? getSourceStats(text)
      : null;

    const findings = isSource
      ? reviewSource(text)
      : [];

    const pe =
      binaryFormat === "PE"
        ? analyzePE(buffer)
        : {
            sections: [],
            entryPoint: null,
          };

    return NextResponse.json({
      success: true,

      analysis: {
        binary: {
          id: binary.id,
          name: binary.name,
          size: binary.size,
        },

        type: isSource
          ? "source"
          : binaryFormat
            ? "binary"
            : "unknown",

        format:
          isSource
            ? "Source Code"
            : binaryFormat ?? "Unknown",

        language:
          sourceLanguage,

        architecture:
          isSource
            ? "Not applicable"
            : detectArchitecture(
                buffer,
                binaryFormat,
              ),

        fileSize: buffer.length,

        sections:
          pe.sections.length,

        sectionNames:
          pe.sections,

        entryPoint:
          pe.entryPoint,

        imports: [],

        exports: [],

        sourceStats,

        review: {
          total: findings.length,
          critical: findings.filter(
            (item) =>
              item.severity ===
              "critical",
          ).length,
          warnings: findings.filter(
            (item) =>
              item.severity ===
              "warning",
          ).length,
          info: findings.filter(
            (item) =>
              item.severity ===
              "info",
          ).length,
          findings,
        },

        analyzedAt:
          new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error(
      "Analysis failed:",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Analysis failed.",
      },
      { status: 500 },
    );
  }
}
