"use client";

type CodeEditorProps = {
  value: string;
  language?: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
};

export default function CodeEditor({
  value,
  language = "plaintext",
  onChange,
  readOnly = false,
}: CodeEditorProps) {
  return (
    <div className="relative h-[600px] overflow-hidden rounded-lg border border-zinc-800 bg-[#0d0d0f]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
        <span className="font-mono text-[11px] text-zinc-600">
          {language}
        </span>

        <span className="text-[11px] text-zinc-700">
          {readOnly ? "Read only" : "Editable"}
        </span>
      </div>

      <textarea
        value={value}
        readOnly={readOnly}
        onChange={(event) =>
          onChange?.(event.target.value)
        }
        spellCheck={false}
        className="h-[calc(100%-37px)] w-full resize-none bg-[#0d0d0f] p-4 font-mono text-[13px] leading-6 text-zinc-300 outline-none placeholder:text-zinc-700"
        placeholder="Select a source file..."
      />
    </div>
  );
}
