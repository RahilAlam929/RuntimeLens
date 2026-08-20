"use client";

import {
  AlertCircle,
  ChevronRight,
  FileCode2,
  FolderOpen,
  Loader2,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useMemo, useState } from "react";

type Finding = {
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  line?: number;
};

type ReviewSummary = {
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

type ProjectCodeWorkspaceProps = {
  projectId: string;
  files?: ProjectFile[];
};

const REVIEWABLE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".java",
  ".go",
  ".rs",
  ".c",
  ".h",
  ".cpp",
  ".hpp",
  ".php",
  ".rb",
  ".swift",
  ".kt",
  ".kts",
  ".sql",
  ".sh",
  ".bash",
  ".css",
  ".scss",
  ".html",
  ".json",
  ".yaml",
  ".yml",
  ".md",
];

function getExtension(name: string) {
  const index = name.lastIndexOf(".");

  if (index === -1) {
    return "";
  }

  return name
    .slice(index)
    .toLowerCase();
}

function getLanguage(name: string) {
  const extension = getExtension(name);

  const languages: Record<string, string> = {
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

  return languages[extension] || "plaintext";
}

function isReviewable(name: string) {
  const extension = getExtension(name);

  return REVIEWABLE_EXTENSIONS.includes(
    extension,
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(
    bytes /
    (1024 * 1024)
  ).toFixed(1)} MB`;
}

function severityIcon(
  severity: Finding["severity"],
) {
  if (severity === "critical") {
    return (
      <ShieldAlert
        size={16}
        className="text-red-400"
      />
    );
  }

  if (severity === "warning") {
    return (
      <AlertCircle
        size={16}
        className="text-amber-400"
      />
    );
  }

  return (
    <AlertCircle
      size={16}
      className="text-zinc-500"
    />
  );
}

function severityBox(
  severity: Finding["severity"],
) {
  if (severity === "critical") {
    return "border-red-900/60 bg-red-950/20";
  }

  if (severity === "warning") {
    return "border-amber-900/60 bg-amber-950/20";
  }

  return "border-zinc-800 bg-zinc-900/40";
}

export default function ProjectCodeWorkspace({
  projectId,
  files: initialFiles = [],
}: ProjectCodeWorkspaceProps) {
  const [files, setFiles] =
    useState<ProjectFile[]>(
      initialFiles,
    );

  const [selectedPath, setSelectedPath] =
    useState<string | null>(
      initialFiles[0]?.path ?? null,
    );

  const [search, setSearch] =
    useState("");

  const [reviewing, setReviewing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [findings, setFindings] =
    useState<Finding[]>([]);

  const [summary, setSummary] =
    useState<ReviewSummary>({
      total: 0,
      critical: 0,
      warning: 0,
      info: 0,
    });

  const selectedFile = useMemo(
    () =>
      files.find(
        (file) =>
          file.path === selectedPath,
      ) ?? null,
    [files, selectedPath],
  );

  const visibleFiles = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    if (!query) {
      return files;
    }

    return files.filter((file) =>
      file.path
        .toLowerCase()
        .includes(query),
    );
  }, [files, search]);

  async function loadFiles(
    fileList: FileList | null,
  ) {
    if (!fileList) {
      return;
    }

    const loaded: ProjectFile[] = [];

    for (const file of Array.from(
      fileList,
    )) {
      const extendedFile =
        file as File & {
          webkitRelativePath?: string;
        };

      const path =
        extendedFile
          .webkitRelativePath ||
        file.name;

      const reviewable =
        isReviewable(file.name);

      let content = "";

      if (reviewable) {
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
        language:
          getLanguage(file.name),
        size: file.size,
        reviewable,
      });
    }

    if (loaded.length === 0) {
      return;
    }

    setFiles((current) => {
      const map = new Map(
        current.map((file) => [
          file.path,
          file,
        ]),
      );

      for (const file of loaded) {
        map.set(file.path, file);
      }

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

    setFindings([]);

    setSummary({
      total: 0,
      critical: 0,
      warning: 0,
      info: 0,
    });

    setError("");
  }

  function handleFilesChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    void loadFiles(
      event.target.files,
    );

    event.target.value = "";
  }

  function updateContent(
    content: string,
  ) {
    if (!selectedPath) {
      return;
    }

    setFiles((current) =>
      current.map((file) =>
        file.path === selectedPath
          ? {
              ...file,
              content,
            }
          : file,
      ),
    );
  }

  async function saveFile() {
    if (!selectedFile) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      /*
       * Local editor save for now.
       *
       * The edited content remains in the
       * workspace state and is immediately
       * available to the Review action.
       */
      await new Promise(
        (resolve) =>
          setTimeout(resolve, 200),
      );
    } catch {
      setError(
        "Unable to save the file.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function runReview() {
    if (!selectedFile) {
      setError(
        "Select a source file first.",
      );
      return;
    }

    if (!selectedFile.reviewable) {
      setError(
        "This file type is not supported for code review.",
      );
      return;
    }

    setReviewing(true);
    setError("");
    setFindings([]);

    setSummary({
      total: 0,
      critical: 0,
      warning: 0,
      info: 0,
    });

    const url =
      `/api/projects/${encodeURIComponent(
        projectId,
      )}/review`;

    try {
      console.log(
        "RuntimeLens Review URL:",
        url,
      );

      const response =
        await fetch(url, {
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
        });

      const contentType =
        response.headers.get(
          "content-type",
        ) || "";

      const responseText =
        await response.text();

      console.log(
        "RuntimeLens Review Status:",
        response.status,
      );

      console.log(
        "RuntimeLens Review Content-Type:",
        contentType,
      );

      console.log(
        "RuntimeLens Review Response:",
        responseText,
      );

      if (!response.ok) {
        throw new Error(
          `Review API returned ${response.status}: ${responseText.slice(
            0,
            500,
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
          "Review API returned HTML instead of JSON. Check the API route and project ID.",
        );
      }

      let data: {
        success?: boolean;
        projectId?: string;
        file?: string;
        findings?: Finding[];
        summary?: ReviewSummary;
        error?: string;
      };

      try {
        data = JSON.parse(
          responseText,
        );
      } catch {
        throw new Error(
          "Review API returned invalid JSON.",
        );
      }

      if (data.error) {
        throw new Error(
          data.error,
        );
      }

      if (
        !Array.isArray(
          data.findings,
        )
      ) {
        throw new Error(
          "Review API returned no findings array.",
        );
      }

      const safeFindings =
        data.findings.filter(
          (finding) =>
            finding &&
            typeof finding.title ===
              "string" &&
            typeof finding.message ===
              "string",
        );

      const calculatedSummary: ReviewSummary =
        {
          total:
            safeFindings.length,
          critical:
            safeFindings.filter(
              (item) =>
                item.severity ===
                "critical",
            ).length,
          warning:
            safeFindings.filter(
              (item) =>
                item.severity ===
                "warning",
            ).length,
          info:
            safeFindings.filter(
              (item) =>
                item.severity ===
                "info",
            ).length,
        };

      setFindings(
        safeFindings,
      );

      setSummary(
        data.summary ??
          calculatedSummary,
      );
    } catch (reviewError) {
      console.error(
        "RuntimeLens review failed:",
        reviewError,
      );

      setError(
        reviewError instanceof
          Error
          ? reviewError.message
          : "Code review failed.",
      );
    } finally {
      setReviewing(false);
    }
  }

  return (
    <section className="mt-10 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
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
            {files.length}{" "}
            {files.length === 1
              ? "file"
              : "files"}{" "}
            loaded
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Individual files */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 transition hover:bg-zinc-800">
            <FileCode2 size={14} />

            Upload files

            <input
              type="file"
              multiple
              className="hidden"
              onChange={
                handleFilesChange
              }
            />
          </label>

          {/* Entire folder */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 transition hover:bg-white">
            <FolderOpen size={14} />

            Upload folder

            <input
              type="file"
              multiple
              // @ts-expect-error
              webkitdirectory=""
              className="hidden"
              onChange={
                handleFilesChange
              }
            />
          </label>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="border-b border-red-900/60 bg-red-950/20 px-4 py-3">
          <div className="flex items-start gap-2">
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="break-words text-xs leading-5 text-red-400">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Workspace */}
      <div className="grid min-h-[650px] lg:grid-cols-[250px_minmax(0,1fr)_340px]">
        {/* Files */}
        <aside className="border-b border-zinc-800 lg:border-b-0 lg:border-r">
          <div className="border-b border-zinc-800 p-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-2.5 text-zinc-600"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value,
                  )
                }
                placeholder="Search files..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-zinc-300 outline-none placeholder:text-zinc-700 focus:border-zinc-700"
              />
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto p-2">
            {visibleFiles.length ===
            0 ? (
              <div className="px-3 py-12 text-center">
                <FolderOpen
                  size={24}
                  className="mx-auto text-zinc-800"
                />

                <p className="mt-3 text-xs text-zinc-600">
                  No files loaded
                </p>

                <p className="mt-1 text-[10px] text-zinc-700">
                  Upload files or an entire
                  project folder.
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

                          setFindings(
                            [],
                          );

                          setSummary({
                            total: 0,
                            critical: 0,
                            warning: 0,
                            info: 0,
                          });

                          setError("");
                        }}
                        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left transition ${
                          active
                            ? "bg-zinc-800 text-zinc-100"
                            : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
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
                          className="shrink-0 opacity-30"
                        />
                      </button>
                    );
                  },
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Editor */}
        <main className="min-w-0 border-b border-zinc-800 lg:border-b-0">
          <div className="flex h-12 items-center justify-between border-b border-zinc-800 px-4">
            <div className="flex min-w-0 items-center gap-2">
              <FileCode2
                size={15}
                className="shrink-0 text-zinc-500"
              />

              <span className="truncate font-mono text-xs text-zinc-400">
                {selectedFile?.path ??
                  "Select a source file"}
              </span>
            </div>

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
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-zinc-700">
                    {formatBytes(
                      new Blob([
                        selectedFile.content,
                      ]).size,
                    )}
                  </span>

                  <span className="text-[10px] text-zinc-700">
                    {selectedFile.reviewable
                      ? "Reviewable"
                      : "Not reviewable"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={saveFile}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2
                      size={13}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={13} />
                  )}

                  {saving
                    ? "Saving..."
                    : "Save"}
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

                <p className="mt-4 text-sm text-zinc-600">
                  Select a source file
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Review */}
        <aside className="min-w-0">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-zinc-300">
                Code review
              </p>

              <p className="mt-1 text-[10px] text-zinc-600">
                Static analysis
              </p>
            </div>

            <button
              type="button"
              onClick={runReview}
              disabled={
                reviewing ||
                !selectedFile ||
                !selectedFile.reviewable
              }
              className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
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
                : "Review"}
            </button>
          </div>

          {/* Summary */}
          {summary.total > 0 && (
            <div className="grid grid-cols-3 gap-2 border-b border-zinc-800 p-4">
              <SummaryBox
                label="Critical"
                value={
                  summary.critical
                }
              />

              <SummaryBox
                label="Warning"
                value={
                  summary.warning
                }
              />

              <SummaryBox
                label="Info"
                value={summary.info}
              />
            </div>
          )}

          {/* Findings */}
          <div className="max-h-[600px] overflow-y-auto p-4">
            {reviewing ? (
              <div className="flex min-h-[300px] items-center justify-center">
                <div className="text-center">
                  <Loader2
                    size={22}
                    className="mx-auto animate-spin text-zinc-600"
                  />

                  <p className="mt-3 text-xs text-zinc-600">
                    Reviewing code...
                  </p>
                </div>
              </div>
            ) : findings.length >
              0 ? (
              <div className="space-y-3">
                {findings.map(
                  (
                    finding,
                    index,
                  ) => (
                    <article
                      key={`${finding.title}-${index}`}
                      className={`rounded-lg border p-4 ${severityBox(
                        finding.severity,
                      )}`}
                    >
                      <div className="flex gap-3">
                        <div className="mt-0.5">
                          {severityIcon(
                            finding.severity,
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs font-medium text-zinc-200">
                              {
                                finding.title
                              }
                            </h3>

                            <span className="rounded border border-zinc-800 px-1.5 py-0.5 text-[9px] uppercase text-zinc-600">
                              {
                                finding.severity
                              }
                            </span>
                          </div>

                          <p className="mt-2 text-[11px] leading-5 text-zinc-500">
                            {
                              finding.message
                            }
                          </p>

                          {typeof finding.line ===
                            "number" && (
                            <p className="mt-3 font-mono text-[10px] text-zinc-700">
                              line{" "}
                              {
                                finding.line
                              }
                            </p>
                          )}
                        </div>
                      </div>
                    </article>
                  ),
                )}
              </div>
            ) : (
              <div className="flex min-h-[300px] items-center justify-center">
                <div className="max-w-xs text-center">
                  <ShieldCheck
                    size={28}
                    className="mx-auto text-zinc-800"
                  />

                  <p className="mt-4 text-xs text-zinc-600">
                    No findings yet.
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-zinc-700">
                    Select a source file and
                    click Review to inspect
                    the code.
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

function SummaryBox({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-900/40 px-3 py-2">
      <p className="text-[9px] uppercase tracking-wider text-zinc-700">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold text-zinc-300">
        {value}
      </p>
    </div>
  );
}
