export const text = (f: FormData, name: string) => {
  const value = f.get(name);
  return typeof value === "string" ? value.trim() : "";
};
