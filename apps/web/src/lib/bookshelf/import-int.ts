export const importInt = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : null);
