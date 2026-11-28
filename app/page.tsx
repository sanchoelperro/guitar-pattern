// Home page. A Server Component that renders the static header and hands
// the interactive part to the Composer (loaded in the browser only; see
// components/ComposerLoader.tsx).

import ComposerLoader from "@/components/ComposerLoader";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 p-8 font-sans text-stone-800 print:block print:min-h-0 print:max-w-none print:p-0">
      {/* print:hidden: the printed sheet has its own heading (components/PrintView.tsx). */}
      <header className="print:hidden">
        <h1 className="text-3xl font-semibold tracking-tight">Guitar Pattern</h1>
        <p className="text-stone-600">Classical guitar chord progressions and fingerpicking patterns.</p>
      </header>
      <ComposerLoader />
    </main>
  );
}
