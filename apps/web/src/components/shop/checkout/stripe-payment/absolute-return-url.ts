export const absoluteReturnUrl = (returnUrl: string, origin: string) =>
  new URL(returnUrl, origin).href;
