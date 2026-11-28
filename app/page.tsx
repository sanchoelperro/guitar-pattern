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
      {/* Required attribution for the CC BY 4.0 recordings (see public/samples/guitar-nylon/CREDITS.md). */}
      <footer className="text-xs text-stone-500 print:hidden">
        Guitar samples:{" "}
        <a href="https://freesound.org/people/quartertone/packs/11573/" className="underline hover:text-stone-800">
          quartertone (Freesound)
        </a>
        ,{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" className="underline hover:text-stone-800">
          CC BY 4.0
        </a>
        , via tonejs-instruments
      </footer>
    </main>
  );
}
