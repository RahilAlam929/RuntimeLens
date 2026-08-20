"use client";

import {
  AlertCircle,
  ChevronRight,
  FileCode2,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useMemo, useState } from "react";

type Severity =
  | "critical"
  | "warning"
  | "info";

type Finding = {
  severity: Severity;
  title: string;
  message: string;
  line?: number;
  file?: string;
};

type Summary = {
  total: number;
  critical: number;
  warning: number;
  info: number;
};

type ProjectFile = {
  path: string;
  name: string;
  content: string;
  language: string;
  size: number;
  reviewable: boolean;
};

type Props = {
  projectId: string;
  files?: ProjectFile[];
};

const EXTENSIONS: Record<
  string,
  string
> = {
  ".ts": "typescript",
  ".tsx": "typescript",
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".py": "python",
  ".java": "java",
  ".go": "go",
  ".rs": "rust",
  ".c": "c",
  ".h": "c",
  ".cpp": "cpp",
  ".hpp": "cpp",
  ".php": "php",
  ".rb": "ruby",
  ".swift": "swift",
  ".kt": "kotlin",
  ".kts": "kotlin",
  ".sql": "sql",
  ".sh": "shell",
  ".bash": "shell",
  ".css": "css",
  ".scss": "scss",
  ".html": "html",
  ".json": "json",
  ".yaml": "yaml",
  ".yml": "yaml",
  ".md": "markdown",
};

function extension(name: string) {
  const index = name.lastIndexOf(".");

  return index === -1
    ? ""
    : name.slice(index).toLowerCase();
}

function language(name: string) {
  return (
    EXTENSIONS[extension(name)] ||
    "plaintext"
  );
}

function reviewable(name: string) {
  return Boolean(
    EXTENSIONS[extension(name)],
  );
}

