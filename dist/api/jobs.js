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
// src/api/jobs.ts
// Background jobs: start one, follow it, and list a collection's jobs. One namespace (SDK 2 had two,
// `jobs` and `async`).
import { checkArgs } from "../args.js";
import { request, post } from "../http.js";
import { listQuery } from "../list.js";
function enc(v) { return encodeURIComponent(v); }
/** Background jobs: start one, follow it, and list a collection's jobs. */
export var jobs;
(function (jobs) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * List visible jobs for a collection, newest first.
         * GET /admin/collection/:collectionId/jobs
         *
         * @example
         * ```typescript
         * let page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50 })
         * while (page.nextCursor) page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("jobs.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${enc(collectionId)}/jobs${listQuery(query)}`;
            return request(path);
        }
        admin.list = list;
        /**
         * Get a single job
         * GET /admin/collection/:collectionId/jobs/:jobId
         */
        async function get(jobId, params) {
            checkArgs("jobs.admin.get(jobId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${enc(collectionId)}/jobs/${jobId}`;
            return request(path);
        }
        admin.get = get;
        /**
         * Start a background job for a collection.
         * POST /admin/collection/:collectionId/async/jobs (202)
         */
        async function enqueue(named) {
            checkArgs("jobs.admin.enqueue({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${enc(collectionId)}/async/jobs`;
            return post(path, params);
        }
        admin.enqueue = enqueue;
        /**
         * How a job you started is getting on (may answer 404 once it has finished and been cleared away).
         * GET /admin/collection/:collectionId/async/jobs/:jobId
         */
        async function status(jobId, params) {
            checkArgs("jobs.admin.status(jobId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${enc(collectionId)}/async/jobs/${jobId}`;
            return request(path);
        }
        admin.status = status;
    })(admin = jobs.admin || (jobs.admin = {}));
})(jobs || (jobs = {}));
