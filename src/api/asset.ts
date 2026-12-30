import { request, post, put, del, getApiHeaders, getBaseURL, isProxyEnabled, proxyUploadFormData } from "../http"
import { SmartlinksApiError } from "../types/error"
import {
  Asset,
  AssetResponse,
  UploadAssetOptions,
  UploadFromUrlOptions,
  ListAssetsOptions,
  GetAssetOptions,
  RemoveAssetOptions,
  AdminListAssetsOptions,
  AdminListAssetsResponse,
  UpdateAssetOptions,
  ReplaceAssetFileOptions,
  DeleteAssetOptions,
  BulkDeleteAssetsOptions,
  RequestUploadTokenOptions,
  UploadTokenResponse,
  PublicTokenUploadOptions,
  CreateResumableUploadOptions,
  ResumableStartOptions,
  ResumableUploadHandle,
  AssetLink,
  DecideSuggestionsInput,
  MediaLibrarySettings,
  MediaLibraryStatus,
  SizedUrlOptions,
} from "../types/asset"
import * as sized from "../utils/sizedImage"

export namespace asset {
  function resolveApiUrl(path: string): string {
    const configuredBase = getBaseURL()
    if (configuredBase) {
      return `${configuredBase}${path}`
    }

    // Backward compatibility for legacy browser integrations that set a global base URL.
    if (typeof window !== 'undefined' && (window as any).SMARTLINKS_API_BASEURL) {
      return `${(window as any).SMARTLINKS_API_BASEURL}${path}`
    }

    throw new Error('HTTP client is not initialized. Call initializeApi(...) first.')
  }

  /**
   * Error type for asset uploads
   */
  export class AssetUploadError extends Error {
    constructor(
      message: string,
      public readonly code: 'FILE_TOO_LARGE' | 'INVALID_TYPE' | 'NETWORK_ERROR' | 'UNAUTHORIZED' | 'QUOTA_EXCEEDED' | 'UNKNOWN',
      public readonly details?: Record<string, any>
    ) {
      super(message)
      this.name = 'AssetUploadError'
    }
  }

  function buildScopeBase(
    scope: UploadAssetOptions['scope'] | ListAssetsOptions['scope'],
    isAdmin: boolean = false
  ): string {
    const prefix = isAdmin ? '/admin' : '/public'
    if (scope.type === 'collection') {
      return `${prefix}/collection/${encodeURIComponent(scope.collectionId)}`
    }
    if (scope.type === 'product') {
      return `${prefix}/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}`
    }
    // proof
    return `${prefix}/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}/proof/${encodeURIComponent(scope.proofId)}`
  }

  /**
   * Upload an asset file
   * @returns The uploaded asset with its public URL
   * @throws AssetUploadError if upload fails
   */
  export async function upload(options: UploadAssetOptions): Promise<Asset> {
    const base = buildScopeBase(options.scope, !!options.admin)
    let path = `${base}/asset`
    if (options.appId) {
      const qp = new URLSearchParams({ appId: options.appId })
      path += `?${qp.toString()}`
    }

    const formData = new FormData()
    formData.append("file", options.file)
    if (options.name) formData.append("name", options.name)
    if (options.metadata) formData.append("metadata", JSON.stringify(options.metadata))
    if (options.private) formData.append("private", "true")

    // If progress callback provided and NOT in proxy mode, use XHR for progress events (browser-only)
    if (options.onProgress && typeof window !== "undefined" && !isProxyEnabled()) {
      const url = resolveApiUrl(path)

      const headers = getApiHeaders ? getApiHeaders() : {}
      return new Promise<Asset>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open("POST", url)
        for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value)

        xhr.upload.onprogress = (event) => {
          if (options.onProgress && event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100)
            options.onProgress(percent)
          }
        }

        xhr.onload = () => {
          const status = xhr.status
          const text = xhr.responseText
          if (status >= 200 && status < 300) {
            try {
              resolve(JSON.parse(text) as Asset)
            } catch (e) {
              reject(new AssetUploadError("Failed to parse server response", 'UNKNOWN'))
            }
          } else {
            try {
              const errBody = JSON.parse(text)
              const code = mapStatusToUploadErrorCode(status, errBody?.code)
              reject(new AssetUploadError(errBody?.message || `Upload failed (${status})`, code, errBody))
            } catch {
              const code = mapStatusToUploadErrorCode(status)
              reject(new AssetUploadError(`Asset upload failed with status ${status}`, code))
            }
          }
        }

