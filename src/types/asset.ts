import type { ListOptions, OrderBy } from './list'

/**
 * Slim reference to an asset embedded inside product and collection documents.
 * Use `assets.get()` with the `id` to retrieve the full `Asset` record.
 */
export interface AssetRef {
  /** Postgres UUID — use to fetch the full Asset */
  id: string
  /** CDN URL of the original file */
  url: string
  /** WebP thumbnail URL (max 512px longest edge), or null if not yet generated */
  thumbnail: string | null
}

/**
 * A previous file version recorded when `replace` is called on an asset.
 */
export interface AssetVersion {
  url: string
  mimeType: string | null
  fileType: string | null
  size: number | null
  hash: string | null
  thumbnail: string | null
  replacedAt: string
  replacedBy: string | null
}

/**
 * Full Asset object as returned by the platform.
 */
export interface Asset {
  // Identity
  /** Postgres UUID — stable permanent identifier */
  id: string
  /** Owning collection */
  collectionId: string
  /** Set when scoped to a product */
  productId: string | null
  /** Set when scoped to a proof (ledger entry) */
  proofId: string | null
  /** App that owns this asset, e.g. 'homepage' */
  appId: string | null

  // File
  /**
   * Address of the asset's current **file**. Versioned: it changes when the file is replaced (the old one moves
   * to `versions[]`). For static content, use `assetUrl` instead.
   */
  url: string | null
  /**
   * Who can open the file. `public` (the default): anyone with its address, which lasts. `private`: nobody without
   * a link the API hands out (docs/private-assets.md). A private asset answers `url: null`, `assetUrl: null`,
   * `thumbnail: null` and no `versions`; read it through `link`, a record's `{ $asset }` reference, or
   * {@link assets.link}.
   */
  access: AssetAccess
  /**
   * A private asset's link, on the answers that carry one: the upload that made it, and a proof's file list for its
   * owner side. It stops working at `expiresAt`; never store it.
   */
  link?: AssetLink
  /**
   * The **asset's** own address: `https://cdn.smartlinks.app/sites/{collectionId}/a/{assetId}`.
   *
   * It's the address of the asset (the named thing, e.g. "Hero image"), not of one file. It always serves the
   * asset's current file: replace the file and everything using `assetUrl` shows the new one, with no redeploy
   * and no extra API call (the CDN copy is cleared; browsers re-check within a minute). Deleting the asset takes
   * the address down; restoring it brings it back.
   *
   * Use it in static content: a built site's HTML and CSS, emails, banners. Product and collection images are
   * different: they are references in the record (`AssetRef`), and a new image is a record change.
   *
   * `null` for a private asset, for an outside link, and for an asset made before asset addresses existed until it's given one
   * ({@link assets.admin.ensureAssetUrl}).
   */
  assetUrl: string | null
  /**
   * CDN URL of the WebP thumbnail (max 512px longest edge, no crop).
   * Always .webp — null until thumbnail generation has run, and always null for a private asset (see `link`).
   */
  thumbnail: string | null
  /** Original filename */
  name: string
  /** Filename without extension */
  cleanName: string | null
  /** Broad asset classification */
  assetType: 'Image' | 'Video' | 'Audio' | 'Document'
  /** File extension, e.g. 'jpg' */
  fileType: string | null
  /** Alias for fileType (compat) */
  type: string | null
  /** MIME type, e.g. 'image/jpeg' */
  mimeType: string | null
  /** Alias for mimeType (compat) */
  contentType: string | null
  /** File size in bytes */
  size: number | null
  /** Width in pixels (images only) */
  width: number | null
  /** Height in pixels (images only) */
  height: number | null
  /** SHA-256 of file content */
  hash: string | null

