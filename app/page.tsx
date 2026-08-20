import Link from "next/link";
import {
  ArrowRight,
  Binary,
  Code2,
  GitBranch,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const features = [
  {
    icon: Binary,
    title: "Binary analysis",
    description:
      "Inspect executable metadata, architecture, sections, imports, and exports.",
  },
  {
    icon: Code2,
    title: "Code review",
    description:
      "Review source files for common security, quality, and maintainability issues.",
  },
  {
    icon: GitBranch,
    title: "Project workspace",
    description:
      "Keep binaries, findings, notes, and analysis results organized in one place.",
  },
];

const workflow = [
  {
    number: "01",
    title: "Create a project",
    description:
      "Create a workspace for the binary or source-code analysis you want to perform.",
  },
  {
    number: "02",
    title: "Upload your files",
    description:
      "Add executables, libraries, scripts, or source-code files to the project.",
  },
  {
    number: "03",
    title: "Analyze",
    description:
      "Run RuntimeLens analysis and inspect the results directly inside your workspace.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}

      <header className="border-b border-zinc-900">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900">
              <Binary size={16} />
            </div>

            <span className="text-sm font-semibold tracking-tight">
              RuntimeLens
            </span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-md px-3 py-2 text-sm text-zinc-500 transition hover:bg-zinc-900 hover:text-zinc-200"
            >
              Dashboard
            </Link>

            <Link
              href="/projects/new"
              className="rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-900"
            >
              New project
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}

      <section className="border-b border-zinc-900">
        <div className="mx-auto max-w-6xl px-6 pb-24 pt-24">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 text-xs text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Open-source runtime analysis workspace
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-zinc-100 sm:text-6xl">
              Understand what your
              <span className="block text-zinc-500">
                code actually does.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-7 text-zinc-500 sm:text-lg">
              RuntimeLens is a developer-focused workspace for
              inspecting binaries, reviewing source code, and
              keeping analysis results organized.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-zinc-100 px-5 py-3 text-sm font-medium text-zinc-950 transition hover:bg-white"
              >
                Open dashboard
                <ArrowRight size={16} />
              </Link>

              <Link
                href="/projects/new"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-900"
              >
                Create project
              </Link>
            </div>
          </div>

          {/* Terminal preview */}

          <div className="mt-20 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />

              <span className="ml-2 font-mono text-xs text-zinc-700">
                runtimelens
              </span>
            </div>

            <div className="grid gap-8 p-6 md:grid-cols-2 md:p-8">
              <div className="font-mono text-xs leading-7 text-zinc-600">
                <p>
                  <span className="text-emerald-500">
                    $
                  </span>{" "}
                  runtimelens analyze app.exe
                </p>

                <p className="mt-3 text-zinc-500">
                  Loading binary...
                </p>

                <p className="text-zinc-500">
                  Detecting format...
                </p>

                <p className="text-zinc-500">
                  Inspecting sections...
                </p>

                <p className="text-emerald-500">
                  Analysis complete.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <PreviewItem
                  label="Format"
                  value="PE"
                />

                <PreviewItem
                  label="Architecture"
                  value="x86_64"
                />

                <PreviewItem
                  label="Sections"
                  value="7"
                />

                <PreviewItem
                  label="Findings"
                  value="3"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}

      <section className="border-b border-zinc-900">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-600">
              What RuntimeLens does
            </p>

            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              A small toolkit for understanding software.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/20 p-6 transition hover:border-zinc-700"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900">
                    <Icon
                      size={17}
                      className="text-zinc-400"
                    />
                  </div>

                  <h3 className="mt-5 text-sm font-medium">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-zinc-500">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow */}

      <section className="border-b border-zinc-900">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-zinc-600">
                Workflow
              </p>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                From upload to analysis.
              </h2>
            </div>

            <Link
              href="/dashboard"
              className="inline-flex w-fit items-center gap-2 text-sm text-zinc-500 transition hover:text-zinc-200"
            >
              Go to dashboard
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {workflow.map((item) => (
              <div
                key={item.number}
                className="border-t border-zinc-800 pt-5"
              >
                <span className="font-mono text-xs text-zinc-700">
                  {item.number}
                </span>

                <h3 className="mt-4 text-sm font-medium">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-zinc-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}

      <section>
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 px-6 py-10 text-center sm:px-10">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
              <Terminal
                size={18}
                className="text-zinc-400"
              />
            </div>

            <h2 className="mt-5 text-xl font-semibold">
              Start analyzing your project.
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-zinc-500">
              Create a workspace, upload a file, and run your
              first analysis.
            </p>

            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/projects/new"
                className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-white"
              >
                Create project
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}

      <footer className="border-t border-zinc-900">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-6 py-6 text-xs text-zinc-600 sm:flex-row">
          <span>
            © {new Date().getFullYear()} RuntimeLens
          </span>

          <span>
            Open source runtime analysis workspace
          </span>
        </div>
      </footer>
    </main>
  );
}

function PreviewItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
      <p className="text-xs text-zinc-600">
        {label}
      </p>

      <p className="mt-2 font-mono text-sm text-zinc-300">
        {value}
      </p>
    </div>
  );
}
