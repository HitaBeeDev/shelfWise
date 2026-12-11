"use client";

import { createContext } from "react";

import { type Locale } from "../config/config.types";

export const LocaleContext = createContext<Locale | null>(null);
