export function normalizeIndianPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const number = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(number)) return null;
  return `+91${number}`;
}
