"use client";
// The main composer screen. It owns the composition state (useComposition),
// the playback controller (usePlayback) and which section is being edited,
// and passes data + callbacks down to stateless children.

import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import ChordDiagramRow from "@/components/ChordDiagramRow";
import ChordPalette from "@/components/ChordPalette";
import ChordProgression from "@/components/ChordProgression";
import ExportButton from "@/components/ExportButton";
import PatternEditor from "@/components/PatternEditor";
import PrintView from "@/components/PrintView";
import SectionBar from "@/components/SectionBar";
import Transport from "@/components/Transport";
import { useComposition } from "@/hooks/useComposition";
import { usePlayback } from "@/hooks/usePlayback";
import { hasAnyChords, MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import { cleanTitle, suggestedFileName } from "@/lib/exportTitle";
import { printDocument } from "@/lib/printDocument";
import { createSection, displayName, newSectionId, suggestSectionName } from "@/lib/sections";
import { loadExportTitle, saveExportTitle } from "@/lib/storage";

export default function Composer() {
  const actions = useComposition();
  const { composition } = actions;
  const playback = usePlayback(composition);

  // Which section the palette and editors work on (UI-only state).
  // Derived fallback: if that section is gone (deleted, or a reset), use the first.
  const [selectedId, setSelectedId] = useState(composition.sections[0].id);
  const selectedIndex = Math.max(0, composition.sections.findIndex((s) => s.id === selectedId));
  const section = composition.sections[selectedIndex];
  const isFull = section.progression.length >= MAX_PROGRESSION_LENGTH;

  // Highlights only apply when the playing section is the one on screen.
  const playingHere = playback.position?.sectionIndex === selectedIndex ? playback.position : null;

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
    actions.reset();
    setExportTitle("");
    setExportDate("");
    saveExportTitle("");
  }

  function handleAddSection() {
    const newSection = createSection(suggestSectionName(composition.sections));
    actions.addSection(newSection);
    setSelectedId(newSection.id);
  }

  function handleDuplicateSection(sectionId: string) {
    const newId = newSectionId();
    actions.duplicateSection(sectionId, newId);
    setSelectedId(newId);
  }

  function handleDeleteSection(sectionId: string) {
    const target = composition.sections.find((s) => s.id === sectionId);
    if (target && target.progression.length > 0 && !window.confirm(`Delete section "${displayName(target)}"?`)) {
      return;
    }
    // Select a neighbour so the screen doesn't jump to the first section.
    const index = composition.sections.findIndex((s) => s.id === sectionId);
    const neighbour = composition.sections[index + 1] ?? composition.sections[index - 1];
    actions.deleteSection(sectionId);
    if (neighbour) setSelectedId(neighbour.id);
  }

  return (
    <>
      <div className="flex flex-col gap-8 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Transport
            isPlaying={playback.isPlaying}
            isLoading={playback.isLoading}
            notice={playback.notice}
            canPlay={hasAnyChords(composition)}
            onPlay={playback.play}
            onStop={playback.stop}
            bpm={composition.bpm}
            onBpmChange={actions.setBpm}
            mode={composition.mode}
            onModeChange={actions.setMode}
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

        <Panel title="Sections">
          <SectionBar
            sections={composition.sections}
            selectedId={section.id}
            playingIndex={playback.position?.sectionIndex ?? null}
            onSelect={setSelectedId}
            onAdd={handleAddSection}
            onRename={actions.renameSection}
            onRepeatsChange={actions.setRepeats}
            onMove={actions.moveSection}
            onDuplicate={handleDuplicateSection}
            onDelete={handleDeleteSection}
          />
        </Panel>

        <Panel title="Chord palette">
          <ChordPalette onSelect={(chord) => actions.addChord(section.id, chord)} disabled={isFull} />
          {isFull && (
            <p className="mt-2 text-sm text-stone-500">
              Progression is full ({MAX_PROGRESSION_LENGTH} chords).
            </p>
          )}
        </Panel>

        <Panel title={`Progression: ${displayName(section)}`}>
          <ChordProgression
            progression={section.progression}
            onRemove={(index) => actions.removeChordAt(section.id, index)}
            onClear={() => actions.clearProgression(section.id)}
            activeIndex={playingHere?.chordIndex ?? null}
          />
        </Panel>

        <Panel title="Chord diagrams">
          <ChordDiagramRow progression={section.progression} />
        </Panel>

        <Panel title={`Pattern: ${displayName(section)}`}>
          {/* key: switching sections gives a fresh editor (beat selection resets). */}
          <PatternEditor
            key={section.id}
            pattern={section.pattern}
            onChange={(pattern) => actions.setPattern(section.id, pattern)}
            activeBeatIndex={playingHere?.beatIndex ?? null}
          />
        </Panel>
      </div>

      <PrintView title={cleanTitle(exportTitle)} date={exportDate} composition={composition} />
    </>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
