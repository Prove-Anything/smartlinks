// src/api/attestations.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post } from "../http"
import { listQuery } from "../list"
import type {
  Attestation,
  AttestationInput,
  AttestationListOptions,
  AdminAttestationListOptions,
  AttestationListResult,
  AttestationSummaryOptions,
  AttestationSummaryResult,
  PublicAttestationSummaryResult,
  AttestationLatestOptions,
  AttestationLatestResult,
  PublicAttestationLatestResult,
  AttestationItemOptions,
  AttestationVerifyOptions,
  ChainVerifyResult,
  AttestationTreeSummaryOptions,
  AttestationTreeSummaryResult,
  PublicAttestationTreeSummaryResult,
  AttestationTreeLatestOptions,
  AttestationTreeLatestResult,
  PublicAttestationTreeLatestResult,
  PublicListAttestationsResult,
  OwnerAttestationInput,
  OwnerAttestationCreateResult,
  ModerateAttestationInput,
  ModerateAttestationResult,
} from "../types/attestations"

// ─── Internal helper ──────────────────────────────────────────────────────────

// Summaries, latest and the tree calls take the same words as the lists (`recordedAt: { gte, lte }`).
const buildAttestationQuery = (params: Record<string, any>): string => listQuery(params)

// ─── Namespace ────────────────────────────────────────────────────────────────

/**
 * Postgres-backed Attestations API (v2).
 *
 * Attestations are an **append-only, tamper-evident fact log** that can be
 * attached to any subject type in the system (`container`, `proof`, `product`,
 * `tag`, etc.).  Each record carries a SHA-256 `contentHash` that chains to
 * the previous record for the same `(subjectType, subjectId, attestationType)`
 * tuple, enabling cryptographic integrity verification.
 *
 * ### Admin vs Public
 * - **Admin** endpoints (`/admin/collection/:id/attestations`) require a valid
 *   admin session or bearer token.  All three data zones are returned, and the
 *   business can write any zone/visibility ({@link create}).
 * - **Public** endpoints (`/public/collection/:id/attestations`) are read-only,
 *   EXCEPT {@link publicCreate} (the proof OWNER, or a `contribute`-grant holder,
 *   authors an attestation — value + ownerData, visibility public|owner, never the
 *   admin zone) and {@link moderate} (owner/admin approves or rejects a contributed
 *   record). Owner elevation is via `Authorization: Bearer <Firebase ID token>`;
 *   contributor access via a grant token set with `setGrantToken`.
 *
 * @see docs/attestations.md
 */
export namespace attestations {

  // ==========================================================================
  // Public — read-only
  // ==========================================================================

