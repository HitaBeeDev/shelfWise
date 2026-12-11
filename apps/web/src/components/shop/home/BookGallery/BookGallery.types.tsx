"use client";

import type { Tone } from "../gallery-tones/gallery-tones.types";
import type { Pick } from "../home-data/home-data.types";

/** "edit": the first screen's six picks. "index": the bestseller ranking (see below). */
export type GalleryVariant = "edit" | "index";

export type Entry = Omit<Pick, "note"> & { note?: string | null; tone: Tone };
