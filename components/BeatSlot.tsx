// One column of a MelBay-style pattern:
//
//    51     <- string numbers (6 = low E ... 1 = high e)
//    pa     <- right-hand fingers, bold
//    1      <- count (1, +, 2, + ...)
//
// Several notes in one column are plucked together. A column with no notes
// is a rest and shows a dash.
//
// No "use client": it has no state or browser APIs, so it works when
// imported from either a Server or a Client Component.

import type { Beat } from "@/types";

type BeatSlotProps = {
  beat: Beat;
  countLabel: string;
  /** Highlights the slot during playback (used from Phase 5). */
  isActive?: boolean;
};

export default function BeatSlot({ beat, countLabel, isActive = false }: BeatSlotProps) {
  // Bass first (highest string number), so "51 / pa" reads like MelBay.
  const notes = [...beat].sort((a, b) => b.stringNumber - a.stringNumber);
  const isRest = notes.length === 0;

  const strings = isRest ? "–" : notes.map((n) => n.stringNumber).join("");
  const fingers = isRest ? "–" : notes.map((n) => n.finger).join("");

  return (
    <div
      className={`flex w-10 flex-col items-center gap-1 rounded-md border py-2 font-mono ${
        isActive ? "border-teal-600 bg-teal-50" : "border-stone-200 bg-white"
      }`}
    >
      <span className="text-base text-stone-800">{strings}</span>
      <span className="text-base font-bold text-stone-900">{fingers}</span>
      <span className="text-xs text-stone-500">{countLabel}</span>
    </div>
  );
}
