import { ProofResponse, ProofCreateRequest, ProofUpdateRequest, ProofValuesUpdateRequest, ProofClaimRequest, ProofGrant, CreateGrantOptions, RedeemGrantOptions, RedeemGrantResult, ProofTransfer, TransferProofOptions, TransferProofResult, AcceptTransferOptions, CancelTransferOptions, ProofFindQuery } from "../types/proof.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { Deleted } from "../types/common.js";
export declare namespace proof {
    /**
     * The standard query on proofs (admin only): filter, sort, page, count and total a collection's proofs
     * in one call, and follow a proof to its `product` and its `owner` (the owner's contact).
     * POST /admin/collection/:collectionId/proof/query
     *
     * Fields: id, productId, userId (the owner's login id), batchId, variantId, lotId, status, claimable,
     * createdAt, updatedAt. A proof's own values are not returned by this call.
     *
     * ```typescript
     * // How many people own each product
     * await proof.query(collectionId, {
     *   where: { userId: { isNull: false } },
     *   groupBy: ['productId'],
     *   aggregates: { owners: { countDistinct: 'userId' } },
     * })
     * // The most recent owner of a product, with their name
     * await proof.query(collectionId, {
     *   where: { productId: 'toaster', userId: { isNull: false } },
     *   orderBy: [{ createdAt: 'desc' }], limit: 1,
     *   expand: { owner: ['firstName', 'lastName', 'email'] },
     * })
     * ```
     */
    function query(collectionId: string, body?: StandardQuery): Promise<QueryResult>;
    /**
     * What a proofs query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/proof/query
     */
    function queryFields(collectionId: string): Promise<QueryDescription>;
    /**
     * Retrieves a single Proof by Collection ID, Product ID, and Proof ID.
     * Both public and admin endpoints now include productId in the path.
     */
    function get(collectionId: string, productId: string, proofId: string, admin?: boolean, include?: string[]): Promise<ProofResponse>;
    /**
     * List all Proofs for a Collection, a page at a time.
     * GET /public/collection/:collectionId/proof
     *
     * @param collectionId - Identifier of the collection
     * @param options - `limit` (default 50) and `cursor`; `expand: ['product']` brings each proof's product along
     *
     * @example
     * ```typescript
     * let page = await proof.list(collectionId, { limit: 50, expand: ['product'] })
     * while (page.nextCursor) {
     *   page = await proof.list(collectionId, { limit: 50, expand: ['product'], cursor: page.nextCursor })
     * }
     * ```
     */
    function list(collectionId: string, options?: ListOptions & {
        expand?: Array<'product'>;
    }): Promise<ListResult<ProofResponse>>;
    /**
     * Create a proof for a product (admin only).
     * POST /admin/collection/:collectionId/product/:productId/proof
     *
     * Pass the proof's content in a `proof` block, keyed by zone (see {@link ProofWrite}):
     * ```ts
     * proof.create(collectionId, productId, {
     *   proof: {
     *     values: { colour: 'red' },   // public + owner readable, owner + admin writable
     *     data:   { serialNo: 1001 },  // public + owner readable, ADMIN-only writable
     *     admin:  { costPrice: 4.20 }, // admin-only
     *   },
     *   claimable: true,
     * })
     * ```
     * Note: a top-level `data`/`admin` on the request body is legacy — top-level
     * `data` gets folded into the values bag, so use `proof.data` for `proof.data`.
     */
    function create(collectionId: string, productId: string, request: ProofCreateRequest): Promise<ProofResponse>;
    /**
     * Update a proof for a product (admin only).
     * PUT /admin/collection/:collectionId/product/:productId/proof/:proofId
     *
     * Pass the fields to change **at the root**, keyed by zone (see {@link ProofWrite}):
     * ```ts
     * proof.update(collectionId, productId, proofId, {
     *   data:   { serialNo: 1002 },   // → proof.data (admin-only writable)
     *   values: { colour: 'blue' },   // → proof.values
     * })
     * ```
     * Object zones deep-merge, so you can change one field without wiping the rest.
     */
    function update(collectionId: string, productId: string, proofId: string, values: ProofUpdateRequest): Promise<ProofResponse>;
    /**
     * Owner self-service update of a proof's owner-writable data.
     * PUT /public/collection/:collectionId/product/:productId/proof/:proofId/values
     *
     * The public counterpart to admin `update` — the current OWNER (or a collection
     * admin) editing their own proof, no admin credentials required. Only owner-writable
     * zones are honoured (see {@link ProofValuesUpdateRequest}):
     * ```ts
     * proof.updateValues(collectionId, productId, proofId, {
     *   colour:   'blue',            // → proof.values.colour   (public)
     *   owner:    { warranty: '2y' }, // → proof.values.owner    (owner-scoped)
     *   personal: { nickname: 'Bo' }, // → proof.values.personal[callerUid] (private, own slot only)
     * })
     * ```
     * `personal` always targets the caller's OWN slot — you cannot write another
     * user's personal data, even as an admin. Object zones deep-merge (owner/personal
     * merge field-by-field), so you can change one field without wiping the rest.
     * Business-only zones (`data`/`admin`/`private`) are not writable here — use the
     * admin `update` for those.
     */
    function updateValues(collectionId: string, productId: string, proofId: string, values: ProofValuesUpdateRequest): Promise<ProofResponse>;
    /**
     * Claim a proof for a product using a proof ID (serial number, NFC tag, etc.).
     * PUT /public/collection/:collectionId/product/:productId/proof/:proofId/claim
     */
    function claim(collectionId: string, productId: string, proofId: string, values: ProofClaimRequest): Promise<ProofResponse>;
    /**
     * Claim a product without providing a proof ID.
     * System auto-generates a unique serial number on-demand.
     * Requires allowAutoGenerateClaims to be enabled on the collection or product.
     * PUT /public/collection/:collectionId/product/:productId/proof/claim
     *
     * @example
     * ```typescript
     * const proof = await proof.claimProduct(
     *   'beauty-brand',
     *   'moisturizer-pro',
     *   { purchaseDate: '2026-02-17', store: 'Target' }
     * );
     * console.log('Auto-generated ID:', proof.id);
     * ```
     */
    function claimProduct(collectionId: string, productId: string, values?: ProofClaimRequest): Promise<ProofResponse>;
    /**
     * Delete a proof for a product (admin only).
     * DELETE /admin/collection/:collectionId/product/:productId/proof/:proofId
     */
    function remove(collectionId: string, productId: string, proofId: string): Promise<Deleted>;
    /**
     * Get proofs for a user in a collection (admin only), a page at a time.
     * GET /admin/collection/:collectionId/proof/findByUser/:userId
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await proof.listByUser(collectionId, userId, { limit: 50 })
     * while (page.nextCursor) page = await proof.listByUser(collectionId, userId, { limit: 50, cursor: page.nextCursor })
     * ```
     */
    function listByUser(collectionId: string, userId: string, options?: ListOptions): Promise<ListResult<ProofResponse>>;
    /**
     * Get proofs for a product (admin only), a page at a time.
     * GET /admin/collection/:collectionId/product/:productId/proof
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await proof.listByProduct(collectionId, productId, { limit: 50 })
     * while (page.nextCursor) page = await proof.listByProduct(collectionId, productId, { limit: 50, cursor: page.nextCursor })
     * ```
     */
    function listByProduct(collectionId: string, productId: string, options?: ListOptions): Promise<ListResult<ProofResponse>>;
    /**
     * Find proofs for a product (admin only): the newest ones, `limit` at a time (default 100), or the
     * proofs matching `filterBy`. `expand: ['assets']` attaches each proof's assets. Pass `nextCursor` back
     * as `cursor` for the next page. For counting and sorting a collection's proofs use `proof.query`.
     * POST /admin/collection/:collectionId/product/:productId/proof/find
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await proof.findByProduct(collectionId, productId, { limit: 50, expand: ['assets'] })
     * const red = await proof.findByProduct(collectionId, productId, { filterBy: [{ field: 'values.colour', value: 'red' }] })
     * ```
     */
    function findByProduct(collectionId: string, productId: string, query?: ProofFindQuery): Promise<ListResult<ProofResponse>>;
    /**
     * Get proofs for a batch (admin only), a page at a time.
     * GET /admin/collection/:collectionId/product/:productId/batch/:batchId/proof
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await proof.listByBatch(collectionId, productId, batchId, { limit: 50 })
     * while (page.nextCursor) {
     *   page = await proof.listByBatch(collectionId, productId, batchId, { limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    function listByBatch(collectionId: string, productId: string, batchId: string, options?: ListOptions): Promise<ListResult<ProofResponse>>;
    /**
     * Migrate a proof to a different product within the same collection (admin only).
     *
     * Because the Firestore ledger document ID is `{productId}-{proofId}`, a proof
     * cannot simply be re-assigned to another product by updating a field — the
     * document must be re-keyed. This endpoint handles that atomically:
     *
     *   1. Reads the source ledger document (`{sourceProductId}-{proofId}`).
     *   2. Writes a new document (`{targetProductId}-{proofId}`) with `productId`
     *      and `proofGroup` updated. The short `proofId` (nanoid) is unchanged.
     *   3. Writes a migration history entry to the new document's `history`
     *      subcollection (snapshot of the original proof + migration metadata).
     *   4. Copies all subcollections — `assets`, `attestations`, `history` — from
     *      the old document to the new one.
     *   5. Deletes the old subcollections and then the old document.
     *
     * Repeated migrations are safe — each one appends a history record; no
     * migration metadata is stored on the proof document itself.
     *
     * @param collectionId - Identifier of the parent collection
     * @param productId - Current (source) product ID that owns the proof
     * @param proofId - Identifier of the proof to migrate
     * @param data - `{ targetProductId }` — the destination product
     * @returns The migrated proof object (now owned by `targetProductId`)
     *
     * @example
     * ```typescript
     * const migrated = await proof.migrate('coll_123', 'prod_old', 'proof_abc', {
     *   targetProductId: 'prod_new',
     * })
     * console.log(migrated.productId) // 'prod_new'
     * ```
     */
    function migrate(collectionId: string, productId: string, proofId: string, 
    /** The destination product ID */
    data: {
        targetProductId: string;
    }): Promise<ProofResponse>;
    /**
     * Create a share grant on a proof (owner / collection admin only). The returned
     * grant includes `token` — the opaque bearer secret, available ONLY on this
     * response. Embed it in a share link and hand recipients {@link redeemGrant} /
     * {@link setGrantToken}.
     */
    function createGrant(collectionId: string, productId: string, proofId: string, options: CreateGrantOptions): Promise<ProofGrant>;
    /**
     * List the active + past grants on a proof (owner / collection admin only), a page at a time.
     * Tokens are never returned here.
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await proof.listGrants(collectionId, productId, proofId, { limit: 50 })
     * ```
     */
    function listGrants(collectionId: string, productId: string, proofId: string, options?: ListOptions): Promise<ListResult<ProofGrant>>;
    /** Revoke a grant by id (owner / collection admin only). Takes effect immediately. */
    function revokeGrant(collectionId: string, productId: string, proofId: string, grantId: string): Promise<void>;
    /**
     * Redeem a grant token (anonymous or signed-in). Records the redemption and
     * returns the granted scope, or — for a `verify_owner` grant — an ownership
     * assertion (never the account). After redeeming, call
     * {@link setGrantToken} so subsequent data requests carry the token.
     */
    function redeemGrant(collectionId: string, productId: string, proofId: string, token: string, options?: RedeemGrantOptions): Promise<RedeemGrantResult>;
    /**
     * Start a push transfer of a proof (current owner / collection admin only).
     *
     * Directed — hand it to a named recipient who then calls {@link acceptTransfer}:
     * ```ts
     * await proof.transfer(collectionId, productId, proofId, { toEmail: 'buyer@example.com' })
     * ```
     * Open release — make the proof claimable by anyone:
     * ```ts
     * await proof.transfer(collectionId, productId, proofId, { release: true })
     * ```
     * Send comms by naming templates per role (server decides who receives each):
     * ```ts
     * await proof.transfer(collectionId, productId, proofId, {
     *   toEmail: 'buyer@example.com',
     *   comms: {
     *     recipient: { templateId: 'transfer-incoming', props: { note: 'Enjoy!' } },
     *     sender:    { templateId: 'transfer-sent' },
     *   },
     * })
     * ```
     * Direct to an SMS recipient by phone (E.164) and notify them by text:
     * ```ts
     * await proof.transfer(collectionId, productId, proofId, {
     *   toPhone: '+14155551234',
     *   comms: { recipient: { templateId: 'transfer-incoming', channel: 'sms' } },
     * })
     * ```
     */
    function transfer(collectionId: string, productId: string, proofId: string, options: TransferProofOptions): Promise<TransferProofResult>;
    /**
     * Accept a directed transfer (the named recipient only). Completes the ownership
     * move — the proof's `userId` becomes the caller and the previous owner's private
     * data and share grants are cleared/voided.
     */
    function acceptTransfer(collectionId: string, productId: string, proofId: string, options?: AcceptTransferOptions): Promise<{
        ok: boolean;
        proof: ProofResponse;
    }>;
    /** Cancel a pending push transfer (current owner / collection admin only). */
    function cancelTransfer(collectionId: string, productId: string, proofId: string, options?: CancelTransferOptions): Promise<{
        ok: boolean;
    }>;
    /**
     * Get the active transfer/status for a proof (owner, collection admin, or the
     * named recipient). Returns `{ transfer: null }` when nothing is in flight.
     */
    function getTransfer(collectionId: string, productId: string, proofId: string): Promise<{
        transfer: ProofTransfer | null;
    }>;
}
