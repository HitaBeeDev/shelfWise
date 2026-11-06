import { plainErrorMessages } from "@shelfwise/shared";
import { z } from "zod";

/**
 * The shared plain-English messages for every schema in the browser (the API installs the
 * same ones, so form and server errors read alike). Imported once by `lib/forms.ts`.
 */
z.config({ customError: plainErrorMessages });
