"use client";

export const currentMinute = () => Math.floor(Date.now() / 60_000) * 60_000;
