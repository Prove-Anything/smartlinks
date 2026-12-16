import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, patch, del } from "../http"
import type {
  KnowledgeSet, SaveKnowledgeSetRequest, UpdateKnowledgeSetRequest,
  KnowledgeSource, AddKnowledgeSourceRequest, UpdateKnowledgeSourceRequest,
  KnowledgeDocument, KnowledgeSearchRequest, KnowledgeSearchResponse, KnowledgeSearchResult,
} from "../types/knowledge"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Knowledge search: make a collection's content searchable by meaning and keywords, for people and for AI.
 *
 * A collection has **sets** ("Product manuals", "Help articles"), each `public`, `customer` (signed-in
 * people) or `staff`. A set points at **sources**: a Markdown feed, a web page, or documents your app pushes.
 * The platform splits them into passages along their headings, keeps them in step as the sources change, and
 * searches with meaning and keywords together, so exact terms (model numbers, error codes) are found too.
 *
 * - Admin calls (`listSets`, `upsertSet`, `addSource`, `upsertDocuments`, `search`) need a collection admin.
 * - `publicSearch` works from a website, Portal or Hub: anyone sees public sets, a signed-in person customer
 *   sets too. Staff sets are never searchable there.
 * - AI agents get the `knowledge.admin.search` tool.
 *
 * @example
 * ```typescript
 * await knowledge.admin.upsertSet({ collectionId: 'coll_123', key: 'manuals', name: 'Product manuals', visibility: 'public' })
 * const src = await knowledge.admin.addSource('manuals', { collectionId: 'coll_123', kind: 'documents' })
 * await knowledge.admin.upsertDocuments({
 *   collectionId: src.id,
 *   sourceId: {
 *     collectionId: 'coll_123',
 *     documents: [
 *       { ref: 'kettle', title: 'Kettle manual', body: '## Descaling\n\nDescale monthly…', meta: { productId: 'p1' } },
 *     ],
 *   },
 * })
 * const { items } = await knowledge.search({ collectionId: 'coll_123', q: 'how do I descale', filters: { productId: 'p1' } })
 * ```
 */
export namespace knowledge {
  const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/knowledge`
  const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/knowledge`
  const enc = encodeURIComponent

