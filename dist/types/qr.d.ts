import type { ScanAccess } from "./publicAccess.js";
/**
 * Response for public short code lookup.
 * Resolves the short code to related resource identifiers.
 */
export interface QrShortCodeLookupResult {
    /** The collection ID, if applicable */
    collectionId?: string;
    /** The product ID, if applicable */
    productId?: string;
    /** The proof ID, if applicable */
    proofId?: string;
    /** The resolved code string */
    code: string;
    /** Only when the business has closed its items: sign the visitor in before loading the page. */
    access?: ScanAccess;
}
