"use client";

import { createContext } from "react";

import { CatalogNavigation } from "./CatalogNavigation.types";

export const Context = createContext<CatalogNavigation | null>(null);
