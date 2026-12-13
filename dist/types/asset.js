/** A reference to store in a record: `{ $asset: id }`. Pass an asset, or its id. */
export function assetRef(asset) {
    const id = typeof asset === 'string' ? asset : ('$asset' in asset ? asset.$asset : asset.id);
    if (!id)
        throw new Error('assetRef: an asset id is needed');
    return { $asset: String(id) };
}
/** Is this value a `{ $asset }` reference (filled in or not)? */
export function isRecordAssetRef(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value) && typeof value.$asset === 'string';
}
/**
 * Has a filled-in reference's link run out (or will it within `marginMs`, default a minute)? `false` for a public
 * asset, which has no `expiresAt`, and for a reference with no link.
 */
export function assetLinkExpired(ref, marginMs = 60000, now = Date.now()) {
    if (!ref || !ref.expiresAt)
        return false;
    const at = Date.parse(ref.expiresAt);
    return Number.isFinite(at) && at - marginMs <= now;
}
