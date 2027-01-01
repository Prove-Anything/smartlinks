import { Proof, AdminProof, ProofInput, ProofUpdateInput, ProofValuesUpdateInput, ProofClaimInput, ProofGrant, GrantCreateOptions, RedeemGrantOptions, RedeemGrantResult, ProofTransfer, TransferProofOptions, TransferProofResult, TransferOptions, WaitingTransfer, ProofFindOptions } from "../types/proof.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { Deleted } from "../types/common.js";
/**
 * A proof is one owned item of a product: a single bottle, ticket or bike. Read, list, create, claim and
 * transfer them.
 */
export declare namespace proofs {
    /**
     * Retrieves a single Proof by Collection ID, Product ID, and Proof ID.
     * Both public and admin endpoints now include productId in the path.
     */
    function get(proofId: string, params: {
        collectionId: string;
        productId: string;
        include?: string[];
    }): Promise<Proof>;
    /**
     * List all Proofs for a Collection, a page at a time.
     * GET /public/collection/:collectionId/proof
     *
     * @param collectionId - Identifier of the collection
     * @param options - `limit` (default 50) and `cursor`; `expand: ['product']` brings each proof's product along
     *
     * @example
     * ```typescript
     * let page = await proofs.list({ collectionId, limit: 50, expand: ['product'] })
     * while (page.nextCursor) {
     *   page = await proofs.list({ collectionId, limit: 50, expand: ['product'], cursor: page.nextCursor })
     * }
     * ```
     */
    function list(params: {
        collectionId: string;
    } & (ListOptions & {
        expand?: Array<'product'>;
    })): Promise<ListResult<Proof>>;
    /**
     * Owner self-service update of a proof's owner-writable data.
     * PUT /public/collection/:collectionId/product/:productId/proof/:proofId/values
     *
     * The public counterpart to admin `update` — the current OWNER (or a collection
     * admin) editing their own proof, no admin credentials required. Only owner-writable
     * zones are honoured (see {@link ProofValuesUpdateInput}):
     * ```ts
     * proofs.updateValues(proofId, {
     *   collectionId,
     *   productId,
     *   values: {
     *     colour:   'blue',            // → proof.values.colour   (public)
     *     owner:    { warranty: '2y' }, // → proof.values.owner    (owner-scoped)
     *     personal: { nickname: 'Bo' }, // → proof.values.personal[callerUid] (private, own slot only)
     *   },
     * })
     * ```
     * `personal` always targets the caller's OWN slot — you cannot write another
     * user's personal data, even as an admin. Object zones deep-merge (owner/personal
     * merge field-by-field), so you can change one field without wiping the rest.
     * Business-only zones (`data`/`admin`/`private`) are not writable here — use the
     * admin `update` for those.
     *
     * **Merges:** `owner` and `personal` inside `values` are merged into the stored ones, key by key (one level). Any other key in `values` replaces the stored value for that key, and keys you leave out are kept.
     */
    function updateValues(proofId: string, params: {
        collectionId: string;
        productId: string;
        values: ProofValuesUpdateInput;
    }): Promise<Proof>;
    /**
     * Claim a proof for a product using a proof ID (serial number, NFC tag, etc.).
     * PUT /public/collection/:collectionId/product/:productId/proof/:proofId/claim
     *
     * What the claimer fills in goes under `data`; a field beside it is not stored. A `proofs.get` of the
     * same proof afterwards asks the server again, so it shows the new owner.
     *
     * @example
     * ```typescript
     * await proofs.claim(proofId, { collectionId, productId, data: { purchaseDate: '2026-02-17' } })
     * ```
     */
    function claim(proofId: string, params: {
        collectionId: string;
        productId: string;
    } & ProofClaimInput): Promise<Proof>;
    /**
     * Claim a product without providing a proof ID.
     * System auto-generates a unique serial number on-demand.
     * Requires allowAutoGenerateClaims to be enabled on the collection or product.
     * PUT /public/collection/:collectionId/product/:productId/proof/claim
     *
     * @example
     * ```typescript
     * const proof = await proofs.claimProduct({
     *   collectionId: 'beauty-brand',
     *   productId: 'moisturizer-pro',
     *   data: { purchaseDate: '2026-02-17', store: 'Target' }, // what the claimer filled in: under `data`
     * });
     * console.log('Auto-generated ID:', proof.id);
     * ```
     */
    function claimProduct(params: {
        collectionId: string;
        productId: string;
    } & ProofClaimInput): Promise<Proof>;
    /**
     * Create a share grant on a proof (owner / collection admin only). The returned
     * grant includes `token` — the opaque bearer secret, available ONLY on this
     * response. Embed it in a share link and hand recipients {@link redeemGrant} /
     * {@link setGrantToken}.
     */
    function createGrant(params: {
        collectionId: string;
        productId: string;
        proofId: string;
    } & GrantCreateOptions): Promise<ProofGrant>;
    /**
     * List the active + past grants on a proof (owner / collection admin only), a page at a time.
     * Tokens are never returned here.
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await proofs.listGrants({ collectionId, productId, proofId, limit: 50 })
     * ```
     */
    function listGrants(params: {
        collectionId: string;
        productId: string;
        proofId: string;
    } & ListOptions): Promise<ListResult<ProofGrant>>;
    /** Revoke a grant by id (owner / collection admin only). Takes effect immediately. */
    function revokeGrant(grantId: string, params: {
        collectionId: string;
        productId: string;
        proofId: string;
    }): Promise<void>;
    /**
     * Redeem a grant token (anonymous or signed-in). Records the redemption and
     * returns the granted scope, or — for a `verify_owner` grant — an ownership
     * assertion (never the account). After redeeming, call
     * {@link setGrantToken} so subsequent data requests carry the token.
     */
    function redeemGrant(proofId: string, params: {
        collectionId: string;
        productId: string;
        token: string;
    } & RedeemGrantOptions): Promise<RedeemGrantResult>;
    /**
     * Start a push transfer of a proof (current owner / collection admin only).
     *
     * Directed — hand it to a named recipient who then calls {@link acceptTransfer}:
     * ```ts
     * await proofs.transfer(proofId, { collectionId, productId, toEmail: 'buyer@example.com' })
     * ```
     * Open release — make the proof claimable by anyone:
     * ```ts
     * await proofs.transfer(proofId, { collectionId, productId, release: true })
     * ```
     * Send comms by naming templates per role (server decides who receives each):
     * ```ts
     * await proofs.transfer(proofId, {
     *   collectionId,
     *   productId,
     *   toEmail: 'buyer@example.com',
     *   comms: {
     *     recipient: { templateId: 'transfer-incoming', props: { note: 'Enjoy!' } },
     *     sender:    { templateId: 'transfer-sent' },
     *   },
     * })
     * ```
     * Direct to an SMS recipient by phone (E.164) and notify them by text:
     * ```ts
     * await proofs.transfer(proofId, {
     *   collectionId,
     *   productId,
     *   toPhone: '+14155551234',
     *   comms: { recipient: { templateId: 'transfer-incoming', channel: 'sms' } },
     * })
     * ```
     */
    function transfer(proofId: string, params: {
        collectionId: string;
        productId: string;
    } & TransferProofOptions): Promise<TransferProofResult>;
    /**
     * Accept a directed transfer (the named recipient only). Completes the ownership
     * move — the proof's `userId` becomes the caller and the previous owner's private
     * data and share grants are cleared/voided.
     */
    function acceptTransfer(proofId: string, params: {
        collectionId: string;
        productId: string;
    } & TransferOptions): Promise<{
        ok: boolean;
        proof: Proof;
    }>;
    /**
     * Turn down a directed transfer: it isn't theirs, or they don't want it. For the person it is for, by the
     * same rule as {@link acceptTransfer}. The proof stays with its owner, who can hand it over again.
     * Comms role: `sender`.
     */
    function declineTransfer(proofId: string, params: {
        collectionId: string;
        productId: string;
    } & TransferOptions): Promise<{
        ok: boolean;
    }>;
    /** Cancel a pending push transfer (current owner / collection admin only). */
    function cancelTransfer(proofId: string, params: {
        collectionId: string;
        productId: string;
    } & TransferOptions): Promise<{
        ok: boolean;
    }>;
    /**
     * Get the active transfer/status for a proof (owner, collection admin, or the
     * named recipient). Returns `{ transfer: null }` when nothing is in flight.
     */
    function getTransfer(proofId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<{
        transfer: ProofTransfer | null;
    }>;
    /**
     * The transfers waiting for the signed-in person in this collection: ones that name them, and ones
     * that wait for an email or phone their login has proven. Accept each with {@link acceptTransfer},
     * or turn it down with {@link declineTransfer}. The person must have signed in to this
     * collection: a session made at another one is refused (403 `SIGN_IN_HERE`), whether or not anything waits.
     * GET /public/collection/:collectionId/proof/transfers/waiting
     *
     * @example
     * ```typescript
     * const { items } = await proofs.listWaiting({ collectionId })
     * for (const t of items) await proofs.acceptTransfer(t.proofId, { collectionId, productId: t.productId! })
     * ```
     */
    function listWaiting(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<WaitingTransfer>>;
    /**
     * The directed transfers the signed-in person has started that nobody has accepted yet. Until someone
     * does, the proof is still theirs and still in their own list. Never says who a transfer is for.
     * GET /public/collection/:collectionId/proof/transfers/sent
     */
    function listSent(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<WaitingTransfer>>;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    namespace admin {
        /** {@link proofs.get} through the admin route. */
        function get(proofId: string, params: {
            collectionId: string;
            productId: string;
            include?: string[];
        }): Promise<AdminProof>;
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
         * await proofs.admin.query({
         *   collectionId,
         *   where: { userId: { isNull: false } },
         *   groupBy: ['productId'],
         *   aggregates: { owners: { countDistinct: 'userId' } },
         * })
         * // The most recent owner of a product, with their name
         * await proofs.admin.query({
         *   collectionId,
         *   where: { productId: 'toaster', userId: { isNull: false } },
         *   orderBy: [{ createdAt: 'desc' }], limit: 1,
         *   expand: { owner: ['firstName', 'lastName', 'email'] },
         * })
         * ```
         */
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a proofs query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/proof/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
        /**
         * Create a proof for a product (admin only).
         * POST /admin/collection/:collectionId/product/:productId/proof
         *
         * Pass the proof's content in a `proof` block, keyed by zone (see {@link ProofWrite}):
         * ```ts
         * proofs.admin.create({
         *   collectionId,
         *   productId,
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
        function create(params: {
            collectionId: string;
            productId: string;
        } & ProofInput): Promise<AdminProof>;
        /**
         * Update a proof for a product (admin only).
         * PUT /admin/collection/:collectionId/product/:productId/proof/:proofId
         *
         * Pass the fields to change **at the root**, keyed by zone (see {@link ProofWrite}):
         * ```ts
         * proofs.admin.update(proofId, {
         *   collectionId,
         *   productId,
         *   data:   { serialNo: 1002 },   // → proof.data (admin-only writable)
         *   values: { colour: 'blue' },   // → proof.values
         * })
         * ```
         * Object zones deep-merge, so you can change one field without wiping the rest.
         */
        function update(proofId: string, params: {
            collectionId: string;
            productId: string;
        } & ProofUpdateInput): Promise<AdminProof>;
        /**
         * Delete a proof for a product (admin only).
         * DELETE /admin/collection/:collectionId/product/:productId/proof/:proofId
         */
        function remove(proofId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<Deleted>;
        /**
         * Get proofs for a user in a collection (admin only), a page at a time.
         * GET /admin/collection/:collectionId/proof/findByUser/:userId
         *
         * @param options - `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await proofs.admin.listByUser({ collectionId, userId, limit: 50 })
         * while (page.nextCursor) page = await proofs.admin.listByUser({ collectionId, userId, limit: 50, cursor: page.nextCursor })
         * ```
         */
        function listByUser(params: {
            collectionId: string;
            userId: string;
        } & ListOptions): Promise<ListResult<AdminProof>>;
        /**
         * Get proofs for a product (admin only), a page at a time.
         * GET /admin/collection/:collectionId/product/:productId/proof
         *
         * @param options - `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await proofs.admin.listByProduct({ collectionId, productId, limit: 50 })
         * while (page.nextCursor) page = await proofs.admin.listByProduct({ collectionId, productId, limit: 50, cursor: page.nextCursor })
         * ```
         */
        function listByProduct(params: {
            collectionId: string;
            productId: string;
        } & ListOptions): Promise<ListResult<AdminProof>>;
        /**
         * Find proofs for a product (admin only): the newest ones, `limit` at a time (default 100), or the
         * proofs matching `filterBy`. `expand: ['assets']` attaches each proof's assets. Pass `nextCursor` back
         * as `cursor` for the next page. For counting and sorting a collection's proofs use `proofs.admin.query`.
         * POST /admin/collection/:collectionId/product/:productId/proof/find
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await proofs.admin.listForProduct({ collectionId, productId, limit: 50, expand: ['assets'] })
         * const red = await proofs.admin.listForProduct({ collectionId, productId, filterBy: [{ field: 'values.colour', value: 'red' }] })
         * ```
         */
        function listForProduct(params: {
            collectionId: string;
            productId: string;
        } & ProofFindOptions): Promise<ListResult<AdminProof>>;
        /**
         * Get proofs for a batch (admin only), a page at a time.
         * GET /admin/collection/:collectionId/product/:productId/batch/:batchId/proof
         *
         * @param options - `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await proofs.admin.listByBatch({ collectionId, productId, batchId, limit: 50 })
         * while (page.nextCursor) {
         *   page = await proofs.admin.listByBatch({ collectionId, productId, batchId, limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        function listByBatch(params: {
            collectionId: string;
            productId: string;
            batchId: string;
        } & ListOptions): Promise<ListResult<AdminProof>>;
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
         * const migrated = await proofs.admin.migrate('proof_abc', {
         *   collectionId: 'coll_123',
         *   productId: 'prod_old',
         *   targetProductId: 'prod_new',
         * })
         * console.log(migrated.productId) // 'prod_new'
         * ```
         */
        function migrate(proofId: string, params: {
            collectionId: string;
            productId: string;
        } & {
            targetProductId: string;
        }): Promise<AdminProof>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `proofs.adminIf(isAdmin).get(…)`. Always admin is `proofs.admin.get(…)`; always public is
     * `proofs.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof proofs;
    function adminIf(isAdmin: boolean): typeof admin | typeof proofs;
}
