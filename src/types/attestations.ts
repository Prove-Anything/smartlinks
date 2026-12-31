/**
 * Attestations API Types — Postgres-backed (v2)
 *
 * These types support the new append-only, tamper-evident attestation system
 * which is polymorphic over subject types (container, proof, product, tag, etc.),
 * exposes three data-visibility zones, and maintains a SHA-256 hash chain for
 * cryptographic integrity verification.
 *
 * @see docs/attestations.md
 */

import type { ListResult, ListOptions, DateRange } from './list'

// ─── Shared primitives ────────────────────────────────────────────────────────

/** Types of entities that can be the subject of an attestation. */
export type AttestationSubjectType =
  | 'container'
  | 'proof'
  | 'product'
  | 'tag'
  | 'serial'
  | 'order_item'
  | string

/**
 * Per-record visibility.  Set once at write time; never changed.
 * - `'public'`  — visible to any caller
 * - `'owner'`   — visible when the caller is the subject owner (Firebase ID token required)
 * - `'admin'`   — visible to admin callers only
 */
export type AttestationVisibility = 'public' | 'owner' | 'admin'

/**
 * Moderation state of an attestation (separate from {@link AttestationVisibility}).
 * - `'approved'` — live; follows its declared visibility (the default)
 * - `'pending'`  — awaiting owner review; returned only to its author and to
 *   owner/admin audiences, never to the public, whatever its target visibility
 * - `'rejected'` — owner declined; author + admin only
 */
export type AttestationModerationStatus = 'approved' | 'pending' | 'rejected'

/**
 * Resolved audience tier returned by public endpoints.
 * Tells the client which data zones are populated in the response.
 */
export type AttestationAudience = 'public' | 'owner' | 'admin'

/** Granularity used by the time-series summary endpoints. */
export type AttestationGroupBy = 'hour' | 'day' | 'week' | 'month'

// ─── Core entity ──────────────────────────────────────────────────────────────

/**
 * A single Postgres-backed attestation record.
 *
 * Records are **append-only** — they must never be updated or deleted.
 * The `contentHash` / `prevHash` pair forms a tamper-evident chain keyed on
 * `(subjectType, subjectId, attestationType)`.  Use `/verify` to confirm
 * integrity of an entire chain.
 */
export interface Attestation {
  /** UUID primary key */
  id: string
  orgId: string
  collectionId: string
  /** Kind of entity this attestation describes */
  subjectType: AttestationSubjectType
  /** UUID or identifier of the subject */
  subjectId: string
  /** Domain-specific label, e.g. `'temperature'`, `'abv'`, `'angel_share'` */
  attestationType: string
  /** ISO 8601 — the real-world time when the recorded fact was true */
  recordedAt: string
  /** Per-record visibility; governs which audience tiers can read this record */
  visibility: AttestationVisibility
  /** Public data zone — visible at all audience tiers */
  value?: Record<string, any>
  /** Owner-tier data zone — stripped unless `audience >= 'owner'` */
  ownerData?: Record<string, any>
  /** Admin-tier data zone — stripped unless `audience === 'admin'` */
  adminData?: Record<string, any>
  /** Measurement unit, e.g. `'°C'`, `'%rh'`, `'L'`, `'ABV%'` */
  unit?: string
  /** Source system or sensor identifier */
  source?: string
  /** User ID or service account that recorded the fact */
  authorId?: string
  /**
   * When authored under a `contribute` grant (rather than by identity), the id of
   * the granting token — provenance for a contributed record. `null`/absent for
   * owner/admin/identity writes.
   */
  grantId?: string | null
  /**
   * Moderation gate, orthogonal to {@link visibility} and excluded from the hash
   * chain. `'approved'` (default) is live; `'pending'` is held for owner review
   * (visible only to its author and owner/admin audiences); `'rejected'` was
   * declined. Contributions under a `moderate` grant start `'pending'`.
   */
  moderationStatus?: AttestationModerationStatus
  /** Arbitrary extra metadata */
  metadata?: Record<string, any>
  /** SHA-256 digest of this record (includes `prevHash`) */
  contentHash: string
  /** `contentHash` of the preceding record in this chain, if any */
  prevHash?: string
  /** ISO 8601 — database insertion timestamp */
  createdAt: string
}

