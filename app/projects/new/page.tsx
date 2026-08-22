"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, FolderPlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;

export default function NewProjectPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const updateField = (
    field: keyof typeof form,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) {
      setError("");
    }
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = form.name.trim();
    const description = form.description.trim();

    if (!name) {
      setError("Please enter a project name.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error || "Unable to create project.",
        );
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-zinc-200"
          >
            <ArrowLeft size={15} />
            <span>Back to projects</span>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="mb-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
            <FolderPlus
              size={22}
              aria-hidden="true"
            />
          </div>

          <h1 className="text-3xl font-semibold tracking-tight">
            Create a project
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-500">
            Create a workspace for inspecting, reviewing, and
            understanding your code.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-w-xl space-y-6"
          noValidate
        >
          {/* Project Name */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="name"
                className="text-sm font-medium"
              >
                Project name
              </label>

              <span className="text-xs text-zinc-600">
                {form.name.length}/{MAX_NAME_LENGTH}
              </span>
            </div>

            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={(event) =>
                updateField("name", event.target.value)
              }
              placeholder="Example: RuntimeLens"
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              autoFocus
              aria-invalid={Boolean(error)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600"
            />
          </div>

          {/* Description */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="description"
                className="text-sm font-medium"
              >
                Description
              </label>

              <span className="text-xs text-zinc-600">
                {form.description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>

            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="What are you trying to understand?"
              rows={4}
              maxLength={MAX_DESCRIPTION_LENGTH}
              className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-zinc-600 focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600"
            />
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-100 px-5 py-3 text-sm font-medium text-zinc-950 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
                Creating...
              </>
            ) : (
              <>
                <FolderPlus
                  size={16}
                  aria-hidden="true"
                />
                Create project
              </>
            )}
          </button>
        </form>
      </section>
    </main>
  );
}
