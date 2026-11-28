"use client";
// The main composer screen. It owns the composition state (useComposition)
// and the playback controller (usePlayback), and passes data + callbacks
// down to stateless children.

import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import ChordDiagramRow from "@/components/ChordDiagramRow";
import ChordPalette from "@/components/ChordPalette";
import ChordProgression from "@/components/ChordProgression";
import ExportButton from "@/components/ExportButton";
import PatternEditor from "@/components/PatternEditor";
import PrintView from "@/components/PrintView";
import Transport from "@/components/Transport";
import { useComposition } from "@/hooks/useComposition";
import { usePlayback } from "@/hooks/usePlayback";
import { MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import { cleanTitle, suggestedFileName } from "@/lib/exportTitle";
import { printDocument } from "@/lib/printDocument";
import { loadExportTitle, saveExportTitle } from "@/lib/storage";

export default function Composer() {
  const { composition, addChord, removeChordAt, clearProgression, setPattern, setBpm, setMode, reset } =
    useComposition();
  const playback = usePlayback(composition);
  const isFull = composition.progression.length >= MAX_PROGRESSION_LENGTH;

  // Last export title (remembered across visits) and the export date, both
  // shown on the printed sheet. Safe to read storage here: see ComposerLoader.
  const [exportTitle, setExportTitle] = useState(() => loadExportTitle() ?? "");
  const [exportDate, setExportDate] = useState("");

  function handleExport(rawTitle: string) {
    const title = cleanTitle(rawTitle);
    const date = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    // Render the new title into the print view NOW, before the dialog opens.
    flushSync(() => {
      setExportTitle(title);
      setExportDate(date);
    });
    saveExportTitle(title);
    printDocument(suggestedFileName(title));
  }

  function handleNewComposition() {
    if (!window.confirm("Start a new composition? Your current one will be replaced.")) return;
    playback.stop();
    reset();
    setExportTitle("");
    setExportDate("");
    saveExportTitle("");
  }

  return (
    <>
      <div className="flex flex-col gap-8 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Transport
            isPlaying={playback.isPlaying}
            canPlay={composition.progression.length > 0}
            onPlay={playback.play}
            onStop={playback.stop}
            bpm={composition.bpm}
            onBpmChange={setBpm}
            mode={composition.mode}
            onModeChange={setMode}
          />
          <div className="flex items-center gap-3">
            <ExportButton onExport={handleExport} initialTitle={exportTitle} />
            <button
              type="button"
              onClick={handleNewComposition}
              className="text-sm text-stone-500 underline hover:text-stone-800"
            >
              New composition
            </button>
          </div>
        </div>

        <Section title="Chord palette">
          <ChordPalette onSelect={addChord} disabled={isFull} />
          {isFull && (
            <p className="mt-2 text-sm text-stone-500">
              Progression is full ({MAX_PROGRESSION_LENGTH} chords).
            </p>
          )}
        </Section>

        <Section title="Progression">
          <ChordProgression
            progression={composition.progression}
            onRemove={removeChordAt}
            onClear={clearProgression}
            activeIndex={playback.position?.chordIndex ?? null}
          />
        </Section>

        <Section title="Chord diagrams">
          <ChordDiagramRow progression={composition.progression} />
        </Section>

        <Section title="Pattern">
          <PatternEditor
            pattern={composition.pattern}
            onChange={setPattern}
            activeBeatIndex={playback.position?.beatIndex ?? null}
          />
        </Section>
      </div>

      <PrintView
        title={cleanTitle(exportTitle)}
        date={exportDate}
        progression={composition.progression}
        pattern={composition.pattern}
      />
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
