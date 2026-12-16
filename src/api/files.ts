import { checkArgs } from "../args"
import { request, post, del } from "../http"
import type {
  PutFileRequest, FetchFileRequest, FetchedFile, ListFilesQuery,
  ExtractFileRequest, ExtractFileResponse, ReadFileResponse, FileLinkResponse,
} from "../types/files"
import type { AdminAsset } from "../types/asset"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Files: temporary or kept files, web pages and documents fetched by address, and what's extracted from them
 * (text, Markdown, OCR, typed fields). Files are assets, but private until kept and left out of asset lists, so
 * pickers and the media library never fill up with them.
 *
 * - Fetch once, read many times: the same address returns the same file while it's fresh, and an unchanged page
 *   isn't downloaded again.
 * - Extract once: each file is read each way only once; the result is kept beside it.
 * - `keep` makes a file permanent and public (an `assetUrl`), and it then shows in asset lists like any upload;
 *   `keep(id, { collectionId, private: true })` makes it permanent but private (docs/private-assets.md).
 *
 * In a server function the same calls are `ctx.sl.files.*` (needs `sl:files:read` / `sl:files:write`).
 *
 * @example
 * ```typescript
 * const page = await files.admin.fetch({ collectionId: 'coll_123', url: 'https://supplier.example/spec.pdf', ttl: '7d' })
 * const { text } = await files.admin.extract(page.file.id, { collectionId: 'coll_123', variant: 'markdown' })
 * const { data } = await files.admin.extract(page.file.id, {
 *   collectionId: 'coll_123',
 *   variant: 'json',
 *   schema: { type: 'object', properties: { gtin: { type: 'string' }, weightKg: { type: 'number' } } },
 * })
 * ```
 */
export namespace files {
  const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/files`
  const one = (collectionId: string, fileId: string) => `${adm(collectionId)}/${encodeURIComponent(fileId)}`

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Files on this site that aren't ordinary uploads: temporary, fetched, derived or generated (admin).
     * A page at a time: `limit` says how many, `cursor` is the previous page's `nextCursor`.
     *
     * @example
     * ```typescript
     * let page = await files.admin.list({ collectionId: 'coll_123', appId: 'my-app', origin: 'fetched', limit: 50 })
     * while (page.nextCursor) {
     *   page = await files.admin.list({ collectionId: 'coll_123', appId: 'my-app', origin: 'fetched', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function list(params: { collectionId: string } & ListFilesQuery): Promise<ListResult<AdminAsset>> {
      checkArgs("files.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      return request(`${adm(collectionId)}${listQuery(query)}`)
    }

    /** A new file from text, base64 or JSON. Temporary (default 1 day) and private. */
    export async function create(params: { collectionId: string } & PutFileRequest): Promise<{ ok: true; file: AdminAsset }> {
      checkArgs("files.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post(adm(collectionId), body)
    }

    /**
     * A web address's contents as a file, cached by address.
     * @throws `BAD_URL`, `PRIVATE_ADDRESS`, `FETCH_FAILED`, `TOO_LARGE` (over 50 MB)
     */
    export async function fetch(params: { collectionId: string } & FetchFileRequest): Promise<{ ok: true; file: FetchedFile }> {
      checkArgs("files.admin.fetch({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post(`${adm(collectionId)}/fetch`, body)
    }

    /** One file. @throws `NOT_FOUND`, `EXPIRED` */
    export async function get(fileId: string, params: { collectionId: string }): Promise<{ ok: true; file: AdminAsset }> {
      checkArgs("files.admin.get(fileId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request(one(collectionId, fileId))
    }

    /** A file's contents, as text (default) or base64 (up to 25 MB). */
    export async function read(fileId: string, params: { collectionId: string; as?: "text" | "base64" }): Promise<ReadFileResponse> {
      checkArgs("files.admin.read(fileId, { collectionId, as })", arguments, true)
      const { collectionId, as = "text" } = params
      return request(`${one(collectionId, fileId)}/read?as=${as}`)
    }

    /** A signed link to a private file (default 15 minutes), or a kept file's permanent address. */
    export async function link(fileId: string, params: { collectionId: string; minutes?: number }): Promise<FileLinkResponse> {
      checkArgs("files.admin.link(fileId, { collectionId, minutes })", arguments, true)
      const { collectionId, minutes } = params
      return request(`${one(collectionId, fileId)}/link${minutes ? `?minutes=${minutes}` : ""}`)
    }

    /**
     * What's in a file: `text`, `markdown`, `ocr` (images) or `json` (typed fields: give a `schema` and/or a
     * `prompt`). Each file is read each way once; asking again returns the same result (`cached: true`).
     * @throws `BAD_VARIANT`, `SCHEMA_REQUIRED`, `USE_OCR` (text from an image), `NOT_AN_IMAGE`, `NOTHING_FOUND`
     */
    export async function extract(fileId: string, params: { collectionId: string } & ExtractFileRequest): Promise<ExtractFileResponse> {
      checkArgs("files.admin.extract(fileId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      return post(`${one(collectionId, fileId)}/extract`, body)
    }

    /**
     * Keep a file: permanent and public, with an `assetUrl`. It then shows in asset lists like any upload.
     *
     * With `private: true` it's kept for good but stays private (docs/private-assets.md): no address of its own,
     * `access: 'private'`, read only through links that expire (`files.admin.link`, `assets.link`, or a record's
     * `{ $asset }` reference). A private file is never made public by `keep`.
     */
    export async function keep(fileId: string, params: { collectionId: string; private?: boolean }): Promise<{ ok: true; file: AdminAsset }> {
      checkArgs("files.admin.keep(fileId, { collectionId, private })", arguments, true)
      const { collectionId } = params
      return post(`${one(collectionId, fileId)}/keep`, params.private ? { private: true } : {})
    }

    /**
     * Remove a file. A kept file is only marked deleted, like any asset, and can be restored: the answer
     * then says `softDeleted: true`. A file that is not there rejects with a 404.
     */
    export async function remove(fileId: string, params: { collectionId: string }): Promise<Deleted & { softDeleted?: true }> {
      checkArgs("files.admin.remove(fileId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted & { softDeleted?: true }>(one(collectionId, fileId))
    }
  }
}
