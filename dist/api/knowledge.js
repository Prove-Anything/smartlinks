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
import { pickAdmin } from "../adminIf.js";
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
export var knowledge;
(function (knowledge) {
    const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/knowledge`;
    const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/knowledge`;
    const enc = encodeURIComponent;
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
    async function search(params) {
        checkArgs("knowledge.search({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/search`, body);
    }
    knowledge.search = search;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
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
        async function listSets(params) {
            checkArgs("knowledge.admin.listSets({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}/sets${listQuery(options)}`);
        }
        admin.listSets = listSets;
        /** Create a set, or update the one with this key (admin). */
        async function upsertSet(params) {
            checkArgs("knowledge.admin.upsertSet({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/sets`, body);
        }
        admin.upsertSet = upsertSet;
        /** One set, by id or key (admin). */
        async function getSet(set, params) {
            checkArgs("knowledge.admin.getSet(set, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/sets/${enc(set)}`);
        }
        admin.getSet = getSet;
        /** Change a knowledge set: only the fields given (admin only). */
        async function updateSet(set, params) {
            checkArgs("knowledge.admin.updateSet(set, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/sets/${enc(set)}`, body);
        }
        admin.updateSet = updateSet;
        /** Delete a set with its sources and passages (admin). */
        async function removeSet(set, params) {
            checkArgs("knowledge.admin.removeSet(set, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/sets/${enc(set)}`);
        }
        admin.removeSet = removeSet;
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
        async function listSources(params) {
            checkArgs("knowledge.admin.listSources({ collectionId, set, … })", arguments, false);
            const { collectionId, set } = params, options = __rest(params, ["collectionId", "set"]);
            return request(`${adm(collectionId)}/sets/${enc(set)}/sources${listQuery(options)}`);
        }
        admin.listSources = listSources;
        /** Add a source; feeds and pages are read in the background (admin). */
        async function addSource(set, params) {
            checkArgs("knowledge.admin.addSource(set, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/sets/${enc(set)}/sources`, body);
        }
        admin.addSource = addSource;
        /** Change a knowledge source: only the fields given (admin only). */
        async function updateSource(sourceId, params) {
            checkArgs("knowledge.admin.updateSource(sourceId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/sources/${enc(sourceId)}`, body);
        }
        admin.updateSource = updateSource;
        /** Delete a knowledge source (admin only). */
        async function removeSource(sourceId, params) {
            checkArgs("knowledge.admin.removeSource(sourceId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/sources/${enc(sourceId)}`);
        }
        admin.removeSource = removeSource;
        /** Read a source again now (`force` re-splits even if it hasn't changed) (admin). */
        async function reindex(sourceId, params) {
            checkArgs("knowledge.admin.reindex(sourceId, { collectionId, … })", arguments, true);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/sources/${enc(sourceId)}/reindex`, opts);
        }
        admin.reindex = reindex;
        /** Push documents into a `documents` source; the same `ref` replaces its earlier version. Up to 500 at a time (admin). */
        async function upsertDocuments(params) {
            checkArgs("knowledge.admin.upsertDocuments({ collectionId, sourceId, documents })", arguments, false);
            const { collectionId, sourceId, documents } = params;
            return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents`, { documents });
        }
        admin.upsertDocuments = upsertDocuments;
        /** Remove pushed documents by `ref` (admin). */
        async function removeDocuments(sourceId, params) {
            checkArgs("knowledge.admin.removeDocuments(sourceId, { collectionId, refs })", arguments, true);
            const { collectionId, refs } = params;
            return post(`${adm(collectionId)}/sources/${enc(sourceId)}/documents/remove`, { refs });
        }
        admin.removeDocuments = removeDocuments;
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
        async function search(params) {
            checkArgs("knowledge.admin.search({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/search`, body);
        }
        admin.search = search;
    })(admin = knowledge.admin || (knowledge.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('knowledge', isAdmin, admin, knowledge);
    }
    knowledge.adminIf = adminIf;
})(knowledge || (knowledge = {}));
