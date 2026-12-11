import { EDITION_CSS } from "./edition-motion.css";

export function EditionMotion() {
  return (
    <style href="reader-edition" precedence="default">
      {EDITION_CSS}
    </style>
  );
}
