// Count labels for pattern columns: each beat slot is an eighth note,
// so slots read 1, +, 2, +, 3, + ...

/** Label for the slot at `beatIndex` (0-based): 0 -> "1", 1 -> "+", 2 -> "2" ... */
export function countLabel(beatIndex: number): string {
  return beatIndex % 2 === 0 ? String(beatIndex / 2 + 1) : "+";
}
