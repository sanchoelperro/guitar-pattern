// Placeholder home page for Phase 1. Its only job is to prove that
// Next.js, TypeScript and Tailwind are wired up. It is a Server Component
// (no "use client"), because it has no state or browser APIs.

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-stone-50 p-8 font-sans text-stone-800">
      <h1 className="text-4xl font-semibold tracking-tight">Guitar Pattern</h1>
      <p className="max-w-md text-center text-stone-600">
        Classical guitar composition: chord progressions and MelBay-style
        fingerpicking patterns.
      </p>
      <span className="rounded-full bg-teal-600 px-4 py-1 text-sm font-medium text-white">
        Phase 1: setup complete
      </span>
    </main>
  );
}
