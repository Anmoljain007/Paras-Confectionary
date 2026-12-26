export function durationMilliseconds(value) {
  const match = String(value).match(/^([1-9]\d*)(s|m|h|d)$/);
  if (!match) throw new TypeError("Token lifetime must use an integer with s, m, h, or d.");
  const unit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return Number(match[1]) * unit;
}
