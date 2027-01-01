// src/types/interaction.ts

import type { IdField } from './common'
import type { ListOptions, OrderBy } from './list'

// Admin analytics inputs (Interactions)
/**
 * Options for interactions.admin.listEvents(): the filters, the time window (`from` / `to`), plus `limit` and
 * `cursor` to page the list.
 */
export interface InteractionEventListOptions extends ListOptions {
  userId?: string
  contactId?: string
  appId?: string
  interactionId?: string
  scope?: string
  interactionIds?: string[]
  broadcastId?: string
  outcome?: string | null
  from?: string
  to?: string
  includeDeleted?: boolean
  latestPerEventId?: boolean
  /** Sort by the event's time: `[{ timestamp: 'asc' }]` or `[{ timestamp: 'desc' }]`. */
  orderBy?: OrderBy<'timestamp'>
  /** Bring each event's interaction type along: `['interaction']`. */
  expand?: Array<'interaction'>
}

export interface AdminInteractionsCountsByOutcomeInput {
  appId?: string
  interactionId?: string
  scope?: string
  from?: string
  to?: string
  limit?: number
  dedupeLatest?: boolean
  idField?: IdField
}

export interface AdminInteractionsAggregateInput {
  appId?: string
  interactionId?: string
  interactionIds?: string[]
  scope?: string
  outcome?: string | null
  from?: string
  to?: string
  limit?: number
  dedupeLatest?: boolean
  groupBy: string
  aggregate: {
    field: string
    ops: Array<'count' | 'sum' | 'avg' | 'min' | 'max'>
  }
}

export interface AdminInteractionsAggregateResult {
  groupBy: string
  aggregate: {
    field: string
    ops: Array<'count' | 'sum' | 'avg' | 'min' | 'max'>
    dedupeLatest?: boolean
  }
  rows: AdminInteractionsAggregateRow[]
}

export interface AdminInteractionsAggregateRow {
  groupValue: string | null
  eventCount: number
  count?: number
  sum?: number
  avg?: number
  min?: number
  max?: number
}

// Deprecated: AdminActorIdsByInteractionRequest removed with flexible query endpoint

// Public analytics inputs (Interactions)
export interface PublicInteractionsCountsByOutcomeInput {
  appId: string
  interactionId: string
  scope?: string
  from?: string
  to?: string
  limit?: number
}

/**
 * Options for interactions.myInteractions(): the filters, the time window (`from` / `to`), plus
 * `limit` and `cursor` to page the list.
 */
export interface PublicInteractionsByUserInput extends ListOptions {
  appId?: string
  interactionId?: string
  from?: string
  to?: string
}

// BigQuery analytics rows (Interactions)
export interface InteractionEventRow {
  collectionId: string
  timestamp: string
  appId?: string
  interactionId?: string  // a link to a Interaction Object
  scope?: string       // a customizable string to segment interactions 
  broadcastId?: string
  userId?: string
  contactId?: string
  outcome?: string | null
  metadata?: Record<string, unknown>
  [k: string]: unknown
}

// Outcome summaries
export interface OutcomeCount { outcome: string | null; count: number }

// Append single interaction event (admin)
// Base for interaction event payloads to avoid duplication
export interface InteractionEventBase {
  collectionId: string,
  userId?: string
  contactId?: string
  interactionId: string
  scope?: string
  appId?: string
  broadcastId?: string
  journeyId?: string
  productId?: string
  proofId?: string
  variantId?: string
  batchId?: string
  source?: string,
  eventType?: string
  outcome?: string
  timestamp?: string
  metadata?: Record<string, unknown>
  [k: string]: any
}

export interface InteractionUpdateInput extends InteractionEventBase {
  eventId: string
  status?: 'active' | 'deleted'
}

/**
 * InteractionPermissions: configuration for public + authenticated interaction behavior.
 *
 * Stored under the `permissions` JSON for an interaction definition (Postgres `interactions` table).
 * These keys control whether submissions are allowed, visibility of summaries, and guardrails.
 */
export interface InteractionPermissions {
  /** Enable/disable submissions globally for this interaction (default: enabled). */
  enabled?: boolean

  /** Require an authenticated user to submit. If true, anonymous/public submissions are blocked. */
  requireAuth?: boolean

