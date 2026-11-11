/**
 * Plain, short commit messages: "add book detail endpoint".
 * No conventional-commit prefix, so no colons, brackets or quotes.
 */
/** @type {import("@commitlint/types").UserConfig} */
export default {
  plugins: [
    {
      rules: {
        "no-punctuation": ({ header }) => [
          !/[():'"`]/.test(header ?? ""),
          "no ( ) : ' \" or ` in commit messages",
        ],
      },
    },
  ],
  rules: {
    "no-punctuation": [2, "always"],
    "header-max-length": [2, "always", 72],
    "header-full-stop": [2, "never", "."],
  },
};
