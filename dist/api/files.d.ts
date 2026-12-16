import type { PutFileRequest, FetchFileRequest, FetchedFile, ListFilesQuery, ExtractFileRequest, ExtractFileResponse, ReadFileResponse, FileLinkResponse } from "../types/files.js";
import type { AdminAsset } from "../types/asset.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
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
export declare namespace files {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function list(params: {
            collectionId: string;
        } & ListFilesQuery): Promise<ListResult<AdminAsset>>;
        /** A new file from text, base64 or JSON. Temporary (default 1 day) and private. */
        function create(params: {
            collectionId: string;
        } & PutFileRequest): Promise<{
            ok: true;
            file: AdminAsset;
        }>;
        /**
         * A web address's contents as a file, cached by address.
         * @throws `BAD_URL`, `PRIVATE_ADDRESS`, `FETCH_FAILED`, `TOO_LARGE` (over 50 MB)
         */
        function fetch(params: {
            collectionId: string;
        } & FetchFileRequest): Promise<{
            ok: true;
            file: FetchedFile;
        }>;
        /** One file. @throws `NOT_FOUND`, `EXPIRED` */
        function get(fileId: string, params: {
            collectionId: string;
        }): Promise<{
            ok: true;
            file: AdminAsset;
        }>;
        /** A file's contents, as text (default) or base64 (up to 25 MB). */
        function read(fileId: string, params: {
            collectionId: string;
            as?: "text" | "base64";
        }): Promise<ReadFileResponse>;
        /** A signed link to a private file (default 15 minutes), or a kept file's permanent address. */
        function link(fileId: string, params: {
            collectionId: string;
            minutes?: number;
        }): Promise<FileLinkResponse>;
        /**
         * What's in a file: `text`, `markdown`, `ocr` (images) or `json` (typed fields: give a `schema` and/or a
         * `prompt`). Each file is read each way once; asking again returns the same result (`cached: true`).
         * @throws `BAD_VARIANT`, `SCHEMA_REQUIRED`, `USE_OCR` (text from an image), `NOT_AN_IMAGE`, `NOTHING_FOUND`
         */
        function extract(fileId: string, params: {
            collectionId: string;
        } & ExtractFileRequest): Promise<ExtractFileResponse>;
        /**
         * Keep a file: permanent and public, with an `assetUrl`. It then shows in asset lists like any upload.
         *
         * With `private: true` it's kept for good but stays private (docs/private-assets.md): no address of its own,
         * `access: 'private'`, read only through links that expire (`files.admin.link`, `assets.link`, or a record's
         * `{ $asset }` reference). A private file is never made public by `keep`.
         */
        function keep(fileId: string, params: {
            collectionId: string;
            private?: boolean;
        }): Promise<{
            ok: true;
            file: AdminAsset;
        }>;
        /**
         * Remove a file. A kept file is only marked deleted, like any asset, and can be restored: the answer
         * then says `softDeleted: true`. A file that is not there rejects with a 404.
         */
        function remove(fileId: string, params: {
            collectionId: string;
        }): Promise<Deleted & {
            softDeleted?: true;
        }>;
    }
}
