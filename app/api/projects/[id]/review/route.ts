import { NextResponse } from "next/server";

type ReviewRequest = {
  path?: string;
  content?: string;
};

type Finding = {
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  line?: number;
};

function getLineNumber(
  content: string,
  index: number,
) {
  return content
    .slice(0, index)
    .split("\n").length;
}

function addFinding(
  findings: Finding[],
  content: string,
  match: RegExpMatchArray,
  severity: Finding["severity"],
  title: string,
  message: string,
) {
  const index = match.index ?? 0;

  findings.push({
    severity,
    title,
    message,
    line: getLineNumber(content, index),
  });
}

function reviewCode(
  content: string,
): Finding[] {
  const findings: Finding[] = [];

  const rules: Array<{
    pattern: RegExp;
    severity: Finding["severity"];
    title: string;
    message: string;
  }> = [
    {
      pattern: /\beval\s*\(/i,
      severity: "critical",
      title: "Dynamic code execution",
      message:
        "eval() can execute arbitrary code. Avoid using it with user-controlled or untrusted input.",
    },
    {
      pattern: /\bnew\s+Function\s*\(/i,
      severity: "critical",
      title: "Dynamic function construction",
      message:
        "new Function() dynamically creates executable code and can introduce security risks.",
    },
    {
      pattern: /\bchild_process\b/i,
      severity: "warning",
      title: "Child process usage",
      message:
        "Child-process APIs execute operating-system commands. Validate all input and avoid passing untrusted values to shell commands.",
    },
    {
      pattern: /\bexec\s*\(/i,
      severity: "warning",
      title: "Command execution",
      message:
        "exec() can execute system commands. Prefer safer APIs and never pass untrusted input directly.",
    },
    {
      pattern: /\bexecSync\s*\(/i,
      severity: "warning",
      title: "Synchronous command execution",
      message:
        "execSync() executes a system command synchronously and can block the process.",
    },
    {
      pattern: /\bconsole\.log\s*\(/i,
      severity: "info",
      title: "Debug logging",
      message:
        "Console logging can create noisy production logs or expose implementation details.",
    },
    {
      pattern: /\bconsole\.(debug|info|warn|error)\s*\(/i,
      severity: "info",
      title: "Console logging",
      message:
        "Review production logging to make sure sensitive information is not exposed.",
    },
    {
      pattern: /\bdocument\.write\s*\(/i,
      severity: "warning",
      title: "document.write usage",
      message:
        "document.write() can cause unexpected rendering behavior and is generally better replaced with DOM APIs.",
    },
    {
      pattern: /\binnerHTML\s*=/i,
      severity: "warning",
      title: "Direct HTML injection",
      message:
        "Assigning untrusted content to innerHTML can introduce cross-site scripting vulnerabilities.",
    },
    {
      pattern: /dangerouslySetInnerHTML/i,
      severity: "warning",
      title: "Dangerous HTML rendering",
      message:
        "dangerouslySetInnerHTML bypasses React's normal escaping. Make sure the content is trusted or sanitized.",
    },
    {
      pattern: /\b(password|passwd|pwd)\s*[:=]\s*["'][^"']+["']/i,
      severity: "critical",
      title: "Possible hardcoded password",
      message:
        "A password appears to be hardcoded in source code. Store credentials in environment variables or a secret manager.",
    },
    {
      pattern: /\b(api[_-]?key)\s*[:=]\s*["'][^"']+["']/i,
      severity: "critical",
      title: "Possible hardcoded API key",
      message:
        "An API key appears to be hardcoded. Move secrets into environment variables or a secret manager.",
    },
    {
      pattern: /\b(secret|token)\s*[:=]\s*["'][^"']+["']/i,
      severity: "critical",
      title: "Possible hardcoded secret",
      message:
        "A possible secret or token appears to be hardcoded in the source code.",
    },
    {
      pattern: /\bSELECT\b[\s\S]{0,300}\+\s*(req|request|input|params)/i,
      severity: "critical",
      title: "Possible SQL injection",
      message:
        "SQL appears to be constructed using concatenated request input. Prefer parameterized queries.",
    },
    {
      pattern: /\bhttp:\/\//i,
      severity: "info",
      title: "Unencrypted HTTP URL",
      message:
        "An HTTP URL was found. Use HTTPS when communicating with external services unless plain HTTP is intentional.",
    },
    {
      pattern: /\bTODO\b/i,
      severity: "info",
      title: "TODO found",
      message:
        "This file contains a TODO marker that may represent unfinished work.",
    },
    {
      pattern: /\bFIXME\b/i,
      severity: "warning",
      title: "FIXME found",
      message:
        "This file contains a FIXME marker that may represent an unresolved issue.",
    },
  ];

  for (const rule of rules) {
    const match = content.match(rule.pattern);

    if (match) {
      addFinding(
        findings,
        content,
        match,
        rule.severity,
        rule.title,
        rule.message,
      );
    }
  }

  const lines = content.split("\n");

  if (lines.length > 500) {
    findings.push({
      severity: "info",
      title: "Large source file",
      message:
        "This file contains more than 500 lines. Consider splitting it into smaller modules with focused responsibilities.",
    });
  }

  if (content.length > 50000) {
    findings.push({
      severity: "warning",
      title: "Very large source file",
      message:
        "This source file is unusually large. Smaller modules can improve maintainability and reviewability.",
    });
  }

  return findings;
}

export async function POST(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  },
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          error: "Project id is required.",
        },
        {
          status: 400,
        },
      );
    }

    let body: ReviewRequest;

    try {
      body =
        (await request.json()) as ReviewRequest;
    } catch {
      return NextResponse.json(
        {
          error: "Invalid JSON request body.",
        },
        {
          status: 400,
        },
      );
    }

    const path = body.path?.trim();
    const content = body.content;

    if (!path) {
      return NextResponse.json(
        {
          error: "File path is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (typeof content !== "string") {
      return NextResponse.json(
        {
          error: "File content is required.",
        },
        {
          status: 400,
        },
      );
    }

    const findings = reviewCode(content);

    const summary = {
      total: findings.length,
      critical: findings.filter(
        (finding) =>
          finding.severity === "critical",
      ).length,
      warning: findings.filter(
        (finding) =>
          finding.severity === "warning",
      ).length,
      info: findings.filter(
        (finding) =>
          finding.severity === "info",
      ).length,
    };

    return NextResponse.json({
      success: true,
      projectId: id,
      file: path,
      findings,
      summary,
    });
  } catch (error) {
    console.error(
      "RuntimeLens review API error:",
      error,
    );

    return NextResponse.json(
      {
        error: "Unable to review this file.",
      },
      {
        status: 500,
      },
    );
  }
}
