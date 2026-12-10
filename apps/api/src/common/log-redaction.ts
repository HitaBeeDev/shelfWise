const SENSITIVE_KEYS = [
  "email",
  "name",
  "fullName",
  "password",
  "passwordHash",
  "currentPassword",
  "newPassword",
  "token",
  "accessToken",
  "refreshToken",
  "idToken",
  "authorization",
  "cookie",
  "set-cookie",
  "shippingAddress",
  "billingAddress",
  "deliveryPoint",
  "deliveryNote",
  "postNumber",
  "address",
  "phone",
  "ip",
];

/** Top level and up to two levels down. */
export const REDACT_PATHS = SENSITIVE_KEYS.flatMap((key) => {
  const k = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `["${key}"]`;
  const dot = k.startsWith("[") ? "" : ".";
  return [k, `*${dot}${k}`, `*.*${dot}${k}`];
});
