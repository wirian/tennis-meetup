export function getRequiredConfig(
  values: Readonly<Record<string, string | undefined>>,
  key: string,
): string {
  const value = values[key]?.trim();

  if (!value) {
    throw new Error(`Missing required configuration: ${key}`);
  }

  return value;
}
