/** "95", "95 min", "1h 35m", "1:35" or a number of minutes, as "1h 35m". What can't be read is shown as it came. */
export function formatRuntimeText(value) {
  const text = String(value == null ? "" : value).trim();
  if (!text) return "";
  const parts = /^(?:(\d+)\s*(?:h|hr|hour|hours|:)\s*)?(?:(\d+)\s*(?:m|min|mins|minutes)?\.?)?$/i.exec(text);
  if (!parts || (!parts[1] && !parts[2])) return text;
  const minutes = Number(parts[1] || 0) * 60 + Number(parts[2] || 0);
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  return [hours ? `${hours}h` : "", minutes % 60 ? `${minutes % 60}m` : ""].filter(Boolean).join(" ");
}
