var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
import { checkArgs } from "../args.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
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
 * - AI agents get the `knowledge.search` tool.
 *
 * @example
 * ```typescript
 * await knowledge.upsertSet({ collectionId: 'coll_123', key: 'manuals', name: 'Product manuals', visibility: 'public' })
 * const src = await knowledge.addSource('manuals', { collectionId: 'coll_123', kind: 'documents' })
 * await knowledge.upsertDocuments({
 *   collectionId: src.id,
 *   sourceId: {
 *     collectionId: 'coll_123',
 *     documents: [
 *       { ref: 'kettle', title: 'Kettle manual', body: '## Descaling\n\nDescale monthly…', meta: { productId: 'p1' } },
 *     ],
 *   },
 * })
 * const { items } = await knowledge.publicSearch({ collectionId: 'coll_123', q: 'how do I descale', filters: { productId: 'p1' } })
 * ```
 */
export var knowledge;
(function (knowledge) {
    const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/knowledge`;
    const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/knowledge`;
    const enc = encodeURIComponent;
    /**
     * The collection's sets, with their source and passage counts (admin). A page at a time (`limit` and
     * `cursor`; 50 unless you say otherwise).
     *
     * @example
     * ```typescript
     * let page = await knowledge.listSets({ collectionId: 'coll_123' })
     * while (page.nextCursor) page = await knowledge.listSets({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    async function listSets(params) {
        checkArgs("knowledge.listSets({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`${adm(collectionId)}/sets${listQuery(options)}`);
    }
    knowledge.listSets = listSets;
    /** Create a set, or update the one with this key (admin). */
    async function upsertSet(params) {
        checkArgs("knowledge.upsertSet({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`${adm(collectionId)}/sets`, body);
    }
    knowledge.upsertSet = upsertSet;
    /** One set, by id or key (admin). */
    async function getSet(set, params) {
        checkArgs("knowledge.getSet(set, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${adm(collectionId)}/sets/${enc(set)}`);
    }
    knowledge.getSet = getSet;
    async function updateSet(set, params) {
        checkArgs("knowledge.updateSet(set, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return patch(`${adm(collectionId)}/sets/${enc(set)}`, body);
    }
    knowledge.updateSet = updateSet;
    /** Delete a set with its sources and passages (admin). */
    async function removeSet(set, params) {
        checkArgs("knowledge.removeSet(set, { collectionId })", arguments, true);
        const { collectionId } = params;
        return del(`${adm(collectionId)}/sets/${enc(set)}`);
    }
    knowledge.removeSet = removeSet;
    /**
     * A set's sources, with their status (admin). A page at a time (`limit` and `cursor`; 50 unless you
     * say otherwise).
     *
     * @example
     * ```typescript
     * let page = await knowledge.listSources({ collectionId: 'coll_123', set: 'manuals' })
     * while (page.nextCursor) page = await knowledge.listSources({ collectionId: 'coll_123', set: 'manuals', cursor: page.nextCursor })
     * ```
     */
    async function listSources(params) {
        checkArgs("knowledge.listSources({ collectionId, set, … })", arguments, false);
        const { collectionId, set } = params, options = __rest(params, ["collectionId", "set"]);
        return request(`${adm(collectionId)}/sets/${enc(set)}/sources${listQuery(options)}`);
    }
    knowledge.listSources = listSources;
    /** Add a source; feeds and pages are read in the background (admin). */
    async function addSource(set, params) {
        checkArgs("knowledge.addSource(set, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`${adm(collectionId)}/sets/${enc(set)}/sources`, body);
    }
    knowledge.addSource = addSource;
    async function updateSource(sourceId, params) {
        checkArgs("knowledge.updateSource(sourceId, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return patch(`${adm(collectionId)}/sources/${enc(sourceId)}`, body);
    }
    knowledge.updateSource = updateSource;
    async function removeSource(sourceId, params) {
        checkArgs("knowledge.removeSource(sourceId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return del(`${adm(collectionId)}/sources/${enc(sourceId)}`);
    }
    knowledge.removeSource = removeSource;
    /** Read a source again now (`force` re-splits even if it hasn't changed) (admin). */
    async function reindex(sourceId, params) {
        checkArgs("knowledge.reindex(sourceId, { collectionId, … })", arguments, true);
        const { collectionId } = params, opts = __rest(params, ["collectionId"]);
        return post(`${adm(collectionId)}/sources/${enc(sourceId)}/reindex`, opts);
    }
    knowledge.reindex = reindex;
    /** Push documents into a `documents` source; the same `ref` replaces its earlier version. Up to 500 at a time (admin). */
    async function upsertDocuments(params) {
        checkArgs("knowledge.upsertDocuments({ collectionId, sourceId, documents })", arguments, false);
        const { collectionId, sourceId, documents } = params;
        return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents`, { documents });
    }
    knowledge.upsertDocuments = upsertDocuments;
    /** Remove pushed documents by `ref` (admin). */
    async function removeDocuments(sourceId, params) {
        checkArgs("knowledge.removeDocuments(sourceId, { collectionId, refs })", arguments, true);
        const { collectionId, refs } = params;
        return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents/remove`, { refs });
    }
    knowledge.removeDocuments = removeDocuments;
    /**
     * Search every set, staff ones included (admin). `q` is what to look for. The matches come back as
     * `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many matches
     * to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`.
     *
     * @example
     * ```typescript
     * const { items, mode } = await knowledge.search({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 })
     * ```
     */
    async function search(params) {
        checkArgs("knowledge.search({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`${adm(collectionId)}/search`, body);
    }
    knowledge.search = search;
    /**
     * Search from a website, Portal or Hub: public sets, plus customer sets for a signed-in person. The
     * options and the answer are the same as the admin `search`: `q` is what to look for, and the matches come
     * back as `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many
     * matches to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`.
     *
     * @example
     * ```typescript
     * const { items } = await knowledge.publicSearch({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 })
     * for (const r of items) console.log(r.title, r.heading, r.url, r.snippet)
     * ```
     */
    async function publicSearch(params) {
        checkArgs("knowledge.publicSearch({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/search`, body);
    }
    knowledge.publicSearch = publicSearch;
})(knowledge || (knowledge = {}));
