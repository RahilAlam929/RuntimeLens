"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Play,
  ShieldAlert,
} from "lucide-react";

type Finding = {
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  line?: number;
};

type AnalysisResult = {
  binary: {
    id?: string;
    name: string;
    size: number;
  };

  type?: string;
  format?: string;
  language?: string | null;
  architecture?: string;
  fileSize?: number;

  sections?: number;
  sectionNames?: string[];

  entryPoint?: number | null;

  sourceStats?: {
    totalLines: number;
    nonEmptyLines: number;
    commentLines: number;
    characters: number;
  } | null;

  review?: {
    total: number;
    critical: number;
    warnings: number;
    info: number;
    findings: Finding[];
  };
};

type Props = {
  binaryId: string;
};

export function BinaryAnalysis({
  binaryId,
}: Props) {
  const [analysis, setAnalysis] =
    useState<AnalysisResult | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  async function runAnalysis() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/binaries/${binaryId}/analyze`,
        {
          method: "POST",
          cache: "no-store",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ?? "Analysis failed.",
        );
        return;
      }

      /*
       * Normalize the API response.
       *
       * This protects the UI if an older API response
       * does not contain review/sourceStats fields.
       */
      const raw = data.analysis ?? {};

      const normalized: AnalysisResult = {
        ...raw,

        type: raw.type ?? "unknown",

        format: raw.format ?? "Unknown",

        language:
          raw.language ?? null,

        architecture:
          raw.architecture ?? "Unknown",

        fileSize:
          raw.fileSize ?? 0,

        sections:
          raw.sections ?? 0,

        sectionNames:
          Array.isArray(raw.sectionNames)
            ? raw.sectionNames
            : [],

        sourceStats:
          raw.sourceStats ?? null,

        review: {
          total:
            raw.review?.total ?? 0,

          critical:
            raw.review?.critical ?? 0,

          warnings:
            raw.review?.warnings ?? 0,

          info:
            raw.review?.info ?? 0,

          findings:
            Array.isArray(
              raw.review?.findings,
            )
              ? raw.review.findings
              : [],
        },
      };

      setAnalysis(normalized);
    } catch (err) {
      console.error(err);

      setError(
        "Unable to connect to analysis service.",
      );
    } finally {
      setLoading(false);
    }
  }

  const review = analysis?.review ?? {
    total: 0,
    critical: 0,
    warnings: 0,
    info: 0,
    findings: [],
  };

  return (
    <div>
      {/* Run analysis button */}

      <button
        type="button"
        onClick={runAnalysis}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-md border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <Loader2
            size={14}
            className="animate-spin"
          />
        ) : (
          <Play size={14} />
        )}

        {loading
          ? "Analyzing..."
          : "Run analysis"}
      </button>

      {/* Error */}

      {error && (
        <div className="mt-4 rounded-md border border-red-900/60 bg-red-950/20 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Analysis */}

      {analysis && (
        <div className="mt-5 space-y-6">
          {/* Overview */}

          <section>
            <div className="flex items-center gap-2">
              <Activity
                size={17}
                className="text-emerald-500"
              />

              <h3 className="text-sm font-medium text-zinc-200">
                Analysis result
              </h3>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Result
                label="Type"
                value={
                  analysis.type ===
                  "source"
                    ? "Source code"
                    : analysis.type ??
                      "Unknown"
                }
              />

              <Result
                label="Format"
                value={
                  analysis.format ??
                  "Unknown"
                }
              />

              <Result
                label="Language"
                value={
                  analysis.language ??
                  "Unknown"
                }
              />

              <Result
                label="Architecture"
                value={
                  analysis.architecture ??
                  "Unknown"
                }
              />
            </div>
          </section>

          {/* Source statistics */}

          {analysis.sourceStats && (
            <section>
              <p className="text-xs uppercase tracking-wider text-zinc-600">
                Source statistics
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Result
                  label="Lines"
                  value={
                    analysis.sourceStats
                      .totalLines
                  }
                />

                <Result
                  label="Code lines"
                  value={
                    analysis.sourceStats
                      .nonEmptyLines
                  }
                />

                <Result
                  label="Comments"
                  value={
                    analysis.sourceStats
                      .commentLines
                  }
                />

                <Result
                  label="Characters"
                  value={
                    analysis.sourceStats
                      .characters
                  }
                />
              </div>
            </section>
          )}

          {/* Code Review */}

          <section>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-zinc-600">
                  Code review
                </p>

                <p className="mt-1 text-xs text-zinc-600">
                  Static findings detected from
                  the uploaded source.
                </p>
              </div>

              <span className="text-xs text-zinc-600">
                {review.total}{" "}
                {review.total === 1
                  ? "finding"
                  : "findings"}
              </span>
            </div>

            {/* Review stats */}

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <ReviewStat
                icon={
                  <ShieldAlert size={15} />
                }
                label="Critical"
                value={review.critical}
              />

              <ReviewStat
                icon={
                  <AlertTriangle
                    size={15}
                  />
                }
                label="Warnings"
                value={review.warnings}
              />

              <ReviewStat
                icon={
                  <Info size={15} />
                }
                label="Info"
                value={review.info}
              />
            </div>

            {/* Findings */}

            {review.findings.length >
            0 ? (
              <div className="mt-4 space-y-3">
                {review.findings.map(
                  (finding, index) => (
                    <FindingCard
                      key={`${finding.title}-${index}`}
                      finding={finding}
                    />
                  ),
                )}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-lg border border-emerald-900/50 bg-emerald-950/10 px-4 py-4">
                <CheckCircle2
                  size={18}
                  className="shrink-0 text-emerald-500"
                />

                <div>
                  <p className="text-sm font-medium text-zinc-300">
                    No obvious issues detected
                  </p>

                  <p className="mt-1 text-xs leading-5 text-zinc-600">
                    The static review did not
                    find any configured
                    patterns.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Binary sections */}

          {analysis.sectionNames &&
            analysis.sectionNames.length >
              0 && (
              <section>
                <p className="text-xs uppercase tracking-wider text-zinc-600">
                  Binary sections
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {analysis.sectionNames.map(
                    (section) => (
                      <span
                        key={section}
                        className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-zinc-500"
                      >
                        {section}
                      </span>
                    ),
                  )}
                </div>
              </section>
            )}

          {/* Binary metadata */}

          <section className="grid gap-3 sm:grid-cols-2">
            <Result
              label="File size"
              value={formatBytes(
                analysis.fileSize ?? 0,
              )}
            />

            <Result
              label="Entry point"
              value={
                analysis.entryPoint ===
                null ||
                analysis.entryPoint ===
                  undefined
                  ? "N/A"
                  : `0x${analysis.entryPoint.toString(
                      16,
                    )}`
              }
            />
          </section>
        </div>
      )}
    </div>
  );
}

/* -------------------------------- */
/* Result card */
/* -------------------------------- */

function Result({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-900/50 p-3">
      <p className="text-xs text-zinc-600">
        {label}
      </p>

      <p className="mt-2 truncate font-mono text-sm text-zinc-300">
        {value}
      </p>
    </div>
  );
}

/* -------------------------------- */
/* Review stat */
/* -------------------------------- */

function ReviewStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-zinc-800 bg-zinc-900/50 p-3">
      <div className="text-zinc-500">
        {icon}
      </div>

      <div>
        <p className="text-xs text-zinc-600">
          {label}
        </p>

        <p className="mt-1 text-sm font-medium text-zinc-300">
          {value}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------- */
/* Finding card */
/* -------------------------------- */

function FindingCard({
  finding,
}: {
  finding: Finding;
}) {
  const isCritical =
    finding.severity ===
    "critical";

  const isWarning =
    finding.severity ===
    "warning";

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
      <div className="flex gap-3">
        <div className="mt-0.5 shrink-0">
          {isCritical ? (
            <ShieldAlert
              size={17}
              className="text-red-400"
            />
          ) : isWarning ? (
            <AlertTriangle
              size={17}
              className="text-amber-400"
            />
          ) : (
            <Info
              size={17}
              className="text-zinc-500"
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-zinc-300">
              {finding.title}
            </p>

            <span className="rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-600">
              {finding.severity}
            </span>

            {finding.line && (
              <span className="font-mono text-[11px] text-zinc-700">
                line {finding.line}
              </span>
            )}
          </div>

          <p className="mt-1.5 text-xs leading-5 text-zinc-500">
            {finding.message}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- */
/* Format bytes */
/* -------------------------------- */

function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  const index = Math.min(
    Math.floor(
      Math.log(bytes) /
        Math.log(1024),
    ),
    units.length - 1,
  );

  return `${(
    bytes /
    1024 ** index
  ).toFixed(1)} ${units[index]}`;
}