  // Organisation
  /** Arbitrary string labels for filtering */
  labels: string[]
  /**
   * One line that says what the file shows, written or accepted by a person: the default alt text for a
   * picture. `null` when it has none. Set it with {@link assets.admin.update}; accept a suggested one with
   * {@link assets.admin.decideSuggestions}.
   */
  description: string | null
  metadata: Record<string, any>
  /** Previous file versions, populated by replace */
  versions: AssetVersion[]

  // Files (see `files`)
  /** `temporary` files are removed at `expiresAt` and stay out of asset lists. Default `permanent`. */
  retention?: 'permanent' | 'temporary'
  /** When a temporary file goes. */
  expiresAt?: string | null
  /** Where it came from: uploaded, fetched from an address, extracted from another file, or made by something. */
  origin?: 'upload' | 'fetched' | 'derived' | 'generated'
  /** What it is a copy or extract of (an address key, or `<fileId>:<variant>:<version>`). */
  sourceKey?: string | null
  /** The file this was extracted from. */
  derivedFromId?: string | null
  /** How it was extracted: `text`, `markdown`, `ocr`, `json`. */
  variant?: string | null

  // Lifecycle
  status: AssetStatus
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

/** An asset as the business sees it (`assets.admin.*`): the public asset, plus who uploaded it. */
export interface AdminAsset extends Asset {
  /** User id of the admin who uploaded it. */
  uploadedBy: string | null
  /** Contact id, for a public or token upload. */
  uploaderContactId: string | null
  /** The upload token used, for a public upload. */
  uploadTokenId: string | null
  /** Address it was uploaded from. */
  uploaderIp: string | null
  /**
   * Tags and a description an AI model suggested and nobody has accepted or dismissed yet; `null` when nothing
   * waits. Suggested tags are not in `labels` until accepted, so tag filters and share rules ignore them; the
   * library search (`q`) does find them. Deal with them through {@link assets.admin.decideSuggestions}.
   */
  suggested: AssetSuggestions | null
  /**
   * Asset management (a paid add-on): where the file is in the business's approval. `'none'` when
   * approval doesn't apply to it. See docs/asset-management.md.
   */
  reviewState?: AssetReviewState
  /** Asset management: when the business's right to use the file ends. Past it, the asset address is withdrawn. */
  rightsUntil?: string | null
  /** Asset management: the current approval step, due date, note and last comment. */
  review?: AssetReview
  /** Asset management: the licence details that go with `rightsUntil`. */
  rights?: AssetRights
  /** Asset management: the business's own fields, by key (see `AssetManagementSettings.fields`). */
  fields?: Record<string, string | number | null>
}

// ---------------------------------------------------------------------------
// Admin upload / list / get / remove options (legacy scope-based interface)
// ---------------------------------------------------------------------------

/**
 * Where an asset belongs: the collection itself, one of its products (`productId`), or one proof of a
 * product (`productId` and `proofId`).
 */
export interface AssetPlace {
  collectionId: string
  productId?: string
  proofId?: string
}

export interface UploadAssetOptions extends AssetPlace {
  /** The file to upload (from input[type="file"] or drag-drop) */
  file: File
  
  
  /** Optional: Custom filename (defaults to file.name) */
  name?: string
  
  /** Optional: Custom metadata to store with the asset */
  metadata?: Record<string, any>
  
  /** Optional: Progress callback (0-100) */
  onProgress?: (percent: number) => void
  
  /** Optional: App ID for scoping to a specific microapp */
  appId?: string


  /** Optional: Abort the in-flight upload (browser fetch/XHR only) */
  signal?: AbortSignal

