function normalizeBase(value: string | undefined): string {
  if (!value || value === "/") return "/";
  return `/${value.replace(/^\/+|\/+$/g, "")}/`;
}

const rawOrigin =
  process.env.SITE_ORIGIN ??
  process.env.BASE_URL ??
  "http://localhost:4321";

/** The origin of the environment under test, e.g. https://hesamkasaeian.ir */
export const siteOrigin = new URL(rawOrigin).origin;

/** The base path of the environment under test, e.g. / or /new/ */
export const siteBase = normalizeBase(process.env.SITE_BASE);

export const isStaging = siteBase !== "/";

/** Build an absolute URL inside the base path under test. */
export function url(path = "/"): string {
  return `${siteOrigin}${siteBase}${path.replace(/^\/+/, "")}`;
}

/** The canonical production URL, independent of the staging base path. */
export const productionOrigin = "https://hesamkasaeian.ir";
export const canonicalUrl = `${productionOrigin}/`;

/**
 * Absolute URL on the production origin for the current base path. Social
 * images always point at the real domain, even while testing locally.
 */
export function productionAssetUrl(path: string): string {
  return `${productionOrigin}${siteBase}${path.replace(/^\/+/, "")}`;
}

/** Public asset URL inside the environment under test. */
export const assetUrl = url;
