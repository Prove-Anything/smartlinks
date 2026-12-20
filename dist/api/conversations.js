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
// src/api/conversations.ts
// The Inbox's conversations: one per person and topic, whatever channels its messages went by (email,
// SMS, WhatsApp, chat). Reading and answering them is the Messages app's work; what an app or an agent
// needs from here is the standard query: how many are open, what is waiting for a reply, who with.
import { checkArgs } from "../args.js";
import { request, post } from "../http.js";
/**
 * The Inbox's conversations, read with the standard query: how many are open, what is waiting for a
 * reply, who with. Reading and answering them is the Messages app's work. See docs/standard-query.md.
 */
export var conversations;
(function (conversations) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The standard query on a collection's conversations (admin only): filter, sort, page, count and
         * total in one call (docs/standard-query.md).
         * POST /admin/collection/:collectionId/conversations/query
         *
         * Fields: id, contactId, companyId, subject, status (open, snoozed, closed, spam), assignedTo, inboxId,
         * aboutAppId, aboutType, aboutId, lastMessageAt, lastDirection (`"in"` when the person wrote last),
         * lastChannel, lastSnippet, messageCount, unreadCount, inboundCount, snoozedUntil, createdBy,
         * createdAt, updatedAt, closedAt, and `data` by path (`"data.address"`: who wrote, while they are
         * not a contact yet). Follows a conversation to its `contact` and its `company`. Filter by
         * `companyId` for everything said with one company, whoever there said it.
         *
         * ```typescript
         * // What is waiting for a reply, longest first
         * await conversations.admin.query({
         *   collectionId,
         *   where: { status: 'open', lastDirection: 'in' },
         *   orderBy: [{ lastMessageAt: 'asc' }],
         *   select: ['subject', 'lastChannel', 'lastMessageAt', 'lastSnippet'],
         *   expand: { contact: ['firstName', 'lastName'] },
         * })
         * // How the inbox stands
         * await conversations.admin.query({
         *   collectionId,
         *   groupBy: ['status'], aggregates: { conversations: { count: true }, unread: { sum: 'unreadCount' } },
         * })
         * ```
         */
        async function query(params) {
            checkArgs("conversations.admin.query({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/conversations/query`;
            return post(path, body);
        }
        admin.query = query;
        /**
         * What a conversations query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/conversations/query
         */
        async function queryFields(params) {
            checkArgs("conversations.admin.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/conversations/query`;
            return request(path);
        }
        admin.queryFields = queryFields;
    })(admin = conversations.admin || (conversations.admin = {}));
})(conversations || (conversations = {}));
