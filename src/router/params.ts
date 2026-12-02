/**
 * A route param as a single string. Params are typed `string | string[]` because
 * repeatable ones (like the not-found catch-all) are arrays; ours never repeat.
 */
export function routeParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value || undefined
}
