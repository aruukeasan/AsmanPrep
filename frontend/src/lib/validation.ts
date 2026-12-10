/** Kyrgyz phone (+996 XXX XXX XXX, spaces/dashes allowed) or a Telegram @username. */
export function isValidContact(value: string): boolean {
  const v = value.trim();
  const digits = v.replace(/[\s()-]/g, '');
  const phone = /^(\+?996|0)\d{9}$/.test(digits);
  const telegram = /^@[a-zA-Z0-9_]{4,32}$/.test(v);
  return phone || telegram;
}
