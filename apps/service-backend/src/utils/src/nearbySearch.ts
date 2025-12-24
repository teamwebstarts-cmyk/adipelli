
export async function withRadiusExpansion<T>(
  fn: (radius: number) => Promise<T[]>,
  startRadius = 5000,
  attempts = 3,
  multiplier = 1.5
): Promise<{ results: T[]; radiusUsed: number }> {
  let radius = startRadius;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fn(radius);
      if (Array.isArray(res) && res.length > 0) {
        return { results: res, radiusUsed: radius };
      }
    } catch (err) {
      // swallow and expand
    }
    radius = Math.round(radius * multiplier);
  }
  return { results: [], radiusUsed: radius };
}
