/** Trims leading/trailing space and collapses internal runs of whitespace. */
export function normalizePersonName(name: string | undefined | null): string | undefined {
  if (name == null || typeof name !== "string") return undefined;
  const normalized = name.trim().replace(/\s+/g, " ");
  return normalized || undefined;
}
