export const keepCase = (source: string, text: string) =>
  source.charAt(0) === source.charAt(0).toUpperCase()
    ? text.charAt(0).toUpperCase() + text.slice(1)
    : text.charAt(0).toLowerCase() + text.slice(1);
