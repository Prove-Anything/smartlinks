// src/api/qr.ts
// QR / Short code lookup API
import { checkArgs } from "../args.js";
import { request } from "../http.js";
/**
 * QR namespace for public short code lookups.
 */
export var qr;
(function (qr) {
    /**
     * Resolve a short code to related resource identifiers.
     *
     * @param shortId - The short code identifier namespace
     * @param code - The actual code to look up
     * @returns Mapping with optional `collectionId`, `productId`, `proofId` and the `code`
     */
    async function resolveShortCode(params) {
        checkArgs("qr.resolveShortCode({ shortId, code })", arguments, false);
        const { shortId, code } = params;
        const path = `/public/qr/lookupShortCode/${encodeURIComponent(shortId)}/${encodeURIComponent(code)}`;
        return request(path);
    }
    qr.resolveShortCode = resolveShortCode;
})(qr || (qr = {}));
