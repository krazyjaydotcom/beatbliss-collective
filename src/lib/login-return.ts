/** Keep post-login navigation inside this app, including nested catalog search. */
export function safeLoginReturn(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return undefined;
  if (value.includes("\\") || [...value].some((character) => character.charCodeAt(0) <= 32))
    return undefined;
  try {
    const decoded = decodeURIComponent(value);
    if (
      decoded.startsWith("//") ||
      decoded.includes("\\") ||
      [...decoded].some((character) => character.charCodeAt(0) < 32)
    )
      return undefined;
    const parsed = new URL(value, "https://mybeatcatalog.com");
    return parsed.origin === "https://mybeatcatalog.com" ? value : undefined;
  } catch {
    return undefined;
  }
}
