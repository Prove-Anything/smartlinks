import type { ListResult, ListOptions } from "../types/list.js";
import { Asset, AdminAsset, UploadAssetOptions, UploadFromUrlOptions, ListAssetsOptions, GetAssetOptions, RemoveAssetOptions, AdminListAssetsOptions, UpdateAssetOptions, ReplaceAssetFileOptions, DeleteAssetOptions, BulkDeleteAssetsOptions, RequestUploadTokenOptions, UploadTokenResponse, PublicTokenUploadOptions, CreateResumableUploadOptions, ResumableUploadHandle, AssetLink, AdminAssetLink, AssetLinkOptions } from "../types/asset.js";
import type { Deleted } from "../types/common.js";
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
     * const photo = await assets.upload({ scope: { type: 'proof', collectionId, productId, proofId }, file, appId, private: true })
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
     *   scope: { type: 'collection', collectionId: 'my-collection' },
     *   metadata: { name: 'AI Generated Image', app: 'gallery' }
     * });
     *
     * // Upload stock photo
     * const asset = await assets.uploadFromUrl({
     *   url: 'https://images.unsplash.com/photo-...',
     *   scope: { type: 'product', collectionId: 'my-collection', productId: 'wine-bottle' },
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
    function getForCollection(assetId: string, params: {
        collectionId: string;
    }): Promise<Asset>;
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
    function getForProduct(assetId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<Asset>;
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
    function getForProof(assetId: string, params: {
        collectionId: string;
        productId: string;
        proofId: string;
    }): Promise<Asset>;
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
    function list(options: ListAssetsOptions): Promise<ListResult<Asset>>;
    /**
     * Get an asset by id within a scope (public)
     */
    function get(options: GetAssetOptions): Promise<Asset>;
    /**
     * Remove an asset by id within a scope (admin)
     */
    function remove(options: RemoveAssetOptions): Promise<Deleted>;
    /**
     * Replace the file of an existing asset. The previous file URL is snapshotted
     * into `versions[]` on the asset.
     */
    function replaceFile(options: ReplaceAssetFileOptions): Promise<AdminAsset>;
    /**
     * Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically;
     * this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.
     */
    function ensureAssetUrl(assetId: string, params: {
        collectionId: string;
    }): Promise<AdminAsset>;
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
     * const { tokenId, policy } = await assets.requestUploadToken({
     *   collectionId: 'my-collection',
     *   appId: 'user-gallery', // an app that needs a contact uses the signed-in person's own
     * })
     * const uploaded = await assets.publicUploadWithToken({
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
     * const handle = await assets.createResumableUpload({ file, scope, appId })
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
    /** The business's own asset calls: every asset, any scope, with the admin route's extra fields. */
    namespace admin {
        /** Upload a file as the business (the admin route). Takes what {@link upload} takes. */
        function upload(options: UploadAssetOptions): Promise<AdminAsset>;
        /** Fetch a file from a URL into the business's assets (the admin route). Takes what {@link uploadFromUrl} takes. */
        function uploadFromUrl(options: UploadFromUrlOptions): Promise<AdminAsset>;
        /** Open a resumable upload as the business (the admin route). Takes what {@link createResumableUpload} takes. */
        function createResumableUpload(options: CreateResumableUploadOptions): Promise<ResumableUploadHandle>;
        /**
         * List assets for a collection with full filtering options (admin). Returns `{ items, nextCursor }`:
         * the assets are in `items`, 50 at a time unless you give a `limit` (at most 200). Pass `nextCursor`
         * back as `cursor` for the next page; `null` means that was the last one. `count` (how many match in
         * all) is there when you gave a `limit` or a `cursor`. Sort with `orderBy` (`createdAt`, `name`,
         * `size` or `assetType`).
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
         * Update asset metadata (admin). Use `replaceFile` to swap the file.
         */
        function update(options: UpdateAssetOptions): Promise<AdminAsset>;
        /**
         * Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30).
         * Recoverable via `assets.admin.restore` until purge runs.
         */
        function remove(options: DeleteAssetOptions): Promise<Deleted>;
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
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `assets.adminIf(isAdmin).get(…)`. Always admin is `assets.admin.get(…)`; always public is
     * `assets.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof assets;
    function adminIf(isAdmin: boolean): typeof admin | typeof assets;
}
