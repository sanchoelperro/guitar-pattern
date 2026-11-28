"use client";
// "Export as PDF" button. Clicking it reveals an inline title prompt;
// confirming reports the title to the parent, which prints.

import { useState } from "react";
import { MAX_TITLE_LENGTH } from "@/lib/exportTitle";

type ExportButtonProps = {
  onExport: (title: string) => void;
  /** Pre-fills the prompt (the last title used). */
  initialTitle?: string;
};

export default function ExportButton({ onExport, initialTitle = "" }: ExportButtonProps) {
  const [isPrompting, setIsPrompting] = useState(false);
  const [title, setTitle] = useState(initialTitle);

  if (!isPrompting) {
    return (
      <button
        type="button"
        onClick={() => {
          setTitle(initialTitle); // start from the latest saved title
          setIsPrompting(true);
        }}
        className="rounded-md border border-stone-300 bg-white px-4 py-2 font-medium text-stone-800 hover:border-teal-600"
      >
        Export as PDF
      </button>
    );
  }

  return (
    // A <form> gives Enter-to-submit for free; preventDefault stops the
    // browser's default full-page form submission.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setIsPrompting(false);
        onExport(title);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setIsPrompting(false);
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <label className="flex items-center gap-2 text-sm text-stone-700">
        Title
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="Composition title"
          className="w-64 rounded-md border border-stone-300 px-3 py-2 text-base text-stone-900 focus:border-teal-600 focus:outline-none"
        />
      </label>
      <button
        type="submit"
        className="rounded-md bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700"
      >
        Generate PDF
      </button>
      <button
        type="button"
        onClick={() => setIsPrompting(false)}
        className="px-2 py-2 text-sm text-stone-500 underline hover:text-stone-800"
      >
        Cancel
      </button>
    </form>
  );
}
