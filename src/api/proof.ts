// src/api/proof.ts
import { checkArgs } from "../args"
import { request, post, put, del, invalidateCache } from "../http"
import {
  Proof,
  AdminProof,
  ProofInput,
  ProofUpdateInput,
  ProofValuesUpdateInput,
  ProofClaimInput,
  ProofGrant,
  GrantCreateOptions,
  RedeemGrantOptions,
  RedeemGrantResult,
  ProofTransfer,
  TransferProofOptions,
  TransferProofResult,
  TransferOptions,
  WaitingTransfer,
  ProofFindOptions
} from "../types/proof"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"

import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

/**
 * A proof is one owned item of a product: a single bottle, ticket or bike. Read, list, create, claim and
 * transfer them.
 */
export namespace proofs {
  /**
   * Retrieves a single Proof by Collection ID, Product ID, and Proof ID.
   * Both public and admin endpoints now include productId in the path.
   */
  export async function get(proofId: string, params: { collectionId: string; productId: string; include?: string[] }): Promise<Proof> {
    checkArgs("proofs.get(proofId, { collectionId, productId, include })", arguments, true)
    const { collectionId, productId, include } = params
    return _get(false, collectionId, productId, proofId, include)
  }

  async function _get(admin: boolean, collectionId: string, productId: string, proofId: string, include?: string[]): Promise<AdminProof> {
    const base = admin ? '/admin' : '/public'
    const qp = include && include.length ? `?include=${encodeURIComponent(include.join(','))}` : ''
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}${qp}`
    return request<AdminProof>(path)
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
  export async function list(params: { collectionId: string } & (ListOptions & { expand?: Array<'product'> })
  ): Promise<ListResult<Proof>> {
    checkArgs("proofs.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const qp = listQuery({ limit: options.limit, cursor: options.cursor, expand: options.expand })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/proof${qp}`
    return request<ListResult<Proof>>(path)
  }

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
  export async function updateValues(proofId: string, params: { collectionId: string; productId: string; values: ProofValuesUpdateInput }
  ): Promise<Proof> {
    checkArgs("proofs.updateValues(proofId, { collectionId, productId, values })", arguments, true)
    const { collectionId, productId, values } = params
    const proofPath = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`
    const updated = await put<Proof>(`${proofPath}/values`, values)
    forgetProofRead(proofPath)
    return updated
  }

  /**
   * A write to an address under the proof's own (`…/proof/:id/claim`, `…/values`) changes the proof, but
   * the kept answer of `proofs.get` sits at the proof's address, which such a write does not clear by
   * itself. Drop it, so the next read asks again.
   */
  function forgetProofRead(proofPath: string): void {
    invalidateCache(proofPath, { exact: true })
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
  export async function claim(proofId: string, params: { collectionId: string; productId: string } & ProofClaimInput
  ): Promise<Proof> {
    checkArgs("proofs.claim(proofId, { collectionId, productId, … })", arguments, true)
    const { collectionId, productId, ...body } = params
    const proofPath = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`
    const claimed = await put<Proof>(`${proofPath}/claim`, body)
    forgetProofRead(proofPath)
    return claimed
  }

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
  export async function claimProduct(params: { collectionId: string; productId: string } & ProofClaimInput
  ): Promise<Proof> {
    checkArgs("proofs.claimProduct({ collectionId, productId, … })", arguments, false)
    const { collectionId, productId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/claim`
    return put<Proof>(path, body)
  }

  // ---------------------------------------------------------------------------
  // Share grants — delegated, scoped, revocable bearer access to this proof
  // ---------------------------------------------------------------------------

  function grantBase(collectionId: string, productId: string, proofId: string): string {
    return `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/grant`
  }

  /**
   * Create a share grant on a proof (owner / collection admin only). The returned
   * grant includes `token` — the opaque bearer secret, available ONLY on this
   * response. Embed it in a share link and hand recipients {@link redeemGrant} /
   * {@link setGrantToken}.
   */
  export async function createGrant(params: { collectionId: string; productId: string; proofId: string } & GrantCreateOptions): Promise<ProofGrant> {
    checkArgs("proofs.createGrant({ collectionId, productId, proofId, … })", arguments, false)
    const { collectionId, productId, proofId, ...options } = params
    const body: Record<string, any> = { scope: options.scope }
    if (options.audience) body.audience = options.audience
    if (options.expiresAt) body.expiresAt = options.expiresAt instanceof Date ? options.expiresAt.toISOString() : options.expiresAt
    // Only applied server-side when scope includes 'contribute'.
    if (options.moderate !== undefined) body.moderate = options.moderate
    return post<ProofGrant>(grantBase(collectionId, productId, proofId), body)
  }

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
  export async function listGrants(params: { collectionId: string; productId: string; proofId: string } & ListOptions
  ): Promise<ListResult<ProofGrant>> {
    checkArgs("proofs.listGrants({ collectionId, productId, proofId, … })", arguments, false)
    const { collectionId, productId, proofId, ...options } = params
    return request<ListResult<ProofGrant>>(`${grantBase(collectionId, productId, proofId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`)
  }

  /** Revoke a grant by id (owner / collection admin only). Takes effect immediately. */
  export async function revokeGrant(grantId: string, params: { collectionId: string; productId: string; proofId: string }
  ): Promise<void> {
    checkArgs("proofs.revokeGrant(grantId, { collectionId, productId, proofId })", arguments, true)
    const { collectionId, productId, proofId } = params
    return del<void>(`${grantBase(collectionId, productId, proofId)}/${encodeURIComponent(grantId)}`)
  }

  /**
   * Redeem a grant token (anonymous or signed-in). Records the redemption and
   * returns the granted scope, or — for a `verify_owner` grant — an ownership
   * assertion (never the account). After redeeming, call
   * {@link setGrantToken} so subsequent data requests carry the token.
   */
  export async function redeemGrant(proofId: string, params: { collectionId: string; productId: string; token: string } & RedeemGrantOptions
  ): Promise<RedeemGrantResult> {
    checkArgs("proofs.redeemGrant(proofId, { collectionId, productId, token, … })", arguments, true)
    const { collectionId, productId, token, ...options } = params
    const body: Record<string, any> = { token }
    if (options?.guestName) body.guestName = options.guestName
    return post<RedeemGrantResult>(`${grantBase(collectionId, productId, proofId)}/redeem`, body)
  }

  // ---------------------------------------------------------------------------
  // Ownership transfer — moving a proof's single owner from A to B
  //
  // A proof always has exactly one owner (`proof.userId`). A transfer moves that
  // owner with the current owner's consent: either DIRECTED to a named recipient
  // (who accepts) or an OPEN RELEASE (the proof becomes claimable by anyone).
  // Contested pull-claims + dispute resolution are a later addition.
  // ---------------------------------------------------------------------------

  function transferBase(collectionId: string, productId: string, proofId: string): string {
    return `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/transfer`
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
  export async function transfer(proofId: string, params: { collectionId: string; productId: string } & TransferProofOptions
  ): Promise<TransferProofResult> {
    checkArgs("proofs.transfer(proofId, { collectionId, productId, … })", arguments, true)
    const { collectionId, productId, ...options } = params
    return post<TransferProofResult>(transferBase(collectionId, productId, proofId), { ...options })
  }

  /**
   * Accept a directed transfer (the named recipient only). Completes the ownership
   * move — the proof's `userId` becomes the caller and the previous owner's private
   * data and share grants are cleared/voided.
   */
  export async function acceptTransfer(proofId: string, params: { collectionId: string; productId: string } & TransferOptions
  ): Promise<{ ok: boolean; proof: Proof }> {
    checkArgs("proofs.acceptTransfer(proofId, { collectionId, productId, … })", arguments, true)
    const { collectionId, productId, ...options } = params
    return post<{ ok: boolean; proof: Proof }>(`${transferBase(collectionId, productId, proofId)}/accept`, { ...options })
  }

  /**
   * Turn down a directed transfer: it isn't theirs, or they don't want it. For the person it is for, by the
   * same rule as {@link acceptTransfer}. The proof stays with its owner, who can hand it over again.
   * Comms role: `sender`.
   */
  export async function declineTransfer(proofId: string, params: { collectionId: string; productId: string } & TransferOptions
  ): Promise<{ ok: boolean }> {
    checkArgs("proofs.declineTransfer(proofId, { collectionId, productId, … })", arguments, true)
    const { collectionId, productId, ...options } = params
    return post<{ ok: boolean }>(`${transferBase(collectionId, productId, proofId)}/decline`, { ...options })
  }

  /** Cancel a pending push transfer (current owner / collection admin only). */
  export async function cancelTransfer(proofId: string, params: { collectionId: string; productId: string } & TransferOptions
  ): Promise<{ ok: boolean }> {
    checkArgs("proofs.cancelTransfer(proofId, { collectionId, productId, … })", arguments, true)
    const { collectionId, productId, ...options } = params
    return post<{ ok: boolean }>(`${transferBase(collectionId, productId, proofId)}/cancel`, { ...options })
  }

  /**
   * Get the active transfer/status for a proof (owner, collection admin, or the
   * named recipient). Returns `{ transfer: null }` when nothing is in flight.
   */
  export async function getTransfer(proofId: string, params: { collectionId: string; productId: string }
  ): Promise<{ transfer: ProofTransfer | null }> {
    checkArgs("proofs.getTransfer(proofId, { collectionId, productId })", arguments, true)
    const { collectionId, productId } = params
    return request<{ transfer: ProofTransfer | null }>(transferBase(collectionId, productId, proofId))
  }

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
  export async function listWaiting(params: { collectionId: string } & ListOptions
  ): Promise<ListResult<WaitingTransfer>> {
    checkArgs("proofs.listWaiting({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const qp = listQuery({ limit: options.limit, cursor: options.cursor })
    return request<ListResult<WaitingTransfer>>(`/public/collection/${encodeURIComponent(collectionId)}/proof/transfers/waiting${qp}`)
  }

  /**
   * The directed transfers the signed-in person has started that nobody has accepted yet. Until someone
   * does, the proof is still theirs and still in their own list. Never says who a transfer is for.
   * GET /public/collection/:collectionId/proof/transfers/sent
   */
  export async function listSent(params: { collectionId: string } & ListOptions
  ): Promise<ListResult<WaitingTransfer>> {
    checkArgs("proofs.listSent({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const qp = listQuery({ limit: options.limit, cursor: options.cursor })
    return request<ListResult<WaitingTransfer>>(`/public/collection/${encodeURIComponent(collectionId)}/proof/transfers/sent${qp}`)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link proofs.get} through the admin route. */
    export async function get(proofId: string, params: { collectionId: string; productId: string; include?: string[] }): Promise<AdminProof> {
    checkArgs("proofs.admin.get(proofId, { collectionId, productId, include })", arguments, true)
    const { collectionId, productId, include } = params
      return _get(true, collectionId, productId, proofId, include)
    }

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
    export async function query(params: { collectionId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("proofs.admin.query({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/query`
      return post<QueryResult>(path, body)
    }

    /**
     * What a proofs query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/proof/query
     */
    export async function queryFields(params: { collectionId: string }): Promise<QueryDescription> {
      checkArgs("proofs.admin.queryFields({ collectionId })", arguments, false)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/query`
      return request<QueryDescription>(path)
    }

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
    export async function create(params: { collectionId: string; productId: string } & ProofInput
    ): Promise<AdminProof> {
      checkArgs("proofs.admin.create({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...request } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof`
      return post<AdminProof>(path, request)
    }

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
    export async function update(proofId: string, params: { collectionId: string; productId: string } & ProofUpdateInput
    ): Promise<AdminProof> {
      checkArgs("proofs.admin.update(proofId, { collectionId, productId, … })", arguments, true)
      const { collectionId, productId, ...values } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`
      return put<AdminProof>(path, values)
    }  

    /**
     * Delete a proof for a product (admin only).
     * DELETE /admin/collection/:collectionId/product/:productId/proof/:proofId
     */
    export async function remove(proofId: string, params: { collectionId: string; productId: string }
    ): Promise<Deleted> {
      checkArgs("proofs.admin.remove(proofId, { collectionId, productId })", arguments, true)
      const { collectionId, productId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}`
      return del<Deleted>(path)
    }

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
    export async function listByUser(params: { collectionId: string; userId: string } & ListOptions
    ): Promise<ListResult<AdminProof>> {
      checkArgs("proofs.admin.listByUser({ collectionId, userId, … })", arguments, false)
      const { collectionId, userId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/proof/findByUser/${encodeURIComponent(userId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`
      return request<ListResult<AdminProof>>(path)
    }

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
    export async function listByProduct(params: { collectionId: string; productId: string } & ListOptions
    ): Promise<ListResult<AdminProof>> {
      checkArgs("proofs.admin.listByProduct({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof${listQuery({ limit: options.limit, cursor: options.cursor })}`
      return request<ListResult<AdminProof>>(path)
    }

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
    export async function listForProduct(params: { collectionId: string; productId: string } & ProofFindOptions
    ): Promise<ListResult<AdminProof>> {
      checkArgs("proofs.admin.listForProduct({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/find`
      return post<ListResult<AdminProof>>(path, query)
    }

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
    export async function listByBatch(params: { collectionId: string; productId: string; batchId: string } & ListOptions
    ): Promise<ListResult<AdminProof>> {
      checkArgs("proofs.admin.listByBatch({ collectionId, productId, batchId, … })", arguments, false)
      const { collectionId, productId, batchId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}/proof${listQuery({ limit: options.limit, cursor: options.cursor })}`
      return request<ListResult<AdminProof>>(path)
    }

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
    export async function migrate(proofId: string, params: { collectionId: string; productId: string } & { targetProductId: string }
    ): Promise<AdminProof> {
      checkArgs("proofs.admin.migrate(proofId, { collectionId, productId, … })", arguments, true)
      const { collectionId, productId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/migrate`
      return post<AdminProof>(path, data)
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `proofs.adminIf(isAdmin).get(…)`. Always admin is `proofs.admin.get(…)`; always public is
   * `proofs.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof proofs
  export function adminIf(isAdmin: boolean): typeof admin | typeof proofs
  export function adminIf(isAdmin: boolean): typeof admin | typeof proofs {
    return pickAdmin('proofs', isAdmin, admin, proofs)
  }
}
