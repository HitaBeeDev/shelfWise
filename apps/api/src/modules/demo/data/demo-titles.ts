/** Found in the catalog by title; a title that isn't there is replaced by a popular novel. */
export const DEMO_TITLES = {
  wantToRead: ["The Secret History", "Circe", "The Shadow of the Wind", "Where the Crawdads Sing"],
  modernClassics: ["The Bell Jar", "A Clockwork Orange", "Lord of the flies", "The Metamorphosis"],
  nextReads: ["Piranesi", "Trust", "Martyr!", "The Vanishing Half"],
  shelfToRead: [
    "The Name of the Wind",
    "Intermezzo",
    "The Book Thief",
    "Babel : Or the Necessity of Violence",
    "How High We Go in the Dark",
    "A Wizard of Earthsea",
  ],
  reading: ["Project Hail Mary", "The Road", "Yellowface"],
  read: [
    "The Midnight Library",
    "Normal People",
    "James",
    "Remarkably Bright Creatures",
    "The Song Of Achilles",
    "The Thursday Murder Club",
  ],
  cart: ["The Wedding People", "Mexican Gothic"],
  viewed: ["Dracula", "Emma", "Six of Crows", "The Martian", "The Snow Child", "Almond"],
} as const;
