// src/api/nfc.ts
import { post, request } from "../http.js";
export var nfc;
(function (nfc) {
    /**
     * Claim an NFC tag (public).
     * POST /public/nfc/claimTag
     */
    async function claimTag(data) {
        return post("/public/nfc/claimTag", data);
    }
    nfc.claimTag = claimTag;
    /**
     * Validate an NFC tag payload (public).
     * POST /public/nfc/validate
     */
    async function validate(data) {
        return post("/public/nfc/validate", data);
    }
    nfc.validate = validate;
    /**
     * Lookup a tag by its ID (public): every code that tag is known as, a page at a time.
     * GET /public/nfc/findByTag/:tagId
     *
     * @param tagId - The tag's ID
     *
     * @example
     * ```typescript
     * const { items } = await nfc.resolveTag('04A1B2C3D4E5F6')
     * ```
     */
    async function resolveTag(tagId) {
        return request(`/public/nfc/findByTag/${encodeURIComponent(tagId)}`);
    }
    nfc.resolveTag = resolveTag;
})(nfc || (nfc = {}));