function bytes(value: number) {
  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(
      value / 1024
    ).toFixed(1)} KB`;
  }

  return `${(
    value /
    (1024 * 1024)
  ).toFixed(1)} MB`;
}

function emptySummary(): Summary {
  return {
    total: 0,
    critical: 0,
    warning: 0,
    info: 0,
  };
}

export default function ProjectCodeWorkspace({
  projectId,
  files: initialFiles = [],
}: Props) {
  const [files, setFiles] =
    useState<ProjectFile[]>(
      initialFiles,
    );

  const [selectedPath, setSelectedPath] =
    useState<string | null>(
      initialFiles[0]?.path ?? null,
    );

  const [query, setQuery] =
    useState("");

  const [reviewing, setReviewing] =
    useState(false);

  const [projectReviewing, setProjectReviewing] =
    useState(false);

  const [findings, setFindings] =
    useState<Finding[]>([]);

  const [summary, setSummary] =
    useState<Summary>(
      emptySummary(),
    );

  const [error, setError] =
    useState("");

  const selectedFile =
    files.find(
      (file) =>
        file.path === selectedPath,
    ) ?? null;

  const visibleFiles = useMemo(() => {
    const value =
      query.trim().toLowerCase();

    if (!value) {
      return files;
    }

    return files.filter((file) =>
      file.path
        .toLowerCase()
        .includes(value),
    );
  }, [files, query]);

  function clearReview() {
    setFindings([]);
    setSummary(emptySummary());
    setError("");
  }

  async function handleUpload(
    list: FileList | null,
  ) {
    if (!list) {
      return;
    }

    const loaded: ProjectFile[] = [];

    for (const file of Array.from(
      list,
    )) {
      const entry =
        file as File & {
          webkitRelativePath?: string;
        };

      const path =
        entry.webkitRelativePath ||
        file.name;

      let content = "";

      if (reviewable(file.name)) {
        try {
          content = await file.text();
        } catch {
          content = "";
        }
      }

      loaded.push({
        path,
        name: file.name,
        content,
        language: language(
          file.name,
        ),
        size: file.size,
        reviewable:
          reviewable(file.name),
      });
    }

    if (!loaded.length) {
      return;
    }

    setFiles((current) => {
      const map = new Map(
        current.map((file) => [
          file.path,
          file,
        ]),
      );

      loaded.forEach((file) => {
        map.set(file.path, file);
      });

      return Array.from(
        map.values(),
      ).sort((a, b) =>
        a.path.localeCompare(
          b.path,
        ),
      );
    });

    setSelectedPath(
      loaded[0].path,
    );

    clearReview();
  }

  function updateContent(
    value: string,
  ) {
    if (!selectedPath) {
      return;
    }

    setFiles((current) =>
      current.map((file) =>
        file.path === selectedPath
          ? {
              ...file,
              content: value,
            }
          : file,
      ),
    );
  }

  async function parseResponse(
    response: Response,
  ) {
    const contentType =
      response.headers.get(
        "content-type",
      ) || "";

    const text =
      await response.text();

    if (!response.ok) {
      throw new Error(
        `API error ${response.status}: ${text.slice(
          0,
          400,
        )}`,
      );
    }

    if (
      !contentType
        .toLowerCase()
        .includes(
          "application/json",
        )
    ) {
      throw new Error(
        "API returned HTML instead of JSON.",
      );
    }

    try {
      return JSON.parse(text);
    } catch {
      throw new Error(
        "API returned invalid JSON.",
      );
    }
  }

  async function reviewFile() {
    if (!selectedFile) {
      setError(
        "Select a source file first.",
      );
      return;
    }

    if (!selectedFile.reviewable) {
      setError(
        "This file type cannot be reviewed.",
      );
      return;
    }

    setReviewing(true);
    clearReview();

    try {
      const response =
        await fetch(
          `/api/projects/${encodeURIComponent(
            projectId,
          )}/review`,
          {
            method: "POST",
            headers: {
              Accept:
                "application/json",
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              path: selectedFile.path,
              content:
                selectedFile.content,
            }),
          },
        );

      const data =
        await parseResponse(
          response,
        );

      if (
        !Array.isArray(
          data.findings,
        )
      ) {
        throw new Error(
          "Review API returned an invalid findings response.",
        );
      }

      setFindings(
        data.findings.map(
          (item: Finding) => ({
            ...item,
            file:
              selectedFile.path,
          }),
        ),
      );

      setSummary(
        data.summary ??
          emptySummary(),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Code review failed.",
      );
    } finally {
      setReviewing(false);
    }
  }

  async function reviewProject() {
    const reviewFiles =
      files.filter(
        (file) =>
          file.reviewable,
      );

    if (!reviewFiles.length) {
      setError(
        "No reviewable source files found.",
      );
      return;
    }

    setProjectReviewing(true);
    clearReview();

    try {
      const response =
        await fetch(
          `/api/projects/${encodeURIComponent(
            projectId,
          )}/review-project`,
          {
            method: "POST",
            headers: {
              Accept:
                "application/json",
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              files:
                reviewFiles.map(
                  (file) => ({
                    path: file.path,
                    content:
                      file.content,
                  }),
                ),
            }),
          },
        );

      const data =
        await parseResponse(
          response,
        );

      if (
        !Array.isArray(
          data.findings,
        )
      ) {
        throw new Error(
          "Project review API returned an invalid response.",
        );
      }

      setFindings(
        data.findings,
      );

      setSummary(
        data.summary ??
          emptySummary(),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Project review failed.",
      );
    } finally {
      setProjectReviewing(false);
    }
  }

  return (
    <section className="mt-10 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
      <header className="flex flex-col gap-4 border-b border-zinc-800 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Terminal
              size={16}
              className="text-zinc-500"
            />

            <h2 className="text-sm font-medium text-zinc-200">
              Code workspace
            </h2>
          </div>

          <p className="mt-1 text-xs text-zinc-600">
            {files.length} files loaded
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800">
            <FileCode2 size={14} />
            Upload files

            <input
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                void handleUpload(
                  event.target.files,
                );

                event.target.value = "";
              }}
            />
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 hover:bg-white">
            <FolderOpen size={14} />
            Upload folder

            <input
              type="file"
              multiple
              // @ts-expect-error
              webkitdirectory=""
              className="hidden"
              onChange={(event) => {
                void handleUpload(
                  event.target.files,
                );

                event.target.value = "";
              }}
            />
          </label>

          <button
            type="button"
            onClick={reviewProject}
            disabled={
              projectReviewing ||
              reviewing ||
              files.filter(
                (file) =>
                  file.reviewable,
              ).length === 0
            }
            className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {projectReviewing ? (
              <Loader2
                size={13}
                className="animate-spin"
              />
            ) : (
              <ShieldCheck size={13} />
            )}

            {projectReviewing
              ? "Reviewing project..."
              : "Review project"}
          </button>
        </div>
      </header>

      {error && (
        <div className="border-b border-red-900/50 bg-red-950/20 px-5 py-3">
          <div className="flex gap-2">
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="text-xs leading-5 text-red-400">
              {error}
            </p>
          </div>
        </div>
      )}

      <div className="grid min-h-[650px] lg:grid-cols-[250px_minmax(0,1fr)_360px]">
        {/* FILES */}
        <aside className="border-b border-zinc-800 lg:border-b-0 lg:border-r">
          <div className="border-b border-zinc-800 p-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-2.5 text-zinc-600"
              />

              <input
                value={query}
                onChange={(event) =>
                  setQuery(
                    event.target.value,
                  )
                }
                placeholder="Search files..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-zinc-300 outline-none placeholder:text-zinc-700"
              />
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto p-2">
            {!visibleFiles.length ? (
              <div className="px-4 py-16 text-center">
                <FolderOpen
                  size={25}
                  className="mx-auto text-zinc-800"
                />

                <p className="mt-3 text-xs text-zinc-600">
                  No files loaded
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {visibleFiles.map(
                  (file) => {
                    const active =
                      file.path ===
                      selectedPath;

                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => {
                          setSelectedPath(
                            file.path,
                          );
                          clearReview();
                        }}
                        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left ${
                          active
                            ? "bg-zinc-800 text-zinc-100"
                            : "text-zinc-500 hover:bg-zinc-900"
                        }`}
                      >
                        <FileCode2
                          size={14}
                          className="shrink-0"
                        />

                        <span className="min-w-0 flex-1 truncate font-mono text-[11px]">
                          {file.path}
                        </span>

                        <ChevronRight
                          size={12}
                          className="opacity-30"
                        />
                      </button>
                    );
                  },
                )}
              </div>
            )}
          </div>
        </aside>

        {/* EDITOR */}
        <main className="min-w-0 border-b border-zinc-800 lg:border-b-0">
          <div className="flex h-12 items-center justify-between border-b border-zinc-800 px-4">
            <span className="truncate font-mono text-xs text-zinc-400">
              {selectedFile?.path ??
                "Select a source file"}
            </span>

            {selectedFile && (
              <span className="font-mono text-[10px] text-zinc-700">
                {selectedFile.language}
              </span>
            )}
          </div>

          {selectedFile ? (
            <>
              <textarea
                value={
                  selectedFile.content
                }
                onChange={(event) =>
                  updateContent(
                    event.target.value,
                  )
                }
                spellCheck={false}
                className="h-[580px] w-full resize-none bg-[#0d0d0f] p-5 font-mono text-[12px] leading-6 text-zinc-300 outline-none"
              />

              <div className="flex items-center justify-between border-t border-zinc-800 px-4 py-3">
                <span className="text-[10px] text-zinc-700">
                  {bytes(
                    new Blob([
                      selectedFile.content,
                    ]).size,
                  )}
                </span>

                <button
                  type="button"
                  onClick={reviewFile}
                  disabled={
                    reviewing ||
                    projectReviewing ||
                    !selectedFile.reviewable
                  }
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                >
                  {reviewing ? (
                    <Loader2
                      size={13}
                      className="animate-spin"
                    />
                  ) : (
                    <RefreshCw size={13} />
                  )}

                  {reviewing
                    ? "Reviewing..."
                    : "Review file"}
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-[630px] items-center justify-center">
              <div className="text-center">
                <FileCode2
                  size={30}
                  className="mx-auto text-zinc-800"
                />

                <p className="mt-3 text-xs text-zinc-600">
                  Select a source file
                </p>
              </div>
            </div>
          )}
        </main>

        {/* REVIEW */}
        <aside className="min-w-0">
          <div className="border-b border-zinc-800 px-4 py-4">
            <p className="text-xs font-medium text-zinc-300">
              Code review
            </p>

            <p className="mt-1 text-[10px] text-zinc-600">
              {projectReviewing
                ? "Scanning entire project"
                : "Static analysis"}
            </p>
          </div>

          {summary.total > 0 && (
            <div className="grid grid-cols-3 gap-2 border-b border-zinc-800 p-4">
              <Summary
                label="Critical"
                value={
                  summary.critical
                }
              />

              <Summary
                label="Warning"
                value={
                  summary.warning
                }
              />

              <Summary
                label="Info"
                value={summary.info}
              />
            </div>
          )}

          <div className="max-h-[600px] overflow-y-auto p-4">
            {projectReviewing ||
            reviewing ? (
              <div className="flex min-h-[300px] items-center justify-center text-center">
                <div>
                  <Loader2
                    size={23}
                    className="mx-auto animate-spin text-zinc-600"
                  />

                  <p className="mt-3 text-xs text-zinc-600">
                    {projectReviewing
                      ? "Scanning project..."
                      : "Reviewing file..."}
                  </p>
                </div>
              </div>
            ) : findings.length ? (
              <div className="space-y-3">
                {findings.map(
                  (finding, index) => (
                    <FindingCard
                      key={`${finding.file}-${finding.title}-${index}`}
                      finding={
                        finding
                      }
                    />
                  ),
                )}
              </div>
            ) : (
              <div className="flex min-h-[300px] items-center justify-center text-center">
                <div>
                  <ShieldCheck
                    size={28}
                    className="mx-auto text-zinc-800"
                  />

                  <p className="mt-4 text-xs text-zinc-600">
                    No findings yet.
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-zinc-700">
                    Review a file or the
                    entire project.
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

function Summary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-900/40 p-3">
      <p className="text-[9px] uppercase tracking-wider text-zinc-700">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold text-zinc-300">
        {value}
      </p>
    </div>
  );
}

