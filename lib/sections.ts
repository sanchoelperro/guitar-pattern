// Pure operations on the list of sections (add, rename, repeat count,
// duplicate, reorder, delete). Like lib/composition.ts, every function
// returns a new state and never modifies its input.

import { updateSection } from "@/lib/composition";
import { PATTERN_PRESETS } from "@/lib/patternPresets";
import type { CompositionState, Section } from "@/types";

export const MAX_SECTIONS = 12;
export const MIN_REPEATS = 1;
export const MAX_REPEATS = 8;
export const MAX_SECTION_NAME_LENGTH = 30;

/** Names offered for new sections, in order; then "Section 6", "Section 7" ... */
const SUGGESTED_NAMES = ["Intro", "Verse", "Chorus", "Bridge", "Outro"];

/**
 * A short random id. Only needs to be unique within one composition.
 * (crypto.randomUUID would be nicer but is missing on plain-http pages,
 * e.g. when opening the dev server from a phone on the LAN.)
 */
export function newSectionId(): string {
  return `section-${Math.random().toString(36).slice(2, 10)}`;
}

/** First suggested name not already used, else "Section N". */
export function suggestSectionName(sections: Section[]): string {
  const used = new Set(sections.map((s) => s.name));
  return SUGGESTED_NAMES.find((name) => !used.has(name)) ?? `Section ${sections.length + 1}`;
}

/** A new, empty section with the default pattern. */
export function createSection(name: string, id: string = newSectionId()): Section {
  return { id, name, progression: [], pattern: PATTERN_PRESETS[0].beats, repeats: 1 };
}

/** Name to show for a section; covers a name cleared while typing. */
export function displayName(section: Section): string {
  return section.name.trim() || "Untitled section";
}

/** Appends a section; ignored at MAX_SECTIONS. */
export function addSection(state: CompositionState, section: Section): CompositionState {
  if (state.sections.length >= MAX_SECTIONS) return state;
  return { ...state, sections: [...state.sections, section] };
}

/**
 * Renames as the user types. Not trimmed here (that would fight the cursor
 * while typing a space); displayName() covers an empty name.
 */
export function renameSection(state: CompositionState, sectionId: string, name: string): CompositionState {
  return updateSection(state, sectionId, (s) => ({ ...s, name: name.slice(0, MAX_SECTION_NAME_LENGTH) }));
}

/** Sets the repeat count, rounded and clamped to MIN_REPEATS..MAX_REPEATS. */
export function setRepeats(state: CompositionState, sectionId: string, repeats: number): CompositionState {
  const clamped = Math.min(MAX_REPEATS, Math.max(MIN_REPEATS, Math.round(repeats)));
  return updateSection(state, sectionId, (s) => ({ ...s, repeats: clamped }));
}

/** Inserts a copy right after the original, named "<name> (copy)". */
export function duplicateSection(
  state: CompositionState,
  sectionId: string,
  newId: string = newSectionId(),
): CompositionState {
  const index = state.sections.findIndex((s) => s.id === sectionId);
  if (index === -1 || state.sections.length >= MAX_SECTIONS) return state;

  const original = state.sections[index];
  const copy: Section = {
    ...original,
    id: newId,
    name: `${displayName(original)} (copy)`.slice(0, MAX_SECTION_NAME_LENGTH),
  };
  const sections = [...state.sections];
  sections.splice(index + 1, 0, copy);
  return { ...state, sections };
}

/** Moves a section one place left (-1) or right (+1); ignored at the ends. */
export function moveSection(state: CompositionState, sectionId: string, offset: -1 | 1): CompositionState {
  const from = state.sections.findIndex((s) => s.id === sectionId);
  const to = from + offset;
  if (from === -1 || to < 0 || to >= state.sections.length) return state;

  const sections = [...state.sections];
  [sections[from], sections[to]] = [sections[to], sections[from]];
  return { ...state, sections };
}

/** Deletes a section, but never the last one. */
export function deleteSection(state: CompositionState, sectionId: string): CompositionState {
  if (state.sections.length <= 1) return state;
  return { ...state, sections: state.sections.filter((s) => s.id !== sectionId) };
}
