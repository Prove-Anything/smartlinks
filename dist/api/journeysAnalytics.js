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
// src/api/journeysAnalytics.ts
import { checkArgs } from "../args.js";
import { post } from "../http.js";
/** How a journey is doing: totals, who is at which step, and where people drop out. */
export var journeysAnalytics;
(function (journeysAnalytics) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/stats
         * Computes journey stats over a time window; outcome defaults to 'success'.
         * If `finalStepId` is provided, includes `currentlyActive` and `completed` fields.
         */
        async function stats(journeyId, params) {
            checkArgs("journeysAnalytics.admin.stats(journeyId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/stats`;
            return post(path, body);
        }
        admin.stats = stats;
        /**
         * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/steps/:stepId/recipients
         * Returns recipient IDs for a given journey step, a page at a time (`limit` and `cursor` in the
         * body). The time window is `from` / `to`.
         * For completed/pending, `interactionId` is required; outcome defaults to 'success'.
         *
         * @example
         * ```typescript
         * const query = { status: 'completed' as const, interactionId, idField: 'contactId' as const, limit: 1000 }
         * let page = await journeysAnalytics.admin.recipients({ ...query, collectionId: 'coll_123', journeyId, stepId })
         * page.items // contact ids
         * while (page.nextCursor) {
         *   page = await journeysAnalytics.admin.recipients({ collectionId: 'coll_123', journeyId, stepId, ...query, cursor: page.nextCursor })
         * }
         * ```
         */
        async function recipients(params) {
            checkArgs("journeysAnalytics.admin.recipients({ collectionId, journeyId, stepId, … })", arguments, false);
            const { collectionId, journeyId, stepId } = params, body = __rest(params, ["collectionId", "journeyId", "stepId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/steps/${encodeURIComponent(stepId)}/recipients`;
            return post(path, body);
        }
        admin.recipients = recipients;
        /**
         * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/funnel-report
         * Computes conversion, counts, and avg time across mapped steps in a period.
         */
        async function funnelReport(journeyId, params) {
            checkArgs("journeysAnalytics.admin.funnelReport(journeyId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/funnel-report`;
            return post(path, body);
        }
        admin.funnelReport = funnelReport;
    })(admin = journeysAnalytics.admin || (journeysAnalytics.admin = {}));
})(journeysAnalytics || (journeysAnalytics = {}));
