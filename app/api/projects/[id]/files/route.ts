import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: Context,
) {
  try {
    const { id } = await context.params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found.",
        },
        { status: 404 },
      );
    }

    const files = await prisma.projectFile.findMany({
      where: {
        projectId: id,
      },
      orderBy: {
        path: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      files,
    });
  } catch (error) {
    console.error("GET project files error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load project files.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  context: Context,
) {
  try {
    const { id } = await context.params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found.",
        },
        { status: 404 },
      );
    }

    const body = await request.json();

    if (!Array.isArray(body.files)) {
      return NextResponse.json(
        {
          success: false,
          error: "files must be an array.",
        },
        { status: 400 },
      );
    }

    const saved = [];

    for (const file of body.files) {
      if (
        !file ||
        typeof file.path !== "string"
      ) {
        continue;
      }

      const result =
        await prisma.projectFile.upsert({
          where: {
            projectId_path: {
              projectId: id,
              path: file.path,
            },
          },

          update: {
            name:
              typeof file.name === "string"
                ? file.name
                : file.path,

            language:
              typeof file.language === "string"
                ? file.language
                : "plaintext",

            content:
              typeof file.content === "string"
                ? file.content
                : "",

            size:
              typeof file.size === "number"
                ? file.size
                : 0,
          },

          create: {
            projectId: id,

            path: file.path,

            name:
              typeof file.name === "string"
                ? file.name
                : file.path,

            language:
              typeof file.language === "string"
                ? file.language
                : "plaintext",

            content:
              typeof file.content === "string"
                ? file.content
                : "",

            size:
              typeof file.size === "number"
                ? file.size
                : 0,
          },
        });

      saved.push(result);
    }

    return NextResponse.json({
      success: true,
      count: saved.length,
      files: saved,
    });
  } catch (error) {
    console.error("POST project files error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to save project files.",
      },
      { status: 500 },
    );
  }
}
