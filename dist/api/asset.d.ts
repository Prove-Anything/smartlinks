import type { ListResult, ListOptions } from "../types/list.js";
import { Asset, AdminAsset, UploadAssetOptions, UploadFromUrlOptions, AssetListOptions, AssetPlace, AdminListAssetsOptions, AssetUpdateOptions, ReplaceAssetFileOptions, AssetDeleteOptions, BulkDeleteAssetsOptions, RequestUploadTokenOptions, UploadTokenResult, PublicTokenUploadOptions, ResumableUploadCreateOptions, ResumableUploadHandle, AssetLink, AdminAssetLink, AssetLinkOptions, AssetManagementSettings, AssetManagementState, AssetApprovalStep, AssetField, AssetRightsInput, AssetHistoryEntry, DecideSuggestionsInput, MediaLibrarySettings, MediaLibraryStatus, SizedUrlOptions, AssetShare, AssetShareInput, AssetShareListOptions, AssetShareSummary, AssetShareView } from "../types/asset.js";
import type { Deleted } from "../types/common.js";
/**
 * Files: images, video and documents attached to a collection, product or proof. Upload them and read or list
 * them.
 */
export declare namespace assets {
    /**
     * Error type for asset uploads
     */
    class AssetUploadError extends Error {
        readonly code: 'FILE_TOO_LARGE' | 'INVALID_TYPE' | 'NETWORK_ERROR' | 'UNAUTHORIZED' | 'QUOTA_EXCEEDED' | 'UNKNOWN';
        readonly details?: Record<string, any> | undefined;
        constructor(message: string, code: 'FILE_TOO_LARGE' | 'INVALID_TYPE' | 'NETWORK_ERROR' | 'UNAUTHORIZED' | 'QUOTA_EXCEEDED' | 'UNKNOWN', details?: Record<string, any> | undefined);
    }
    /**
     * Upload an asset file
     * @returns The uploaded asset with its public URL; with `private: true`, `url: null` and a `link` that expires
     * @throws AssetUploadError if upload fails
     *
     * @example
     * ```typescript
     * // A customer's photo on their own proof, kept private (docs/private-assets.md)
     * const photo = await assets.upload({ collectionId, productId, proofId, file, appId, private: true })
     * show(photo.link!.url)                                 // works for about an hour
     * await app.records.create(…, { data: { photo: assetRef(photo) } })   // store { $asset: id }, never the link
     * ```
     */
    function upload(options: UploadAssetOptions): Promise<Asset>;
    /**
     * Upload an asset from a URL
     * The server will fetch the file from the provided URL and store it permanently in your CDN.
     * This solves CORS issues and ensures files are permanently stored.
     *
     * @param options - Upload options including URL and scope
     * @returns The uploaded asset with its CDN URL
     * @throws AssetUploadError if upload fails
     *
     * @example
     * ```typescript
     * // Upload AI-generated image
     * const asset = await assets.uploadFromUrl({
     *   url: 'https://oaidalleapiprodscus.blob.core.windows.net/...',
     *   collectionId: 'my-collection',
     *   metadata: { name: 'AI Generated Image', app: 'gallery' }
     * });
     *
     * // Upload stock photo
     * const asset = await assets.uploadFromUrl({
     *   url: 'https://images.unsplash.com/photo-...',
     *   collectionId: 'my-collection', productId: 'wine-bottle',
     *   folder: 'images',
     *   metadata: { name: 'Product Photo' }
     * });
     * ```
     */
    function uploadFromUrl(options: UploadFromUrlOptions): Promise<Asset>;
    /**
     * A fresh link to a private asset's files: `{ url, thumbnail?, poster?, expiresAt }` (docs/private-assets.md).
     * Given to the proof's owner or an editor, the person who uploaded it, a business admin, or anyone who may read a
     * record on the same proof that points at it (a share grant set with `setGrantToken` is sent along). Anyone else,
     * and any id that isn't a private asset of the collection, gets a 404, so nobody can find out which files exist.
     *
     * Most apps never call this: records bring their links with them (`{ $asset }` references). Call it when a link
     * shown on a page has passed its `expiresAt`, or an image stops loading.
     *
     * @example
     * ```typescript
     * if (assetLinkExpired(memory.data.photo)) {
     *   const fresh = await assets.link(memory.data.photo.$asset, { collectionId })
     *   img.src = fresh.url
     * }
     * ```
     */
    function link(assetId: string, params: AssetLinkOptions): Promise<AssetLink>;
    /**
     * The collection's own assets (public). Returns `{ items, nextCursor, count }`: the assets are in
     * `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor`
     * for the next page; `null` means that was the last one.
     *
     * @example
     * ```typescript
     * let page = await assets.listForCollection({ collectionId: 'my-collection', limit: 100 })
     * while (page.nextCursor) page = await assets.listForCollection({ collectionId: 'my-collection', limit: 100, cursor: page.nextCursor })
     * ```
     */
    function listForCollection(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<Asset>>;
    /**
     * A product's assets (public). Returns `{ items, nextCursor, count }`: the assets are in `items`,
     * 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the
     * next page; `null` means that was the last one.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await assets.listForProduct({ collectionId: 'my-collection', productId: 'wine-bottle', limit: 100 })
     * ```
     */
    function listForProduct(params: {
        collectionId: string;
        productId: string;
    } & ListOptions): Promise<ListResult<Asset>>;
    /**
     * A proof's assets (public), optionally only one app's. Returns `{ items, nextCursor, count }`: the
     * assets are in `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor`
     * back as `cursor` for the next page; `null` means that was the last one.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await assets.listForProof({ collectionId: 'my-collection', productId: 'wine-bottle', proofId, appId: 'gallery', limit: 100 })
     * ```
     */
    function listForProof(params: {
        collectionId: string;
        productId: string;
        proofId: string;
        appId?: string;
    } & ListOptions): Promise<ListResult<Asset>>;
    /**
     * List assets for a given scope (a collection, a product or a proof). Returns
     * `{ items, nextCursor, count }`: the assets are in `items`, 50 at a time unless you give a `limit`
     * (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the
     * last one.
     *
     * @example
     * ```typescript
     * const scope = { type: 'product', collectionId: 'my-collection', productId: 'wine-bottle' } as const
     * let page = await assets.list({ scope, appId: 'gallery', limit: 100 })
     * while (page.nextCursor) page = await assets.list({ scope, appId: 'gallery', limit: 100, cursor: page.nextCursor })
     * ```
     */
    function list(options: AssetListOptions): Promise<ListResult<Asset>>;
    /**
     * Request a single-use upload token for a public (unauthenticated) upload.
     * The token encodes the upload policy (allowed types, max size, review requirement).
     *
     * The policy is the `uploadPolicy` key of the app's config for this collection
     * (`appConfiguration.setConfig({ collectionId, appId, config: { uploadPolicy } })`, see
     * `UploadPolicyConfig`). Config saved on a product, and the app's own defaults, are not read.
     *
     * @example
     * ```typescript
     * const { tokenId, policy } = await assets.requestUploadToken({
     *   collectionId: 'my-collection',
     *   appId: 'user-gallery', // an app that needs a contact uses the signed-in person's own
     * })
     * const uploaded = await assets.uploadWithToken({
     *   collectionId: 'my-collection',
     *   tokenId,
     *   file: selectedFile,
     * })
     * ```
     */
    function requestUploadToken(options: RequestUploadTokenOptions): Promise<UploadTokenResult>;
    /**
     * Upload a file using a single-use upload token (no admin auth required).
     * Assets are created with `status: 'pending_review'` when the token policy
     * has `reviewRequired: true`.
     */
    function uploadWithToken(options: PublicTokenUploadOptions): Promise<Asset>;
    /** Thrown by a resumable `start()`/`resume()` when the caller pauses mid-transfer. */
    class UploadPausedError extends Error {
        constructor();
    }
    /**
     * Open a resumable upload for a large file (e.g. video). The bytes are chunked
     * directly to storage and can be paused/resumed — including after a page reload
     * or app restart, by persisting `handle.id` and calling {@link resumeUpload}.
     *
     * @example
     * ```ts
     * const handle = await assets.createResumableUpload({ file, scope, appId })
     * localStorage.setItem('pendingUpload', handle.id)   // survives reload
     * const uploaded = await handle.start({ onProgress: p => setPct(p) })
     * ```
     */
    function createResumableUpload(options: ResumableUploadCreateOptions): Promise<ResumableUploadHandle>;
    /**
     * Resume a previously-created resumable upload after a reload/app restart.
     * Pass the persisted `handle.id` and the same `File`; the transfer continues
     * from the offset storage already holds rather than restarting.
     */
    function resumeUpload(handleId: string, file: File): Promise<ResumableUploadHandle>;
    /** The widths a library picture can be asked for, in pixels: 320, 640, 1280 and 1920. */
    const SIZED_WIDTHS: readonly number[];
    /**
     * The address of a library picture at one width, as WebP, for anyone to load: `width` is 320, 640, 1280 or
     * 1920 (anything else is rounded up to the next), and a picture is never enlarged. It makes no request and
     * runs the same on a server and in a browser.
     *
     * `address` is the picture's file address (`url`) or its lasting one (`assetUrl`). Only a library picture has
     * sizes (`https://…/sites/{collectionId}/…`; the business is read from the address). For any other address,
     * and for a GIF or an SVG, it answers `undefined`: use the address as it is.
     *
     * @example
     * ```typescript
     * const small = assets.sizedUrl(picture.url, 640) ?? picture.url
     * ```
     *
     * The address answers 404 for a picture that is not public now (private, withdrawn, deleted), so a page
     * that uses it must fall back to the plain address when it fails to load.
     */
    function sizedUrl(address: string | null | undefined, width: number, options?: SizedUrlOptions): string | undefined;
    /**
     * A `srcset` for a library picture: every width the API makes, so the browser loads the smallest that fits.
     * `undefined` for an address that is not a library picture, so it can be handed straight to an image.
     *
     * @example
     * ```tsx
     * <img src={url} srcSet={assets.srcSet(url)} sizes="(max-width: 640px) 100vw, 50vw"
     *      onError={(e) => { e.currentTarget.removeAttribute('srcset'); e.currentTarget.removeAttribute('sizes') }} />
     * ```
     *
     * Keep the plain address as `src`, give `sizes` a true value for the place the picture is drawn, and take
     * `srcset` off when the picture fails to load: a browser does not go back to `src` by itself.
     */
    function srcSet(address: string | null | undefined, options?: SizedUrlOptions): string | undefined;
    /** The business's own asset calls: every asset, any scope, with the admin route's extra fields. */
    namespace admin {
        /** Upload a file as the business (the admin route). Takes what {@link upload} takes. */
        function upload(options: UploadAssetOptions): Promise<AdminAsset>;
        /** Fetch a file from a URL into the business's assets (the admin route). Takes what {@link uploadFromUrl} takes. */
        function uploadFromUrl(options: UploadFromUrlOptions): Promise<AdminAsset>;
        /** Open a resumable upload as the business (the admin route). Takes what {@link createResumableUpload} takes. */
        function createResumableUpload(options: ResumableUploadCreateOptions): Promise<ResumableUploadHandle>;
        /**
         * List assets for a collection with full filtering options (admin). Returns `{ items, nextCursor }`:
         * the assets are in `items`, 50 at a time unless you give a `limit` (at most 200). Pass `nextCursor`
         * back as `cursor` for the next page; `null` means that was the last one. `count` (how many match in
         * all) is there when you gave a `limit` or a `cursor`. Sort with `orderBy` (`createdAt`, `name`,
         * `size` or `assetType`). `q` searches the whole library: every word must be in a file's name, a tag,
         * its description, or a suggested tag or description.
         *
         * @example
         * ```typescript
         * let page = await assets.admin.list({ collectionId: 'my-collection', assetType: 'Image', orderBy: [{ name: 'asc' }], limit: 20 })
         * console.log(`${page.count} images`)
         * while (page.nextCursor) {
         *   page = await assets.admin.list({ collectionId: 'my-collection', assetType: 'Image', orderBy: [{ name: 'asc' }], limit: 20, cursor: page.nextCursor })
         * }
         * ```
         */
        function list(options: AdminListAssetsOptions): Promise<ListResult<AdminAsset>>;
        /**
         * Get a single asset by ID (admin).
         */
        function get(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * Update asset metadata (admin): its name, tags (`labels`), `description` and `metadata`. Use `replaceFile`
         * to swap the file. A `description` saved here is the person's own (a picture's default alt text) and
         * deals with a suggested one.
         */
        function update(assetId: string, params: AssetUpdateOptions): Promise<AdminAsset>;
        /**
         * Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30).
         * Recoverable via `assets.admin.restore` until purge runs.
         */
        function remove(assetId: string, options: AssetDeleteOptions): Promise<Deleted>;
        /**
         * Approve a public upload that is waiting for review: it shows in public lists from now on, and its
         * asset address works again. A decision can be changed later. An asset that was never under review
         * answers 422 `NOT_UNDER_REVIEW`. Find what is waiting with `assets.admin.list({ collectionId, status: 'pending_review' })`.
         */
        function approve(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * Reject a public upload that is waiting for review: it stays out of public lists and its asset address
         * is withdrawn. Its file's versioned `url` still works for anyone who has it.
         */
        function reject(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * A link to any of the business's assets (docs/private-assets.md). For a private asset:
         * `{ url, thumbnail?, poster?, expiresAt }`, 15 minutes unless `purpose: 'view'` (about an hour); every admin
         * link is logged, so the customer can be told who looked. For a public asset: its lasting address, with
         * `permanent: true` and no `expiresAt`.
         */
        function link(assetId: string, params: AssetLinkOptions): Promise<AdminAssetLink>;
        /**
         * Restore a soft-deleted asset (clears `deletedAt`).
         */
        function restore(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * Remove an asset from where it belongs: a collection, a product or a proof (admin).
         */
        function removeScoped(assetId: string, params: AssetPlace): Promise<Deleted>;
        /**
         * Replace the file of an existing asset. The previous file URL is snapshotted
         * into `versions[]` on the asset.
         */
        function replaceFile(assetId: string, options: ReplaceAssetFileOptions): Promise<AdminAsset>;
        /**
         * Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically;
         * this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.
         */
        function ensureAssetUrl(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * Have an AI model look at one library picture now and suggest tags and a one-line description, also when
         * it was looked at before. The person's own tags and description are never changed: the answer is the
         * asset with `suggested`. It costs a little of the business's AI allowance.
         *
         * @throws `SUGGESTIONS_OFF` (409: switched off in the Media library settings), `NOT_A_LIBRARY_PICTURE`
         *   (409: private, on a proof, a customer's upload, an SVG), 402 when the AI allowance is used up,
         *   `NO_ANSWER` (502)
         */
        function suggest(assetId: string, params: {
            collectionId: string;
        }): Promise<AdminAsset>;
        /**
         * Accept or dismiss what was suggested for a file. Accepted tags join `labels`; an accepted description
         * becomes `description`; a dismissed tag is not suggested for that file again. Answers the asset.
         *
         * @example
         * ```typescript
         * await assets.admin.decideSuggestions(assetId, { collectionId, accept: { tags: ['trainers'], description: true } })
         * await assets.admin.decideSuggestions(assetId, { collectionId, dismiss: { tags: 'all' } })
         * // A person's own words instead: assets.admin.update(assetId, { collectionId, description })
         * ```
         */
        function decideSuggestions(assetId: string, params: {
            collectionId: string;
        } & DecideSuggestionsInput): Promise<AdminAsset>;
        /**
         * Soft-delete multiple assets in one request.
         */
        function bulkDelete(options: BulkDeleteAssetsOptions): Promise<{
            deleted: number;
        }>;
    }
    /**
     * Asset management, a paid add-on (docs/asset-management.md): the business's approval steps, usage rights
     * with an end date, its own fields, withdraw and reinstate. Admin calls; each answers `403`
     * `ASSET_MANAGEMENT_OFF` (or `ASSET_MANAGEMENT_NOT_IN_PLAN`) unless the add-on is on, except `getSettings`,
     * which says why it's off. Every change is recorded and can't be edited (`history`).
     */
    namespace management {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * Whether the add-on is on (and in the plan), and the business's settings. Readable while it's off.
             *
             * @example
             * ```typescript
             * const { state, settings } = await assets.management.admin.getSettings({ collectionId })
             * if (state.on && settings.approvalRequired) {
             *   // offer only usable files
             *   const page = await assets.admin.list({ collectionId, reviewState: ['none', 'approved'] })
             * }
             * ```
             */
            function getSettings(params: {
                collectionId: string;
            }): Promise<{
                state: AssetManagementState;
                settings: AssetManagementSettings;
            }>;
            /**
             * Change the settings: whether files need approval, the approval steps (in order, at most 6, each
             * decided by a user group or any admin) and the business's own fields (at most 40). Only what you
             * give changes. Answers the saved settings.
             *
             * @throws `UNKNOWN_GROUP`, `DUPLICATE_STEP`, `DUPLICATE_FIELD`, `SELECT_NEEDS_OPTIONS`
             */
            function updateSettings(params: {
                collectionId: string;
                approvalRequired?: boolean;
                steps?: AssetApprovalStep[];
                fields?: AssetField[];
                shareInteraction?: {
                    appId: string;
                    interactionId: string;
                } | null;
            }): Promise<{
                settings: AssetManagementSettings;
            }>;
            /**
             * Send a file for approval: it goes to the first step and `asset.review_requested` fires.
             *
             * @throws `WITHDRAWN`, `IN_REVIEW`, `APPROVED` (replace the file to review a new version)
             */
            function submit(assetId: string, params: {
                collectionId: string;
                note?: string;
            }): Promise<AdminAsset>;
            /**
             * Decide the current step: `approve` moves it to the next step (or approves the file after the
             * last, giving it its asset address), `changes` sends it back and needs a `comment`. Only someone in
             * the step's user group may decide it.
             *
             * @throws `NOT_A_REVIEWER` (403), `NOT_IN_REVIEW`, `COMMENT_REQUIRED`, `INVALID_DECISION`,
             *   `FIELDS_MISSING` (409, with `fields`: the labels of required fields still empty)
             */
            function decide(assetId: string, params: {
                collectionId: string;
                decision: 'approve' | 'changes';
                comment?: string;
            }): Promise<AdminAsset>;
            /**
             * Set the business's own fields on a file, by key. `''` or `null` clears one; keys you leave out stay.
             *
             * @throws `UNKNOWN_FIELD`, `INVALID_FIELD`
             */
            function setFields(assetId: string, params: {
                collectionId: string;
                values: Record<string, string | number | null>;
            }): Promise<AdminAsset>;
            /**
             * Set a file's usage rights: when they end (`until`) and the licence details. Past the end date the
             * asset address is withdrawn (checked hourly, and at once for a date already past);
             * `asset.rights_ending` fires 7 days before. Rights end dates are kept even if the add-on is
             * switched off later.
             *
             * @throws `INVALID_DATE`
             */
            function setRights(assetId: string, params: {
                collectionId: string;
            } & AssetRightsInput): Promise<AdminAsset>;
            /** Take a file out of use: its asset address stops working; nothing is deleted. */
            function withdraw(assetId: string, params: {
                collectionId: string;
                reason?: string;
            }): Promise<AdminAsset>;
            /** Bring a withdrawn file back to the state it had, with its asset address (unless its rights have ended). */
            function reinstate(assetId: string, params: {
                collectionId: string;
                reason?: string;
            }): Promise<AdminAsset>;
            /**
             * Everything that happened to a file, oldest first: submits, decisions, rights changes, withdraws.
             * Pages like every list: pass `nextCursor` back as `cursor`.
             */
            function history(assetId: string, params: {
                collectionId: string;
            } & ListOptions): Promise<ListResult<AssetHistoryEntry>>;
        }
    }
    /**
     * The Media library's own settings: whether pictures get suggested tags and descriptions, how many wait,
     * and a run over the pictures already there. For every business; not part of asset management.
     */
    namespace library {
        /** The calls that need an admin sign-in: Studio, an app's admin screens, server functions. */
        namespace admin {
            /**
             * The switch and the language, how many pictures wait (`counts`), the run under way or the last one
             * (`run`), and what a run costs (`estimate`).
             *
             * @example
             * ```typescript
             * const { settings, counts, estimate } = await assets.library.admin.getSettings({ collectionId })
             * const mostItCosts = Math.min(counts.waiting, estimate.maxPerRun) * estimate.usdPerPicture
             * ```
             */
            function getSettings(params: {
                collectionId: string;
            }): Promise<MediaLibraryStatus>;
            /**
             * Switch suggestions on or off, or set the language they are written in. Only what you give changes.
             * Off: no picture of this business is shown to an AI model, on upload or in a run.
             */
            function updateSettings(params: {
                collectionId: string;
            } & Partial<MediaLibrarySettings>): Promise<MediaLibraryStatus>;
            /**
             * Start a run over the pictures never looked at, newest first, in the background: at most `limit` of
             * them (500 unless you say, at most 5,000). Read how far it is with `getSettings` (`run`). A run that
             * meets the end of the AI allowance stops with `reason: 'allowance'`.
             *
             * @throws `SUGGESTIONS_OFF`, `ALREADY_RUNNING`, `NOTHING_WAITING` (each 409)
             */
            function suggest(params: {
                collectionId: string;
                limit?: number;
            }): Promise<MediaLibraryStatus>;
            /** Stop the run under way. Pictures already looked at keep their suggestions. */
            function stop(params: {
                collectionId: string;
            }): Promise<MediaLibraryStatus>;
        }
    }
    /**
     * Files shared with people outside the business (docs/asset-management.md, "Sharing"). A share is a
     * set of files, hand-picked and/or every file with chosen tags, behind one link: open to anyone with
     * the link until it ends, or only to signed-in people in chosen user groups (a partner portal). Every
     * view rechecks every file, so a file withdrawn, unapproved or out of rights since is left out.
     *
     * These public calls are for a site or app showing shares to the people they were shared with; the
     * business's own calls are `assets.shares.admin`.
     */
    namespace shares {
        /**
         * The signed-in shares the signed-in person may open now, newest first (at most 100): a site's
         * "Shared files" page lists these, so a share made later in Studio appears with no code change.
         *
         * @throws `SIGN_IN_REQUIRED` (401)
         * @example
         * ```typescript
         * const { items } = await assets.shares.mine({ collectionId })
         * const view = items.length ? await assets.shares.open(items[0].token, { collectionId }) : null
         * ```
         */
        function mine(params: {
            collectionId: string;
        }): Promise<ListResult<AssetShareSummary>>;
        /**
         * Open a share by its token (the last part of its link, or `mine()`'s `token`): what it is and its
         * files now. Counted as a view; a signed-in person's view is logged in their history once a day
         * when the business names an interaction type.
         *
         * @throws `NOT_FOUND` (404), `SHARE_ENDED` (410), `SIGN_IN_REQUIRED` (401), `NOT_ALLOWED` (403)
         */
        function open(token: string, params: {
            collectionId: string;
        }): Promise<AssetShareView>;
        /**
         * Download one of a share's files: a link to it (`url`, which saves under `name` where it can).
         * Counted, `asset.share_downloaded` fires, and a signed-in person's download is logged in their
         * history. Use this rather than the file's `download` link for a signed-in share, which needs the
         * person's session.
         *
         * @throws as `open`, and `NO_DOWNLOADS` (403), `NOT_IN_SHARE` (404, or 410 when the file is no longer available)
         */
        function download(token: string, params: {
            collectionId: string;
            assetId: string;
        }): Promise<{
            url: string;
            name: string;
        }>;
        /**
         * The business's shares. Listing, reading and revoking work whether or not asset management is on;
         * making and changing a share answer `403` `ASSET_MANAGEMENT_OFF` (or `ASSET_MANAGEMENT_NOT_IN_PLAN`)
         * while it's off.
         */
        namespace admin {
            /**
             * Shares, newest first. `state`: `active` (default `all`), `ended` (ended or revoked); `assetId`:
             * only shares that list that file. Pages like every list.
             */
            function list(params: AssetShareListOptions): Promise<ListResult<AssetShare>>;
            /** One share, ended and revoked ones included. */
            function get(shareId: string, params: {
                collectionId: string;
            }): Promise<AssetShare>;
            /**
             * Make a share. Listed files that can't be shared (withdrawn, out of rights, not approved, a
             * customer's file) are all named and nothing is made. Each listed file gets a record of it.
             *
             * @throws `NOT_SHAREABLE` (422, with `files`), `NO_FILES`, `NAME_REQUIRED`, `INVALID_DATE` (no end,
             *   or a link over 90 days), `INVALID_RULE`, `GROUPS_REQUIRED`, `UNKNOWN_GROUP`, `TOO_MANY_FILES`
             */
            function create(params: {
                collectionId: string;
            } & AssetShareInput): Promise<AssetShare>;
            /** Change a share; only what you give changes. Newly listed files are checked as in `create`. */
            function update(shareId: string, params: {
                collectionId: string;
            } & Partial<AssetShareInput>): Promise<AssetShare>;
            /** End a share now: its link stops working at once. Kept as a record. */
            function revoke(shareId: string, params: {
                collectionId: string;
            }): Promise<AssetShare>;
        }
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `assets.adminIf(isAdmin).list(…)`. Always admin is `assets.admin.list(…)`; always public is
     * `assets.list(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof assets;
    function adminIf(isAdmin: boolean): typeof admin | typeof assets;
}
