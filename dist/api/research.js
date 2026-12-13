// src/api/research.ts
//
// Web research — the direct (deterministic, non-agent) fetch+extract capability.
// Apps that just want a page's content/structured data call this rather than the AI
// agent loop (e.g. the Recipes app fetching a recipe's schema.org JSON-LD from a URL).
//
// Endpoints: /admin/collection/:collectionId/research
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
import { post } from "../http.js";
export var research;
(function (research) {
    /**
     * Fetch + extract a web page: clean markdown, page metadata, and any schema.org
     * JSON-LD (filtered by `type` when given). Firecrawl-primary, cached per collection.
     * POST /admin/collection/:collectionId/research/fetch
     */
    async function fetch(params) {
        checkArgs("research.fetch({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/research/fetch`;
        return post(path, body);
    }
    research.fetch = fetch;
})(research || (research = {}));