  /** Allow public (non-auth) submissions in general. */
  allowPublicSubmit?: boolean

  /** Allow anonymous submissions even without a session (subset of public). */
  allowAnonymousSubmit?: boolean

  /** Restrict submissions to matching origins (e.g., site domains). Uses substring match. */
  allowedOrigins?: string[]

  /** ISO datetime: submissions allowed at or after this time. */
  startAt?: string

  /** ISO datetime: submissions allowed up to and including this time. */
  endAt?: string

  /**
   * Enforce uniqueness per user: prevent duplicate submissions for this interaction.
   * If true, optionally use `uniquePerUserWindowSeconds` to scope the window.
   */
  uniquePerUser?: boolean

  /** Time window in seconds for uniqueness checks (e.g., 86400 for one day). */
  uniquePerUserWindowSeconds?: number

  /** Optional outcome tag used when checking duplicates (e.g., "submitted"). */
  uniqueOutcome?: string

  /**
   * Public summary visibility (counts, aggregates) without auth.
   * If false, summaries require `allowAuthenticatedSummary` + user auth.
   */
  allowPublicSummary?: boolean

  /**
   * Authenticated summary visibility (counts, aggregates) when user is signed in.
   */
  allowAuthenticatedSummary?: boolean

  /** Allow an authenticated user to read their own interaction history via the public API. */
  allowOwnRead?: boolean

  /** Reject a second submission that carries the same `anonId` in metadata. */
  uniquePerAnonId?: boolean

  /**
   * Time window in seconds for `uniquePerAnonId` enforcement.
   * `0` or omitted means all-time deduplication.
   */
  uniquePerAnonIdWindowSeconds?: number
}

export interface InteractionDisplay {
  title?: string
  description?: string
  icon?: string
  color?: string
}

/** The permission flags a visitor may see. */
export type PublicInteractionPermissions = Pick<InteractionPermissions,
  'enabled' | 'requireAuth' | 'allowPublicSubmit' | 'allowAnonymousSubmit' | 'uniquePerUser' | 'uniquePerAnonId' |
  'allowPublicSummary' | 'allowAuthenticatedSummary' | 'allowOwnRead' | 'startAt' | 'endAt'>

/** An interaction type as a visitor gets it: how it is shown and what it allows. */
export interface InteractionType {
  id?: string
  collectionId: string
  appId: string
  permissions?: PublicInteractionPermissions
  data?: {
    display?: InteractionDisplay
    scopes?: Record<string, InteractionDisplay>
    interactionType?: string
  }
  createdAt: string
}

/** What the business gets: every permission, the effects and the rest of `data`. */
export interface AdminInteractionType extends InteractionType {
  permissions?: InteractionPermissions
  data?: {
    display?: InteractionDisplay
    scopes?: Record<string, InteractionDisplay>
    interactionType?: string
    effects?: InteractionEffect[]
    [key: string]: unknown
  }
}

/**
 * Body for interactions.admin.create(). The SERVER mints the type's id (a UUID) — read it from the
 * returned record. Prefer interactions.admin.ensureType(), which also finds an existing type by its key.
 */
export interface InteractionTypeInput {
  /** @deprecated Ignored — the server mints the id. Use the `id` of the returned record (or ensureType). */
  id?: string
  appId: string
  permissions?: InteractionPermissions
  data?: Record<string, unknown>
}

/** Input for interactions.admin.ensureType(): find this app's type by `key`, or create it. */
export interface EnsureInteractionTypeInput {
  appId: string
  /** Your readable, stable name for the type, e.g. 'vote' — stored as data.interactionType. NOT the id. */
  key: string
  permissions?: InteractionPermissions
  display?: InteractionDisplay
  /** Extra definition data (e.g. effects); merged under data alongside interactionType/display. */
  data?: Record<string, unknown>
}

export interface InteractionTypeUpdateInput {
  appId?: string
  permissions?: InteractionPermissions
  data?: Record<string, unknown>
}

/** Options for interactions.admin.list() / publicList(): `limit` and `cursor` page the list. */
export interface InteractionTypeListOptions extends ListOptions {
  appId?: string
}

export interface SubmitInteractionResult {
  success: true
  eventId: string
}