function FindingCard({
  finding,
}: {
  finding: Finding;
}) {
  const critical =
    finding.severity ===
    "critical";

  const warning =
    finding.severity ===
    "warning";

  return (
    <article
      className={`rounded-lg border p-4 ${
        critical
          ? "border-red-900/60 bg-red-950/20"
          : warning
            ? "border-amber-900/60 bg-amber-950/20"
            : "border-zinc-800 bg-zinc-900/40"
      }`}
    >
      <div className="flex gap-3">
        {critical ? (
          <ShieldAlert
            size={16}
            className="mt-0.5 shrink-0 text-red-400"
          />
        ) : (
          <AlertCircle
            size={16}
            className={`mt-0.5 shrink-0 ${
              warning
                ? "text-amber-400"
                : "text-zinc-500"
            }`}
          />
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-medium text-zinc-200">
              {finding.title}
            </h3>

            <span className="text-[9px] uppercase text-zinc-600">
              {finding.severity}
            </span>
          </div>

          {finding.file && (
            <p className="mt-2 truncate font-mono text-[10px] text-zinc-600">
              {finding.file}
            </p>
          )}

          <p className="mt-2 text-[11px] leading-5 text-zinc-500">
            {finding.message}
          </p>

          {finding.line && (
            <p className="mt-2 font-mono text-[10px] text-zinc-700">
              line {finding.line}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
