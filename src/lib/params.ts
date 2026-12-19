export type SearchParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined, fallback = ""): string {
  if (Array.isArray(value)) return value[0] ?? fallback;
  return value ?? fallback;
}

export function pageParam(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstParam(value, "1"), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function buildQuery(base: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(base)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