/**
 * Why an event was refused: the `details` of the error `interactions.submitPublicEvent` throws (a
 * `SmartlinksApiError` with `errorCode` `FORBIDDEN`). `duplicate` is a signed-in person who has already
 * done it, `duplicate_anon` the same browser.
 */
export interface SubmitInteractionError {
  reason:
    | 'not_public'
    | 'auth_required'
    | 'duplicate'
    | 'duplicate_anon'
    | 'disabled'
    | 'before_start'
    | 'after_end'
    | 'origin_forbidden'
    | 'entitlement_denied'
    | 'entitlement_misconfigured'
}

// ---------------------------------------------------------------------------
// Interaction Effects
// ---------------------------------------------------------------------------

export type EffectType =
  | 'loyalty'
  | 'transactional'
  | 'webhook'
  | 'tag'
  | 'appRecord'
  | 'segment'

export interface InteractionEffect {
  type: EffectType
  config?: EffectConfig
  /**
   * `'confirmed'`: run only for an event a signed-in person made (it has a `userId`). Use it for anything
   * that sends to the person or rewards them, so a typed email can't trigger it for someone else.
   * Default: runs for every event.
   */
  requires?: 'confirmed'
}

export type EffectConfig =
  | LoyaltyEffectConfig
  | TransactionalEffectConfig
  | WebhookEffectConfig
  | TagEffectConfig
  | AppRecordEffectConfig
  | SegmentEffectConfig

/** No config required — earning rules are driven by the interactionId */
export interface LoyaltyEffectConfig {
  [key: string]: never
}

export interface TransactionalEffectConfig {
  /** Required. Firestore template ID */
  templateId: string
  /**
   * Channel to use.
   * Default: 'preferred' — auto-selects the contact's best available channel.
   */
  channel?: 'email' | 'sms' | 'push' | 'whatsapp' | 'wallet' | 'preferred'
  /** Additional Liquid variables. Supports {{token}} interpolation. */
  props?: Record<string, unknown>
  /** Hydration directives. productId/proofId default to the event's own values. */
  include?: {
    productId?: string
    proofId?:   string
    user?:      boolean
    appCase?:   string
    appThread?: string
    appRecord?: string
  }
  /** Override the appId logged on the comms event row. */
  appId?: string
}

export interface WebhookEffectConfig {
  /** Required. Target URL. Supports {{token}} interpolation. */
  url: string
  /** HTTP verb. Default: 'POST' */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Additional HTTP headers. Supports {{token}} interpolation on values. */
  headers?: Record<string, string>
  /** JSON body template. Supports {{token}} interpolation on string values. */
  body?: Record<string, unknown>
  /** Request timeout in milliseconds. Default: 10000 */
  timeout?: number
}

export interface TagEffectConfig {
  /** One or more tag strings to add or remove. Supports {{token}} interpolation. */
  tags: string[]
  /** Default: 'add' */
  action?: 'add' | 'remove'
}

export interface AppRecordEffectConfig {
  /** Override the appId for the created record. */
  appId?: string
  /** Record type identifier. Default: 'default' */
  recordType?: string
  /**
   * Singleton cardinality key. At most one record per recordType+singletonPer will
   * exist per scope. Common values: 'contact', 'product', 'proof', 'global'
   */
  singletonPer?: string
  /** Data object stored on the record. Supports {{token}} interpolation. */
  data?: Record<string, unknown>
  /** Override scope anchors. Defaults to the event's own ids. */
  anchors?: {
    productId?: string
    proofId?:   string
    variantId?: string
    batchId?:   string
  }
}

export interface SegmentEffectConfig {
  /** Required. UUID of the static segment to modify */
  segmentId: string
  /** Default: 'add' */
  action?: 'add' | 'remove'
}

/** Shape of the event context used for {{token}} interpolation in effect configs */
export interface InteractionEventContext {
  eventId:       string | null
  collectionId:  string
  appId:         string | null
  interactionId: string | null
  contactId:     string | null
  userId:        string | null
  productId:     string | null
  proofId:       string | null
  variantId:     string | null
  batchId:       string | null
  outcome:       string | null
  eventType:     string | null
  source:        string | null
  timestamp:     string | null
  metadata:      Record<string, unknown>
  broadcastId:   string | null
  journeyId:     string | null
}
