"use client";
// Renders the Composer in the browser only (no prerendering).
//
// Why: the Composer reads saved work from localStorage on its first render.
// localStorage doesn't exist when Next.js prerenders HTML at build time, so
// a prerendered Composer would start from defaults and then disagree with
// the browser (a "hydration mismatch"). Skipping prerendering avoids that.
// `ssr: false` is only allowed inside a Client Component, hence this file.

import dynamic from "next/dynamic";

const Composer = dynamic(() => import("@/components/Composer"), {
  ssr: false,
  loading: () => <p className="text-stone-500">Loading composer…</p>,
});

export default function ComposerLoader() {
  return <Composer />;
}
