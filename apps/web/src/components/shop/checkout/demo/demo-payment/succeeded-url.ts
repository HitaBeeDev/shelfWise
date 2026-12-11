export const succeededUrl = (returnUrl: string) =>
  `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}redirect_status=succeeded`;