  /**
   * Keep the file private: its bytes go where only the API can read them, it gets no lasting address, and it is
   * opened only through links that expire (docs/private-assets.md). The answer has `access: 'private'`,
   * `url: null` and a `link`. Store `{ $asset: asset.id }` ({@link RecordAssetRef}), never the link.
   * A private file can't be replaced (409 `PRIVATE_ASSET_REPLACE`); upload a new one.
   *
   * Uploaded by the business (`assets.admin.upload`) with an `appId` on a collection scope, it's one of that app's
   * own files, such as what the Shop sells as downloads: only the business's admins (`assets.admin.link`, logged)
   * and that app's server code (`ctx.sl.assets`) open it, and the app hands out links to whoever should have it.
   */
  private?: boolean
}

/**
 * Options for uploading an asset from a URL.
 * The server will fetch the file from the URL and store it in your CDN.
 */
export interface UploadFromUrlOptions extends AssetPlace {
  /** The URL of the file to fetch and upload */
  url: string
  
  
  /** Optional: Storage folder ('images', 'videos', 'documents') */
  folder?: 'images' | 'videos' | 'documents'
  
  /** Optional: Custom metadata to store with the asset */
  metadata?: Record<string, any>
  
  /** Optional: App ID for scoping to a specific microapp */
  appId?: string
  
}

/** `assets.list` options: the scope, an optional app, and paging (`limit`, 50 unless you say, and `cursor`). */
export interface AssetListOptions extends ListOptions, AssetPlace {

