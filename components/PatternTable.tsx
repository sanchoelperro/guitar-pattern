// MelBay-style pattern table for print: one column per count, with rows for
// string numbers, right-hand fingers (bold) and the count.

import { countLabel } from "@/lib/counts";
import type { ReactNode } from "react";
import type { Pattern } from "@/types";

type PatternTableProps = {
  pattern: Pattern;
};

export default function PatternTable({ pattern }: PatternTableProps) {
  // Bass first within a column, matching BeatSlot ("51" over "pa").
  const columns = pattern.map((beat) => [...beat].sort((a, b) => b.stringNumber - a.stringNumber));

  return (
    <table className="border-collapse font-mono">
      <tbody>
        <Row label="String">
          {columns.map((notes, i) => (
            <Cell key={i}>{notes.length ? notes.map((n) => n.stringNumber).join("") : "–"}</Cell>
          ))}
        </Row>
        <Row label="Finger">
          {columns.map((notes, i) => (
            <Cell key={i} bold>
              {notes.length ? notes.map((n) => n.finger).join("") : "–"}
            </Cell>
          ))}
        </Row>
        <Row label="Count">
          {columns.map((_, i) => (
            <Cell key={i} muted>
              {countLabel(i)}
            </Cell>
          ))}
        </Row>
      </tbody>
    </table>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr>
      <th className="pr-3 text-left font-sans text-xs font-normal uppercase tracking-wide text-stone-500">
        {label}
      </th>
      {children}
    </tr>
  );
}

function Cell({ children, bold = false, muted = false }: { children: ReactNode; bold?: boolean; muted?: boolean }) {
  return (
    <td
      className={`min-w-10 border border-stone-400 px-2 py-1 text-center ${bold ? "font-bold" : ""} ${
        muted ? "text-sm text-stone-500" : "text-base"
      }`}
    >
      {children}
    </td>
  );
}
