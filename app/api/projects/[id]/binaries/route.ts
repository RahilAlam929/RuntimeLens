import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "node:fs/promises";
import path from "node:path";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

const MAX_FILE_SIZE = 100 * 1024 * 1024;

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: {
        id,
      },
    });

    if (!project) {
      return NextResponse.json(
        {
          error: "Project not found.",
        },
        {
          status: 404,
        },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "No file was provided.",
        },
        {
          status: 400,
        },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          error: "The uploaded file is empty.",
        },
        {
          status: 400,
        },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: "File size must be 100 MB or less.",
        },
        {
          status: 400,
        },
      );
    }

    const uploadDirectory = path.join(
      process.cwd(),
      "storage",
      "binaries",
      id,
    );

    await fs.mkdir(uploadDirectory, {
      recursive: true,
    });

    const binary = await prisma.binary.create({
      data: {
        name: file.name,
        size: file.size,
        projectId: id,
      },
    });

    const storedFileName =
      `${binary.id}-${safeFileName(file.name)}`;

    const filePath = path.join(
      uploadDirectory,
      storedFileName,
    );

    const buffer = Buffer.from(
      await file.arrayBuffer(),
    );

    await fs.writeFile(
      filePath,
      buffer,
    );

    return NextResponse.json(
      {
        success: true,
        binary,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "POST /api/projects/[id]/binaries:",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to upload binary.",
      },
      {
        status: 500,
      },
    );
  }
}