  /** Filter by app ID */
  appId?: string
}

// ---------------------------------------------------------------------------
// Admin asset management — flat collection-scoped options
// ---------------------------------------------------------------------------

/**
 * Where an asset stands. A public upload to an app that needs review starts `pending_review` and stays out of
 * public lists until the business approves it (`assets.admin.approve`) or rejects it (`assets.admin.reject`).
 */
export type AssetStatus = 'active' | 'pending_review' | 'approved' | 'rejected' | 'deleted'

export interface AdminListAssetsOptions extends ListOptions {
  collectionId: string
  productId?: string
  proofId?: string
  appId?: string
  assetType?: 'Image' | 'Video' | 'Audio' | 'Document'
  /** Comma-separated label filter (any match) */
  labels?: string
  /**
   * Free text, searched on the server over the whole library: every word must be in the file's name, a tag,
   * its description, or a suggested tag or description.
   */
  q?: string
  /** What to sort by: `[{ name: 'asc' }]`. */
  orderBy?: OrderBy<'createdAt' | 'name' | 'size' | 'assetType'>
  /**
   * Also list files that are normally left out: `temporary` (not kept yet) and `derived` (text, Markdown or fields
   * extracted from another file), and `private` (private uploads, such as customers' photos: the moderation view).
   * Lists show only what people put there, and nothing private, unless asked.
   */
  include?: Array<'temporary' | 'derived' | 'private'>
  /** Only assets in this state, or one of these: `'pending_review'` lists the uploads waiting for a decision. */
  status?: AssetStatus | AssetStatus[]
  /**
   * Asset management: only files in these approval states. A picker that may only offer usable files
   * while the business requires approval asks for `['none', 'approved']`.
   */
  reviewState?: AssetReviewState | AssetReviewState[]
}

export interface AssetUpdateOptions {
  collectionId: string
  name?: string
  appId?: string
  labels?: string[]
  /**
   * The file's description (a picture's default alt text), in a person's own words: one line, at most 500
   * characters. `''` clears it. Saving one deals with a suggested description: it is no longer offered.
   */
  description?: string
  metadata?: Record<string, any>
  /** Manually override the thumbnail URL */
  thumbnail?: string
}

export interface ReplaceAssetFileOptions {
  collectionId: string
  file: File
  onProgress?: (percent: number) => void
}

export interface AssetDeleteOptions {
  collectionId: string
  /** Days before the file is purged from CDN (default 30) */
  graceDays?: number
}

export interface BulkDeleteAssetsOptions {
  collectionId: string
  assetIds: string[]
  graceDays?: number
}

// ---------------------------------------------------------------------------
// Public (token-based) uploads
// ---------------------------------------------------------------------------

/**
 * The policy `requestUploadToken` goes by: the `uploadPolicy` key of the app's config for the collection,
 * saved with `appConfiguration.setConfig({ collectionId, appId, config: { uploadPolicy: { … } } })`.
 * It is the app's config at collection scope only: a product's config and the app's own defaults are not read.
 */
export interface UploadPolicyConfig {
  /** Visitors' uploads are refused (403) unless this is true. */
  enabled: boolean
  /** Who may ask for a token. Default 'anonymous'. */
  requireLevel?: 'anonymous' | 'contact' | 'owner'
  /** Default `['image/*']`. */
  allowedMimeTypes?: string[]
  /** Default 5 MB. */
  maxFileSizeBytes?: number
  /** Uploads start as `pending_review` unless this is false. */
  reviewRequired?: boolean
  /** How long a token lasts. Default 900 (15 minutes). */
  tokenTtlSeconds?: number
  /** Default 1. */
  maxUsesPerToken?: number
  /**
   * True makes every upload through this policy a private asset: its file is kept out of the public
   * store and is opened through `assets.link` (docs/private-assets.md). The policy decides, never the uploader.
   */
  private?: boolean
}

export interface RequestUploadTokenOptions {
  collectionId: string
  /** The app whose config for this collection holds the `uploadPolicy` ({@link UploadPolicyConfig}). */
  appId: string
  productId?: string
  proofId?: string
}

export interface UploadTokenPolicy {
  requireLevel: 'anonymous' | 'contact' | 'owner'
  allowedMimeTypes: string[]
  maxFileSizeBytes: number
  /** When true, asset is created with status 'pending_review' */
  reviewRequired: boolean
  productId: string | null
  proofId: string | null
  /** Present (true) when the policy makes uploads private assets. */
  private?: true
}

export interface UploadTokenResult {
  /** Pass as the X-Upload-Token header when uploading */
  tokenId: string
  expiresAt: string
  policy: UploadTokenPolicy
}

export interface PublicTokenUploadOptions {
  collectionId: string
  /** Token ID returned by requestUploadToken */
  tokenId: string
  file: File
  name?: string
  metadata?: Record<string, any>
  onProgress?: (percent: number) => void
}

// ---------------------------------------------------------------------------
// Resumable uploads (large files, e.g. video) — GCS-backed
// ---------------------------------------------------------------------------

/**
 * Options for opening a resumable upload. Mirrors {@link UploadAssetOptions}
 * but the transfer is chunked directly to storage and can be paused/resumed,
 * including after a page reload or app restart.
 */
export interface ResumableUploadCreateOptions extends AssetPlace {
  file: File
  name?: string
  metadata?: Record<string, any>
  appId?: string
  /**
   * Upload token id (from {@link requestUploadToken}) for public/unauthenticated
   * uploads. When provided, the public resumable route is used.
   */
  token?: string
  /**
   * Replace this asset's file instead of creating a new asset (admin). The id and `assetUrl` stay the same,
   * so everything using `assetUrl` shows the new file; the previous file goes into `versions[]`. Any size —
   * use this to replace a large video. Not for a private asset.
   */
  replaceAssetId?: string

