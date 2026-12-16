import { checkArgs, SdkArgumentsError } from "../args"
import { request, post, put, del, getApiHeaders, getBaseURL, isProxyEnabled, proxyUploadFormData } from "../http"
import { SmartlinksApiError } from "../types/error"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import {
  Asset,
  AdminAsset,
  UploadAssetOptions,
  UploadFromUrlOptions,
  AssetListOptions,
  AssetPlace,
  AdminListAssetsOptions,
  AssetUpdateOptions,
  ReplaceAssetFileOptions,
  AssetDeleteOptions,
  BulkDeleteAssetsOptions,
  RequestUploadTokenOptions,
  UploadTokenResult,
  PublicTokenUploadOptions,
  ResumableUploadCreateOptions,
  ResumableStartOptions,
  ResumableUploadHandle,
  AssetLink,
  AdminAssetLink,
  AssetLinkOptions,
  AssetManagementSettings,
  AssetManagementState,
  AssetApprovalStep,
  AssetField,
  AssetRightsInput,
  AssetHistoryEntry,
  DecideSuggestionsInput,
  MediaLibrarySettings,
  MediaLibraryStatus,
  SizedUrlOptions,
  AssetShare,
  AssetShareInput,
  AssetShareListOptions,
  AssetShareSummary,
  AssetShareView,
} from "../types/asset"
import * as sized from "../utils/sizedImage"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

/**
 * Files: images, video and documents attached to a collection, product or proof. Upload them and read or list
 * them.
 */
export namespace assets {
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

  type Scope =
    | { type: 'collection'; collectionId: string }
    | { type: 'product'; collectionId: string; productId: string }
    | { type: 'proof'; collectionId: string; productId: string; proofId: string }

  // Where the asset belongs, from the call's own fields. A nested `scope` is how these calls were written
  // before 3.0.0-alpha.18: refused, so a call that was not moved fails before anything is sent.
  function placeOf(usage: string, place: AssetPlace): Scope {
    if (!place || typeof place !== 'object' || (place as { scope?: unknown }).scope !== undefined || typeof place.collectionId !== 'string') {
      throw new SdkArgumentsError(usage.slice(0, usage.indexOf('(')), usage)
    }
    const { collectionId, productId, proofId } = place
    if (proofId != null) {
      if (productId == null) throw new Error(`${usage.slice(0, usage.indexOf('('))}: proofId needs productId as well`)
      return { type: 'proof', collectionId, productId, proofId }
    }
    return productId != null ? { type: 'product', collectionId, productId } : { type: 'collection', collectionId }
  }

