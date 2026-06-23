/** Normalize Express req.params values (string | string[] | undefined) to string. */
export function routeParamId(raw: string | string[] | undefined): string {
  return (Array.isArray(raw) ? raw[0] : raw) ?? "";
}
