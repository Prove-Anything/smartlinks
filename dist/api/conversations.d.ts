import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
/**
 * The Inbox's conversations, read with the standard query: how many are open, what is waiting for a
 * reply, who with. Reading and answering them is the Messages app's work. See docs/standard-query.md.
 */
export declare namespace conversations {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a conversations query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/conversations/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
    }
}
