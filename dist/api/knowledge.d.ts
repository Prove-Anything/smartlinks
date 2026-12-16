import type { KnowledgeSet, SaveKnowledgeSetRequest, UpdateKnowledgeSetRequest, KnowledgeSource, AddKnowledgeSourceRequest, UpdateKnowledgeSourceRequest, KnowledgeDocument, KnowledgeSearchRequest, KnowledgeSearchResponse, KnowledgeSearchResult } from "../types/knowledge.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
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
export declare namespace knowledge {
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
    function search(params: {
        collectionId: string;
    } & KnowledgeSearchRequest): Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function listSets(params: {
            collectionId: string;
        } & ListOptions): Promise<ListResult<KnowledgeSet>>;
        /** Create a set, or update the one with this key (admin). */
        function upsertSet(params: {
            collectionId: string;
        } & SaveKnowledgeSetRequest): Promise<KnowledgeSet>;
        /** One set, by id or key (admin). */
        function getSet(set: string, params: {
            collectionId: string;
        }): Promise<KnowledgeSet>;
        /** Change a knowledge set: only the fields given (admin only). */
        function updateSet(set: string, params: {
            collectionId: string;
        } & UpdateKnowledgeSetRequest): Promise<KnowledgeSet>;
        /** Delete a set with its sources and passages (admin). */
        function removeSet(set: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function listSources(params: {
            collectionId: string;
            set: string;
        } & ListOptions): Promise<ListResult<KnowledgeSource>>;
        /** Add a source; feeds and pages are read in the background (admin). */
        function addSource(set: string, params: {
            collectionId: string;
        } & AddKnowledgeSourceRequest): Promise<KnowledgeSource>;
        /** Change a knowledge source: only the fields given (admin only). */
        function updateSource(sourceId: string, params: {
            collectionId: string;
        } & UpdateKnowledgeSourceRequest): Promise<KnowledgeSource>;
        /** Delete a knowledge source (admin only). */
        function removeSource(sourceId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /** Read a source again now (`force` re-splits even if it hasn't changed) (admin). */
        function reindex(sourceId: string, params: {
            collectionId: string;
        } & {
            force?: boolean;
        }): Promise<{
            queued: boolean;
        }>;
        /** Push documents into a `documents` source; the same `ref` replaces its earlier version. Up to 500 at a time (admin). */
        function upsertDocuments(params: {
            collectionId: string;
            sourceId: string;
            documents: KnowledgeDocument[];
        }): Promise<{
            documents: number;
            passages: number;
        }>;
        /** Remove pushed documents by `ref` (admin). */
        function removeDocuments(sourceId: string, params: {
            collectionId: string;
            refs: string[];
        }): Promise<{
            removed: number;
        }>;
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
        function search(params: {
            collectionId: string;
        } & KnowledgeSearchRequest): Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `knowledge.adminIf(isAdmin).search(…)`. Always admin is `knowledge.admin.search(…)`; always public is
     * `knowledge.search(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof knowledge;
    function adminIf(isAdmin: boolean): typeof admin | typeof knowledge;
}
