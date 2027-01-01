/** The widths the API makes, in pixels. */
export declare const SIZED_WIDTHS: readonly number[];
/** The API root used when none is given and the SDK has none. */
export declare const STANDARD_API_BASE = "https://smartlinks.app/api/v1";
/**
 * The business a library picture belongs to, read from its address. `null` when the address is not a library
 * picture, or is one that gains nothing from a smaller copy (a GIF or an SVG).
 */
export declare function libraryPictureOwner(address: unknown): string | null;
/**
 * The width the API answers for an asked one: the next one it makes, going up, and the largest for anything
 * bigger. `null` when what was asked is not a width.
 */
export declare function sizedWidth(asked: unknown): number | null;
/**
 * The address of a library picture at one width, or `undefined` when the address is not a library picture
 * (then use the address as it is). `width` is rounded up to the next width the API makes.
 */
export declare function sizedUrl(address: unknown, width: number, apiBase?: string | null): string | undefined;
/**
 * A `srcset` for a library picture: the picture at every width the API makes. `undefined` when the address
 * is not a library picture: then give the image no `srcset`.
 */
export declare function srcSet(address: unknown, apiBase?: string | null): string | undefined;
