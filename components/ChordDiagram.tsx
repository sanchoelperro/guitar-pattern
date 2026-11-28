"use client";
// Client Component: drawing on <canvas> needs browser APIs.

import { useEffect, useRef } from "react";
import { describeChord, getDiagramMarks, VISIBLE_FRETS } from "@/lib/chordDiagram";
import type { ChordShape } from "@/types";

type ChordDiagramProps = {
  chord: ChordShape;
  /** On-screen width in CSS pixels. Height follows the 4:5 aspect ratio. */
  width?: number;
  /**
   * Minimum bitmap resolution multiplier. The screen's own density is used
   * when higher. The print view passes 4 so diagrams stay sharp on paper.
   */
  minPixelRatio?: number;
};

// All drawing happens in a fixed 80 x 100 "logical" coordinate space,
// then gets scaled to the requested size (and the screen's pixel density),
// so the geometry constants below never change with size.
const LOGICAL_WIDTH = 80;
const LOGICAL_HEIGHT = 100;
const GRID_LEFT = 12;
const GRID_RIGHT = 66; // leaves room on the right for a "5fr" label
const GRID_TOP = 20; // leaves room above the nut for ○ and ×
const GRID_BOTTOM = 94;
const STRING_COUNT = 6;

const STRING_SPACING = (GRID_RIGHT - GRID_LEFT) / (STRING_COUNT - 1);
const FRET_SPACING = (GRID_BOTTOM - GRID_TOP) / VISIBLE_FRETS;
const DOT_RADIUS = 4.6;
const MARKER_Y = GRID_TOP - 8; // vertical centre of ○ / × markers
const MARKER_SIZE = 3.2;

const INK = "#44403c"; // Tailwind stone-700
const DOT_FILL = "#0d9488"; // Tailwind teal-600
const DOT_TEXT = "#ffffff";

/** x position of a string (0 = low E on the left). */
function stringX(stringIndex: number): number {
  return GRID_LEFT + stringIndex * STRING_SPACING;
}

/** y position of the middle of a fret row (1 = top row). */
function rowY(row: number): number {
  return GRID_TOP + (row - 0.5) * FRET_SPACING;
}

function drawChord(ctx: CanvasRenderingContext2D, chord: ChordShape): void {
  const marks = getDiagramMarks(chord);

  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = "round";

  // Strings (vertical lines).
  ctx.lineWidth = 0.8;
  for (let i = 0; i < STRING_COUNT; i++) {
    ctx.beginPath();
    ctx.moveTo(stringX(i), GRID_TOP);
    ctx.lineTo(stringX(i), GRID_BOTTOM);
    ctx.stroke();
  }

  // Frets (horizontal lines). The top line is the nut when baseFret is 1.
  for (let f = 0; f <= VISIBLE_FRETS; f++) {
    const isNut = f === 0 && marks.baseFret === 1;
    ctx.lineWidth = isNut ? 3 : 0.8;
    const y = GRID_TOP + f * FRET_SPACING;
    ctx.beginPath();
    ctx.moveTo(GRID_LEFT, y);
    ctx.lineTo(GRID_RIGHT, y);
    ctx.stroke();
  }

  // "5fr"-style label when the diagram doesn't start at the nut.
  if (marks.baseFret > 1) {
    ctx.font = "7px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`${marks.baseFret}fr`, GRID_RIGHT + 3, rowY(1));
  }

  // ○ open strings and × muted strings above the nut.
  ctx.lineWidth = 0.9;
  for (const i of marks.openStringIndexes) {
    ctx.beginPath();
    ctx.arc(stringX(i), MARKER_Y, MARKER_SIZE, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const i of marks.mutedStringIndexes) {
    const x = stringX(i);
    ctx.beginPath();
    ctx.moveTo(x - MARKER_SIZE, MARKER_Y - MARKER_SIZE);
    ctx.lineTo(x + MARKER_SIZE, MARKER_Y + MARKER_SIZE);
    ctx.moveTo(x + MARKER_SIZE, MARKER_Y - MARKER_SIZE);
    ctx.lineTo(x - MARKER_SIZE, MARKER_Y + MARKER_SIZE);
    ctx.stroke();
  }

  // Finger numbers are drawn the same way on dots and barres.
  ctx.font = "bold 6.5px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Barres: a rounded bar from the first to the last covered string.
  for (const barre of marks.barres) {
    const x1 = stringX(barre.fromStringIndex);
    const x2 = stringX(barre.toStringIndex);
    const y = rowY(barre.row);
    ctx.fillStyle = DOT_FILL;
    ctx.beginPath();
    ctx.roundRect(x1 - DOT_RADIUS, y - DOT_RADIUS, x2 - x1 + DOT_RADIUS * 2, DOT_RADIUS * 2, DOT_RADIUS);
    ctx.fill();
    ctx.fillStyle = DOT_TEXT;
    ctx.fillText(String(barre.finger), (x1 + x2) / 2, y + 0.3);
  }

  // Single finger dots.
  for (const dot of marks.dots) {
    const x = stringX(dot.stringIndex);
    const y = rowY(dot.row);
    ctx.fillStyle = DOT_FILL;
    ctx.beginPath();
    ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = DOT_TEXT;
    ctx.fillText(String(dot.finger), x, y + 0.3);
  }
}

export default function ChordDiagram({ chord, width = 120, minPixelRatio = 1 }: ChordDiagramProps) {
  // Like x:Name in XAML: gives us the real <canvas> element after render.
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const height = (width * LOGICAL_HEIGHT) / LOGICAL_WIDTH;

  // Runs after the canvas is on screen, and again if chord or width changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Size the backing bitmap for the screen's pixel density so lines stay
    // sharp on high-DPI displays, then scale logical units to real pixels.
    const pixelRatio = Math.max(window.devicePixelRatio || 1, minPixelRatio);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    const scale = (width / LOGICAL_WIDTH) * pixelRatio;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    drawChord(ctx, chord);
  }, [chord, width, height, minPixelRatio]);

  return (
    <figure className="flex flex-col items-center gap-1">
      <figcaption className="text-lg font-semibold text-stone-800">{chord.name}</figcaption>
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        role="img"
        aria-label={describeChord(chord)}
      />
    </figure>
  );
}
