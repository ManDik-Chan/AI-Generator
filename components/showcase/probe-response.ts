export function readJsonStrings(status: number, contentType: string | null, body: unknown, paths: readonly (readonly string[])[]): string[] | null {
  if (status !== 200 || !contentType?.includes("application/json")) return null;
  const fields = paths.map((parts) => parts.reduce<unknown>((value, key) =>
    value && typeof value === "object" && Object.hasOwn(value, key)
      ? (value as Record<string, unknown>)[key]
      : undefined, body));
  return fields.every((value): value is string => typeof value === "string") ? fields : null;
}
