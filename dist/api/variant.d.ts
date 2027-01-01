import { AdminVariant, Variant, VariantInput, VariantUpdateInput } from "../types/variant.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Variants of a product: a size or colour, with its own data and serial codes. */
export declare namespace variants {
    /**
     * Get a single variant by ID for a collection and product (public endpoint).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @returns Promise resolving to a Variant object
     * @throws ErrorResponse if the request fails
     */
    function get(variantId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<Variant>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Get a single variant by ID for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @returns Promise resolving to a AdminVariant object
         * @throws ErrorResponse if the request fails
         */
        function get(variantId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<AdminVariant>;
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
        function list(params: {
            collectionId: string;
            productId: string;
        } & ListOptions): Promise<ListResult<AdminVariant>>;
        /**
         * Create a new variant for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param data - Variant creation data
         * @returns Promise resolving to a AdminVariant object
         * @throws ErrorResponse if the request fails
         */
        function create(params: {
            collectionId: string;
            productId: string;
        } & VariantInput): Promise<AdminVariant>;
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
        function update(variantId: string, params: {
            collectionId: string;
            productId: string;
        } & VariantUpdateInput): Promise<AdminVariant>;
        /**
         * Delete a variant for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param variantId - Identifier of the variant
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         */
        function remove(variantId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<Deleted>;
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
        function listSerials(params: {
            collectionId: string;
            productId: string;
            variantId: string;
            startIndex?: number;
            count?: number;
        }): Promise<string[]>;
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
        function getBySerial(codeId: string, params: {
            collectionId: string;
            productId: string;
            variantId: string;
        }): Promise<number | null>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `variants.adminIf(isAdmin).get(…)`. Always admin is `variants.admin.get(…)`; always public is
     * `variants.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof variants;
    function adminIf(isAdmin: boolean): typeof admin | typeof variants;
}