  /**
   * List attestations for a subject (public).
   *
   * Records with `visibility='admin'` are always excluded.
   * Records with `visibility='owner'` are included only when the caller
   * provides a valid Firebase ID token that resolves to the subject owner.
   *
   * The `audience` field in the response indicates the tier that was served.
   *
   * @param collectionId - Collection context
   * @param params - Query parameters; `subjectType` and `subjectId` are required. Page with
   *   `limit` and `cursor`; filter by when it was recorded with `recordedAt: { gte, lte }`
   * @returns `{ items: Attestation[], nextCursor, audience: AttestationAudience }` — `nextCursor` is
   *   `null` on the last page
   *
   * @example
   * ```typescript
   * const { items: records, nextCursor, audience } = await attestations.list({
   *   collectionId: 'coll_123',
   *   subjectType: 'proof',
   *   subjectId:   'proof-uuid',
   *   productId:   'prod_abc', // item ids repeat between products
   *   recordedAt:  { gte: '2025-01-01T00:00:00Z', lte: '2025-12-31T23:59:59Z' },
   *   limit: 50,
   * })
   * ```
   */
  export async function list(named: { collectionId: string } & AttestationListOptions & AttestationItemOptions
  ): Promise<PublicListAttestationsResult> {
    checkArgs("attestations.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = listQuery(params)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations${qs}`
    return request<PublicListAttestationsResult>(path)
  }

  /**
   * Create a public attestation — the counterpart to the admin {@link create}.
   * Authorised two ways, same call (the server decides from the request):
   *   1. the proof OWNER (identity, via `Authorization: Bearer <Firebase ID token>`)
   *      adds an attestation to their own item; or
   *   2. a holder of a `contribute`-scope grant adds one — call
   *      {@link setGrantToken} with the grant token first; for a public-link
   *      (anonymous) grant, pass `guestName` for attribution.
   *
   * Guardrails (server-enforced): `value` + `ownerData` only (`adminData` dropped),
   * `visibility` clamped to `'public' | 'owner'`, `authorId`/`grantId` server-stamped.
   * If the contribute grant was issued with `moderate: true`, the returned record
   * has `moderationStatus: 'pending'` — held to the owner until {@link moderate}.
   * The record joins the same tamper-evident hash chain.
   * POST /public/collection/:collectionId/attestations
   * ```ts
   * // Owner:
   * await attestations.create({
   *   collectionId: 'coll_123',
   *   subjectType: 'proof', subjectId: 'proof_1', productId: 'prod_abc',
   *   attestationType: 'condition-report',
   *   value: { grade: 'excellent' }, visibility: 'public',
   * })
   * // Contributor on a shared link:
   * setGrantToken(shareToken)
   * await attestations.create({
   *   collectionId: 'coll_123',
   *   subjectType: 'proof', subjectId: 'proof_1', productId: 'prod_abc',
   *   attestationType: 'photo', value: { url }, visibility: 'public',
   *   guestName: 'Sam',
   * })
   * ```
   */
  export async function create(params: { collectionId: string } & OwnerAttestationInput
  ): Promise<OwnerAttestationCreateResult> {
    checkArgs("attestations.create({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations`
    return post<OwnerAttestationCreateResult>(path, data)
  }

  /**
   * Moderate a contributed attestation (proof OWNER by identity, or collection
   * admin). `'approve'` releases it to its declared visibility; `'reject'` keeps
   * it author + admin only. Only the `moderationStatus` changes — the hashed fact
   * and its chain are untouched. Find pending items with
   * {@link publicList} + `moderationStatus: 'pending'`.
   * POST /public/collection/:collectionId/attestations/:attestationId/moderate
   * ```ts
   * await attestations.moderate('att_uuid', { collectionId: 'coll_123', decision: 'approve' })
   * ```
   */
  export async function moderate(attestationId: string, params: { collectionId: string } & ModerateAttestationInput
  ): Promise<ModerateAttestationResult> {
    checkArgs("attestations.moderate(attestationId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations/${encodeURIComponent(attestationId)}/moderate`
    return post<ModerateAttestationResult>(path, input)
  }

  /**
   * Time-series summary (public).
   *
   * Always served at `audience='public'`.  Same parameters as the admin version.
   *
   * @param collectionId - Collection context
   * @param params - Query parameters; `subjectType`, `subjectId`, and
   *   `attestationType` are required
   * @returns `{ summary: AttestationSummaryBucket[], audience: 'public' }`
   */
  export async function summary(named: { collectionId: string } & AttestationSummaryOptions & AttestationItemOptions
  ): Promise<PublicAttestationSummaryResult> {
    checkArgs("attestations.summary({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery(params)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations/summary${qs}`
    return request<PublicAttestationSummaryResult>(path)
  }

  /**
   * Latest snapshot per `attestationType` (public).
   *
   * Owner elevation applies — provide a Firebase ID token for owner-tier data.
   *
   * @param collectionId - Collection context
   * @param params - `subjectType` and `subjectId` are required
   * @returns `{ latest: LatestAttestation[], audience: AttestationAudience }`
   */
  export async function latest(named: { collectionId: string } & AttestationLatestOptions & AttestationItemOptions
  ): Promise<PublicAttestationLatestResult> {
    checkArgs("attestations.latest({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery(params)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations/latest${qs}`
    return request<PublicAttestationLatestResult>(path)
  }

  /**
   * Tree time-series summary (public).
   *
   * Always served at `audience='public'`.  Performs the same BFS traversal as
   * the admin version but only includes publicly visible attestations.
   *
   * @param collectionId - Collection context
   * @param params - `subjectId` and `attestationType` are required
   * @returns `{ summary: AttestationSummaryBucket[], audience: 'public', subjectCount: number }`
   */
  export async function treeSummary(named: { collectionId: string } & AttestationTreeSummaryOptions
  ): Promise<PublicAttestationTreeSummaryResult> {
    checkArgs("attestations.treeSummary({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery({ subjectType: 'container', ...params })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations/tree-summary${qs}`
    return request<PublicAttestationTreeSummaryResult>(path)
  }

  /**
   * Tree latest snapshot (public).
   *
   * @param collectionId - Collection context
   * @param params - `subjectId` is required
   * @returns `{ latest: LatestAttestation[], audience: 'public', subjectCount: number }`
   */
  export async function treeLatest(named: { collectionId: string } & AttestationTreeLatestOptions
  ): Promise<PublicAttestationTreeLatestResult> {
    checkArgs("attestations.treeLatest({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery({ subjectType: 'container', ...params })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/attestations/tree-latest${qs}`
    return request<PublicAttestationTreeLatestResult>(path)
  }

  // ==========================================================================
  // Public — container-scoped shortcuts
  // ==========================================================================

  /**
   * List attestations for a specific container (public shortcut).
   *
   * Equivalent to `publicList` with `subjectType='container'` and
   * `subjectId=containerId` pre-filled.
   *
   * @param collectionId - Collection context
   * @param containerId - Container UUID
   * @param params - Optional filters (`attestationType`, `recordedAt: { gte, lte }`) and paging (`limit`, `cursor`)
   * @returns `{ items: Attestation[], nextCursor, audience }` — `nextCursor` is `null` on the last page
   *
   * @example
   * ```typescript
   * const { items: records, nextCursor } = await attestations.containerList({
   *   collectionId: 'coll_123',
   *   containerId,
   *   attestationType: 'temperature',
   *   recordedAt: { gte: '2025-01-01T00:00:00Z' },
   *   limit: 50,
   * })
   * ```
   */
  export async function containerList(named: { collectionId: string; containerId: string } & (Omit<AttestationListOptions, 'subjectType' | 'subjectId'>)
  ): Promise<PublicListAttestationsResult> {
    checkArgs("attestations.containerList({ collectionId, containerId, … })", arguments, false)
    const { collectionId, containerId, ...params } = named
    const qs = listQuery(params)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/attestations${qs}`
    return request<PublicListAttestationsResult>(path)
  }

  /**
   * Time-series summary for a specific container (public shortcut).
   *
   * @param collectionId - Collection context
   * @param containerId - Container UUID
   * @param params - `attestationType` is required
   */
  export async function containerSummary(containerId: string, named: { collectionId: string } & (Omit<AttestationSummaryOptions, 'subjectType' | 'subjectId'>)
  ): Promise<PublicAttestationSummaryResult> {
    checkArgs("attestations.containerSummary(containerId, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery({ ...(params ?? {}) })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/attestations/summary${qs}`
    return request<PublicAttestationSummaryResult>(path)
  }

  /**
   * Latest snapshot for a specific container (public shortcut).
   *
   * @param collectionId - Collection context
   * @param containerId - Container UUID
   */
  export async function containerLatest(containerId: string, params: { collectionId: string }
  ): Promise<PublicAttestationLatestResult> {
    checkArgs("attestations.containerLatest(containerId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/attestations/latest`
    return request<PublicAttestationLatestResult>(path)
  }

  /**
   * Tree time-series summary rooted at a specific container (public shortcut).
   *
   * @param collectionId - Collection context
   * @param containerId - Root container UUID
   * @param params - `attestationType` is required
   */
  export async function containerTreeSummary(containerId: string, named: { collectionId: string } & Omit<AttestationTreeSummaryOptions, 'subjectId'>
  ): Promise<PublicAttestationTreeSummaryResult> {
    checkArgs("attestations.containerTreeSummary(containerId, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery({ ...(params ?? {}) })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/attestations/tree-summary${qs}`
    return request<PublicAttestationTreeSummaryResult>(path)
  }

  /**
   * Tree latest snapshot rooted at a specific container (public shortcut).
   *
   * @param collectionId - Collection context
   * @param containerId - Root container UUID
   * @param params - Optional `includeItems` flag
   */
  export async function containerTreeLatest(containerId: string, named: { collectionId: string } & Pick<AttestationTreeLatestOptions, 'includeItems'>
  ): Promise<PublicAttestationTreeLatestResult> {
    checkArgs("attestations.containerTreeLatest(containerId, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const qs = buildAttestationQuery({ ...(params ?? {}) })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/attestations/tree-latest${qs}`
    return request<PublicAttestationTreeLatestResult>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // ==========================================================================
    // Admin — write
    // ==========================================================================

    /**
     * Create a single attestation (admin).
     *
     * @param collectionId - Collection context
     * @param data - Attestation payload; `subjectType`, `subjectId`, and
     *   `attestationType` are required
     * @returns The newly created `Attestation` record
     *
     * @example
     * ```typescript
     * const a = await attestations.admin.create({
     *   collectionId: 'coll_123',
     *   subjectType:     'container',
     *   subjectId:       'uuid-of-cask',
     *   attestationType: 'temperature',
     *   recordedAt:      '2025-04-15T14:30:00Z',
     *   value:           { celsius: 12.4 },
     *   ownerData:       { sensorId: 'TEMP-7' },
     *   unit:            '°C',
     *   visibility:      'public',
     * })
     * ```
     */
    export async function create(params: { collectionId: string } & AttestationInput
    ): Promise<Attestation> {
      checkArgs("attestations.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations`
      return post<Attestation>(path, data)
    }

    /**
     * Batch-create attestations (admin).
     *
     * Sends an array of `AttestationInput` objects in a single request.
     * The server processes them atomically and returns the created records.
     *
     * @param collectionId - Collection context
     * @param items - Array of attestation payloads (1–1000 items recommended)
     * @returns Array of created `Attestation` records, in the same order
     *
     * @example
     * ```typescript
     * const records = await attestations.admin.createBatch({
     *   collectionId: 'coll_123',
     *   items: [
     *     { subjectType: 'container', subjectId: 'uuid1', attestationType: 'temperature', value: { celsius: 12.4 } },
     *     { subjectType: 'container', subjectId: 'uuid1', attestationType: 'humidity',    value: { rh: 68 } },
     *   ],
     * })
     * ```
     */
    export async function createBatch(params: { collectionId: string; items: AttestationInput[] }
    ): Promise<Attestation[]> {
      checkArgs("attestations.admin.createBatch({ collectionId, items })", arguments, false)
      const { collectionId, items } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations`
      return post<Attestation[]>(path, items)
    }

    // ==========================================================================
    // Admin — read
    // ==========================================================================

    /**
     * List attestations for a subject (admin).
     *
     * Returns all three data zones. Supports filtering by type and by when it was recorded
     * (`recordedAt: { gte, lte }`).
     *
     * @param collectionId - Collection context
     * @param params - Query parameters; `subjectType` and `subjectId` are required. Page with
     *   `limit` and `cursor`
     * @returns `{ items: Attestation[], nextCursor }` — `nextCursor` is `null` on the last page
     *
     * @example
     * ```typescript
     * const filters = {
     *   subjectType: 'container',
     *   subjectId:   'uuid-of-cask',
     *   attestationType: 'temperature',
     *   recordedAt:  { gte: '2025-01-01T00:00:00Z' },
     * } as const
     * let page = await attestations.admin.list({ collectionId: 'coll_123', ...filters, limit: 50 })
     * const records = page.items
     * // next page: pass the cursor back with the same filters
     * if (page.nextCursor) page = await attestations.admin.list({ collectionId: 'coll_123', ...filters, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(named: { collectionId: string } & AdminAttestationListOptions
    ): Promise<AttestationListResult> {
      checkArgs("attestations.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = listQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations${qs}`
      return request<AttestationListResult>(path)
    }

    /**
     * Time-series summary of attestations (admin).
     *
     * Aggregates attestation counts (and optionally a numeric `value` field) into
     * time buckets.  Useful for charting trends.
     *
     * @param collectionId - Collection context
     * @param params - Query parameters; `subjectType`, `subjectId`, and
     *   `attestationType` are required
     * @returns `{ summary: AttestationSummaryBucket[] }`
     *
     * @example
     * ```typescript
     * const { summary } = await attestations.admin.summary({
     *   collectionId: 'coll_123',
     *   subjectType:     'container',
     *   subjectId:       'uuid-of-cask',
     *   attestationType: 'temperature',
     *   valueField:      'celsius',
     *   groupBy:         'day',
     *   recordedAt:      { gte: '2025-01-01T00:00:00Z' },
     * })
     * ```
     */
    export async function summary(named: { collectionId: string } & AttestationSummaryOptions
    ): Promise<AttestationSummaryResult> {
      checkArgs("attestations.admin.summary({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = buildAttestationQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations/summary${qs}`
      return request<AttestationSummaryResult>(path)
    }

    /**
     * Latest snapshot — one record per `attestationType` (admin).
     *
     * Returns the most-recent attestation for each type recorded against this
     * subject.  Ideal for dashboards that show the current state of a container.
     *
     * @param collectionId - Collection context
     * @param params - Query parameters; `subjectType` and `subjectId` are required
     * @returns `{ latest: LatestAttestation[] }`
     *
     * @example
     * ```typescript
     * const { latest } = await attestations.admin.latest({
     *   collectionId: 'coll_123',
     *   subjectType: 'container',
     *   subjectId:   'uuid-of-fridge',
     * })
     * // latest[0].attestationType === 'temperature'
     * // latest[0].latest.value === { celsius: 4.1 }
     * ```
     */
    export async function latest(named: { collectionId: string } & AttestationLatestOptions
    ): Promise<AttestationLatestResult> {
      checkArgs("attestations.admin.latest({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = buildAttestationQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations/latest${qs}`
      return request<AttestationLatestResult>(path)
    }

    /**
     * Verify the hash chain for a `(subjectType, subjectId, attestationType)` tuple (admin).
     *
     * Re-computes each `contentHash` and confirms it matches the stored value
     * and correctly references the previous record's hash.  A `valid: false`
     * result with `failedAt` indicates the first broken link.
     *
     * @param collectionId - Collection context
     * @param params - Query parameters; all three fields are required
     * @returns `ChainVerifyResult`
     *
     * @example
     * ```typescript
     * const result = await attestations.admin.verify({
     *   collectionId: 'coll_123',
     *   subjectType:     'container',
     *   subjectId:       'uuid-of-cask',
     *   attestationType: 'temperature',
     * })
     * if (!result.valid) {
     *   console.warn('Chain broken at', result.failedAt)
     * }
     * ```
     */
    export async function verify(named: { collectionId: string } & AttestationVerifyOptions
    ): Promise<ChainVerifyResult> {
      checkArgs("attestations.admin.verify({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = buildAttestationQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations/verify${qs}`
      return request<ChainVerifyResult>(path)
    }

    /**
     * Tree time-series summary — aggregates across an entire container subtree (admin).
     *
     * Performs a BFS traversal of the container hierarchy rooted at `subjectId`,
     * collects all descendant container IDs (and optionally their items), then
     * aggregates attestations across all of them.
     *
     * @param collectionId - Collection context
     * @param params - `subjectId` and `attestationType` are required;
     *   `subjectType` is implicitly `'container'`
     * @returns `{ summary: AttestationSummaryBucket[], subjectCount: number }`
     *
     * @example
     * ```typescript
     * const { summary, subjectCount } = await attestations.admin.treeSummary({
     *   collectionId: 'coll_123',
     *   subjectId:       'root-warehouse-uuid',
     *   attestationType: 'temperature',
     *   valueField:      'celsius',
     *   groupBy:         'hour',
     *   includeItems:    true,
     * })
     * console.log(`Aggregated over ${subjectCount} subjects`)
     * ```
     */
    export async function treeSummary(named: { collectionId: string } & AttestationTreeSummaryOptions
    ): Promise<AttestationTreeSummaryResult> {
      checkArgs("attestations.admin.treeSummary({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = buildAttestationQuery({ subjectType: 'container', ...params })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations/tree-summary${qs}`
      return request<AttestationTreeSummaryResult>(path)
    }

    /**
     * Tree latest snapshot — most-recent record per type across a container subtree (admin).
     *
     * Same BFS traversal as `treeSummary`, but returns the most-recent record
     * per `attestationType` aggregated across the entire subtree.
     *
     * @param collectionId - Collection context
     * @param params - `subjectId` is required; `subjectType` is implicitly `'container'`
     * @returns `{ latest: LatestAttestation[], subjectCount: number }`
     */
    export async function treeLatest(named: { collectionId: string } & AttestationTreeLatestOptions
    ): Promise<AttestationTreeLatestResult> {
      checkArgs("attestations.admin.treeLatest({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = buildAttestationQuery({ subjectType: 'container', ...params })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/attestations/tree-latest${qs}`
      return request<AttestationTreeLatestResult>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `attestations.adminIf(isAdmin).list(…)`. Always admin is `attestations.admin.list(…)`; always public is
   * `attestations.list(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof attestations
  export function adminIf(isAdmin: boolean): typeof admin | typeof attestations
  export function adminIf(isAdmin: boolean): typeof admin | typeof attestations {
    return pickAdmin('attestations', isAdmin, admin, attestations)
  }
}
