var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
// src/api/variant.ts
import { checkArgs } from "../args.js";
import { pickAdmin } from "../adminIf.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
/** Variants of a product: a size or colour, with its own data and serial codes. */
export var variants;
(function (variants) {
    // Public read-only operation
    /**
     * Get a single variant by ID for a collection and product (public endpoint).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @returns Promise resolving to a Variant object
     * @throws ErrorResponse if the request fails
     */
    async function get(variantId, params) {
        checkArgs("variants.get(variantId, { collectionId, productId })", arguments, true);
        const { collectionId, productId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}`;
        return request(path);
    }
    variants.get = get;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Admin CRUD operations
        /**
         * Get a single variant by ID for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @returns Promise resolving to a AdminVariant object
         * @throws ErrorResponse if the request fails
         */
        async function get(variantId, params) {
            checkArgs("variants.admin.get(variantId, { collectionId, productId })", arguments, true);
            const { collectionId, productId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}`;
            return request(path);
        }
        admin.get = get;
        /**
         * List the variants for a collection and product (admin only), 50 at a time unless you give a
         * `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that
         * was the last one.
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param options - Paging: `limit` and `cursor`
         * @returns Promise resolving to `{ items: AdminVariant[], nextCursor, count }`
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * let page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100 })
         * page.items.map((v) => v.name)
         * while (page.nextCursor) page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("variants.admin.list({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.list = list;
        /**
         * Create a new variant for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param data - Variant creation data
         * @returns Promise resolving to a AdminVariant object
         * @throws ErrorResponse if the request fails
         */
        async function create(params) {
            checkArgs("variants.admin.create({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, data = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Update a variant for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @param data - Variant update data
         * @returns Promise resolving to a AdminVariant object
         * @throws ErrorResponse if the request fails
         *
         * **Merges:** `admin` is merged into the stored one, key by key (one level), and so is any key the variant has no field of its own for. Every other field you send replaces what was there.
         */
        async function update(variantId, params) {
            checkArgs("variants.admin.update(variantId, { collectionId, productId, … })", arguments, true);
            const { collectionId, productId } = params, data = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}`;
            return put(path, data);
        }
        admin.update = update;
        /**
         * Delete a variant for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         */
        async function remove(variantId, params) {
            checkArgs("variants.admin.remove(variantId, { collectionId, productId })", arguments, true);
            const { collectionId, productId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}`;
            return del(path);
        }
        admin.remove = remove;
        /**
         * Get serial numbers for a variant (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @param startIndex - Not used: the codes always carry on from the variant's own counter
         * @param count - Number of serial codes to hand out (default: 10)
         * @returns Promise resolving to the new codes, in order. Every call gives codes never given before.
         * @throws ErrorResponse if the request fails
         */
        async function listSerials(params) {
            checkArgs("variants.admin.listSerials({ collectionId, productId, variantId, startIndex, count })", arguments, false);
            const { collectionId, productId, variantId, startIndex = 0, count = 10 } = params;
            const queryParams = new URLSearchParams({
                startIndex: startIndex.toString(),
                count: count.toString()
            });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}/getSN?${queryParams}`;
            return request(path);
        }
        admin.listSerials = listSerials;
        /**
         * Look up a serial number by code for a variant (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @param codeId - The serial number code to look up
         * @returns Promise resolving to the code's place in the series (1 = the first code handed out), or
         *   null when it is not one of this variant's codes
         * @throws ErrorResponse if the request fails
         */
        async function getBySerial(codeId, params) {
            checkArgs("variants.admin.getBySerial(codeId, { collectionId, productId, variantId })", arguments, true);
            const { collectionId, productId, variantId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}/lookupSN/${encodeURIComponent(codeId)}`;
            return request(path);
        }
        admin.getBySerial = getBySerial;
    })(admin = variants.admin || (variants.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('variants', isAdmin, admin, variants);
    }
    variants.adminIf = adminIf;
})(variants || (variants = {}));
