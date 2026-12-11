/** Messages with a number or name in them, matched and rebuilt in German. */
export const MESSAGE_PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [/^Use at least (\d+) characters\.$/, (n) => `Verwende mindestens ${n} Zeichen.`],
  [/^Use at most (\d+) characters\.$/, (n) => `Verwende höchstens ${n} Zeichen.`],
  [/^Choose at least (\d+)\.$/, (n) => `Wähle mindestens ${n}.`],
  [/^Must be at least (.+)\.$/, (n) => `Muss mindestens ${n} sein.`],
  [/^Must be at most (.+)\.$/, (n) => `Darf höchstens ${n} sein.`],
  [
    /^Keep the message under (\d+) characters$/,
    (n) => `Die Nachricht darf höchstens ${n} Zeichen haben`,
  ],
  [
    /^Postal code needs (\d+) digits for (Germany|Austria|Switzerland)$/,
    (n, country) =>
      `Die Postleitzahl braucht ${n} Ziffern für ${{ Germany: "Deutschland", Austria: "Österreich", Switzerland: "die Schweiz" }[country]}`,
  ],
  [/^Request failed with status (\d+)$/, (n) => `Anfrage fehlgeschlagen (Status ${n})`],
];
