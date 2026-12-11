import { area } from "../../define";

export const shelfAccountBookshelfBetween = area({
  "challenge.noGoal": [
    "No goal for {year} yet. Pick a number that feels right.",
    "Noch kein Ziel für {year}. Wähl eine Zahl, die sich gut anfühlt.",
  ],
  "challenge.readSoFar.one": ["1 book finished in {year}", "1 Buch in {year} beendet"],
  "challenge.readSoFar.other": [
    "{count} books finished in {year}",
    "{count} Bücher in {year} beendet",
  ],
  "challenge.edit": ["Edit goal", "Ziel ändern"],
  "challenge.set": ["Set your reading goal", "Leseziel festlegen"],
  "challenge.goalLabel": ["Books to read in {year}", "Bücher, die du {year} lesen willst"],
  "challenge.save": ["Save goal", "Ziel speichern"],
  "challenge.saving": ["Saving…", "Wird gespeichert…"],
  "challenge.saved": ["Goal saved", "Ziel gespeichert"],
  "challenge.removed": ["Goal removed", "Ziel entfernt"],
  "challenge.remove": ["Remove goal", "Ziel entfernen"],
  "challenge.invalid": ["Use a whole number from 1 to {max}.", "Eine ganze Zahl von 1 bis {max}."],
});
