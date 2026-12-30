import { Asset, AssetResponse, UploadAssetOptions, UploadFromUrlOptions, ListAssetsOptions, GetAssetOptions, RemoveAssetOptions, AdminListAssetsOptions, AdminListAssetsResponse, UpdateAssetOptions, ReplaceAssetFileOptions, DeleteAssetOptions, BulkDeleteAssetsOptions, RequestUploadTokenOptions, UploadTokenResponse, PublicTokenUploadOptions, CreateResumableUploadOptions, ResumableUploadHandle, AssetLink, DecideSuggestionsInput, MediaLibrarySettings, MediaLibraryStatus, SizedUrlOptions } from "../types/asset.js";
export declare namespace asset {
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
     * @returns The uploaded asset with its public URL
     * @throws AssetUploadError if upload fails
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
     * const asset = await asset.uploadFromUrl({
     *   url: 'https://oaidalleapiprodscus.blob.core.windows.net/...',
     *   scope: { type: 'collection', collectionId: 'my-collection' },
     *   metadata: { name: 'AI Generated Image', app: 'gallery' }
     * });
     *
     * // Upload stock photo
     * const asset = await asset.uploadFromUrl({
     *   url: 'https://images.unsplash.com/photo-...',
     *   scope: { type: 'product', collectionId: 'my-collection', productId: 'wine-bottle' },
     *   folder: 'images',
     *   metadata: { name: 'Product Photo' }
     * });
     * ```
     */
    function uploadFromUrl(options: UploadFromUrlOptions): Promise<Asset>;
    function getForCollection(collectionId: string, assetId: string): Promise<AssetResponse>;
    function listForCollection(collectionId: string): Promise<AssetResponse[]>;
    function getForProduct(collectionId: string, productId: string, assetId: string): Promise<AssetResponse>;
    function listForProduct(collectionId: string, productId: string): Promise<AssetResponse[]>;
    function getForProof(collectionId: string, productId: string, proofId: string, assetId: string): Promise<AssetResponse>;
    function listForProof(collectionId: string, productId: string, proofId: string, appId?: string): Promise<AssetResponse[]>;
    /**
     * Uploads an asset file to a proof, with optional extraData as JSON.
     * @deprecated Use `asset.upload(options)` instead.
     * Supports progress reporting via onProgress callback (browser only).
     * @param collectionId - The collection ID
     * @param productId - The product ID
     * @param proofId - The proof ID
     * @param file - The file to upload
     * @param extraData - Arbitrary extra data to include (will be stringified as JSON)
     * @param onProgress - Optional callback for upload progress (0-100)
     * @returns Promise resolving to an AssetResponse object
     */
    function uploadAsset(collectionId: string, productId: string, proofId: string, file: File, extraData?: Record<string, any>, onProgress?: (percent: number) => void): Promise<AssetResponse>;
    /**
     * List assets for a given scope
     */
    function list(options: ListAssetsOptions): Promise<Asset[]>;
    /**
     * Get an asset by id within a scope (public)
     */
    function get(options: GetAssetOptions): Promise<Asset>;
    /**
     * Remove an asset by id within a scope (admin)
     */
    function remove(options: RemoveAssetOptions): Promise<void>;
    /**
     * List assets for a collection with full filtering options. `q` searches the whole library on the server:
     * every word must be in a file's name, a tag, its description, or a suggested tag or description.
     *
     * ```ts
     * const { data, total } = await asset.listAdmin({ collectionId, q: 'red shoe', limit: 50, offset: 0 })
     * ```
     */
    function listAdmin(options: AdminListAssetsOptions): Promise<AdminListAssetsResponse>;
    /**
     * Get a single asset by ID (admin).
     */
    function getAdmin(collectionId: string, assetId: string): Promise<Asset>;
    /**
     * A link to open a private asset's file (admin): `{ url, thumbnail?, poster?, expiresAt }`, working for 15
     * minutes (`purpose: 'view'`: until the hour after next). Each one is logged: the business can see who
     * opened what. For a public asset: its lasting address, `permanent: true`.
     *
     * ```ts
     * const { url } = await asset.linkAdmin(collectionId, fileId)
     * window.open(url)
     * ```
     */
    function linkAdmin(collectionId: string, assetId: string, opts?: {
        purpose?: 'once' | 'view';
    }): Promise<AssetLink>;
    /**
     * Update asset metadata (admin): its name, tags (`labels`), `description` and `metadata`. Use `replaceFile`
     * to swap the file. A `description` saved here is the person's own (a picture's default alt text) and
     * deals with a suggested one.
     */
    function updateAdmin(options: UpdateAssetOptions): Promise<Asset>;
    /**
     * Replace the file of an existing asset. The previous file URL is snapshotted
     * into `versions[]` on the asset.
     */
    function replaceFile(options: ReplaceAssetFileOptions): Promise<Asset>;
    /**
     * Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30).
     * Recoverable via `restoreAdmin` until purge runs.
     */
    function deleteAdmin(options: DeleteAssetOptions): Promise<{
        deleted: true;
    }>;
    /**
     * Restore a soft-deleted asset (clears `deletedAt`).
     */
    function restoreAdmin(collectionId: string, assetId: string): Promise<Asset>;
    /**
     * Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically;
     * this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.
     */
    function ensureAssetUrl(collectionId: string, assetId: string): Promise<Asset>;
    /**
     * Have an AI model look at one library picture now and suggest tags and a one-line description, also when it
     * was looked at before. The person's own tags and description are never changed: the answer is the asset
     * with `suggested`. It costs a little of the business's AI allowance.
     *
     * Fails with `SUGGESTIONS_OFF` (409: switched off in the Media library settings), `NOT_A_LIBRARY_PICTURE`
     * (409: private, on a proof, a customer's upload, an SVG), 402 when the AI allowance is used up, and
     * `NO_ANSWER` (502). The code is `error.errorCode`.
     */
    function suggest(collectionId: string, assetId: string): Promise<Asset>;
    /**
     * Accept or dismiss what was suggested for a file. Accepted tags join `labels`; an accepted description
     * becomes `description`; a dismissed tag is not suggested for that file again. Answers the asset.
     *
     * ```ts
     * await asset.decideSuggestions(collectionId, assetId, { accept: { tags: ['trainers'], description: true } })
     * await asset.decideSuggestions(collectionId, assetId, { dismiss: { tags: 'all' } })
     * ```
     *
     * To write their own description a person saves the file: `asset.updateAdmin({ collectionId, assetId, description })`.
     */
    function decideSuggestions(collectionId: string, assetId: string, decision: DecideSuggestionsInput): Promise<Asset>;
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
     * ```ts
     * const small = asset.sizedUrl(picture.url, 640) ?? picture.url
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
     * ```tsx
     * <img src={url} srcSet={asset.srcSet(url)} sizes="(max-width: 640px) 100vw, 50vw"
     *      onError={(e) => { e.currentTarget.removeAttribute('srcset'); e.currentTarget.removeAttribute('sizes') }} />
     * ```
     *
     * Keep the plain address as `src`, give `sizes` a true value for the place the picture is drawn, and take
     * `srcset` off when the picture fails to load: a browser does not go back to `src` by itself.
     */
    function srcSet(address: string | null | undefined, options?: SizedUrlOptions): string | undefined;
    /**
     * Soft-delete multiple assets in one request.
     */
    function bulkDelete(options: BulkDeleteAssetsOptions): Promise<{
        deleted: number;
    }>;
    /**
     * Request a single-use upload token for a public (unauthenticated) upload.
     * The token encodes the upload policy (allowed types, max size, review requirement).
      *
      * Policy source: collection-scoped app config at
      * `sites/{collectionId}/apps/{appId}` (`uploadPolicy` key).
      * Global `apps/{appId}` config is not used for this endpoint.
     *
     * @example
     * ```typescript
     * const { tokenId, policy } = await asset.requestUploadToken({
     *   collectionId: 'my-collection',
     *   appId: 'user-gallery',
     *   contactId: contact.id,
     * })
     * const uploaded = await asset.publicUploadWithToken({
     *   collectionId: 'my-collection',
     *   tokenId,
     *   file: selectedFile,
     * })
     * ```
     */
    function requestUploadToken(options: RequestUploadTokenOptions): Promise<UploadTokenResponse>;
    /**
     * Upload a file using a single-use upload token (no admin auth required).
     * Assets are created with `status: 'pending_review'` when the token policy
     * has `reviewRequired: true`.
     */
    function publicUploadWithToken(options: PublicTokenUploadOptions): Promise<Asset>;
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
     * const handle = await asset.createResumableUpload({ file, scope, appId })
     * localStorage.setItem('pendingUpload', handle.id)   // survives reload
     * const uploaded = await handle.start({ onProgress: p => setPct(p) })
     * ```
     */
    function createResumableUpload(options: CreateResumableUploadOptions): Promise<ResumableUploadHandle>;
    /**
     * Resume a previously-created resumable upload after a reload/app restart.
     * Pass the persisted `handle.id` and the same `File`; the transfer continues
     * from the offset storage already holds rather than restarting.
     */
    function resumeUpload(handleId: string, file: File): Promise<ResumableUploadHandle>;
    /**
     * The Media library's own settings (admin): whether pictures get suggested tags and descriptions, how many
     * wait, and a run over the pictures already there. For every business; not part of asset management.
     */
    namespace library {
        /**
         * The switch and the language, how many pictures wait (`counts`), the run under way or the last one
         * (`run`), and what a run costs (`estimate`).
         *
         * ```ts
         * const { settings, counts, estimate } = await asset.library.getSettings(collectionId)
         * const mostItCosts = Math.min(counts.waiting, estimate.maxPerRun) * estimate.usdPerPicture
         * ```
         */
        function getSettings(collectionId: string): Promise<MediaLibraryStatus>;
        /**
         * Switch suggestions on or off, or set the language they are written in. Only what you give changes.
         * Off: no picture of this business is shown to an AI model, on upload or in a run.
         */
        function updateSettings(collectionId: string, settings: Partial<MediaLibrarySettings>): Promise<MediaLibraryStatus>;
        /**
         * Start a run over the pictures never looked at, newest first, in the background: at most `limit` of them
         * (500 unless you say, at most 5,000). Read how far it is with {@link getSettings} (`run`). A run that
         * meets the end of the AI allowance stops with `reason: 'allowance'`.
         *
         * Fails with `SUGGESTIONS_OFF`, `ALREADY_RUNNING` or `NOTHING_WAITING` (each 409).
         */
        function suggest(collectionId: string, options?: {
            limit?: number;
        }): Promise<MediaLibraryStatus>;
        /** Stop the run under way. Pictures already looked at keep their suggestions. */
        function stop(collectionId: string): Promise<MediaLibraryStatus>;
    }
}