  /**
   * Keep the file private (with an upload `token`, the app's upload policy decides instead): its bytes go where only the API can read them, it gets no lasting address, and it is
   * opened only through links that expire (docs/private-assets.md). The answer has `access: 'private'`,
   * `url: null` and a `link`. Store `{ $asset: asset.id }` ({@link RecordAssetRef}), never the link.
   * A private file can't be replaced (409 `PRIVATE_ASSET_REPLACE`); upload a new one.
   *
   * Uploaded by the business (`assets.admin.upload`) with an `appId` on a collection scope, it's one of that app's
   * own files, such as what the Shop sells as downloads: only the business's admins (`assets.admin.link`, logged)
   * and that app's server code (`ctx.sl.assets`) open it, and the app hands out links to whoever should have it.
   */
  private?: boolean
}

export interface ResumableStartOptions {
  /** Progress callback (0-100), driven by bytes confirmed by storage. */
  onProgress?: (percent: number) => void
  /** Abort the in-flight transfer. */
  signal?: AbortSignal
}

/**
 * A handle to a resumable upload. `id` is durable — persist it (e.g. in
 * IndexedDB) alongside a reference to the file and pass it to
 * {@link assets.resumeUpload} after a reload to continue mid-file.
 */
export interface ResumableUploadHandle {
  /** Durable, persistable upload id (survives reload/app restart). */
  readonly id: string
  /** Total bytes of the file being uploaded. */
  readonly size: number
  /** Begin (or continue) uploading, resuming from the storage offset. */
  start(options?: ResumableStartOptions): Promise<Asset>
  /** Pause after the current chunk. */
  pause(): void
  /** Resume a paused transfer. */
  resume(options?: ResumableStartOptions): Promise<Asset>
}

// ---------------------------------------------------------------------------
// Private assets (docs/private-assets.md)
// ---------------------------------------------------------------------------

/** Who can open an asset's file: anyone with its lasting address (`public`), or only through links (`private`). */
export type AssetAccess = 'public' | 'private'

/**
 * A link to a private asset's files. Every address in it stops working at `expiresAt` (about an hour for a page,
 * 15 minutes for an admin's look, never more than a day). Show it; never store it, send it in an email or put it in
 * a record. When it has expired, read the record again or call {@link assets.link}.
 */
export interface AssetLink {
  /** The file itself. */
  url: string
  /** Its 512px WebP thumbnail (images, once made). */
  thumbnail?: string
  /** A video's poster still, when it has one. */
  poster?: string
  /** When the link stops working (ISO 8601). */
  expiresAt: string
}

/**
 * What `assets.admin.link` answers: a private asset's link, or for a public asset its lasting address, marked
 * `permanent: true` and with no `expiresAt`.
 */
export interface AdminAssetLink extends Omit<AssetLink, 'expiresAt'> {
  /** When the link stops working (ISO 8601). Absent for a public asset's lasting address. */
  expiresAt?: string
  /** The asset is public and `url` is its lasting address. */
  permanent?: true
}

/**
 * A pointer to an asset, stored in an app record's `data`, `owner` or `admin` (or a proof value). Store just
 * `{ $asset: id }` ({@link assetRef}); never a URL. Every time the API answers the record it fills the reference in
 * for whoever is reading:
 *
 * - a private asset the reader may open gets a fresh `url` (and `thumbnail` / `poster`) with `expiresAt`;
 * - a public asset gets its lasting `url` (its `assetUrl`) and `thumbnail`, with no `expiresAt`;
 * - a private asset on another proof, or one the reader may not open, comes back with `access: 'private'` and no
 *   `url`; an id that isn't there comes back bare.
 *
 * On every write the API removes the filled-in fields and keeps only `$asset`, so the record can be saved back as it
 * came. A private asset may only be pointed at from a record on its own proof, by the proof's owner or editor or the
 * person who uploaded it; anything else is refused (422 `PRIVATE_ASSET_NOT_YOURS`).
 *
 * (Not to be confused with {@link AssetRef}, the `{ id, url, thumbnail }` a product or collection image carries.)
 */
export interface RecordAssetRef {
  /** The asset's id: the only part that is stored. */
  $asset: string
  /** Filled in on answers: who can open it. */
  access?: AssetAccess
  /** Filled in on answers: the file's address (a link that expires, for a private asset). Absent when not yours to open. */
  url?: string
  /** Filled in on answers: the thumbnail's address, when there is one. */
  thumbnail?: string
  /** Filled in on answers: a video's poster still, when there is one (private assets). */
  poster?: string
  /** Filled in on answers for a private asset: when `url`, `thumbnail` and `poster` stop working (ISO 8601). */
  expiresAt?: string
  mimeType?: string
  assetType?: 'Image' | 'Video' | 'Audio' | 'Document'
  width?: number
  height?: number
  name?: string
}

/** `assets.link` options. */
export interface AssetLinkOptions {
  collectionId: string
  /**
   * `view` (default for the public route): showing it in a page, about an hour, the same address for everyone in
   * that hour so browsers cache it. `once` (default for the admin route): one look or a download, 15 minutes.
   */
  purpose?: 'view' | 'once'
}

/** A reference to store in a record: `{ $asset: id }`. Pass an asset, or its id. */
export function assetRef(asset: string | { id: string } | RecordAssetRef): RecordAssetRef {
  const id = typeof asset === 'string' ? asset : ('$asset' in asset ? asset.$asset : asset.id)
  if (!id) throw new Error('assetRef: an asset id is needed')
  return { $asset: String(id) }
}

/** Is this value a `{ $asset }` reference (filled in or not)? */
export function isRecordAssetRef(value: unknown): value is RecordAssetRef {
  return !!value && typeof value === 'object' && !Array.isArray(value) && typeof (value as any).$asset === 'string'
}

/**
 * Has a filled-in reference's link run out (or will it within `marginMs`, default a minute)? `false` for a public
 * asset, which has no `expiresAt`, and for a reference with no link.
 */
export function assetLinkExpired(ref: { expiresAt?: string | null } | null | undefined, marginMs = 60_000, now = Date.now()): boolean {
  if (!ref || !ref.expiresAt) return false
  const at = Date.parse(ref.expiresAt)
  return Number.isFinite(at) && at - marginMs <= now
}

// ---------------------------------------------------------------------------
// Asset management (a paid add-on): approval, usage rights, the business's own fields
// ---------------------------------------------------------------------------

/**
 * Where a file is in the business's approval.
 * - `none`: approval doesn't apply (the add-on is off, or the file was there before approval was required)
 * - `draft`: uploaded while approval is required; no asset address yet
 * - `in_review`: waiting for a step (`review.stepName`)
 * - `changes_requested`: a reviewer asked for changes (`review.comment`)
 * - `approved`: approved by every step
 * - `withdrawn`: taken out of use; nothing deleted
 */
export type AssetReviewState = 'none' | 'draft' | 'in_review' | 'changes_requested' | 'approved' | 'withdrawn'

export interface AssetReview {
  /** Index of the current step. */
  step?: number
  stepKey?: string
  stepName?: string
  /** The user group that decides the current step; `null` = any admin. */
  group?: string | null
  /** When the current step should be decided by. */
  dueAt?: string | null
  /** The note sent with the file for approval. */
  note?: string | null
  /** The last reviewer's comment (needed when asking for changes). */
  comment?: string | null
  submittedAt?: string
  submittedBy?: string | null
  approvedAt?: string
  /** The file version (`url`) being reviewed. */
  version?: string
  /**
   * While a replacement of an approved file is in review, the approved version the asset address
   * still serves. Cleared when the new version is approved.
   */
  liveUrl?: string
}

export interface AssetRights {
  licence?: string | null
  credit?: string | null
  holder?: string | null
  /** Where the file may be used, e.g. "UK and Ireland". */
  territory?: string | null
  notes?: string | null
}

export interface AssetApprovalStep {
  /** Made from the name when left out. */
  key?: string
  name: string
  /** The user group that decides this step; `null` or left out = any admin. */
  group?: string | null
  /** Days to decide; the hourly check fires `asset.review_overdue` once past it. */
  dueDays?: number | null
}

export interface AssetField {
  /** Made from the label when left out. */
  key?: string
  label: string
  type?: 'text' | 'textarea' | 'select' | 'date' | 'number'
  /** Empty required fields block the final approval, not the upload. */
  required?: boolean
  /** For `select`. */
  options?: string[]
}

export interface AssetManagementSettings {
  /** New library uploads start as drafts and get an asset address only once approved. */
  approvalRequired: boolean
  /**
   * The interaction type a signed-in person's views and downloads of a share are logged as, in their
   * contact's history; `null` = not logged. Set it with `updateSettings({ shareInteraction })`.
   */
  shareInteraction?: { appId: string; interactionId: string } | null
  /** In order; at most 6. None = one approval by any admin. */
  steps: Array<Required<Pick<AssetApprovalStep, 'key' | 'name'>> & { group: string | null; dueDays: number | null }>
  /** At most 40. */
  fields: Array<Required<Pick<AssetField, 'key' | 'label' | 'type' | 'required'>> & { options?: string[] }>
}

export interface AssetManagementState {
  /** In the plan AND switched on. */
  on: boolean
  /** The plan includes it (`appConfig.system.features.assetManagement`). */
  inPlan: boolean
}

export interface AssetRightsInput {
  /**
   * When the right to use the file ends (ISO date-time); `null` = no end. Left out = unchanged.
   * A date already past withdraws the asset address at once; moving it on brings it back.
   */
  until?: string | null
  licence?: string | null
  credit?: string | null
  holder?: string | null
  territory?: string | null
  notes?: string | null
}

/** One thing that happened to a file: a submit, a decision, a rights change, a withdraw. Can't be edited. */
export interface AssetHistoryEntry {
  id: string
  /** e.g. `asset.review_submitted`, `asset.review_decision`, `asset.rights_set`, `asset.withdrawn`, `asset.reinstated`, `asset.rights_expired`. */
  attestationType: string
  value: Record<string, any> | null
  /** Who did it (user id), when known. */
  authorId?: string | null
  createdAt: string
  [key: string]: any
}

// ---------------------------------------------------------------------------
// Media library: suggested tags and descriptions, and pictures at a width
// ---------------------------------------------------------------------------

/** What an AI model suggested for a file and nobody has dealt with yet ({@link AdminAsset.suggested}). */
export interface AssetSuggestions {
  /** Suggested tags, not yet in `labels`. */
  tags: string[]
  /** A suggested one-line description. Left out when none waits. */
  description?: string
  /** When the file was looked at (ISO date). */
  at: string | null
}

/** Which suggestions a decision is about: some tags by name or `'all'` of them, and the description. */
export interface AssetSuggestionChoice {
  tags?: string[] | 'all'
  description?: true
}

/**
 * Accept or dismiss a file's suggestions ({@link assets.admin.decideSuggestions}). Accepted tags join `labels`;
 * an accepted description becomes `description`. A dismissed tag is not suggested for that file again.
 */
export interface DecideSuggestionsInput {
  accept?: AssetSuggestionChoice
  dismiss?: AssetSuggestionChoice
}

/** The Media library's settings a business may change. */
export interface MediaLibrarySettings {
  /** Whether new library pictures get suggested tags and a description. On unless switched off. */
  suggestions: boolean
  /** The language suggestions are written in (`'de'`, `'pt-BR'`); `null` = the language of the tags already used. */
  language: string | null
}

/** A run over the pictures never looked at ({@link assets.library.admin.suggest}). */
export interface MediaLibraryRun {
  state: 'running' | 'done' | 'stopped'
  /** How many pictures the run was asked to look at. */
  asked: number
  /** Pictures that got suggestions. Looked at so far = `done + failed`. */
  done: number
  /** Pictures that could not be read. */
  failed: number
  startedAt: string
  endedAt?: string
  /** Why it ended. `allowance`: the business's AI allowance ran out. */
  reason?: 'finished' | 'nothing_left' | 'stopped' | 'switched_off' | 'allowance'
  /** The most the run can cost, in US dollars. */
  maxUsd: number
}

/** The Media library's suggestion settings, what waits, and the run under way or the last one. */
export interface MediaLibraryStatus {
  settings: MediaLibrarySettings
  counts: {
    /** Public library pictures. */
    pictures: number
    /** Never looked at: what a run would cover. */
    waiting: number
    /** Have suggestions nobody has dealt with. */
    toReview: number
  }
  run: MediaLibraryRun | null
  estimate: {
    /** About what one picture costs, in US dollars, from the business's AI allowance. */
    usdPerPicture: number
    /** The most pictures one run looks at. */
    maxPerRun: number
  }
}

/** Where the sized addresses point. Without it: the API the SDK was set up with, or the standard one. */
export interface SizedUrlOptions {
  /** The API root, ending `/api/v1`. */
  apiBase?: string | null
}

/** Who can open a share: anyone with its link, or signed-in people in its user groups. */
export type AssetShareAccess = 'link' | 'signed_in'

/** A share's files besides the listed ones: every file with any of these tags, looked up on each view. */
export interface AssetShareRule {
  labels?: string[]
}

/** A share as the business sees it (`assets.shares.admin`). */
export interface AssetShare {
  id: string
  /** Who it's for, e.g. "Agency: spring campaign". */
  name: string
  /** Shown to the people opening it. */
  note: string | null
  /** Hand-picked files (at most 200). */
  assetIds: string[]
  rule: AssetShareRule
  access: AssetShareAccess
  /** For `signed_in`: the user groups whose people may open it. */
  userGroups: string[]
  allowDownload: boolean
  /** When it ends; `null` = no end (only for `signed_in`). A link share ends within 90 days. */
  expiresAt: string | null
  state: 'active' | 'ended' | 'revoked'
  revokedAt: string | null
  revokedBy?: string | null
  createdBy?: string | null
  viewCount: number
  downloadCount: number
  lastViewedAt: string | null
  createdAt: string
  /** The share's link: a page for people, JSON for apps (`assets.shares.open` takes its last part, the token). */
  url: string
}

/** What a share is made of. A share needs listed files, a tag rule, or both. */
export interface AssetShareInput {
  name: string
  note?: string | null
  assetIds?: string[]
  rule?: AssetShareRule
  /** Default `link`. */
  access?: AssetShareAccess
  /** Needed for `signed_in`. */
  userGroups?: string[]
  /** ISO date-time. Needed for a link share (at most 90 days away); optional for `signed_in`. */
  expiresAt?: string | null
  /** Default `true`. */
  allowDownload?: boolean
}

/** Which of the business's shares to list (`assets.shares.admin.list`). */
export interface AssetShareListOptions extends ListOptions {
  collectionId: string
  /** `ended` includes revoked ones. Default `all`. */
  state?: 'active' | 'ended' | 'all'
  /** Only shares that list this file by hand. */
  assetId?: string
}

/** A share the signed-in person may open (`assets.shares.mine`). */
export interface AssetShareSummary {
  /** Pass it to `assets.shares.open` and `assets.shares.download`. */
  token: string
  name: string
  note: string | null
  expiresAt: string | null
  allowDownload: boolean
  createdAt: string
}

/** One file in an opened share. Every view rechecks it: withdrawn, unapproved or out-of-rights files are left out. */
export interface AssetShareFile {
  id: string
  name: string
  mimeType: string | null
  size: number | null
  width: number | null
  height: number | null
  labels: string[]
  credit: string | null
  licence: string | null
  /** When the right to use it ends, if it does. */
  usableUntil: string | null
  /** To show it. A private file's link ends (`linkExpiresAt`): open the share again for a fresh one. */
  url: string
  thumbnail: string | null
  linkExpiresAt: string | null
  /** The download through the share (counted); only when downloads are allowed. Use `assets.shares.download` for a signed-in share. */
  download?: string
}

/** An opened share: what it is, its files now, and how many of its files are no longer available. */
export interface AssetShareView {
  share: { name: string; note: string | null; access: AssetShareAccess; expiresAt: string | null; allowDownload: boolean }
  files: AssetShareFile[]
  unavailable: number
}