  /**
   * Search from a website, Portal or Hub: public sets, plus customer sets for a signed-in person. The
   * options and the answer are the same as the admin `search`: `q` is what to look for, and the matches come
   * back as `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many
   * matches to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`.
   *
   * @example
   * ```typescript
   * const { items } = await knowledge.search({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 })
   * for (const r of items) console.log(r.title, r.heading, r.url, r.snippet)
   * ```
   */
  export async function search(params: { collectionId: string } & KnowledgeSearchRequest
  ): Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>> {
    checkArgs("knowledge.search({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    return post(`${pub(collectionId)}/search`, body)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The collection's sets, with their source and passage counts (admin). A page at a time (`limit` and
     * `cursor`; 50 unless you say otherwise).
     *
     * @example
     * ```typescript
     * let page = await knowledge.admin.listSets({ collectionId: 'coll_123' })
     * while (page.nextCursor) page = await knowledge.admin.listSets({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    export async function listSets(params: { collectionId: string } & ListOptions): Promise<ListResult<KnowledgeSet>> {
      checkArgs("knowledge.admin.listSets({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return request(`${adm(collectionId)}/sets${listQuery(options)}`)
    }

    /** Create a set, or update the one with this key (admin). */
    export async function upsertSet(params: { collectionId: string } & SaveKnowledgeSetRequest): Promise<KnowledgeSet> {
      checkArgs("knowledge.admin.upsertSet({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post(`${adm(collectionId)}/sets`, body)
    }

    /** One set, by id or key (admin). */
    export async function getSet(set: string, params: { collectionId: string }): Promise<KnowledgeSet> {
      checkArgs("knowledge.admin.getSet(set, { collectionId })", arguments, true)
      const { collectionId } = params
      return request(`${adm(collectionId)}/sets/${enc(set)}`)
    }

    /** Change a knowledge set: only the fields given (admin only). */
    export async function updateSet(set: string, params: { collectionId: string } & UpdateKnowledgeSetRequest): Promise<KnowledgeSet> {
      checkArgs("knowledge.admin.updateSet(set, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      return patch(`${adm(collectionId)}/sets/${enc(set)}`, body)
    }

    /** Delete a set with its sources and passages (admin). */
    export async function removeSet(set: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("knowledge.admin.removeSet(set, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/sets/${enc(set)}`)
    }

    /**
     * A set's sources, with their status (admin). A page at a time (`limit` and `cursor`; 50 unless you
     * say otherwise).
     *
     * @example
     * ```typescript
     * let page = await knowledge.admin.listSources({ collectionId: 'coll_123', set: 'manuals' })
     * while (page.nextCursor) page = await knowledge.admin.listSources({ collectionId: 'coll_123', set: 'manuals', cursor: page.nextCursor })
     * ```
     */
    export async function listSources(params: { collectionId: string; set: string } & ListOptions): Promise<ListResult<KnowledgeSource>> {
      checkArgs("knowledge.admin.listSources({ collectionId, set, … })", arguments, false)
      const { collectionId, set, ...options } = params
      return request(`${adm(collectionId)}/sets/${enc(set)}/sources${listQuery(options)}`)
    }

    /** Add a source; feeds and pages are read in the background (admin). */
    export async function addSource(set: string, params: { collectionId: string } & AddKnowledgeSourceRequest): Promise<KnowledgeSource> {
      checkArgs("knowledge.admin.addSource(set, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      return post(`${adm(collectionId)}/sets/${enc(set)}/sources`, body)
    }

    /** Change a knowledge source: only the fields given (admin only). */
    export async function updateSource(sourceId: string, params: { collectionId: string } & UpdateKnowledgeSourceRequest): Promise<KnowledgeSource> {
      checkArgs("knowledge.admin.updateSource(sourceId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      return patch(`${adm(collectionId)}/sources/${enc(sourceId)}`, body)
    }

    /** Delete a knowledge source (admin only). */
    export async function removeSource(sourceId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("knowledge.admin.removeSource(sourceId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/sources/${enc(sourceId)}`)
    }

    /** Read a source again now (`force` re-splits even if it hasn't changed) (admin). */
    export async function reindex(sourceId: string, params: { collectionId: string } & { force?: boolean }): Promise<{ queued: boolean }> {
      checkArgs("knowledge.admin.reindex(sourceId, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      return post(`${adm(collectionId)}/sources/${enc(sourceId)}/reindex`, opts)
    }

    /** Push documents into a `documents` source; the same `ref` replaces its earlier version. Up to 500 at a time (admin). */
    export async function upsertDocuments(params: { collectionId: string; sourceId: string; documents: KnowledgeDocument[] }): Promise<{ documents: number; passages: number }> {
      checkArgs("knowledge.admin.upsertDocuments({ collectionId, sourceId, documents })", arguments, false)
      const { collectionId, sourceId, documents } = params
      return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents`, { documents })
    }

    /** Remove pushed documents by `ref` (admin). */
    export async function removeDocuments(sourceId: string, params: { collectionId: string; refs: string[] }): Promise<{ removed: number }> {
      checkArgs("knowledge.admin.removeDocuments(sourceId, { collectionId, refs })", arguments, true)
      const { collectionId, refs } = params
      return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents/remove`, { refs })
    }

    /**
     * Search every set, staff ones included (admin). `q` is what to look for. The matches come back as
     * `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many matches
     * to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`.
     *
     * @example
     * ```typescript
     * const { items, mode } = await knowledge.admin.search({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 })
     * ```
     */
    export async function search(params: { collectionId: string } & KnowledgeSearchRequest
    ): Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>> {
      checkArgs("knowledge.admin.search({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post(`${adm(collectionId)}/search`, body)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `knowledge.adminIf(isAdmin).search(…)`. Always admin is `knowledge.admin.search(…)`; always public is
   * `knowledge.search(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof knowledge
  export function adminIf(isAdmin: boolean): typeof admin | typeof knowledge
  export function adminIf(isAdmin: boolean): typeof admin | typeof knowledge {
    return pickAdmin('knowledge', isAdmin, admin, knowledge)
  }
}
