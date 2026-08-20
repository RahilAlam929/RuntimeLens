import Link from "next/link";
import {
  ArrowRight,
  Binary,
  FolderGit2,
  Plus,
  Search,
  Activity,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const projects = await prisma.project.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      _count: {
        select: {
          binaries: true,
        },
      },
    },
  });

  const totalBinaries = projects.reduce(
    (total, project) => total + project._count.binaries,
    0,
  );

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900">
              <Binary size={19} />
            </div>

            <span className="font-semibold tracking-tight">
              RuntimeLens
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-sm text-zinc-500 transition hover:text-zinc-200 sm:block"
            >
              Home
            </Link>

            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-white"
            >
              <Plus size={16} />
              New project
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        {/* Heading */}
        <div>
          <p className="text-sm text-zinc-500">
            Analysis workspace
          </p>

          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                Projects
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-500">
                Manage your reverse-engineering projects and inspect
                executable files from one workspace.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600"
              />

              <input
                placeholder="Search projects..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-900 py-2.5 pl-9 pr-3 text-sm text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-zinc-600"
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Projects"
            value={projects.length}
            icon={<FolderGit2 size={18} />}
          />

          <StatCard
            label="Binaries"
            value={totalBinaries}
            icon={<Binary size={18} />}
          />

          <StatCard
            label="Workspace status"
            value="Ready"
            icon={<Activity size={18} />}
          />
        </div>

        {/* Projects */}
        <div className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-300">
              Your projects
            </h2>

            <span className="text-xs text-zinc-600">
              {projects.length} total
            </span>
          </div>

          {projects.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="group rounded-xl border border-zinc-800 bg-zinc-900/30 p-6 transition hover:border-zinc-700 hover:bg-zinc-900/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
                        <FolderGit2
                          size={19}
                          className="text-zinc-400"
                        />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-medium text-zinc-200">
                          {project.name}
                        </h3>

                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-500">
                          {project.description ||
                            "No description provided."}
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      size={17}
                      className="shrink-0 text-zinc-700 transition group-hover:translate-x-1 group-hover:text-zinc-300"
                    />
                  </div>

                  <div className="mt-6 flex items-center gap-5 border-t border-zinc-800 pt-4 text-xs text-zinc-600">
                    <span>
                      {project._count.binaries}{" "}
                      {project._count.binaries === 1
                        ? "binary"
                        : "binaries"}
                    </span>

                    <span>•</span>

                    <span>Ready</span>

                    <span className="ml-auto">
                      {formatDate(project.createdAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-500">
          {label}
        </span>

        <span className="text-zinc-600">{icon}</span>
      </div>

      <p className="mt-4 text-2xl font-semibold tracking-tight">
        {value}
      </p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 px-6 py-16 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
        <FolderGit2 size={21} className="text-zinc-500" />
      </div>

      <h3 className="mt-5 font-medium">
        No projects yet
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
        Create your first project to start analyzing binaries
        and organizing your findings.
      </p>

      <Link
        href="/projects/new"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-white"
      >
        <Plus size={16} />
        Create project
      </Link>
    </div>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
