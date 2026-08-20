import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error("GET /api/projects error:", error);

    return NextResponse.json(
      {
        error: "Unable to load projects.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    if (!name) {
      return NextResponse.json(
        {
          error: "Project name is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (name.length < 2) {
      return NextResponse.json(
        {
          error: "Project name must contain at least 2 characters.",
        },
        {
          status: 400,
        },
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        {
          error: "Project name must be 100 characters or less.",
        },
        {
          status: 400,
        },
      );
    }

    if (description.length > 500) {
      return NextResponse.json(
        {
          error: "Description must be 500 characters or less.",
        },
        {
          status: 400,
        },
      );
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        project,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error("POST /api/projects error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to create project.",
      },
      {
        status: 500,
      },
    );
  }
}