// ─── Derived / computed shapes ────────────────────────────────────────────────

/**
 * Returned by `/latest` — one entry per `attestationType`, containing the
 * single most-recent record for that type.
 */
export interface LatestAttestation {
  attestationType: string
  latest: Attestation
}

/**
 * One time-bucket returned by `/summary`.
 * `period` format depends on `groupBy`:
 * - `'hour'`  → `"2025-04-15T14:00:00Z"`
 * - `'day'`   → `"2025-04-15"`
 * - `'week'`  → `"2025-W16"`
 * - `'month'` → `"2025-04"`
 */
export interface AttestationSummaryBucket {
  period: string
  count: number
  /** Aggregated value fields for this bucket (present when `valueField` is requested) */
  values?: Record<string, any>
}

/**
 * Returned by `/verify` — result of re-computing and validating the full
 * hash chain for a `(subjectType, subjectId, attestationType)` tuple.
 */
export interface ChainVerifyResult {
  valid: boolean
  checkedCount: number
  /** ID of the first broken link; present only when `valid` is `false` */
  failedAt?: string
  message: string
}

// ─── Request / input shapes ───────────────────────────────────────────────────

/**
 * Request body for creating a single attestation (admin endpoint).
 *
 * Required: `subjectType`, `subjectId`, `attestationType`.
 */
export interface AttestationInput {
  /** Required — type of entity this attestation describes */
  subjectType: AttestationSubjectType
  /** Required — UUID or identifier of the subject */
  subjectId: string
  /**
   * The item's product, for `subjectType: 'proof'`. Item ids repeat between products: always send it.
   */
  productId?: string
  /** Required — domain label for this measurement/fact */
  attestationType: string
  /** ISO 8601; defaults to `now()` when omitted */
  recordedAt?: string
  /** Default `'public'` */
  visibility?: AttestationVisibility
  /** Public data zone */
  value?: Record<string, any>
  /** Owner-tier data zone */
  ownerData?: Record<string, any>
  /** Admin-tier data zone */
  adminData?: Record<string, any>
  unit?: string
  source?: string
  authorId?: string
  metadata?: Record<string, any>
}

/**
 * Public attestation write input, used by {@link attestations.create}.
 *
 * Authorised two ways, same input shape (the server decides from the request):
 *   1. the proof OWNER (Firebase ID token) adds an attestation to their own item;
 *   2. a holder of a `contribute`-scope grant adds one — set the grant token with
 *      `setGrantToken(token)` first; for a public-link (anonymous) grant, pass
 *      `guestName` for attribution.
 *
 * Restricted vs {@link AttestationInput}: no `adminData` (business-only
 * zone), `visibility` limited to `'public' | 'owner'`, and `authorId` / `grantId`
 * are server-stamped (so they're omitted here). If the contribute grant was issued
 * with `moderate: true`, the created record comes back `moderationStatus: 'pending'`.
 */
export interface OwnerAttestationInput {
  subjectType: AttestationSubjectType
  subjectId: string
  /**
   * The item's product, for `subjectType: 'proof'`. Item ids repeat between products: always send it.
   * Without it the entry goes to the caller's own item with that id, and someone who owns several of them,
   * but not all, gets 400 `AMBIGUOUS_ITEM`.
   */
  productId?: string
  attestationType: string
  recordedAt?: string
  /** `'public'` | `'owner'` only — defaults to `'owner'`. */
  visibility?: 'public' | 'owner'
  value?: Record<string, any>
  ownerData?: Record<string, any>
  unit?: string
  source?: string
  metadata?: Record<string, any>
  /**
   * Attribution for an anonymous (public-link) contribute-grant write. Ignored
   * for owner writes and for named-grant writes (attributed to the signed-in uid).
   */
  guestName?: string
}

/** Owner/admin decision on a pending contributed attestation. */
export interface ModerateAttestationInput {
  decision: 'approve' | 'reject'
}

export interface ModerateAttestationResult {
  attestation: Attestation
}

// ─── Response shapes ──────────────────────────────────────────────────────────

/** What `attestations.admin.list` returns: `{ items, nextCursor }`. */
export type AttestationListResult = ListResult<Attestation>

