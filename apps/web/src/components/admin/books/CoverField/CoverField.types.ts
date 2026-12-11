"use client";

export type Upload =
  | { state: "idle" }
  | { state: "uploading"; progress: number; name: string }
  | { state: "error"; message: string };
