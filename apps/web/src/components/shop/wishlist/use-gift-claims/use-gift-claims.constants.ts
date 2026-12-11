"use client";

/**
 * An external store so every card reads the same snapshot.
 */
export const listeners = new Set<() => void>();

export const snapshots = new Map<string, Record<string, string>>();