export interface OwnerAttestationCreateResult {
  attestation: Attestation
}

/** What `attestations.list` and `publicContainerList` return: `{ items, nextCursor, audience }`. */
export interface PublicListAttestationsResult extends ListResult<Attestation> {
  /** Resolved audience tier; governs which data zones are populated */
  audience: AttestationAudience
}

export interface AttestationSummaryResult {
  summary: AttestationSummaryBucket[]
}

export interface PublicAttestationSummaryResult {
  summary: AttestationSummaryBucket[]
  audience: 'public'
}

export interface AttestationLatestResult {
  latest: LatestAttestation[]
}

export interface PublicAttestationLatestResult {
  latest: LatestAttestation[]
  audience: AttestationAudience
}

export interface AttestationTreeSummaryResult {
  summary: AttestationSummaryBucket[]
  /** Number of distinct subjects aggregated in this response */
  subjectCount: number
}

export interface PublicAttestationTreeSummaryResult {
  summary: AttestationSummaryBucket[]
  audience: 'public'
  subjectCount: number
}

export interface AttestationTreeLatestResult {
  latest: LatestAttestation[]
  subjectCount: number
}

export interface PublicAttestationTreeLatestResult {
  latest: LatestAttestation[]
  audience: 'public'
  subjectCount: number
}

// ─── Query-parameter shapes ───────────────────────────────────────────────────

/**
 * Which product's item is meant, on the public reads of a `proof`. Item ids repeat between products, so
 * item `1` of one product is not item `1` of another. Without it, the answer covers every item with that id.
 */
export interface AttestationItemOptions {
  /** The item's product. Always send it with `subjectType: 'proof'`. */
  productId?: string
}

/** Paging is `limit` (default 100) and `cursor`: pass the previous page's `nextCursor`. */
export interface AttestationListOptions extends ListOptions {
  /** Required */
  subjectType: AttestationSubjectType
  /** Required */
  subjectId: string
  attestationType?: string
  /**
   * Filter by moderation state. Primarily for the owner review queue
   * (`moderationStatus: 'pending'`). ANDs with the server's audience gate, so a
   * public caller can never use it to widen access.
   */
  moderationStatus?: AttestationModerationStatus
  /** Recorded on or after `gte`, on or before `lte` (both inclusive). */
  recordedAt?: DateRange
}

/**
 * What `attestations.admin.list` takes: a subject (`subjectType` with `subjectId`), or an `attestationType` alone
 * for that kind of record across every subject, newest first.
 */
export type AdminAttestationListOptions = Omit<AttestationListOptions, 'subjectType' | 'subjectId'>
  & Partial<Pick<AttestationListOptions, 'subjectType' | 'subjectId'>>

export interface AttestationSummaryOptions {
  /** Required */
  subjectType: AttestationSubjectType
  /** Required */
  subjectId: string
  /** Required */
  attestationType: string
  /** Dot-path inside `value` to aggregate, e.g. `'celsius'` */
  valueField?: string
  /** Default `'day'` */
  groupBy?: AttestationGroupBy
  /** When it was recorded: `{ gte, lte }`, the same as on the list. */
  recordedAt?: DateRange
  /** Max number of buckets; default 200 */
  limit?: number
}

export interface AttestationLatestOptions {
  /** Required */
  subjectType: AttestationSubjectType
  /** Required */
  subjectId: string
}

export interface AttestationVerifyOptions {
  /** Required */
  subjectType: AttestationSubjectType
  /** Required */
  subjectId: string
  /** Required */
  attestationType: string
}

export interface AttestationTreeSummaryOptions {
  /** Required — root container UUID */
  subjectId: string
  /** Required */
  attestationType: string
  valueField?: string
  /** Default `'day'` */
  groupBy?: AttestationGroupBy
  /** When it was recorded: `{ gte, lte }`, the same as on the list. */
  recordedAt?: DateRange
  /** Max number of buckets; default 200 */
  limit?: number
  /** Include container items in BFS traversal; default `true` */
  includeItems?: boolean
}

export interface AttestationTreeLatestOptions {
  /** Required — root container UUID */
  subjectId: string
  /** Include container items in BFS traversal; default `true` */
  includeItems?: boolean
}