        xhr.onerror = () => reject(new AssetUploadError("Network error during asset upload", 'NETWORK_ERROR'))
        if (options.signal) {
          if (options.signal.aborted) { xhr.abort(); return reject(new AssetUploadError("Upload aborted", 'NETWORK_ERROR')) }
          options.signal.addEventListener('abort', () => xhr.abort(), { once: true })
          xhr.onabort = () => reject(new AssetUploadError("Upload aborted", 'NETWORK_ERROR'))
        }
        xhr.send(formData)
      })
    }

    // If in proxy mode and progress requested, use enhanced proxy upload to support progress
    if (options.onProgress && isProxyEnabled()) {
      try {
        return await proxyUploadFormData<Asset>(path, formData, options.onProgress)
      } catch (e: any) {
        const msg = e?.message || 'Upload failed'
        throw new AssetUploadError(msg, 'UNKNOWN')
      }
    }

    // Otherwise use fetch helper (in proxy mode this becomes a postMessage with serialized FormData)
    try {
      return await post<Asset>(path, formData)
    } catch (e: any) {
      // Map generic Error to AssetUploadError
      const msg = e?.message || 'Upload failed'
      throw new AssetUploadError(msg, 'UNKNOWN')
    }
  }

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
  export async function uploadFromUrl(options: UploadFromUrlOptions): Promise<Asset> {
    const base = buildScopeBase(options.scope, !!options.admin)
    let path = `${base}/asset`
    if (options.appId) {
      const qp = new URLSearchParams({ appId: options.appId })
      path += `?${qp.toString()}`
    }

    const body: Record<string, any> = {
      url: options.url
    }
    
    if (options.folder) {
      body.folder = options.folder
    }
    
    if (options.metadata) {
      body.extraData = options.metadata
    }

    try {
      return await post<Asset>(path, body)
    } catch (e: any) {
      const msg = e?.message || 'URL upload failed'
      const details = e instanceof SmartlinksApiError ? e.errorResponse as Record<string, any> : undefined
      throw new AssetUploadError(msg, 'UNKNOWN', details)
    }
  }

  function mapStatusToUploadErrorCode(status: number, serverCode?: string): AssetUploadError['code'] {
    if (status === 401 || status === 403) return 'UNAUTHORIZED'
    if (status === 413) return 'FILE_TOO_LARGE'
    if (status === 415) return 'INVALID_TYPE'
    if (status === 429) return 'QUOTA_EXCEEDED'
    if (status === 0) return 'NETWORK_ERROR'
    return 'UNKNOWN'
  }

  // Collection-level
  export async function getForCollection(
    collectionId: string,
    assetId: string
  ): Promise<AssetResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}`
    return request<AssetResponse>(path)
  }

  export async function listForCollection(
    collectionId: string
  ): Promise<AssetResponse[]> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/asset`
    return request<AssetResponse[]>(path)
  }

  // Product-level
  export async function getForProduct(
    collectionId: string,
    productId: string,
    assetId: string
  ): Promise<AssetResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/asset/${encodeURIComponent(assetId)}`
    return request<AssetResponse>(path)
  }

  export async function listForProduct(
    collectionId: string,
    productId: string
  ): Promise<AssetResponse[]> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/asset`
    return request<AssetResponse[]>(path)
  }

  // Proof-level
  export async function getForProof(
    collectionId: string,
    productId: string,
    proofId: string,
    assetId: string
  ): Promise<AssetResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/asset/${encodeURIComponent(assetId)}`
    return request<AssetResponse>(path)
  }

  export async function listForProof(
    collectionId: string,
    productId: string,
    proofId: string,
    appId?: string
  ): Promise<AssetResponse[]> {
    let path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/asset`
    if (appId) {
      path += `?appId=${encodeURIComponent(appId)}`
    }
    return request<AssetResponse[]>(path)
  }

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
  export async function uploadAsset(
    collectionId: string,
    productId: string,
    proofId: string,
    file: File,
    extraData?: Record<string, any>,
    onProgress?: (percent: number) => void
  ): Promise<AssetResponse> {
    // Route through new upload API for backward compatibility
    const res = await upload({
      file,
      name: file?.name,
      metadata: extraData,
      onProgress,
      scope: { type: 'proof', collectionId, productId, proofId },
    })
    return res
  }

  /**
   * List assets for a given scope
   */
  export async function list(options: ListAssetsOptions): Promise<Asset[]> {
    const base = buildScopeBase(options.scope)
    const params = new URLSearchParams()
    if (options.appId) params.set('appId', options.appId)
    if (options.mimeTypePrefix) params.set('mimeTypePrefix', options.mimeTypePrefix)
    if (typeof options.limit === 'number') params.set('limit', String(options.limit))
    if (typeof options.offset === 'number') params.set('offset', String(options.offset))
    const path = `${base}/asset${params.toString() ? `?${params}` : ''}`
    return request<Asset[]>(path)
  }

  /**
   * Get an asset by id within a scope (public)
   */
  export async function get(options: GetAssetOptions): Promise<Asset> {
    const base = buildScopeBase(options.scope)
    const path = `${base}/asset/${encodeURIComponent(options.assetId)}`
    return request<Asset>(path)
  }

  /**
   * Remove an asset by id within a scope (admin)
   */
  export async function remove(options: RemoveAssetOptions): Promise<void> {
    const scope = options.scope
    let path: string
    if (scope.type === 'collection') {
      path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/asset/${encodeURIComponent(options.assetId)}`
    } else if (scope.type === 'product') {
      path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}/asset/${encodeURIComponent(options.assetId)}`
    } else {
      path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}/proof/${encodeURIComponent(scope.proofId)}/asset/${encodeURIComponent(options.assetId)}`
    }
    return del<void>(path)
  }

  // ---------------------------------------------------------------------------
  // Admin asset management — flat collection-scoped endpoints
  // Base: /api/admin/collection/:collectionId/assets
  // ---------------------------------------------------------------------------

  /**
   * List assets for a collection with full filtering options. `q` searches the whole library on the server:
   * every word must be in a file's name, a tag, its description, or a suggested tag or description.
   *
   * ```ts
   * const { data, total } = await asset.listAdmin({ collectionId, q: 'red shoe', limit: 50, offset: 0 })
   * ```
   */
  export async function listAdmin(options: AdminListAssetsOptions): Promise<AdminListAssetsResponse> {
    const params = new URLSearchParams()
    if (options.productId) params.set('productId', options.productId)
    if (options.proofId) params.set('proofId', options.proofId)
    if (options.appId) params.set('appId', options.appId)
    if (options.assetType) params.set('assetType', options.assetType)
    if (options.labels) params.set('labels', options.labels)
    if (typeof options.q === 'string' && options.q.trim()) params.set('q', options.q.trim())
    if (options.sort) params.set('sort', options.sort)
    if (options.order) params.set('order', options.order)
    if (typeof options.limit === 'number') params.set('limit', String(options.limit))
    if (typeof options.offset === 'number') params.set('offset', String(options.offset))
    if (options.include && options.include.length) params.set('include', options.include.join(','))
    const qs = params.toString()
    const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset${qs ? `?${qs}` : ''}`
    return request<AdminListAssetsResponse>(path)
  }

  /**
   * Get a single asset by ID (admin).
   */
  export async function getAdmin(collectionId: string, assetId: string): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}`
    return request<Asset>(path)
  }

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
  export async function linkAdmin(collectionId: string, assetId: string, opts: { purpose?: 'once' | 'view' } = {}): Promise<AssetLink> {
    const qs = opts.purpose ? `?purpose=${encodeURIComponent(opts.purpose)}` : ''
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/link${qs}`
    return request<AssetLink>(path)
  }

  /**
   * Update asset metadata (admin): its name, tags (`labels`), `description` and `metadata`. Use `replaceFile`
   * to swap the file. A `description` saved here is the person's own (a picture's default alt text) and
   * deals with a suggested one.
   */
  export async function updateAdmin(options: UpdateAssetOptions): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/${encodeURIComponent(options.assetId)}`
    const { collectionId: _c, assetId: _a, ...body } = options
    return put<Asset>(path, body)
  }

  /**
   * Replace the file of an existing asset. The previous file URL is snapshotted
   * into `versions[]` on the asset.
   */
  export async function replaceFile(options: ReplaceAssetFileOptions): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/${encodeURIComponent(options.assetId)}/replace`
    const formData = new FormData()
    formData.append('file', options.file)

    if (options.onProgress && typeof window !== 'undefined' && !isProxyEnabled()) {
      const url = resolveApiUrl(path)
      const headers = getApiHeaders ? getApiHeaders() : {}
      return new Promise<Asset>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', url)
        for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value)
        xhr.upload.onprogress = (event) => {
          if (options.onProgress && event.lengthComputable) {
            options.onProgress(Math.round((event.loaded / event.total) * 100))
          }
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText) as Asset) } catch { reject(new AssetUploadError('Failed to parse server response', 'UNKNOWN')) }
          } else {
            try { const e = JSON.parse(xhr.responseText); reject(new AssetUploadError(e?.message || `Replace failed (${xhr.status})`, mapStatusToUploadErrorCode(xhr.status, e?.code), e)) }
            catch { reject(new AssetUploadError(`Replace failed with status ${xhr.status}`, mapStatusToUploadErrorCode(xhr.status))) }
          }
        }
        xhr.onerror = () => reject(new AssetUploadError('Network error during file replace', 'NETWORK_ERROR'))
        xhr.send(formData)
      })
    }

    return post<Asset>(path, formData)
  }

  /**
   * Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30).
   * Recoverable via `restoreAdmin` until purge runs.
   */
  export async function deleteAdmin(options: DeleteAssetOptions): Promise<{ deleted: true }> {
    const params = new URLSearchParams()
    if (typeof options.graceDays === 'number') params.set('graceDays', String(options.graceDays))
    const qs = params.toString()
    const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/${encodeURIComponent(options.assetId)}${qs ? `?${qs}` : ''}`
    return del<{ deleted: true }>(path)
  }

  /**
   * Restore a soft-deleted asset (clears `deletedAt`).
   */
  export async function restoreAdmin(collectionId: string, assetId: string): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/restore`
    return post<Asset>(path, {})
  }

  /**
   * Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically;
   * this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.
   */
  export async function ensureAssetUrl(collectionId: string, assetId: string): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/asset-url`
    return post<Asset>(path, {})
  }

  // ---------------------------------------------------------------------------
  // Media library: suggested tags and descriptions (admin)
  // ---------------------------------------------------------------------------

  /**
   * Have an AI model look at one library picture now and suggest tags and a one-line description, also when it
   * was looked at before. The person's own tags and description are never changed: the answer is the asset
   * with `suggested`. It costs a little of the business's AI allowance.
   *
   * Fails with `SUGGESTIONS_OFF` (409: switched off in the Media library settings), `NOT_A_LIBRARY_PICTURE`
   * (409: private, on a proof, a customer's upload, an SVG), 402 when the AI allowance is used up, and
   * `NO_ANSWER` (502). The code is `error.errorCode`.
   */
  export async function suggest(collectionId: string, assetId: string): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/suggest`
    return post<Asset>(path, {})
  }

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
  export async function decideSuggestions(collectionId: string, assetId: string, decision: DecideSuggestionsInput): Promise<Asset> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/suggestions`
    const body: DecideSuggestionsInput = {}
    if (decision?.accept) body.accept = decision.accept
    if (decision?.dismiss) body.dismiss = decision.dismiss
    return post<Asset>(path, body)
  }

  // ---------------------------------------------------------------------------
  // Pictures at a width (no request: these only write an address)
  // ---------------------------------------------------------------------------

  /** The widths a library picture can be asked for, in pixels: 320, 640, 1280 and 1920. */
  export const SIZED_WIDTHS: readonly number[] = sized.SIZED_WIDTHS

  const apiBaseFor = (options?: SizedUrlOptions) => options?.apiBase || getBaseURL() || undefined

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
  export function sizedUrl(address: string | null | undefined, width: number, options?: SizedUrlOptions): string | undefined {
    return sized.sizedUrl(address, width, apiBaseFor(options))
  }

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
  export function srcSet(address: string | null | undefined, options?: SizedUrlOptions): string | undefined {
    return sized.srcSet(address, apiBaseFor(options))
  }

  /**
   * Soft-delete multiple assets in one request.
   */
  export async function bulkDelete(options: BulkDeleteAssetsOptions): Promise<{ deleted: number }> {
    const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/bulk-delete`
    const body: Record<string, any> = { assetIds: options.assetIds }
    if (typeof options.graceDays === 'number') body.graceDays = options.graceDays
    return post<{ deleted: number }>(path, body)
  }

  // ---------------------------------------------------------------------------
  // Public (token-based) uploads
  // ---------------------------------------------------------------------------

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
  export async function requestUploadToken(options: RequestUploadTokenOptions): Promise<UploadTokenResponse> {
    const path = `/public/collection/${encodeURIComponent(options.collectionId)}/asset/token`
    const body: Record<string, any> = { appId: options.appId }
    if (options.contactId) body.contactId = options.contactId
    if (options.productId) body.productId = options.productId
    if (options.proofId) body.proofId = options.proofId
    return post<UploadTokenResponse>(path, body)
  }

  /**
   * Upload a file using a single-use upload token (no admin auth required).
   * Assets are created with `status: 'pending_review'` when the token policy
   * has `reviewRequired: true`.
   */
  export async function publicUploadWithToken(options: PublicTokenUploadOptions): Promise<Asset> {
    const path = `/public/collection/${encodeURIComponent(options.collectionId)}/asset`
    const formData = new FormData()
    formData.append('file', options.file)
    if (options.name) formData.append('name', options.name)
    if (options.metadata) formData.append('metadata', JSON.stringify(options.metadata))

    if (options.onProgress && typeof window !== 'undefined' && !isProxyEnabled()) {
      const baseUrl = resolveApiUrl(path)
      const headers = { ...getApiHeaders(), 'X-Upload-Token': options.tokenId }
      return new Promise<Asset>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', baseUrl)
        for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value)
        xhr.upload.onprogress = (event) => {
          if (options.onProgress && event.lengthComputable) {
            options.onProgress(Math.round((event.loaded / event.total) * 100))
          }
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText) as Asset) } catch { reject(new AssetUploadError('Failed to parse server response', 'UNKNOWN')) }
          } else {
            try { const e = JSON.parse(xhr.responseText); reject(new AssetUploadError(e?.message || `Upload failed (${xhr.status})`, mapStatusToUploadErrorCode(xhr.status, e?.code), e)) }
            catch { reject(new AssetUploadError(`Upload failed with status ${xhr.status}`, mapStatusToUploadErrorCode(xhr.status))) }
          }
        }
        xhr.onerror = () => reject(new AssetUploadError('Network error during public upload', 'NETWORK_ERROR'))
        xhr.send(formData)
      })
    }

    // Pass the token as a header via a custom fetch; post() doesn't accept extra headers,
    // so we build the request manually using the same base URL resolution.
    const baseUrl = resolveApiUrl(path)
    const headers = { ...getApiHeaders(), 'X-Upload-Token': options.tokenId }
    const response = await fetch(baseUrl, { method: 'POST', headers, body: formData })
    if (!response.ok) {
      let errBody: any
      try { errBody = await response.json() } catch { /* ignore */ }
      throw new AssetUploadError(
        errBody?.message || `Public upload failed (${response.status})`,
        mapStatusToUploadErrorCode(response.status, errBody?.code),
        errBody
      )
    }
    return response.json() as Promise<Asset>
  }

  // ---------------------------------------------------------------------------
  // Resumable uploads (large files, e.g. video) — GCS-backed, chunked, resumable
  // ---------------------------------------------------------------------------

  const RESUMABLE_CHUNK_SIZE = 8 * 1024 * 1024 // 8 MiB — must be a multiple of 256 KiB (GCS rule)
  const RESUMABLE_MAX_RETRIES = 5

  /** Thrown by a resumable `start()`/`resume()` when the caller pauses mid-transfer. */
  export class UploadPausedError extends Error {
    constructor() { super('Upload paused'); this.name = 'UploadPausedError' }
  }

  // Opaque, persistable handle state. Serialised into `handle.id` so a single
  // string survives a reload and can be handed to `resumeUpload()`.
  interface ResumableState { u: string; s: string; n?: string; z: number; f: string }

  function backoff(attempt: number): Promise<void> {
    const ms = Math.min(30_000, 1000 * Math.pow(2, attempt - 1))
    return new Promise(r => setTimeout(r, ms))
  }

  class ResumableUpload implements ResumableUploadHandle {
    private _paused = false
    private _offset = 0
    constructor(
      private readonly uploadId: string,     // signed JWT — capability for finalize
      private readonly sessionUrl: string,   // GCS resumable session URI
      private readonly file: File,
      private readonly finalizePath: string,
      private readonly finalizeBody: Record<string, any>,
    ) {}

    get id(): string {
      const st: ResumableState = { u: this.uploadId, s: this.sessionUrl, n: this.file.name, z: this.file.size, f: this.finalizePath }
      return JSON.stringify(st)
    }
    get size(): number { return this.file.size }

    pause(): void { this._paused = true }

    resume(options?: ResumableStartOptions): Promise<Asset> {
      this._paused = false
      return this.start(options)
    }

    async start(options?: ResumableStartOptions): Promise<Asset> {
      this._paused = false
      const onProgress = options?.onProgress
      const signal = options?.signal

      // Probe the storage offset first — this is what makes resume work after a reload.
      this._offset = await this.probeOffset(signal)

      while (this._offset < this.file.size) {
        if (signal?.aborted) throw new AssetUploadError('Upload aborted', 'NETWORK_ERROR')
        if (this._paused) throw new UploadPausedError()
        const end = Math.min(this._offset + RESUMABLE_CHUNK_SIZE, this.file.size)
        const complete = await this.putChunk(this._offset, end, signal)
        this._offset = end
        if (onProgress) onProgress(Math.round((this._offset / this.file.size) * 100))
        if (complete) break
      }
      return post<Asset>(this.finalizePath, this.finalizeBody)
    }

    // PUT with `bytes * /total` returns the current stored offset (or completion).
    private async probeOffset(signal?: AbortSignal): Promise<number> {
      const res = await this.putWithRetry({ 'Content-Range': `bytes */${this.file.size}` }, undefined, signal)
      if (res.status === 200 || res.status === 201) return this.file.size
      if (res.status === 308) {
        const range = res.headers.get('Range')
        const m = range && /bytes=0-(\d+)/.exec(range)
        return m ? parseInt(m[1], 10) + 1 : 0
      }
      if (res.status === 404 || res.status === 410) throw new AssetUploadError('Upload session expired', 'UNKNOWN')
      throw new AssetUploadError(`Unexpected resume-probe status ${res.status}`, 'UNKNOWN')
    }

    // Returns true when the final chunk completed the upload (2xx from GCS).
    private async putChunk(start: number, end: number, signal?: AbortSignal): Promise<boolean> {
      const blob = this.file.slice(start, end)
      const res = await this.putWithRetry({ 'Content-Range': `bytes ${start}-${end - 1}/${this.file.size}` }, blob, signal)
      if (res.status === 200 || res.status === 201) return true
      if (res.status === 308) return false
      throw new AssetUploadError(`Chunk upload failed (${res.status})`, res.status === 413 ? 'FILE_TOO_LARGE' : 'UNKNOWN')
    }

    private async putWithRetry(headers: Record<string, string>, body: Blob | undefined, signal?: AbortSignal): Promise<Response> {
      let attempt = 0
      while (true) {
        if (signal?.aborted) throw new AssetUploadError('Upload aborted', 'NETWORK_ERROR')
        try {
          const res = await fetch(this.sessionUrl, { method: 'PUT', headers, body, signal })
          if (res.status >= 500 && attempt < RESUMABLE_MAX_RETRIES) { attempt++; await backoff(attempt); continue }
          return res
        } catch (err) {
          if (signal?.aborted) throw new AssetUploadError('Upload aborted', 'NETWORK_ERROR')
          if (attempt < RESUMABLE_MAX_RETRIES) { attempt++; await backoff(attempt); continue }
          throw new AssetUploadError('Network error during resumable upload', 'NETWORK_ERROR')
        }
      }
    }
  }

  function resumableBasePath(opts: { admin?: boolean; token?: string; collectionId: string }): string {
    const prefix = (opts.admin && !opts.token) ? '/admin' : '/public'
    return `${prefix}/collection/${encodeURIComponent(opts.collectionId)}/asset/resumable`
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
  export async function createResumableUpload(options: CreateResumableUploadOptions): Promise<ResumableUploadHandle> {
    const { file, scope, name, appId, token, admin } = options
    const base = resumableBasePath({ admin, token, collectionId: scope.collectionId })

    const startBody: Record<string, any> = {
      filename: name || file.name,
      mime: file.type || 'application/octet-stream',
      appId,
    }
    if (scope.type !== 'collection') startBody.productId = scope.productId
    if (scope.type === 'proof') startBody.proofId = scope.proofId
    if (options.replaceAssetId) startBody.replaceAssetId = options.replaceAssetId
    if (options.private) startBody.private = true

    const started = await post<{ uploadId: string; sessionUrl: string; expiresAt: string }>(
      base,
      startBody,
      token ? { 'X-Upload-Token': token } : undefined,
    )

    const finalizePath = `${base}/${encodeURIComponent(started.uploadId)}/complete`
    const finalizeBody: Record<string, any> = {}
    if (name) finalizeBody.name = name
    if (options.metadata) finalizeBody.metadata = options.metadata

    return new ResumableUpload(started.uploadId, started.sessionUrl, file, finalizePath, finalizeBody)
  }

  /**
   * Resume a previously-created resumable upload after a reload/app restart.
   * Pass the persisted `handle.id` and the same `File`; the transfer continues
   * from the offset storage already holds rather than restarting.
   */
  export async function resumeUpload(handleId: string, file: File): Promise<ResumableUploadHandle> {
    let st: ResumableState
    try { st = JSON.parse(handleId) as ResumableState } catch { throw new AssetUploadError('Invalid resumable upload handle', 'UNKNOWN') }
    if (!st.u || !st.s || !st.f) throw new AssetUploadError('Invalid resumable upload handle', 'UNKNOWN')
    if (typeof st.z === 'number' && file.size !== st.z) {
      throw new AssetUploadError('Resumed file does not match the original upload', 'UNKNOWN')
    }
    const finalizeBody: Record<string, any> = {}
    if (st.n) finalizeBody.name = st.n
    return new ResumableUpload(st.u, st.s, file, st.f, finalizeBody)
  }

  // Kept last in the file: the OpenAPI generator files every function after a nested namespace under it.
  /**
   * The Media library's own settings (admin): whether pictures get suggested tags and descriptions, how many
   * wait, and a run over the pictures already there. For every business; not part of asset management.
   */
  export namespace library {
    /**
     * The switch and the language, how many pictures wait (`counts`), the run under way or the last one
     * (`run`), and what a run costs (`estimate`).
     *
     * ```ts
     * const { settings, counts, estimate } = await asset.library.getSettings(collectionId)
     * const mostItCosts = Math.min(counts.waiting, estimate.maxPerRun) * estimate.usdPerPicture
     * ```
     */
    export async function getSettings(collectionId: string): Promise<MediaLibraryStatus> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library`
      return request<MediaLibraryStatus>(path)
    }

    /**
     * Switch suggestions on or off, or set the language they are written in. Only what you give changes.
     * Off: no picture of this business is shown to an AI model, on upload or in a run.
     */
    export async function updateSettings(collectionId: string, settings: Partial<MediaLibrarySettings>): Promise<MediaLibraryStatus> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library`
      return put<MediaLibraryStatus>(path, settings)
    }

    /**
     * Start a run over the pictures never looked at, newest first, in the background: at most `limit` of them
     * (500 unless you say, at most 5,000). Read how far it is with {@link getSettings} (`run`). A run that
     * meets the end of the AI allowance stops with `reason: 'allowance'`.
     *
     * Fails with `SUGGESTIONS_OFF`, `ALREADY_RUNNING` or `NOTHING_WAITING` (each 409).
     */
    export async function suggest(collectionId: string, options: { limit?: number } = {}): Promise<MediaLibraryStatus> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library/suggest`
      return post<MediaLibraryStatus>(path, typeof options?.limit === 'number' ? { limit: options.limit } : {})
    }

    /** Stop the run under way. Pictures already looked at keep their suggestions. */
    export async function stop(collectionId: string): Promise<MediaLibraryStatus> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library/suggest/stop`
      return post<MediaLibraryStatus>(path, {})
    }
  }
}
