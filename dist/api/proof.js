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
// src/api/proof.ts
import { checkArgs } from "../args.js";
import { request, post, put, del, invalidateCache } from "../http.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
/**
 * A proof is one owned item of a product: a single bottle, ticket or bike. Read, list, create, claim and
 * transfer them.
 */
export var proofs;
(function (proofs) {
    /**
     * Retrieves a single Proof by Collection ID, Product ID, and Proof ID.
     * Both public and admin endpoints now include productId in the path.
     */
    async function get(proofId, params) {
        checkArgs("proofs.get(proofId, { collectionId, productId, include })", arguments, true);
        const { collectionId, productId, include } = params;
        return _get(false, collectionId, productId, proofId, include);
    }
    proofs.get = get;
    async function _get(admin, collectionId, productId, proofId, include) {
        const base = admin ? '/admin' : '/public';
        const qp = include && include.length ? `?include=${encodeURIComponent(include.join(','))}` : '';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}${qp}`;
        return request(path);
    }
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
    async function list(params) {
        checkArgs("proofs.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const qp = listQuery({ limit: options.limit, cursor: options.cursor, expand: options.expand });
        const path = `/public/collection/${encodeURIComponent(collectionId)}/proof${qp}`;
        return request(path);
    }
    proofs.list = list;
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
    async function updateValues(proofId, params) {
        checkArgs("proofs.updateValues(proofId, { collectionId, productId, values })", arguments, true);
        const { collectionId, productId, values } = params;
        const proofPath = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`;
        const updated = await put(`${proofPath}/values`, values);
        forgetProofRead(proofPath);
        return updated;
    }
    proofs.updateValues = updateValues;
    /**
     * A write to an address under the proof's own (`…/proof/:id/claim`, `…/values`) changes the proof, but
     * the kept answer of `proofs.get` sits at the proof's address, which such a write does not clear by
     * itself. Drop it, so the next read asks again.
     */
    function forgetProofRead(proofPath) {
        invalidateCache(proofPath, { exact: true });
    }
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
    async function claim(proofId, params) {
        checkArgs("proofs.claim(proofId, { collectionId, productId, … })", arguments, true);
        const { collectionId, productId } = params, body = __rest(params, ["collectionId", "productId"]);
        const proofPath = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`;
        const claimed = await put(`${proofPath}/claim`, body);
        forgetProofRead(proofPath);
        return claimed;
    }
    proofs.claim = claim;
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
    async function claimProduct(params) {
        checkArgs("proofs.claimProduct({ collectionId, productId, … })", arguments, false);
        const { collectionId, productId } = params, body = __rest(params, ["collectionId", "productId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/claim`;
        return put(path, body);
    }
    proofs.claimProduct = claimProduct;
    // ---------------------------------------------------------------------------
    // Share grants — delegated, scoped, revocable bearer access to this proof
    // ---------------------------------------------------------------------------
    function grantBase(collectionId, productId, proofId) {
        return `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/grant`;
    }
    /**
     * Create a share grant on a proof (owner / collection admin only). The returned
     * grant includes `token` — the opaque bearer secret, available ONLY on this
     * response. Embed it in a share link and hand recipients {@link redeemGrant} /
     * {@link setGrantToken}.
     */
    async function createGrant(params) {
        checkArgs("proofs.createGrant({ collectionId, productId, proofId, … })", arguments, false);
        const { collectionId, productId, proofId } = params, options = __rest(params, ["collectionId", "productId", "proofId"]);
        const body = { scope: options.scope };
        if (options.audience)
            body.audience = options.audience;
        if (options.expiresAt)
            body.expiresAt = options.expiresAt instanceof Date ? options.expiresAt.toISOString() : options.expiresAt;
        // Only applied server-side when scope includes 'contribute'.
        if (options.moderate !== undefined)
            body.moderate = options.moderate;
        return post(grantBase(collectionId, productId, proofId), body);
    }
    proofs.createGrant = createGrant;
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
    async function listGrants(params) {
        checkArgs("proofs.listGrants({ collectionId, productId, proofId, … })", arguments, false);
        const { collectionId, productId, proofId } = params, options = __rest(params, ["collectionId", "productId", "proofId"]);
        return request(`${grantBase(collectionId, productId, proofId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`);
    }
    proofs.listGrants = listGrants;
    /** Revoke a grant by id (owner / collection admin only). Takes effect immediately. */
    async function revokeGrant(grantId, params) {
        checkArgs("proofs.revokeGrant(grantId, { collectionId, productId, proofId })", arguments, true);
        const { collectionId, productId, proofId } = params;
        return del(`${grantBase(collectionId, productId, proofId)}/${encodeURIComponent(grantId)}`);
    }
    proofs.revokeGrant = revokeGrant;
    /**
     * Redeem a grant token (anonymous or signed-in). Records the redemption and
     * returns the granted scope, or — for a `verify_owner` grant — an ownership
     * assertion (never the account). After redeeming, call
     * {@link setGrantToken} so subsequent data requests carry the token.
     */
    async function redeemGrant(proofId, params) {
        checkArgs("proofs.redeemGrant(proofId, { collectionId, productId, token, … })", arguments, true);
        const { collectionId, productId, token } = params, options = __rest(params, ["collectionId", "productId", "token"]);
        const body = { token };
        if (options === null || options === void 0 ? void 0 : options.guestName)
            body.guestName = options.guestName;
        return post(`${grantBase(collectionId, productId, proofId)}/redeem`, body);
    }
    proofs.redeemGrant = redeemGrant;
    // ---------------------------------------------------------------------------
    // Ownership transfer — moving a proof's single owner from A to B
    //
    // A proof always has exactly one owner (`proof.userId`). A transfer moves that
    // owner with the current owner's consent: either DIRECTED to a named recipient
    // (who accepts) or an OPEN RELEASE (the proof becomes claimable by anyone).
    // Contested pull-claims + dispute resolution are a later addition.
    // ---------------------------------------------------------------------------
    function transferBase(collectionId, productId, proofId) {
        return `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/transfer`;
    }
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
    async function transfer(proofId, params) {
        checkArgs("proofs.transfer(proofId, { collectionId, productId, … })", arguments, true);
        const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
        return post(transferBase(collectionId, productId, proofId), Object.assign({}, options));
    }
    proofs.transfer = transfer;
    /**
     * Accept a directed transfer (the named recipient only). Completes the ownership
     * move — the proof's `userId` becomes the caller and the previous owner's private
     * data and share grants are cleared/voided.
     */
    async function acceptTransfer(proofId, params) {
        checkArgs("proofs.acceptTransfer(proofId, { collectionId, productId, … })", arguments, true);
        const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
        return post(`${transferBase(collectionId, productId, proofId)}/accept`, Object.assign({}, options));
    }
    proofs.acceptTransfer = acceptTransfer;
    /**
     * Turn down a directed transfer: it isn't theirs, or they don't want it. For the person it is for, by the
     * same rule as {@link acceptTransfer}. The proof stays with its owner, who can hand it over again.
     * Comms role: `sender`.
     */
    async function declineTransfer(proofId, params) {
        checkArgs("proofs.declineTransfer(proofId, { collectionId, productId, … })", arguments, true);
        const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
        return post(`${transferBase(collectionId, productId, proofId)}/decline`, Object.assign({}, options));
    }
    proofs.declineTransfer = declineTransfer;
    /** Cancel a pending push transfer (current owner / collection admin only). */
    async function cancelTransfer(proofId, params) {
        checkArgs("proofs.cancelTransfer(proofId, { collectionId, productId, … })", arguments, true);
        const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
        return post(`${transferBase(collectionId, productId, proofId)}/cancel`, Object.assign({}, options));
    }
    proofs.cancelTransfer = cancelTransfer;
    /**
     * Get the active transfer/status for a proof (owner, collection admin, or the
     * named recipient). Returns `{ transfer: null }` when nothing is in flight.
     */
    async function getTransfer(proofId, params) {
        checkArgs("proofs.getTransfer(proofId, { collectionId, productId })", arguments, true);
        const { collectionId, productId } = params;
        return request(transferBase(collectionId, productId, proofId));
    }
    proofs.getTransfer = getTransfer;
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
    async function listWaiting(params) {
        checkArgs("proofs.listWaiting({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const qp = listQuery({ limit: options.limit, cursor: options.cursor });
        return request(`/public/collection/${encodeURIComponent(collectionId)}/proof/transfers/waiting${qp}`);
    }
    proofs.listWaiting = listWaiting;
    /**
     * The directed transfers the signed-in person has started that nobody has accepted yet. Until someone
     * does, the proof is still theirs and still in their own list. Never says who a transfer is for.
     * GET /public/collection/:collectionId/proof/transfers/sent
     */
    async function listSent(params) {
        checkArgs("proofs.listSent({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const qp = listQuery({ limit: options.limit, cursor: options.cursor });
        return request(`/public/collection/${encodeURIComponent(collectionId)}/proof/transfers/sent${qp}`);
    }
    proofs.listSent = listSent;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link proofs.get} through the admin route. */
        async function get(proofId, params) {
            checkArgs("proofs.admin.get(proofId, { collectionId, productId, include })", arguments, true);
            const { collectionId, productId, include } = params;
            return _get(true, collectionId, productId, proofId, include);
        }
        admin.get = get;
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
        async function query(params) {
            checkArgs("proofs.admin.query({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/query`;
            return post(path, body);
        }
        admin.query = query;
        /**
         * What a proofs query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/proof/query
         */
        async function queryFields(params) {
            checkArgs("proofs.admin.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/query`;
            return request(path);
        }
        admin.queryFields = queryFields;
        // -------------------- Admin functions (legacy parity) --------------------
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
        async function create(params) {
            checkArgs("proofs.admin.create({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, request = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof`;
            return post(path, request);
        }
        admin.create = create;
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
        async function update(proofId, params) {
            checkArgs("proofs.admin.update(proofId, { collectionId, productId, … })", arguments, true);
            const { collectionId, productId } = params, values = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`;
            return put(path, values);
        }
        admin.update = update;
        /**
         * Delete a proof for a product (admin only).
         * DELETE /admin/collection/:collectionId/product/:productId/proof/:proofId
         */
        async function remove(proofId, params) {
            checkArgs("proofs.admin.remove(proofId, { collectionId, productId })", arguments, true);
            const { collectionId, productId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`;
            return del(path);
        }
        admin.remove = remove;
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
        async function listByUser(params) {
            checkArgs("proofs.admin.listByUser({ collectionId, userId, … })", arguments, false);
            const { collectionId, userId } = params, options = __rest(params, ["collectionId", "userId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/findByUser/${encodeURIComponent(userId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.listByUser = listByUser;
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
        async function listByProduct(params) {
            checkArgs("proofs.admin.listByProduct({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.listByProduct = listByProduct;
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
        async function listForProduct(params) {
            checkArgs("proofs.admin.listForProduct({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, query = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/find`;
            return post(path, query);
        }
        admin.listForProduct = listForProduct;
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
        async function listByBatch(params) {
            checkArgs("proofs.admin.listByBatch({ collectionId, productId, batchId, … })", arguments, false);
            const { collectionId, productId, batchId } = params, options = __rest(params, ["collectionId", "productId", "batchId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}/proof${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.listByBatch = listByBatch;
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
        async function migrate(proofId, params) {
            checkArgs("proofs.admin.migrate(proofId, { collectionId, productId, … })", arguments, true);
            const { collectionId, productId } = params, data = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/migrate`;
            return post(path, data);
        }
        admin.migrate = migrate;
    })(admin = proofs.admin || (proofs.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('proofs', isAdmin, admin, proofs);
    }
    proofs.adminIf = adminIf;
})(proofs || (proofs = {}));
