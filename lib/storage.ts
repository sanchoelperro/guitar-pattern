// Saves the composition (and the last export title) in the browser's
// localStorage, so work survives a page refresh.
//
// Stored data is treated as untrusted: it may come from an older app
// version or be edited by hand. parseSavedComposition() checks it field by
// field and falls back to defaults for anything unusable.
//
// Save format history:
//   v1  { version: 1, composition: { progression, pattern, bpm, mode } }
//   v2  { version: 2, composition: { sections: Section[], bpm, mode } }
// Old versions are upgraded on load (v1 becomes one section named "Main").

import { CHORDS } from "@/lib/chordData";
import { DEFAULT_COMPOSITION, MAX_PROGRESSION_LENGTH, setBpm } from "@/lib/composition";
import { MAX_BEATS } from "@/lib/patternEditing";
import {
  MAX_REPEATS,
  MAX_SECTION_NAME_LENGTH,
  MAX_SECTIONS,
  MIN_REPEATS,
  newSectionId,
} from "@/lib/sections";
import type {
  Beat,
  ChordName,
  CompositionState,
  Note,
  Pattern,
  PlaybackMode,
  RightHandFinger,
  Section,
  StringNumber,
} from "@/types";

const COMPOSITION_KEY = "guitarPattern.composition";
const EXPORT_TITLE_KEY = "guitarPattern.exportTitle";

/** Bump when the saved shape changes, and add an upgrade path for old data. */
export const SAVE_VERSION = 2;

const DEFAULT_SECTION = DEFAULT_COMPOSITION.sections[0];

// ---------------------------------------------------------------------------
// Pure: serialize / parse (unit-tested)
// ---------------------------------------------------------------------------

export function serializeComposition(composition: CompositionState): string {
  return JSON.stringify({ version: SAVE_VERSION, composition });
}

/**
 * Turns parsed JSON back into a valid CompositionState, or null if it isn't
 * a saved composition at all (wrong shape or unknown version).
 */
export function parseSavedComposition(data: unknown): CompositionState | null {
  if (!isObject(data) || !isObject(data.composition)) return null;
  const raw = data.composition;

  let sections: Section[];
  if (data.version === 1) {
    // v1 had a single progression + pattern: upgrade to one section.
    sections = [parseSection({ ...raw, name: "Main", repeats: 1 }, 0, new Set())];
  } else if (data.version === 2) {
    sections = parseSections(raw.sections);
  } else {
    return null;
  }

  const mode: PlaybackMode = raw.mode === "synth" || raw.mode === "metro" ? raw.mode : DEFAULT_COMPOSITION.mode;
  const withoutBpm: CompositionState = { ...DEFAULT_COMPOSITION, sections, mode };
  // setBpm clamps to the allowed range.
  return typeof raw.bpm === "number" && Number.isFinite(raw.bpm) ? setBpm(withoutBpm, raw.bpm) : withoutBpm;
}

function parseSections(value: unknown): Section[] {
  if (!Array.isArray(value)) return DEFAULT_COMPOSITION.sections;
  const usedIds = new Set<string>();
  const sections = value
    .filter(isObject)
    .slice(0, MAX_SECTIONS)
    .map((raw, index) => parseSection(raw, index, usedIds));
  return sections.length > 0 ? sections : DEFAULT_COMPOSITION.sections;
}

/** One section; `usedIds` makes sure ids stay unique (React keys rely on it). */
function parseSection(raw: Record<string, unknown>, index: number, usedIds: Set<string>): Section {
  let id = typeof raw.id === "string" && raw.id !== "" ? raw.id : newSectionId();
  while (usedIds.has(id)) id = newSectionId();
  usedIds.add(id);

  const name =
    typeof raw.name === "string" && raw.name.trim() !== ""
      ? raw.name.trim().slice(0, MAX_SECTION_NAME_LENGTH)
      : `Section ${index + 1}`;

  const progression = Array.isArray(raw.progression)
    ? raw.progression.filter(isChordName).slice(0, MAX_PROGRESSION_LENGTH)
    : DEFAULT_SECTION.progression;

  const pattern = parsePattern(raw.pattern) ?? DEFAULT_SECTION.pattern;

  const repeats =
    typeof raw.repeats === "number" && Number.isFinite(raw.repeats)
      ? Math.min(MAX_REPEATS, Math.max(MIN_REPEATS, Math.round(raw.repeats)))
      : MIN_REPEATS;

  return { id, name, progression, pattern, repeats };
}

function parsePattern(value: unknown): Pattern | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_BEATS) return null;
  if (!value.every(Array.isArray)) return null;
  return value.map(parseBeat);
}

/** Keeps valid notes only, one per string and one per finger (first wins). */
function parseBeat(value: unknown[]): Beat {
  const beat: Note[] = [];
  for (const item of value) {
    if (!isObject(item) || !isStringNumber(item.stringNumber) || !isFinger(item.finger)) continue;
    const { stringNumber, finger } = item;
    if (beat.some((n) => n.stringNumber === stringNumber || n.finger === finger)) continue;
    beat.push({ stringNumber, finger });
  }
  return beat.sort((a, b) => b.stringNumber - a.stringNumber);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChordName(value: unknown): value is ChordName {
  return typeof value === "string" && Object.hasOwn(CHORDS, value);
}

function isStringNumber(value: unknown): value is StringNumber {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 6;
}

function isFinger(value: unknown): value is RightHandFinger {
  return value === "p" || value === "i" || value === "m" || value === "a";
}

// ---------------------------------------------------------------------------
// Browser: localStorage access
// localStorage can throw (storage disabled, private mode, quota full), so
// every access is wrapped; failing to save must never break the app.
// ---------------------------------------------------------------------------

export function loadComposition(): CompositionState | null {
  try {
    const json = localStorage.getItem(COMPOSITION_KEY);
    return json === null ? null : parseSavedComposition(JSON.parse(json));
  } catch {
    return null; // unreadable or corrupt: start fresh
  }
}

export function saveComposition(composition: CompositionState): void {
  try {
    localStorage.setItem(COMPOSITION_KEY, serializeComposition(composition));
  } catch {
    // Ignore: the app still works, it just won't remember.
  }
}

export function loadExportTitle(): string | null {
  try {
    return localStorage.getItem(EXPORT_TITLE_KEY);
  } catch {
    return null;
  }
}

export function saveExportTitle(title: string): void {
  try {
    localStorage.setItem(EXPORT_TITLE_KEY, title);
  } catch {
    // Ignore, as above.
  }
}
