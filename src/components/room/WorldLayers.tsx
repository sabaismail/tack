"use client";

import type { ReactNode } from "react";
import { useBoardStore } from "../../lib/store/board-store";

// Pan/zoom is applied by one transform on one wrapper. Children are passed in as props
// created by a parent that does NOT subscribe to the viewport, so React reuses those
// elements and a pan re-renders only these thin wrappers, never the objects inside.

export function SvgWorld({ children }: { children: ReactNode }) {
  const { x, y, zoom } = useBoardStore((s) => s.viewport);
  return <g transform={`translate(${x} ${y}) scale(${zoom})`}>{children}</g>;
}

export function HtmlWorld({ children }: { children: ReactNode }) {
  const { x, y, zoom } = useBoardStore((s) => s.viewport);
  return (
    <div
      className="absolute left-0 top-0"
      style={{ transform: `translate(${x}px, ${y}px) scale(${zoom})`, transformOrigin: "0 0" }}
    >
      {children}
    </div>
  );
}

/** Cutting-mat grid that tracks the viewport with background-position, not DOM nodes. */
export function GridBackground() {
  const { x, y, zoom } = useBoardStore((s) => s.viewport);
  const minor = 24 * zoom;
  const major = minor * 5;
  const showMinor = minor >= 9;

  const line = (alpha: number, dir: "right" | "bottom") =>
    `linear-gradient(to ${dir}, rgba(255,255,255,${alpha}) 1px, transparent 1px)`;

  const images = [line(0.3, "right"), line(0.3, "bottom")];
  const sizes = [`${major}px ${major}px`, `${major}px ${major}px`];
  if (showMinor) {
    images.push(line(0.1, "right"), line(0.1, "bottom"));
    sizes.push(`${minor}px ${minor}px`, `${minor}px ${minor}px`);
  }

  return (
    <div
      className="absolute inset-0 bg-mat"
      style={{
        backgroundImage: images.join(","),
        backgroundSize: sizes.join(","),
        backgroundPosition: `${x}px ${y}px`,
      }}
    />
  );
}
