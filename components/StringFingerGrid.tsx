// Editor grid for ONE beat: 6 string rows x 4 finger columns (p i m a).
// A filled cell means "this finger plucks this string on this beat".
// Clicking reports (string, finger) to the parent; the rules for what that
// does live in lib/patternEditing.ts (toggleNote).

import { fingerOnString } from "@/lib/patternEditing";
import type { Beat, RightHandFinger, StringNumber } from "@/types";

type StringFingerGridProps = {
  beat: Beat;
  onToggle: (stringNumber: StringNumber, finger: RightHandFinger) => void;
};

const FINGERS: RightHandFinger[] = ["p", "i", "m", "a"];

// Top to bottom like tablature: string 1 (high e) at the top.
const STRINGS: { number: StringNumber; name: string }[] = [
  { number: 1, name: "e" },
  { number: 2, name: "B" },
  { number: 3, name: "G" },
  { number: 4, name: "D" },
  { number: 5, name: "A" },
  { number: 6, name: "E" },
];

export default function StringFingerGrid({ beat, onToggle }: StringFingerGridProps) {
  return (
    <table className="border-separate border-spacing-1 font-mono">
      <thead>
        <tr>
          <th className="sr-only">String</th>
          {FINGERS.map((finger) => (
            <th key={finger} className="w-10 text-center font-bold text-stone-700">
              {finger}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {STRINGS.map((string) => {
          const activeFinger = fingerOnString(beat, string.number);
          return (
            <tr key={string.number}>
              <th className="pr-2 text-right text-sm font-normal text-stone-500">
                {string.number} <span className="text-stone-400">({string.name})</span>
              </th>
              {FINGERS.map((finger) => {
                const isOn = activeFinger === finger;
                return (
                  <td key={finger}>
                    <button
                      type="button"
                      aria-pressed={isOn}
                      aria-label={`String ${string.number}, finger ${finger}`}
                      onClick={() => onToggle(string.number, finger)}
                      className={`h-8 w-10 rounded-md border text-sm font-bold ${
                        isOn
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-stone-200 bg-white text-transparent hover:border-teal-400"
                      }`}
                    >
                      {finger}
                    </button>
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
