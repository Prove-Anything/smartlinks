// A library picture at a width that suits the screen, so a phone does not download the full-size file.
//
// The API gives any picture in a business's Media library at 320, 640, 1280 or 1920 pixels wide, as WebP,
// by the picture's own address:
//
//   GET {apiBase}/public/collection/{collectionId}/asset/sized?src={address}&w={width}
//
// It answers a redirect to a copy on the CDN, so the address goes straight into `srcset`. Anyone may call it.
//
// Only library pictures have sizes: an address `https://…/sites/{collectionId}/…`. The business is read from
// the address itself. For anything else (a picture from somewhere else, a data or blob address, a relative
// one), and for a GIF or an SVG, where nothing is gained, these answer nothing and the picture is drawn as
// it always was.
//
// No imports and no network, so they run the same on a server and in a browser. `assets.sizedUrl` and
// `assets.srcSet` are these, with the API base taken from the SDK's own set-up.
/** The widths the API makes, in pixels. */
export const SIZED_WIDTHS = Object.freeze([320, 640, 1280, 1920]);
/** The API root used when none is given and the SDK has none. */
export const STANDARD_API_BASE = 'https://smartlinks.app/api/v1';
/**
 * The business a library picture belongs to, read from its address. `null` when the address is not a library
 * picture, or is one that gains nothing from a smaller copy (a GIF or an SVG).
 */
export function libraryPictureOwner(address) {
    if (typeof address !== 'string')
        return null;
    const given = address.trim();
    if (!/^https:\/\//i.test(given))
        return null;
    let path;
    try {
        path = new URL(given).pathname;
    }
    catch (_a) {
        return null;
    }
    if (/\.(gif|svg)$/i.test(path))
        return null;
    const found = /\/sites\/([^/]+)\/[^/]/.exec(path);
    if (!found)
        return null;
    try {
        return decodeURIComponent(found[1]) || null;
    }
    catch (_b) {
        return null;
    }
}
/**
 * The width the API answers for an asked one: the next one it makes, going up, and the largest for anything
 * bigger. `null` when what was asked is not a width.
 */
export function sizedWidth(asked) {
    var _a;
    if (typeof asked !== 'number' && typeof asked !== 'string')
        return null;
    if (typeof asked === 'string' && !asked.trim())
        return null;
    const n = Math.round(Number(asked));
    if (!Number.isFinite(n) || n < 1)
        return null;
    return (_a = SIZED_WIDTHS.find((w) => w >= n)) !== null && _a !== void 0 ? _a : SIZED_WIDTHS[SIZED_WIDTHS.length - 1];
}
const rootOf = (apiBase) => (typeof apiBase === 'string' && apiBase.trim() ? apiBase.trim() : STANDARD_API_BASE).replace(/\/+$/, '');
/**
 * The address of a library picture at one width, or `undefined` when the address is not a library picture
 * (then use the address as it is). `width` is rounded up to the next width the API makes.
 */
export function sizedUrl(address, width, apiBase) {
    const owner = libraryPictureOwner(address);
    const w = sizedWidth(width);
    if (!owner || !w)
        return undefined;
    const src = encodeURIComponent(address.trim());
    return `${rootOf(apiBase)}/public/collection/${encodeURIComponent(owner)}/asset/sized?src=${src}&w=${w}`;
}
/**
 * A `srcset` for a library picture: the picture at every width the API makes. `undefined` when the address
 * is not a library picture: then give the image no `srcset`.
 */
export function srcSet(address, apiBase) {
    if (!libraryPictureOwner(address))
        return undefined;
    return SIZED_WIDTHS.map((w) => `${sizedUrl(address, w, apiBase)} ${w}w`).join(', ');
}
