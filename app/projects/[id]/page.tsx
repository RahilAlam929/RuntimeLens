import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Binary,
  FileCode2,
  FolderOpen,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { BinaryUpload } from "@/components/binary-upload";
import { BinaryAnalysis } from "@/components/binary-analysis";
import ProjectCodeWorkspace from "@/components/project-code-workspace";

type ProjectPageProps = {
  params: Promise<{
    id: string;
  }>;
};

type BinaryFile = {
  id: string;
  name: string;
  size: number;
  createdAt: Date;
};

export default async function ProjectPage({
  params,
}: ProjectPageProps) {
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      binaries: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const binaryCount = project.binaries.length;
  const hasBinaries = binaryCount > 0;

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <ProjectHeader />

      <section className="mx-auto max-w-7xl px-6 py-10">
        <ProjectOverview
          name={project.name}
          description={project.description}
          projectId={project.id}
        />

        <ProjectStats binaryCount={binaryCount} />

        <BinarySection
          binaries={project.binaries}
          projectId={project.id}
          hasBinaries={hasBinaries}
        />

        <SourceCodeSection projectId={project.id} />
      </section>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

function ProjectHeader() {
  return (
    <header className="border-b border-zinc-800">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-zinc-200"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to projects
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold text-zinc-200"
        >
          <Binary size={17} aria-hidden="true" />
          RuntimeLens
        </Link>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Project Overview                                                            */
/* -------------------------------------------------------------------------- */

function ProjectOverview({
  name,
  description,
  projectId,
}: {
  name: string;
  description: string | null;
  projectId: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
      <div className="flex min-w-0 gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
          <FolderOpen
            size={21}
            className="text-zinc-400"
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.15em] text-zinc-600">
            Project
          </p>

          <h1 className="mt-1 truncate text-3xl font-semibold tracking-tight">
            {name}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
            {description?.trim() ||
              "No description provided for this project."}
          </p>
        </div>
      </div>

      <BinaryUpload projectId={projectId} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stats                                                                       */
/* -------------------------------------------------------------------------- */

function ProjectStats({
  binaryCount,
}: {
  binaryCount: number;
}) {
  const stats = [
    {
      label: "Binaries",
      value: binaryCount,
    },
    {
      label: "Analysis",
      value: binaryCount > 0 ? "Available" : "Not started",
    },
    {
      label: "Project status",
      value: "Ready",
    },
  ];

  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-3">
      {stats.map((stat) => (
        <InfoCard
          key={stat.label}
          label={stat.label}
          value={stat.value}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Binary Section                                                              */
/* -------------------------------------------------------------------------- */

function BinarySection({
  binaries,
  projectId,
  hasBinaries,
}: {
  binaries: BinaryFile[];
  projectId: string;
  hasBinaries: boolean;
}) {
  return (
    <section className="mt-10">
      <SectionHeader
        eyebrow="Runtime analysis"
        title="Binary files"
        description="Executables and libraries attached to this project."
        count={binaries.length}
        countLabel="file"
      />

      {hasBinaries ? (
        <div className="space-y-4">
          {binaries.map((binary) => (
            <BinaryCard
              key={binary.id}
              binary={binary}
            />
          ))}
        </div>
      ) : (
        <EmptyBinaryState projectId={projectId} />
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Binary Card                                                                 */
/* -------------------------------------------------------------------------- */

function BinaryCard({
  binary,
}: {
  binary: BinaryFile;
}) {
  return (
    <article className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 px-5 py-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
            <FileCode2
              size={19}
              className="text-zinc-400"
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium text-zinc-200">
              {binary.name}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <span>{formatBytes(binary.size)}</span>
              <span aria-hidden="true">•</span>
              <span>
                Added {formatDate(binary.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <span className="w-fit rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-500">
          Uploaded
        </span>
      </div>

      <div className="px-5 py-5">
        <div className="mb-4">
          <p className="text-xs uppercase tracking-wider text-zinc-600">
            Static analysis
          </p>

          <p className="mt-1 text-xs leading-5 text-zinc-600">
            Inspect binary format, architecture, sections,
            and readable strings.
          </p>
        </div>

        <BinaryAnalysis binaryId={binary.id} />
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty State                                                                 */
/* -------------------------------------------------------------------------- */

function EmptyBinaryState({
  projectId,
}: {
  projectId: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 px-6 py-16 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
        <FileCode2
          size={21}
          className="text-zinc-500"
          aria-hidden="true"
        />
      </div>

      <h3 className="mt-5 font-medium text-zinc-200">
        No binaries uploaded
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
        Upload an executable or library to inspect its
        runtime structure and metadata.
      </p>

      <div className="mt-6 flex justify-center">
        <BinaryUpload projectId={projectId} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Source Code Section                                                         */
/* -------------------------------------------------------------------------- */

function SourceCodeSection({
  projectId,
}: {
  projectId: string;
}) {
  return (
    <section className="mt-12">
      <div className="mb-4">
        <p className="text-xs uppercase tracking-[0.15em] text-zinc-600">
          Developer workspace
        </p>

        <h2 className="mt-1 text-lg font-medium text-zinc-200">
          Source code
        </h2>

        <p className="mt-1 max-w-2xl text-xs leading-5 text-zinc-600">
          Upload source files or an entire project folder.
          Inspect files, edit code, and run static analysis.
        </p>
      </div>

      <ProjectCodeWorkspace projectId={projectId} />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Section Header                                                              */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  eyebrow,
  title,
  description,
  count,
  countLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  count: number;
  countLabel: string;
}) {
  const label = count === 1
    ? countLabel
    : `${countLabel}s`;

  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.15em] text-zinc-600">
          {eyebrow}
        </p>

        <h2 className="mt-1 text-sm font-medium text-zinc-300">
          {title}
        </h2>

        <p className="mt-1 text-xs leading-5 text-zinc-600">
          {description}
        </p>
      </div>

      <span className="shrink-0 text-xs text-zinc-600">
        {count} {label}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Info Card                                                                   */
/* -------------------------------------------------------------------------- */

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
      <p className="text-sm text-zinc-500">
        {label}
      </p>

      <p className="mt-3 text-xl font-semibold tracking-tight text-zinc-200">
        {value}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function formatBytes(bytes: number) {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / 1024 ** index;

  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
