// Saves the composition (and the last export title) in the browser's
// localStorage, so work survives a page refresh.
//
// Stored data is treated as untrusted: it may come from an older app
// version or be edited by hand. parseSavedComposition() checks it field by
// field and falls back to defaults for anything unusable.

import { CHORDS } from "@/lib/chordData";
import { DEFAULT_COMPOSITION, MAX_PROGRESSION_LENGTH, setBpm } from "@/lib/composition";
import { MAX_BEATS } from "@/lib/patternEditing";
import type {
  Beat,
  ChordName,
  CompositionState,
  Note,
  Pattern,
  PlaybackMode,
  RightHandFinger,
  StringNumber,
} from "@/types";

const COMPOSITION_KEY = "guitarPattern.composition";
const EXPORT_TITLE_KEY = "guitarPattern.exportTitle";

/** Bump when the saved shape changes, and teach the parser to upgrade old data. */
export const SAVE_VERSION = 1;

type SavedComposition = {
  version: number;
  composition: CompositionState;
};

// ---------------------------------------------------------------------------
// Pure: serialize / parse (unit-tested)
// ---------------------------------------------------------------------------

export function serializeComposition(composition: CompositionState): string {
  const saved: SavedComposition = { version: SAVE_VERSION, composition };
  return JSON.stringify(saved);
}

/**
 * Turns parsed JSON back into a valid CompositionState, or null if it isn't
 * a saved composition at all (wrong shape or unknown version).
 */
export function parseSavedComposition(data: unknown): CompositionState | null {
  if (!isObject(data) || data.version !== SAVE_VERSION || !isObject(data.composition)) {
    return null;
  }
  const raw = data.composition;

  const progression = Array.isArray(raw.progression)
    ? raw.progression.filter(isChordName).slice(0, MAX_PROGRESSION_LENGTH)
    : DEFAULT_COMPOSITION.progression;

  const pattern = parsePattern(raw.pattern) ?? DEFAULT_COMPOSITION.pattern;

  const mode: PlaybackMode = raw.mode === "synth" || raw.mode === "metro" ? raw.mode : DEFAULT_COMPOSITION.mode;

  const withoutBpm: CompositionState = { ...DEFAULT_COMPOSITION, progression, pattern, mode };
  // setBpm clamps to the allowed range.
  return typeof raw.bpm === "number" && Number.isFinite(raw.bpm) ? setBpm(withoutBpm, raw.bpm) : withoutBpm;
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
  return typeof value === "object" && value !== null;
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
