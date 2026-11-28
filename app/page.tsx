// Home page. A Server Component that renders the static header and hands
// the interactive part to the Composer Client Component.

import Composer from "@/components/Composer";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 p-8 font-sans text-stone-800">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Guitar Pattern</h1>
        <p className="text-stone-600">Classical guitar chord progressions and fingerpicking patterns.</p>
      </header>
      <Composer />
    </main>
  );
}
