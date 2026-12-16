import { ClaimSetRangeScope, ClaimSetRange, CreateClaimSetRangeRequest, UpdateClaimSetRangeRequest, ClaimSetRangeTag, ClaimSetRangeNextTag, ImportClaimSetRangeUidsRequest, ImportClaimSetRangeUidsResponse, AssignClaimSetRangeRequest, AddClaimSetRangeMemberRequest, AddClaimSetRangeMemberResponse, CloseClaimSetRangeResponse, AssignClaimSetRangeResponse, ClaimSetRangeFile, UpdateClaimDataRequest, AssignClaimsRequest, CreateClaimSetTagRequest, CreateClaimSetTagResponse, CreateClaimSetRequest, UpdateClaimSetRequest, ClaimSet, ClaimSetReport, ClaimSetTagSummary, AssignClaimsResponse, UpdateClaimDataResponse, ImportClaimSetTagsRequest, ImportClaimSetTagsResponse } from "../types/index.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Sets of tag codes (QR and NFC): the sets, the tags in them, and the ranges of tags handed to products or to
 * other collections.
 */
export declare namespace claimSets {
    /**
     * Ranges of a claim set's tags: reserve a range, follow it through its stages, and say which product or
     * collection its tags belong to.
     */
    namespace ranges {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * The ranges in a set, lowest index first, a page at a time (50 unless you give a `limit`). Returns
             * `{ items, nextCursor }`: the ranges are in `items`; pass `nextCursor` back as `cursor` for the next
             * page (`null` means that was the last one).
             *
             * @example
             * ```typescript
             * let page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50 })
             * while (page.nextCursor) {
             *   page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50, cursor: page.nextCursor })
             * }
             * ```
             */
            function list(params: ClaimSetRangeScope & ListOptions): Promise<ListResult<ClaimSetRange>>;
            /** Reserve the set's next indexes and mint a code (and, for NTAG 424, a key) for each. */
            function create(params: ClaimSetRangeScope & CreateClaimSetRangeRequest): Promise<ClaimSetRange>;
            /** One range, with its counts refreshed. */
            function get(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRange>;
            /** Name, notes, order details, or a stage move (sent to the printer, received). */
            function update(rangeId: string, params: ClaimSetRangeScope & UpdateClaimSetRangeRequest): Promise<ClaimSetRange>;
            /** Finish minting a range that was interrupted. */
            function resume(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRange>;
            /** Close an open range: it becomes a range with the quantity it reached (removed if nothing was minted). */
            function close(rangeId: string, params: ClaimSetRangeScope): Promise<CloseClaimSetRangeResponse>;
            /**
             * Put an existing tag of the set into a group (by code or chip UID), assigning it if a collection is given.
             * `toCollectionId` is the collection the tag is assigned to; `collectionId` (or `partnerId`) says whose set it is.
             */
            function addMember(params: ClaimSetRangeScope & {
                groupId: string;
                toCollectionId?: string;
            } & Omit<AddClaimSetRangeMemberRequest, 'collectionId'>): Promise<AddClaimSetRangeMemberResponse>;
            /** Take a tag out of a group. Its assignment is left as it is. */
            function removeMember(code: string, params: ClaimSetRangeScope & {
                groupId: string;
            }): Promise<{
                range: ClaimSetRange;
            }>;
            /**
             * The range's tags in index order, a page at a time (200 unless you give a `limit`, at most 1000).
             * Returns `{ items, nextCursor }`: pass `nextCursor` back as `cursor` for the next page; `null` means
             * that was the last one. `keys: true` includes each tag's key (owners and admins only).
             *
             * @example
             * ```typescript
             * let page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500 })
             * while (page.nextCursor) {
             *   page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500, cursor: page.nextCursor })
             * }
             * ```
             */
            function tags(params: ClaimSetRangeScope & {
                rangeId: string;
                keys?: boolean;
            } & ListOptions): Promise<ListResult<ClaimSetRangeTag>>;
            /** The next tag to program on a phone (lowest index without a chip), with its URL and key. */
            function next(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRangeNextTag>;
            /** Record the chip a phone just programmed with this code. */
            function recordTag(code: string, params: ClaimSetRangeScope & {
                rangeId: string;
                uid: string;
                data?: Record<string, unknown>; /** A plain (NTAG 21x) tag's write password, kept with the tag */
                password?: string;
            }): Promise<{
                tag: ClaimSetRangeTag;
                range: ClaimSetRange;
            }>;
            /**
             * The printer file (CSV text in `csv`). Carries the tags' keys: don't keep it around. A computed set's
             * run downloads in parts: `from` / `to` are indexes inside the range, up to 200,000 tags a file.
             */
            function exportFile(rangeId: string, params: ClaimSetRangeScope & {
                from?: number;
                to?: number;
            }): Promise<ClaimSetRangeFile>;
            /** The manufacturer's instruction sheet: PDF (base64) or Markdown. */
            function instructions(rangeId: string, params: ClaimSetRangeScope & {
                format?: 'pdf' | 'md';
            }): Promise<ClaimSetRangeFile>;
            /** The manufacturer's file back: check it (commit false), then write the chip UIDs (commit true). */
            function importUids(rangeId: string, params: ClaimSetRangeScope & ImportClaimSetRangeUidsRequest): Promise<ImportClaimSetRangeUidsResponse>;
            /**
             * Point the range (or from–to within it) at a collection / product / batch, or clear it. `toCollectionId` is
             * the collection the tags go to; `collectionId` (or `partnerId`) says whose set it is.
             */
            function assign(rangeId: string, params: ClaimSetRangeScope & {
                toCollectionId?: string;
            } & Omit<AssignClaimSetRangeRequest, 'collectionId'>): Promise<AssignClaimSetRangeResponse>;
        }
    }
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Get all claim sets, a page at a time. Returns `{ items, nextCursor }`: the claim sets are in `items`;
         * pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one).
         * When collectionId is provided, returns claim sets for that collection.
         * When omitted, returns all claim sets owned by the authenticated user.
         * @param collectionId – Optional collection identifier
         * @param options – `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50 })
         * while (page.nextCursor) page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         *
         * // Your own claim sets (no collection)
         * const { items } = await claimSets.admin.list({ limit: 50 })
         * ```
         */
        function list(params?: {
            collectionId?: string;
        } & ListOptions): Promise<ListResult<any>>;
        /**
         * Get a specific claim set by ID. A removed set is still returned, with `deleted: true`.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        function get(claimSetId: string, params?: {
            collectionId?: string;
        }): Promise<ClaimSet>;
        /**
         * Create a new claim set.
         * When collectionId is provided, creates it scoped to that collection.
         * When omitted, creates a global user-owned claim set.
         * @param params – Claim set creation parameters
         * @param collectionId – Optional collection identifier
         */
        function create(named: {
            collectionId?: string;
        } & CreateClaimSetRequest): Promise<ClaimSet>;
        /**
         * Update a claim set. Send `written` back unchanged when you are not adding codes: the server works
         * the new count out from the one you send.
         * @param claimSetId – The claim set identifier
         * @param params – Fields to update
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        function update(claimSetId: string, named?: {
            collectionId?: string;
        } & UpdateClaimSetRequest): Promise<ClaimSet>;
        /**
         * Delete (soft-delete) a claim set.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        function remove(claimSetId: string, params?: {
            collectionId?: string;
        }): Promise<Deleted>;
        /**
         * A claim set's tags: the tags are in `items`, with the claim set's own fields beside them. 50 a page
         * unless you say (at most 1000); follow `nextCursor`, or use `all()`, for the rest.
         * Without a collectionId (your own claim set) each item is the tag's record; with one, each item is
         * `{ code }`, with the tag's `key` too for a secure set.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         * @param options – `limit` and `cursor`
         */
        function listTags(params: {
            claimSetId: string;
            collectionId?: string;
        } & ListOptions): Promise<ListResult<any> & Record<string, any>>;
        /**
         * Get assigned tags for a claim set — tags soft-assigned to a collection or product. Returns
         * `{ items, nextCursor }` with the claim set's own fields (`id`, `name`, …) beside them: the tags are
         * in `items`, a page at a time. Pass `nextCursor` back as `cursor` for the next page (`null` means that
         * was the last one).
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         * @param options – `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50 })
         * console.log(`Assigned tags of ${page.name}:`, page.items)
         * while (page.nextCursor) {
         *   page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        function listAssignedTags(params: {
            claimSetId: string;
            collectionId?: string;
        } & ListOptions): Promise<ListResult<any> & Record<string, any>>;
        /**
         * Create a single tag inside a claim set.
         * @param claimSetId – The claim set identifier
         * @param data – Tag creation parameters
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        function createTag(params: {
            claimSetId: string;
            collectionId?: string;
        } & CreateClaimSetTagRequest): Promise<CreateClaimSetTagResponse>;
        /**
         * Bulk import tags into a claim set.
         * @param claimSetId – The claim set identifier
         * @param data – Import parameters: tags array and optional mode ("upsert" | "replace")
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        function importTags(claimSetId: string, params: {
            collectionId?: string;
        } & ImportClaimSetTagsRequest): Promise<ImportClaimSetTagsResponse>;
        /**
         * How many times each code of a claim set has been tapped (collection-scoped): code id to its count.
         * Codes never tapped are left out.
         * @param collectionId – The collection identifier
         * @param claimSetId – The claim set identifier
         */
        function getReport(claimSetId: string, params: {
            collectionId: string;
        }): Promise<ClaimSetReport>;
        /**
         * The claim sets a collection uses, and for each how many of its codes are assigned here and to what.
         * @param collectionId – The collection identifier
         */
        function getTagSummary(params: {
            collectionId: string;
        }): Promise<ClaimSetTagSummary>;
        /**
         * The tag summary (as `getTagSummary`), with the codes assigned to one product added as `tags` on each
         * set that has some. For a secure set those codes include each tag's key.
         * @param collectionId – The collection identifier
         * @param data – The product to look for
         */
        function getTagSummaryForProduct(params: {
            collectionId: string;
        } & {
            productId: string;
        }): Promise<ClaimSetTagSummary>;
        /**
         * Assign a claim set's codes to a product (or clear them, with `clearClaim`): one code (`codeId`) or a
         * run of them (`start` to `end`). Answers the codes as they are afterwards; for one code, a single
         * item, which is null when there is no such code.
         * @param collectionId – The collection identifier
         * @param data – Claims assignment data
         */
        function assignClaims(params: {
            collectionId: string;
        } & AssignClaimsRequest): Promise<AssignClaimsResponse>;
        /**
         * Save values on codes (collection-scoped). Answers one item per code asked for, in the same order;
         * null where there is no such code.
         * @param collectionId – The collection identifier
         * @param data – Claim data to update
         */
        function updateClaimData(params: {
            collectionId: string;
        } & UpdateClaimDataRequest): Promise<UpdateClaimDataResponse>;
    }
}
