import { z } from "zod";

/**
 * The result is checked against `bookInputSchema` itself, so the browser can never accept
 * a book the API would reject. No sale-price field, by law (Buchpreisbindung).
 */

export const required = (message = "This field is required.") => z.string().trim().min(1, message);
