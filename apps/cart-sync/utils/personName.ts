/** Trims leading/trailing space and collapses internal runs of whitespace. */
export function normalizeNamePart(part: string): string {
  return part.trim().replace(/\s+/g, " ");
}

/** Full name from first + last with exactly one space between non-empty parts. */
export function buildFullName(firstName: string, lastName: string): string {
  const first = normalizeNamePart(firstName);
  const last = normalizeNamePart(lastName);
  return [first, last].filter(Boolean).join(" ");
}

/** Normalizes a stored display name (e.g. profile header). */
export function normalizeDisplayName(name: string): string {
  return normalizeNamePart(name);
}
