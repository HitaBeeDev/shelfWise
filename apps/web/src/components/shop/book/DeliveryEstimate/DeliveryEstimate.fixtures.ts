// Berlin is UTC+1 in winter, UTC+2 in summer.
export const berlin = (local: string, offset = "+01:00") => new Date(`${local}${offset}`);
