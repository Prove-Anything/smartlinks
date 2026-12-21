import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { AppCase, AdminAppCase, AdminAppThread, AdminAppRecord, AdminMatchResult, AdminResolveAllResult, CreateCaseInput, UpdateCaseInput, AppendHistoryInput, CaseSummaryRequest, CaseSummaryResponse, CaseListQueryParams, AppThread, CreateThreadInput, UpdateThreadInput, ReplyInput, ThreadListQueryParams, AppRecord, CreateRecordInput, CreateRecordResponse, UpdateRecordInput, UpsertRecordInput, UpsertRecordResponse, MatchRecordsInput, MatchResult, BulkUpsertItem, BulkUpsertResult, BulkDeleteResult, BulkDeleteInput, RecordListQueryParams, ResolveAllParams, ResolveAllResult, PreviewRuleParams, PreviewRuleResult, AggregateRequest, AggregateResponse, RelatedResponse, BotCheckOptions } from '../types/appObjects.js';
import type { Deleted } from "../types/common.js";
/** An app's own data in a collection: records, cases, threads and option lists. */
export declare namespace app {
    /**
     * Pickers: the small, cached list behind "pick a machine" or "pick a hold reason".
     * docs/admin-lists-and-pickers.md
     */
    namespace options {
        /**
         * `source` = `type:<record type or declared type id>` | `list:<list id>`. Admins (`app.options.admin.list`)
         * see every entry; the public API lists public records and lists the app declares public. Hold on
         * to `version` and pass it back to get `{ unchanged: true }` when nothing changed.
         *
         * Returns `{ items, nextCursor, count?, version, mode }`: the entries are in `items`, already sorted,
         * 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the
         * next page; `null` means that was the last one. `q` searches the entries.
         *
         * @example
         * ```typescript
         * const res = await app.options.admin.list({ collectionId, appId, source: 'type:machine', limit: 200 })
         * if (!res.unchanged) { options = res.items; version = res.version }
         *
         * // A type too large to send whole: search it
         * const found = await app.options.list({ collectionId, appId, source: 'type:machine', q: 'mix', limit: 20 })
         * ```
         */
        function list(params: {
            collectionId: string;
            appId: string;
            source: string;
        } & (ListOptions & {
            q?: string;
            version?: string;
        })): Promise<import('../types/appOptions.js').AppOptionsList>;
        /** The business's reads of value lists: every value, retired ones included. */
        namespace admin {
            /** A value list as the business sees it. Takes what {@link list} takes. */
            function list(params: {
                collectionId: string;
                appId: string;
                source: string;
            } & (ListOptions & {
                q?: string;
                version?: string;
            })): Promise<import('../types/appOptions.js').AppOptionsList>;
            /**
             * Save a value list's values, in order (admins). Codes never change and are never lost: a value left
             * out stays, switched off, at the end. → the list as saved.
             */
            function setList(listId: string, params: {
                collectionId: string;
                appId: string;
                values: import('../types/appOptions.js').AppOptionValueInput[];
            }): Promise<import('../types/appOptions.js').AppOptionsResponse>;
        }
        /**
         * The admin functions or the public ones, by the `isAdmin` the host passed in:
         * `app.options.adminIf(isAdmin).get(…)`. Always admin is `app.options.admin.get(…)`; always public is
         * `app.options.get(…)`. Only functions both have can be called through it. It makes no request.
         */
        function adminIf(isAdmin: true): typeof admin;
        function adminIf(isAdmin: false): typeof options;
        function adminIf(isAdmin: boolean): typeof admin | typeof options;
    }
    /** An app's cases: things to be worked through to a close, such as a repair or a support request. */
    namespace cases {
        /**
         * Create a new case
         * POST /cases
         */
        function create(params: {
            collectionId: string;
            appId: string;
        } & CreateCaseInput & BotCheckOptions): Promise<AppCase>;
        /**
         * List cases with optional query parameters
         * GET /cases
         *
         * Returns `{ items, nextCursor, count }`: the cases are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `closedAt`) takes a range: `{ gte, lte }`.
         * `includeDeleted`, `contactId`, `companyId` and `assignedTo` are for admin calls
         * (`app.cases.admin.list`) only: the public list refuses a parameter it does not read.
         *
         * @example
         * ```typescript
         * let page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50, cursor: page.nextCursor })
         * }
         *
         * // This month's cases, most urgent first
         * await app.cases.list({
         *   collectionId,
         *   appId,
         *   createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' },
         *   orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
         * })
         * ```
         */
        function list(named: {
            collectionId: string;
            appId: string;
        } & CaseListQueryParams): Promise<ListResult<AppCase>>;
        /**
         * Get a single case by ID
         * GET /cases/:caseId
         */
        function get(caseId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<AppCase>;
        /**
         * Update a case
         * PATCH /cases/:caseId
         * Admin can update any field, public (owner) can only update data and owner zones
         */
        function update(caseId: string, params: {
            collectionId: string;
            appId: string;
        } & UpdateCaseInput): Promise<AppCase>;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        namespace admin {
            /** {@link cases.create} through the admin route. */
            function create(params: {
                collectionId: string;
                appId: string;
            } & CreateCaseInput): Promise<AdminAppCase>;
            /** {@link cases.list} through the admin route. */
            function list(named: {
                collectionId: string;
                appId: string;
            } & CaseListQueryParams): Promise<ListResult<AdminAppCase>>;
            /** {@link cases.get} through the admin route. */
            function get(caseId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<AdminAppCase>;
            /** {@link cases.update} through the admin route. */
            function update(caseId: string, params: {
                collectionId: string;
                appId: string;
            } & UpdateCaseInput): Promise<AdminAppCase>;
            /**
             * The standard query on an app's cases (admin only): filter, sort, page, count and total in one
             * call, reaching into a case's own fields by path (docs/standard-query.md).
             * POST /admin/collection/:collectionId/app/:appId/cases/query
             *
             * Fields: id, ref, customId, status, priority, category, assignedTo, visibility, productId, proofId,
             * contactId, companyId, createdAt, updatedAt, closedAt, and the documents data, owner and admin,
             * reached by path: `"data.reason"`. Follows a case to its `contact`, its `company` and its `product`.
             *
             * ```typescript
             * // The open cases, by kind
             * await app.cases.admin.query({
             *   collectionId, appId,
             *   where: { status: 'open' },
             *   groupBy: ['category'], aggregates: { cases: { count: true } },
             * })
             * // The longest-open cases nobody has picked up, with who they are for
             * await app.cases.admin.query({
             *   collectionId, appId,
             *   where: { closedAt: { isNull: true }, assignedTo: { isNull: true } },
             *   orderBy: [{ createdAt: 'asc' }], limit: 20,
             *   select: ['ref', 'category', 'createdAt', 'data.reason'],
             *   expand: { contact: ['firstName', 'email'] },
             * })
             * ```
             */
            function query(params: {
                collectionId: string;
                appId: string;
            } & StandardQuery): Promise<QueryResult>;
            /**
             * What a cases query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/cases/query
             */
            function queryFields(params: {
                collectionId: string;
                appId: string;
            }): Promise<QueryDescription>;
            /**
             * Soft delete a case
             * DELETE /cases/:caseId
             */
            function remove(caseId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<Deleted>;
            /**
             * Get aggregate statistics for cases
             * POST /cases/aggregate
             */
            function aggregate(params: {
                collectionId: string;
                appId: string;
            } & AggregateRequest): Promise<AggregateResponse>;
            /**
             * Get case summary (admin only)
             * POST /cases/summary
             */
            function summary(params: {
                collectionId: string;
                appId: string;
            } & CaseSummaryRequest): Promise<CaseSummaryResponse>;
            /**
             * Append an entry to case history (admin only)
             * POST /cases/:caseId/history
             */
            function appendHistory(caseId: string, params: {
                collectionId: string;
                appId: string;
            } & AppendHistoryInput): Promise<AppCase>;
            /**
             * Get related threads and records for a case (admin only), both whole in one answer.
             * For a page of either: `threads.list` or `records.list` with `parentType: 'case'` and `parentId`.
             * GET /cases/:caseId/related
             */
            function related(caseId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<RelatedResponse>;
        }
        /**
         * The admin functions or the public ones, by the `isAdmin` the host passed in:
         * `app.cases.adminIf(isAdmin).get(…)`. Always admin is `app.cases.admin.get(…)`; always public is
         * `app.cases.get(…)`. Only functions both have can be called through it. It makes no request.
         */
        function adminIf(isAdmin: true): typeof admin;
        function adminIf(isAdmin: false): typeof cases;
        function adminIf(isAdmin: boolean): typeof admin | typeof cases;
    }
    /** An app's threads: conversations made of replies, such as comments or Q&A. */
    namespace threads {
        /**
         * Create a new thread
         * POST /threads
         */
        function create(params: {
            collectionId: string;
            appId: string;
        } & CreateThreadInput & BotCheckOptions): Promise<AppThread>;
        /**
         * List threads with optional query parameters
         * GET /threads
         *
         * Returns `{ items, nextCursor, count }`: the threads are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Sort with `orderBy`. A date field (`createdAt`, `updatedAt`) takes a range: `{ gte, lte }`.
         * `includeDeleted`, `contactId` and `companyId` are for admin calls (`app.threads.admin.list`) only:
         * the public list refuses a parameter it does not read.
         *
         * @example
         * ```typescript
         * let page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50, cursor: page.nextCursor })
         * }
         *
         * // The threads with the newest replies, started this month
         * await app.threads.list({
         *   collectionId,
         *   appId,
         *   createdAt: { gte: '2026-11-01T00:00:00Z' },
         *   orderBy: [{ lastReplyAt: 'desc' }],
         * })
         * ```
         */
        function list(named: {
            collectionId: string;
            appId: string;
        } & ThreadListQueryParams): Promise<ListResult<AppThread>>;
        /**
         * Get a single thread by ID
         * GET /threads/:threadId
         */
        function get(threadId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<AppThread>;
        /**
         * Update a thread
         * PATCH /threads/:threadId
         * Admin can update any field, public (owner) can only update body, tags, data, owner
         */
        function update(threadId: string, params: {
            collectionId: string;
            appId: string;
        } & UpdateThreadInput): Promise<AppThread>;
        /**
         * Add a reply to a thread
         * POST /threads/:threadId/reply
         * Atomically appends to replies array, increments replyCount, updates lastReplyAt
         */
        function reply(threadId: string, params: {
            collectionId: string;
            appId: string;
        } & ReplyInput & BotCheckOptions): Promise<AppThread>;
        /**
         * Delete a single reply from a thread by its reply id (moderation).
         * DELETE /threads/:threadId/reply/:replyId
         * Authorised for the reply's author, the proof owner, or a collection admin.
         */
        function removeReply(replyId: string, params: {
            collectionId: string;
            appId: string;
            threadId: string;
        }): Promise<AppThread>;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        namespace admin {
            /** {@link threads.create} through the admin route. */
            function create(params: {
                collectionId: string;
                appId: string;
            } & CreateThreadInput): Promise<AdminAppThread>;
            /** {@link threads.list} through the admin route. */
            function list(named: {
                collectionId: string;
                appId: string;
            } & ThreadListQueryParams): Promise<ListResult<AdminAppThread>>;
            /** {@link threads.get} through the admin route. */
            function get(threadId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<AdminAppThread>;
            /** {@link threads.update} through the admin route. */
            function update(threadId: string, params: {
                collectionId: string;
                appId: string;
            } & UpdateThreadInput): Promise<AdminAppThread>;
            /** {@link threads.reply} through the admin route. */
            function reply(threadId: string, params: {
                collectionId: string;
                appId: string;
            } & ReplyInput): Promise<AdminAppThread>;
            /**
             * The standard query on an app's threads (admin only): filter, sort, page, count and total in one
             * call, reaching into a thread's own fields by path (docs/standard-query.md).
             * POST /admin/collection/:collectionId/app/:appId/threads/query
             *
             * Fields: id, slug, title, status, authorId, authorType, visibility, productId, proofId, contactId,
             * companyId, parentType, parentId, tags, replyCount, lastReplyAt, createdAt, updatedAt, `body` by
             * path, the `replies` (only when selected), and the documents data, owner and admin, reached by path.
             * `tags` is a list: match it with `has`, `hasAny` or `hasAll`. Follows a thread to its `contact`,
             * its `company` and its `product`.
             *
             * ```typescript
             * // Questions nobody has answered yet, oldest first
             * await app.threads.admin.query({
             *   collectionId, appId,
             *   where: { tags: { has: 'question' }, replyCount: 0 },
             *   orderBy: [{ createdAt: 'asc' }], select: ['title', 'createdAt'],
             *   expand: { product: ['name'] },
             * })
             * // Which products are talked about most
             * await app.threads.admin.query({
             *   collectionId, appId,
             *   groupBy: ['productId'], aggregates: { threads: { count: true }, answers: { sum: 'replyCount' } },
             * })
             * ```
             */
            function query(params: {
                collectionId: string;
                appId: string;
            } & StandardQuery): Promise<QueryResult>;
            /**
             * What a threads query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/threads/query
             */
            function queryFields(params: {
                collectionId: string;
                appId: string;
            }): Promise<QueryDescription>;
            /**
             * Soft delete a thread
             * DELETE /threads/:threadId
             */
            function remove(threadId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<Deleted>;
            /**
             * Get aggregate statistics for threads
             * POST /threads/aggregate
             */
            function aggregate(params: {
                collectionId: string;
                appId: string;
            } & AggregateRequest): Promise<AggregateResponse>;
        }
        /**
         * The admin functions or the public ones, by the `isAdmin` the host passed in:
         * `app.threads.adminIf(isAdmin).get(…)`. Always admin is `app.threads.admin.get(…)`; always public is
         * `app.threads.get(…)`. Only functions both have can be called through it. It makes no request.
         */
        function adminIf(isAdmin: true): typeof admin;
        function adminIf(isAdmin: false): typeof threads;
        function adminIf(isAdmin: boolean): typeof admin | typeof threads;
    }
    /** An app's records: its own data, one document each, optionally tied to a product, proof or other thing. */
    namespace records {
        /**
         * Create a new record
         * POST /records
         *
         * When called on the public endpoint (not `app.records.admin.create`) with an anonymous
         * caller, and the app's `publicCreate.records.anonymous.edit.editToken`
         * policy is enabled, the response includes a one-time `editToken` string.
         * Store it immediately — it is never returned again.
         *
         * @see {@link updateWithToken} — use the edit token for a follow-up amendment
         */
        function create(params: {
            collectionId: string;
            appId: string;
        } & CreateRecordInput & BotCheckOptions): Promise<CreateRecordResponse>;
        /**
         * List records with optional query parameters
         * GET /records
         *
         * Returns `{ items, nextCursor, count }`: the records are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Search with `q`, sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `startsAt`,
         * `expiresAt`) takes a range: `{ gte, lte }`.
         *
         * Public/owner callers only receive records with `status: "active"`.
         * Admin callers can query all statuses (for example `draft`/`archived`).
         * `qFields`, `dataFilter`, `contactId`, `companyId` and `includeDeleted` are for admin calls
         * (`app.records.admin.list`) only: the public list refuses a parameter it does not read.
         *
         * @example
         * ```typescript
         * let page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100, cursor: page.nextCursor })
         * }
         *
         * // Tips about watering, changed this month, newest change first
         * await app.records.list({
         *   collectionId,
         *   appId,
         *   recordType: 'tip',
         *   q: 'watering',
         *   updatedAt: { gte: '2026-11-01T00:00:00Z' },
         *   orderBy: [{ updatedAt: 'desc' }],
         * })
         * ```
         */
        function list(named: {
            collectionId: string;
            appId: string;
        } & RecordListQueryParams): Promise<ListResult<AppRecord>>;
        /**
         * Get a single record by ID
         * GET /records/:recordId
         */
        function get(recordId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<AppRecord>;
        /**
         * Change a record: only the top-level fields given. `data` is one field, so giving `data` REPLACES the
         * whole document: to change one key, read the record and send all of `data` back. This is the route a
         * record's owner uses, and they may change only `data` and `owner`; `app.records.admin.update` may
         * change any field. PATCH /records/:recordId
         */
        function update(recordId: string, params: {
            collectionId: string;
            appId: string;
        } & UpdateRecordInput): Promise<AppRecord>;
        /**
         * Amend the `data` zone of a record using an anonymous edit token.
         * PATCH /records/:recordId  (public endpoint, no auth)
         *
         * This is the follow-up call after an anonymous `create()` that returned an
         * `editToken`.  Present the token via `X-Edit-Token` — the server validates
         * it with a constant-time comparison and, if `windowMinutes` is configured
         * in the policy, checks that the token has not expired.
         *
         * **Scope:** only the `data` zone may be modified via this path.
         * `owner`, `admin`, `status`, `visibility`, and indexed fields are
         * immutable to anonymous token holders.
         *
         * @param collectionId - Collection the record belongs to
         * @param appId        - App the record belongs to
         * @param recordId     - ID of the record to amend
         * @param data         - New (full replacement) value for the `data` zone
         * @param editToken    - Token received from the original `create()` response
         *
         * @example
         * ```ts
         * const record = await app.records.create({
         *   collectionId,
         *   appId,
         *   recordType: 'payment',
         *   visibility: 'public',
         *   data: { amount: 9900, currency: 'USD' },
         * })
         * const { editToken } = record  // store this immediately!
         *
         * // Later, once the payment gateway confirms:
         * const updated = await app.records.updateWithToken(
         *   record.id, {
         *   collectionId,
         *   appId,
         *   data: { amount: 9900, currency: 'USD', transactionId: 'txn_abc123' },
         *   editToken,
         * },
         * )
         * ```
         *
         * ### Error codes
         * | HTTP | `errorCode`           | Meaning                                           |
         * |------|-----------------------|---------------------------------------------------|
         * | 401  | `UNAUTHORIZED`        | No auth token and no `X-Edit-Token` header        |
         * | 403  | `FORBIDDEN`           | Policy not enabled, or token does not match       |
         * | 403  | `EDIT_WINDOW_EXPIRED` | `windowMinutes` elapsed since record creation     |
         * | 404  | `NOT_FOUND`           | Record does not exist                             |
         */
        function updateWithToken(recordId: string, params: {
            collectionId: string;
            appId: string;
            data: Record<string, unknown>;
            editToken: string;
        }): Promise<AppRecord>;
        /**
         * Match records against a runtime target scope.
         * Returns `{ items, nextCursor, count, strategy }`: `items` are the records whose scope is satisfied
         * by the target, most specific first, and `count` is how many matched. Without a `limit` it answers
         * up to 100. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as
         * `cursor`.
         * POST /records/match
         *
         * @param admin - false for public endpoint (visibility-filtered, active-only), true for admin
         *
         * @example
         * ```ts
         * const { items } = await app.records.admin.match({
         *   collectionId,
         *   appId,
         *   target: { productId: 'prod_abc', facets: { tier: ['gold'] } },
         *   strategy: 'best',
         *   recordType: 'nutrition',
         * });
         * const best = items[0] // the single highest-specificity nutrition record
         *
         * // 50 at a time
         * const target = { productId: 'prod_abc' }
         * let page = await app.records.match({ collectionId, appId, target, limit: 50 })
         * while (page.nextCursor) {
         *   page = await app.records.match({ collectionId, appId, target, limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        function match(params: {
            collectionId: string;
            appId: string;
        } & MatchRecordsInput): Promise<MatchResult>;
        /**
         * Resolve every applicable record for a product context in one call.
         * Returns `{ items, nextCursor, count, context, truncated }`: `items` are the records across all
         * tiers, deduplicated and in the order proof, batch, variant, product, rule, collection (within one
         * tier, highest `specificity` first), each as `{ record, matchedAt, specificity }`. Without a `limit` it answers
         * up to 500. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as
         * `cursor`.
         * POST /records/resolve-all
         *
         * @param admin - false for public (visibility-filtered, active-only), true for admin (all statuses)
         *
         * @example
         * ```ts
         * const { items } = await app.records.resolveAll({
         *   collectionId,
         *   appId,
         *   context: { productId: 'prod_abc' },
         *   recordType: 'nutrition',
         * })
         * for (const { record, matchedAt } of items) console.log(matchedAt, record.data)
         *
         * // 100 at a time
         * const context = { productId: 'prod_abc' }
         * let page = await app.records.resolveAll({ collectionId, appId, context, limit: 100 })
         * while (page.nextCursor) {
         *   page = await app.records.resolveAll({ collectionId, appId, context, limit: 100, cursor: page.nextCursor })
         * }
         * ```
         */
        function resolveAll(params: {
            collectionId: string;
            appId: string;
        } & ResolveAllParams): Promise<ResolveAllResult>;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        namespace admin {
            /** {@link records.create} through the admin route. */
            function create(params: {
                collectionId: string;
                appId: string;
            } & CreateRecordInput): Promise<AdminAppRecord>;
            /** {@link records.list} through the admin route. */
            function list(named: {
                collectionId: string;
                appId: string;
            } & RecordListQueryParams): Promise<ListResult<AdminAppRecord>>;
            /** {@link records.get} through the admin route. */
            function get(recordId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<AdminAppRecord>;
            /** `records.update` through the admin route: any field may change. `data`, if given, replaces the whole document. */
            function update(recordId: string, params: {
                collectionId: string;
                appId: string;
            } & UpdateRecordInput): Promise<AdminAppRecord>;
            /** {@link records.match} through the admin route. */
            function match(params: {
                collectionId: string;
                appId: string;
            } & MatchRecordsInput): Promise<AdminMatchResult>;
            /** {@link records.resolveAll} through the admin route. */
            function resolveAll(params: {
                collectionId: string;
                appId: string;
            } & ResolveAllParams): Promise<AdminResolveAllResult>;
            /**
             * The standard query on an app's records (admin only): filter, sort, page, count and total in one
             * call, reaching into a record's own fields by path, and following a record to its `product` and
             * its `contact`.
             * POST /admin/collection/:collectionId/app/:appId/records/query
             *
             * Fields: id, recordType, ref, status, visibility, customId, productId, variantId, batchId, proofId,
             * contactId, companyId, authorId, parentType, parentId, createdAt, updatedAt, startsAt, expiresAt,
             * and the documents data, owner and admin, reached by path: `"data.status"`, `"data.line.name"`.
             * Follows a record to its `contact`, its `company` and its `product`. A CRM's deals are records
             * with a `companyId`: `where: { recordType: 'deal', companyId }` (docs/companies.md).
             *
             * ```typescript
             * // How many work orders by status, and how many units on each
             * await app.records.admin.query({
             *   collectionId,
             *   appId,
             *   where: { recordType: 'work_order' },
             *   groupBy: ['data.status'],
             *   aggregates: { orders: { count: true }, units: { sum: 'data.qty' } },
             * })
             * ```
             */
            function query(params: {
                collectionId: string;
                appId: string;
            } & StandardQuery): Promise<QueryResult>;
            /**
             * What a records query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/records/query
             */
            function queryFields(params: {
                collectionId: string;
                appId: string;
            }): Promise<QueryDescription>;
            /**
             * Soft delete a record
             * DELETE /records/:recordId
             */
            function remove(recordId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<Deleted>;
            /**
             * Get aggregate statistics for records
             * POST /records/aggregate
             */
            function aggregate(params: {
                collectionId: string;
                appId: string;
            } & AggregateRequest): Promise<AggregateResponse>;
            /**
             * Restore a soft-deleted record.
             * POST /records/:recordId/restore (admin only)
             */
            function restore(recordId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<AppRecord>;
            /**
             * Upsert a record: updates the one already there, otherwise creates it. The one already there is
             * found by `ref` (within its `recordType`), or, when `singletonPer` is given, by that: the one record
             * of this `recordType` for the collection, product, variant, batch or proof named. The answer's
             * `created` says which happened. Scope, specificity, and ref are canonicalized on write.
             * POST /records/upsert (admin only)
             *
             * @example
             * ```ts
             * // One settings record per product, whatever its ref
             * await app.records.admin.upsert({
             *   collectionId, appId, recordType: 'care', singletonPer: 'product', productId, data: { wash: '30' },
             * })
             * ```
             */
            function upsert(params: {
                collectionId: string;
                appId: string;
            } & UpsertRecordInput): Promise<UpsertRecordResponse>;
            /**
             * Upsert up to 500 records in a single transaction.
             * Each row is individually error-isolated — a failure on one row does not
             * abort the others.
             * POST /records/bulk-upsert (admin only)
             */
            function bulkUpsert(params: {
                collectionId: string;
                appId: string;
                records: BulkUpsertItem[];
            }): Promise<BulkUpsertResult>;
            /**
             * Soft-delete records in bulk.
             * Supports two modes:
             * - **refs mode**: explicit list of refs (max 1000)
             * - **scope mode**: delete by scope anchor (productId / variantId / etc.)
             *
             * POST /records/bulk-delete (admin only)
             *
             * @example
             * ```ts
             * // Refs mode
             * await app.records.admin.bulkDelete({
             *   collectionId,
             *   appId,
             *   refs: ['product:prod_abc', 'product:prod_xyz'],
             *   recordType: 'nutrition',
             * });
             *
             * // Scope mode
             * await app.records.admin.bulkDelete({
             *   collectionId,
             *   appId,
             *   scope: { productId: 'prod_abc' },
             * });
             * ```
             */
            function bulkDelete(params: {
                collectionId: string;
                appId: string;
            } & BulkDeleteInput): Promise<BulkDeleteResult>;
            /**
             * Preview which products in the collection match a given facetRule.
             * Admin only. Use for live "matches N products" feedback while authoring a rule.
             * POST /records/preview-rule
             */
            function previewRule(params: {
                collectionId: string;
                appId: string;
            } & PreviewRuleParams): Promise<PreviewRuleResult>;
        }
        /**
         * The admin functions or the public ones, by the `isAdmin` the host passed in:
         * `app.records.adminIf(isAdmin).get(…)`. Always admin is `app.records.admin.get(…)`; always public is
         * `app.records.get(…)`. Only functions both have can be called through it. It makes no request.
         */
        function adminIf(isAdmin: true): typeof admin;
        function adminIf(isAdmin: false): typeof records;
        function adminIf(isAdmin: boolean): typeof admin | typeof records;
    }
}
