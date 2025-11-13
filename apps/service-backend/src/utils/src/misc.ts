export function yesno(
  value: string | null | undefined,
  default_ = false
): boolean {
  // Convert value to a string and trim whitespace
  value = String(value).trim();

  if (default_ !== undefined && typeof default_ !== "boolean") {
    return default_;
  }

  // Check for true values
  if (/^(?:y|yes|true|1|on)$/i.test(value)) {
    return true;
  }

  // Check for false values
  if (/^(?:n|no|false|0|off)$/i.test(value)) {
    return false;
  }

  // Return the default value for unrecognized input
  return default_;
}