  function buildScopeBase(
    scope: Scope,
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
  export async function upload(options: UploadAssetOptions): Promise<Asset> {
    return uploadVia(options, false)
  }

  async function uploadVia(options: UploadAssetOptions, isAdmin: boolean): Promise<AdminAsset> {
    const base = buildScopeBase(placeOf(`assets.${isAdmin ? 'admin.' : ''}upload({ collectionId, productId?, proofId?, file, … })`, options), isAdmin)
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
      return new Promise<AdminAsset>((resolve, reject) => {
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
              resolve(JSON.parse(text) as AdminAsset)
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
        return await proxyUploadFormData<AdminAsset>(path, formData, options.onProgress)
      } catch (e: any) {
        const msg = e?.message || 'Upload failed'
        throw new AssetUploadError(msg, 'UNKNOWN')
      }
    }

    // Otherwise use fetch helper (in proxy mode this becomes a postMessage with serialized FormData)
    try {
      return await post<AdminAsset>(path, formData)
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
  export async function uploadFromUrl(options: UploadFromUrlOptions): Promise<Asset> {
    return uploadFromUrlVia(options, false)
  }

  async function uploadFromUrlVia(options: UploadFromUrlOptions, isAdmin: boolean): Promise<AdminAsset> {
    const base = buildScopeBase(placeOf(`assets.${isAdmin ? 'admin.' : ''}uploadFromUrl({ collectionId, productId?, proofId?, url, … })`, options), isAdmin)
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
      return await post<AdminAsset>(path, body)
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
  export async function link(assetId: string, params: AssetLinkOptions): Promise<AssetLink> {
    checkArgs("assets.link(assetId, { collectionId, purpose })", arguments, true)
    const { collectionId, purpose } = params
    const qs = purpose ? `?purpose=${encodeURIComponent(purpose)}` : ''
    const path = `/public/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/link${qs}`
    return request<AssetLink>(path)
  }

  // Collection-level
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
  export async function listForCollection(params: { collectionId: string } & ListOptions
  ): Promise<ListResult<Asset>> {
    checkArgs("assets.listForCollection({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/asset${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<Asset>>(path)
  }

  // Product-level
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
  export async function listForProduct(params: { collectionId: string; productId: string } & ListOptions
  ): Promise<ListResult<Asset>> {
    checkArgs("assets.listForProduct({ collectionId, productId, … })", arguments, false)
    const { collectionId, productId, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/asset${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<Asset>>(path)
  }

  // Proof-level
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
  export async function listForProof(params: { collectionId: string; productId: string; proofId: string; appId?: string } & ListOptions
  ): Promise<ListResult<Asset>> {
    checkArgs("assets.listForProof({ collectionId, productId, proofId, appId, … })", arguments, false)
    const { collectionId, productId, proofId, appId, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/proof/${encodeURIComponent(proofId)}/asset${listQuery({ appId, limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<Asset>>(path)
  }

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
  export async function list(options: AssetListOptions): Promise<ListResult<Asset>> {
    checkArgs("assets.list({ collectionId, productId?, proofId?, … })", arguments, false)
    const base = buildScopeBase(placeOf("assets.list({ collectionId, productId?, proofId?, … })", options))
    const path = `${base}/asset${listQuery({ appId: options.appId, limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<Asset>>(path)
  }

  // ---------------------------------------------------------------------------
  // Public (token-based) uploads
  // ---------------------------------------------------------------------------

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
  export async function requestUploadToken(options: RequestUploadTokenOptions): Promise<UploadTokenResult> {
    const path = `/public/collection/${encodeURIComponent(options.collectionId)}/asset/token`
    const body: Record<string, any> = { appId: options.appId }
    if (options.productId) body.productId = options.productId
    if (options.proofId) body.proofId = options.proofId
    return post<UploadTokenResult>(path, body)
  }

  /**
   * Upload a file using a single-use upload token (no admin auth required).
   * Assets are created with `status: 'pending_review'` when the token policy
   * has `reviewRequired: true`.
   */
  export async function uploadWithToken(options: PublicTokenUploadOptions): Promise<Asset> {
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

  function resumableBasePath(opts: { admin: boolean; token?: string; collectionId: string }): string {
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
   * const handle = await assets.createResumableUpload({ file, scope, appId })
   * localStorage.setItem('pendingUpload', handle.id)   // survives reload
   * const uploaded = await handle.start({ onProgress: p => setPct(p) })
   * ```
   */
  export async function createResumableUpload(options: ResumableUploadCreateOptions): Promise<ResumableUploadHandle> {
    return createResumableUploadVia(options, false)
  }

  async function createResumableUploadVia(options: ResumableUploadCreateOptions, admin: boolean): Promise<ResumableUploadHandle> {
    const { file, name, appId, token } = options
    const scope = placeOf(`assets.${admin ? 'admin.' : ''}createResumableUpload({ collectionId, productId?, proofId?, file, … })`, options)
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
   * @example
   * ```typescript
   * const small = assets.sizedUrl(picture.url, 640) ?? picture.url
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
   * @example
   * ```tsx
   * <img src={url} srcSet={assets.srcSet(url)} sizes="(max-width: 640px) 100vw, 50vw"
   *      onError={(e) => { e.currentTarget.removeAttribute('srcset'); e.currentTarget.removeAttribute('sizes') }} />
   * ```
   *
   * Keep the plain address as `src`, give `sizes` a true value for the place the picture is drawn, and take
   * `srcset` off when the picture fails to load: a browser does not go back to `src` by itself.
   */
  export function srcSet(address: string | null | undefined, options?: SizedUrlOptions): string | undefined {
    return sized.srcSet(address, apiBaseFor(options))
  }

  /** The business's own asset calls: every asset, any scope, with the admin route's extra fields. */
  export namespace admin {
    /** Upload a file as the business (the admin route). Takes what {@link upload} takes. */
    export async function upload(options: UploadAssetOptions): Promise<AdminAsset> {
      return uploadVia(options, true)
    }

    /** Fetch a file from a URL into the business's assets (the admin route). Takes what {@link uploadFromUrl} takes. */
    export async function uploadFromUrl(options: UploadFromUrlOptions): Promise<AdminAsset> {
      return uploadFromUrlVia(options, true)
    }

    /** Open a resumable upload as the business (the admin route). Takes what {@link createResumableUpload} takes. */
    export async function createResumableUpload(options: ResumableUploadCreateOptions): Promise<ResumableUploadHandle> {
      return createResumableUploadVia(options, true)
    }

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
    export async function list(options: AdminListAssetsOptions): Promise<ListResult<AdminAsset>> {
      const qs = listQuery({
        productId: options.productId,
        proofId: options.proofId,
        appId: options.appId,
        assetType: options.assetType,
        labels: options.labels,
        q: typeof options.q === 'string' && options.q.trim() ? options.q.trim() : undefined,
        orderBy: options.orderBy,
        limit: options.limit,
        cursor: options.cursor,
        // not a list word here: sent comma-joined, as the route reads it
        include: options.include && options.include.length ? options.include.join(',') : undefined,
        status: Array.isArray(options.status) ? options.status.join(',') : options.status,
        reviewState: Array.isArray(options.reviewState) ? options.reviewState.join(',') : options.reviewState,
      })
      const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset${qs}`
      return request<ListResult<AdminAsset>>(path)
    }

    /**
     * Get a single asset by ID (admin).
     */
    export async function get(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
    checkArgs("assets.admin.get(assetId, { collectionId })", arguments, true)
    const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}`
      return request<AdminAsset>(path)
    }

    /**
     * Update asset metadata (admin): its name, tags (`labels`), `description` and `metadata`. Use `replaceFile`
     * to swap the file. A `description` saved here is the person's own (a picture's default alt text) and
     * deals with a suggested one.
     */
    export async function update(assetId: string, params: AssetUpdateOptions): Promise<AdminAsset> {
      checkArgs("assets.admin.update(assetId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}`
      return put<AdminAsset>(path, body)
    }

    /**
     * Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30).
     * Recoverable via `assets.admin.restore` until purge runs.
     */
    export async function remove(assetId: string, options: AssetDeleteOptions): Promise<Deleted> {
      checkArgs("assets.admin.remove(assetId, { collectionId, graceDays? })", arguments, true)
      const params = new URLSearchParams()
      if (typeof options.graceDays === 'number') params.set('graceDays', String(options.graceDays))
      const qs = params.toString()
      const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/${encodeURIComponent(assetId)}${qs ? `?${qs}` : ''}`
      return del<Deleted>(path)
    }

    /**
     * Approve a public upload that is waiting for review: it shows in public lists from now on, and its
     * asset address works again. A decision can be changed later. An asset that was never under review
     * answers 422 `NOT_UNDER_REVIEW`. Find what is waiting with `assets.admin.list({ collectionId, status: 'pending_review' })`.
     */
    export async function approve(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
      const path = `/admin/collection/${encodeURIComponent(params.collectionId)}/asset/${encodeURIComponent(assetId)}/approve`
      return post<AdminAsset>(path, {})
    }

    /**
     * Reject a public upload that is waiting for review: it stays out of public lists and its asset address
     * is withdrawn. Its file's versioned `url` still works for anyone who has it.
     */
    export async function reject(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
      const path = `/admin/collection/${encodeURIComponent(params.collectionId)}/asset/${encodeURIComponent(assetId)}/reject`
      return post<AdminAsset>(path, {})
    }

    /**
     * A link to any of the business's assets (docs/private-assets.md). For a private asset:
     * `{ url, thumbnail?, poster?, expiresAt }`, 15 minutes unless `purpose: 'view'` (about an hour); every admin
     * link is logged, so the customer can be told who looked. For a public asset: its lasting address, with
     * `permanent: true` and no `expiresAt`.
     */
    export async function link(assetId: string, params: AssetLinkOptions): Promise<AdminAssetLink> {
      checkArgs("assets.admin.link(assetId, { collectionId, purpose })", arguments, true)
      const { collectionId, purpose } = params
      const qs = purpose ? `?purpose=${encodeURIComponent(purpose)}` : ''
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/link${qs}`
      return request<AdminAssetLink>(path)
    }

    /**
     * Restore a soft-deleted asset (clears `deletedAt`).
     */
    export async function restore(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
    checkArgs("assets.admin.restore(assetId, { collectionId })", arguments, true)
    const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/restore`
      return post<AdminAsset>(path, {})
    }

    /**
     * Remove an asset from where it belongs: a collection, a product or a proof (admin).
     */
    export async function removeScoped(assetId: string, params: AssetPlace): Promise<Deleted> {
      checkArgs("assets.admin.removeScoped(assetId, { collectionId, productId?, proofId? })", arguments, true)
      const scope = placeOf("assets.admin.removeScoped(assetId, { collectionId, productId?, proofId? })", params)
      const options = { assetId }
      let path: string
      if (scope.type === 'collection') {
        path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/asset/${encodeURIComponent(options.assetId)}`
      } else if (scope.type === 'product') {
        path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}/asset/${encodeURIComponent(options.assetId)}`
      } else {
        path = `/admin/collection/${encodeURIComponent(scope.collectionId)}/product/${encodeURIComponent(scope.productId)}/proof/${encodeURIComponent(scope.proofId)}/asset/${encodeURIComponent(options.assetId)}`
      }
      return del<Deleted>(path)
    }

    /**
     * Replace the file of an existing asset. The previous file URL is snapshotted
     * into `versions[]` on the asset.
     */
    export async function replaceFile(assetId: string, options: ReplaceAssetFileOptions): Promise<AdminAsset> {
      checkArgs("assets.admin.replaceFile(assetId, { collectionId, file, onProgress? })", arguments, true)
      const path = `/admin/collection/${encodeURIComponent(options.collectionId)}/asset/${encodeURIComponent(assetId)}/replace`
      const formData = new FormData()
      formData.append('file', options.file)

      if (options.onProgress && typeof window !== 'undefined' && !isProxyEnabled()) {
        const url = resolveApiUrl(path)
        const headers = getApiHeaders ? getApiHeaders() : {}
        return new Promise<AdminAsset>((resolve, reject) => {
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
              try { resolve(JSON.parse(xhr.responseText) as AdminAsset) } catch { reject(new AssetUploadError('Failed to parse server response', 'UNKNOWN')) }
            } else {
              try { const e = JSON.parse(xhr.responseText); reject(new AssetUploadError(e?.message || `Replace failed (${xhr.status})`, mapStatusToUploadErrorCode(xhr.status, e?.code), e)) }
              catch { reject(new AssetUploadError(`Replace failed with status ${xhr.status}`, mapStatusToUploadErrorCode(xhr.status))) }
            }
          }
          xhr.onerror = () => reject(new AssetUploadError('Network error during file replace', 'NETWORK_ERROR'))
          xhr.send(formData)
        })
      }

      return post<AdminAsset>(path, formData)
    }

    /**
     * Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically;
     * this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.
     */
    export async function ensureAssetUrl(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
      checkArgs("assets.admin.ensureAssetUrl(assetId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/asset-url`
      return post<AdminAsset>(path, {})
    }

    /**
     * Have an AI model look at one library picture now and suggest tags and a one-line description, also when
     * it was looked at before. The person's own tags and description are never changed: the answer is the
     * asset with `suggested`. It costs a little of the business's AI allowance.
     *
     * @throws `SUGGESTIONS_OFF` (409: switched off in the Media library settings), `NOT_A_LIBRARY_PICTURE`
     *   (409: private, on a proof, a customer's upload, an SVG), 402 when the AI allowance is used up,
     *   `NO_ANSWER` (502)
     */
    export async function suggest(assetId: string, params: { collectionId: string }): Promise<AdminAsset> {
      checkArgs("assets.admin.suggest(assetId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/suggest`
      return post<AdminAsset>(path, {})
    }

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
    export async function decideSuggestions(assetId: string, params: { collectionId: string } & DecideSuggestionsInput): Promise<AdminAsset> {
      checkArgs("assets.admin.decideSuggestions(assetId, { collectionId, accept?, dismiss? })", arguments, true)
      const { collectionId, accept, dismiss } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}/suggestions`
      const body: DecideSuggestionsInput = {}
      if (accept) body.accept = accept
      if (dismiss) body.dismiss = dismiss
      return post<AdminAsset>(path, body)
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
    }

  /**
   * Asset management, a paid add-on (docs/asset-management.md): the business's approval steps, usage rights
   * with an end date, its own fields, withdraw and reinstate. Admin calls; each answers `403`
   * `ASSET_MANAGEMENT_OFF` (or `ASSET_MANAGEMENT_NOT_IN_PLAN`) unless the add-on is on, except `getSettings`,
   * which says why it's off. Every change is recorded and can't be edited (`history`).
   */
  export namespace management {
    const base = (collectionId: string, assetId: string) =>
      `/admin/collection/${encodeURIComponent(collectionId)}/asset/${encodeURIComponent(assetId)}`

    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    export namespace admin {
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
      export async function getSettings(params: { collectionId: string }): Promise<{ state: AssetManagementState; settings: AssetManagementSettings }> {
        checkArgs("assets.management.admin.getSettings({ collectionId })", arguments, false)
        return request(`/admin/collection/${encodeURIComponent(params.collectionId)}/asset-management`)
      }

      /**
       * Change the settings: whether files need approval, the approval steps (in order, at most 6, each
       * decided by a user group or any admin) and the business's own fields (at most 40). Only what you
       * give changes. Answers the saved settings.
       *
       * @throws `UNKNOWN_GROUP`, `DUPLICATE_STEP`, `DUPLICATE_FIELD`, `SELECT_NEEDS_OPTIONS`
       */
      export async function updateSettings(params: { collectionId: string; approvalRequired?: boolean; steps?: AssetApprovalStep[]; fields?: AssetField[]; shareInteraction?: { appId: string; interactionId: string } | null }): Promise<{ settings: AssetManagementSettings }> {
        checkArgs("assets.management.admin.updateSettings({ collectionId, approvalRequired?, steps?, fields?, shareInteraction? })", arguments, false)
        const { collectionId, ...body } = params
        return put(`/admin/collection/${encodeURIComponent(collectionId)}/asset-management`, body)
      }

      /**
       * Send a file for approval: it goes to the first step and `asset.review_requested` fires.
       *
       * @throws `WITHDRAWN`, `IN_REVIEW`, `APPROVED` (replace the file to review a new version)
       */
      export async function submit(assetId: string, params: { collectionId: string; note?: string }): Promise<AdminAsset> {
        checkArgs("assets.management.admin.submit(assetId, { collectionId, note? })", arguments, true)
        const { collectionId, ...body } = params
        return post<AdminAsset>(`${base(collectionId, assetId)}/submit`, body)
      }

      /**
       * Decide the current step: `approve` moves it to the next step (or approves the file after the
       * last, giving it its asset address), `changes` sends it back and needs a `comment`. Only someone in
       * the step's user group may decide it.
       *
       * @throws `NOT_A_REVIEWER` (403), `NOT_IN_REVIEW`, `COMMENT_REQUIRED`, `INVALID_DECISION`,
       *   `FIELDS_MISSING` (409, with `fields`: the labels of required fields still empty)
       */
      export async function decide(assetId: string, params: { collectionId: string; decision: 'approve' | 'changes'; comment?: string }): Promise<AdminAsset> {
        checkArgs("assets.management.admin.decide(assetId, { collectionId, decision, comment? })", arguments, true)
        const { collectionId, ...body } = params
        return post<AdminAsset>(`${base(collectionId, assetId)}/decision`, body)
      }

      /**
       * Set the business's own fields on a file, by key. `''` or `null` clears one; keys you leave out stay.
       *
       * @throws `UNKNOWN_FIELD`, `INVALID_FIELD`
       */
      export async function setFields(assetId: string, params: { collectionId: string; values: Record<string, string | number | null> }): Promise<AdminAsset> {
        checkArgs("assets.management.admin.setFields(assetId, { collectionId, values })", arguments, true)
        const { collectionId, values } = params
        return put<AdminAsset>(`${base(collectionId, assetId)}/fields`, { values })
      }

      /**
       * Set a file's usage rights: when they end (`until`) and the licence details. Past the end date the
       * asset address is withdrawn (checked hourly, and at once for a date already past);
       * `asset.rights_ending` fires 7 days before. Rights end dates are kept even if the add-on is
       * switched off later.
       *
       * @throws `INVALID_DATE`
       */
      export async function setRights(assetId: string, params: { collectionId: string } & AssetRightsInput): Promise<AdminAsset> {
        checkArgs("assets.management.admin.setRights(assetId, { collectionId, until?, licence?, credit?, holder?, territory?, notes? })", arguments, true)
        const { collectionId, ...body } = params
        return put<AdminAsset>(`${base(collectionId, assetId)}/rights`, body)
      }

      /** Take a file out of use: its asset address stops working; nothing is deleted. */
      export async function withdraw(assetId: string, params: { collectionId: string; reason?: string }): Promise<AdminAsset> {
        checkArgs("assets.management.admin.withdraw(assetId, { collectionId, reason? })", arguments, true)
        const { collectionId, ...body } = params
        return post<AdminAsset>(`${base(collectionId, assetId)}/withdraw`, body)
      }

      /** Bring a withdrawn file back to the state it had, with its asset address (unless its rights have ended). */
      export async function reinstate(assetId: string, params: { collectionId: string; reason?: string }): Promise<AdminAsset> {
        checkArgs("assets.management.admin.reinstate(assetId, { collectionId, reason? })", arguments, true)
        const { collectionId, ...body } = params
        return post<AdminAsset>(`${base(collectionId, assetId)}/reinstate`, body)
      }

      /**
       * Everything that happened to a file, oldest first: submits, decisions, rights changes, withdraws.
       * Pages like every list: pass `nextCursor` back as `cursor`.
       */
      export async function history(assetId: string, params: { collectionId: string } & ListOptions): Promise<ListResult<AssetHistoryEntry>> {
        checkArgs("assets.management.admin.history(assetId, { collectionId, limit?, cursor? })", arguments, true)
        const { collectionId, limit, cursor } = params
        return request<ListResult<AssetHistoryEntry>>(`${base(collectionId, assetId)}/history${listQuery({ limit, cursor })}`)
      }
    }
    }

  /**
   * The Media library's own settings: whether pictures get suggested tags and descriptions, how many wait,
   * and a run over the pictures already there. For every business; not part of asset management.
   */
  export namespace library {
    /** The calls that need an admin sign-in: Studio, an app's admin screens, server functions. */
    export namespace admin {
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
      export async function getSettings(params: { collectionId: string }): Promise<MediaLibraryStatus> {
        checkArgs("assets.library.admin.getSettings({ collectionId })", arguments, false)
        const { collectionId } = params
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library`
        return request<MediaLibraryStatus>(path)
      }

      /**
       * Switch suggestions on or off, or set the language they are written in. Only what you give changes.
       * Off: no picture of this business is shown to an AI model, on upload or in a run.
       */
      export async function updateSettings(params: { collectionId: string } & Partial<MediaLibrarySettings>): Promise<MediaLibraryStatus> {
        checkArgs("assets.library.admin.updateSettings({ collectionId, suggestions?, language? })", arguments, false)
        const { collectionId, ...body } = params
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library`
        return put<MediaLibraryStatus>(path, body)
      }

      /**
       * Start a run over the pictures never looked at, newest first, in the background: at most `limit` of
       * them (500 unless you say, at most 5,000). Read how far it is with `getSettings` (`run`). A run that
       * meets the end of the AI allowance stops with `reason: 'allowance'`.
       *
       * @throws `SUGGESTIONS_OFF`, `ALREADY_RUNNING`, `NOTHING_WAITING` (each 409)
       */
      export async function suggest(params: { collectionId: string; limit?: number }): Promise<MediaLibraryStatus> {
        checkArgs("assets.library.admin.suggest({ collectionId, limit? })", arguments, false)
        const { collectionId, limit } = params
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library/suggest`
        return post<MediaLibraryStatus>(path, typeof limit === 'number' ? { limit } : {})
      }

      /** Stop the run under way. Pictures already looked at keep their suggestions. */
      export async function stop(params: { collectionId: string }): Promise<MediaLibraryStatus> {
        checkArgs("assets.library.admin.stop({ collectionId })", arguments, false)
        const { collectionId } = params
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/media-library/suggest/stop`
        return post<MediaLibraryStatus>(path, {})
      }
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
  export namespace shares {
    const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/share`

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
    export async function mine(params: { collectionId: string }): Promise<ListResult<AssetShareSummary>> {
      checkArgs("assets.shares.mine({ collectionId })", arguments, false)
      return request<ListResult<AssetShareSummary>>(pub(params.collectionId))
    }

    /**
     * Open a share by its token (the last part of its link, or `mine()`'s `token`): what it is and its
     * files now. Counted as a view; a signed-in person's view is logged in their history once a day
     * when the business names an interaction type.
     *
     * @throws `NOT_FOUND` (404), `SHARE_ENDED` (410), `SIGN_IN_REQUIRED` (401), `NOT_ALLOWED` (403)
     */
    export async function open(token: string, params: { collectionId: string }): Promise<AssetShareView> {
      checkArgs("assets.shares.open(token, { collectionId })", arguments, true)
      return request<AssetShareView>(`${pub(params.collectionId)}/${encodeURIComponent(token)}?format=json`)
    }

    /**
     * Download one of a share's files: a link to it (`url`, which saves under `name` where it can).
     * Counted, `asset.share_downloaded` fires, and a signed-in person's download is logged in their
     * history. Use this rather than the file's `download` link for a signed-in share, which needs the
     * person's session.
     *
     * @throws as `open`, and `NO_DOWNLOADS` (403), `NOT_IN_SHARE` (404, or 410 when the file is no longer available)
     */
    export async function download(token: string, params: { collectionId: string; assetId: string }): Promise<{ url: string; name: string }> {
      checkArgs("assets.shares.download(token, { collectionId, assetId })", arguments, true)
      const { collectionId, assetId } = params
      return request<{ url: string; name: string }>(`${pub(collectionId)}/${encodeURIComponent(token)}/file/${encodeURIComponent(assetId)}?format=json`)
    }

    /**
     * The business's shares. Listing, reading and revoking work whether or not asset management is on;
     * making and changing a share answer `403` `ASSET_MANAGEMENT_OFF` (or `ASSET_MANAGEMENT_NOT_IN_PLAN`)
     * while it's off.
     */
    export namespace admin {
      const base = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/asset-shares`

      /**
       * Shares, newest first. `state`: `active` (default `all`), `ended` (ended or revoked); `assetId`:
       * only shares that list that file. Pages like every list.
       */
      export async function list(params: AssetShareListOptions): Promise<ListResult<AssetShare>> {
        checkArgs("assets.shares.admin.list({ collectionId, state?, assetId?, limit?, cursor? })", arguments, false)
        const { collectionId, state, assetId, limit, cursor } = params
        return request<ListResult<AssetShare>>(`${base(collectionId)}${listQuery({ limit, cursor, state, assetId })}`)
      }

      /** One share, ended and revoked ones included. */
      export async function get(shareId: string, params: { collectionId: string }): Promise<AssetShare> {
        checkArgs("assets.shares.admin.get(shareId, { collectionId })", arguments, true)
        return request<AssetShare>(`${base(params.collectionId)}/${encodeURIComponent(shareId)}`)
      }

      /**
       * Make a share. Listed files that can't be shared (withdrawn, out of rights, not approved, a
       * customer's file) are all named and nothing is made. Each listed file gets a record of it.
       *
       * @throws `NOT_SHAREABLE` (422, with `files`), `NO_FILES`, `NAME_REQUIRED`, `INVALID_DATE` (no end,
       *   or a link over 90 days), `INVALID_RULE`, `GROUPS_REQUIRED`, `UNKNOWN_GROUP`, `TOO_MANY_FILES`
       */
      export async function create(params: { collectionId: string } & AssetShareInput): Promise<AssetShare> {
        checkArgs("assets.shares.admin.create({ collectionId, name, assetIds?, rule?, access?, userGroups?, expiresAt?, allowDownload?, note? })", arguments, false)
        const { collectionId, ...body } = params
        return post<AssetShare>(base(collectionId), body)
      }

      /** Change a share; only what you give changes. Newly listed files are checked as in `create`. */
      export async function update(shareId: string, params: { collectionId: string } & Partial<AssetShareInput>): Promise<AssetShare> {
        checkArgs("assets.shares.admin.update(shareId, { collectionId, name?, assetIds?, rule?, access?, userGroups?, expiresAt?, allowDownload?, note? })", arguments, true)
        const { collectionId, ...body } = params
        return put<AssetShare>(`${base(collectionId)}/${encodeURIComponent(shareId)}`, body)
      }

      /** End a share now: its link stops working at once. Kept as a record. */
      export async function revoke(shareId: string, params: { collectionId: string }): Promise<AssetShare> {
        checkArgs("assets.shares.admin.revoke(shareId, { collectionId })", arguments, true)
        return post<AssetShare>(`${base(params.collectionId)}/${encodeURIComponent(shareId)}/revoke`, {})
      }
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `assets.adminIf(isAdmin).list(…)`. Always admin is `assets.admin.list(…)`; always public is
   * `assets.list(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof assets
  export function adminIf(isAdmin: boolean): typeof admin | typeof assets
  export function adminIf(isAdmin: boolean): typeof admin | typeof assets {
    return pickAdmin('assets', isAdmin, admin, assets)
  }
}
