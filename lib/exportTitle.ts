// Cleans the composition title typed in the export prompt and turns it into
// a safe suggested file name (the browser uses document.title for that).

export const MAX_TITLE_LENGTH = 60;
export const DEFAULT_TITLE = "Untitled composition";

/** Collapses whitespace, trims, caps the length; falls back to DEFAULT_TITLE. */
export function cleanTitle(raw: string): string {
  const title = raw.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH).trim();
  return title || DEFAULT_TITLE;
}

/**
 * Title -> file name: replaces characters Windows forbids in file names
 * (\ / : * ? " < > |) and drops trailing dots/spaces, which Windows also
 * rejects. The browser adds ".pdf" itself.
 */
export function suggestedFileName(rawTitle: string): string {
  const name = cleanTitle(rawTitle)
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/[. ]+$/, "");
  return name || DEFAULT_TITLE;
}
