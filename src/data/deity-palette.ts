/** Resolved 2027 deity colours, for output with no stylesheet (the PDF route). Kept equal to palette-2027.css by palette.test.ts. */
export const DEITY_2027: Record<string, string> = {
  "00695c": "#66486d",
  "0277bd": "#774740",
  "1565c0": "#6b3a73",
  "1976d2": "#8a534a",
  "1a1a2e": "#26142a",
  "1a6b5a": "#663d37",
  "1b1b2f": "#26142a",
  "1b5e20": "#442924",
  "2b6b8a": "#74406b",
  "2e5a47": "#4f2f2a",
  "2e7d32": "#70487a",
  "3d3d3d": "#51302b",
  "3e2723": "#46330f",
  "4a148c": "#4f2f2a",
  "5d3a7a": "#5d3a63",
  "5d4037": "#553f17",
  "78909c": "#6f6577",
  "7b6b4a": "#6a4f1f",
  "8b4513": "#6a4f1f",
  "ad1457": "#9a4560",
  "b22222": "#8f1d17",
  "b8860b": "#7d5f26",
  "bf360c": "#8a3a2a",
  "c2185b": "#a8506a",
  "c85103": "#7d5f26",
  "d4851f": "#8a6a2f",
  "d84315": "#a8261c",
  "e53935": "#a8261c",
  "e65100": "#7d5f26",
  "e8751f": "#8a6a2f",
  "f57f17": "#8a6a2f",
  "ffb300": "#8a6a2f",
};

/** "var(--deity-e8751f, #E8751F)" -> the 2027 colour; any plain colour passes through. */
export function deityColour(value: string | undefined, fallback = "#341d38"): string {
  if (!value) return fallback;
  const hit = value.match(/--deity-([0-9a-f]{6})/);
  return hit ? DEITY_2027[hit[1]] ?? fallback : value;
}
