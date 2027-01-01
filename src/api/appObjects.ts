// src/api/appObjects.ts
import { checkArgs } from "../args"
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import type { ListResult, ListOptions } from "../types/list"
import { request, post, patch, del, put } from '../http'
import { listQuery } from '../list'
import type {
  AppCase,
  AdminAppCase,
  AdminAppThread,
  AdminAppRecord,
  AdminMatchResult,
  AdminResolveAllResult,
  CaseInput,
  CaseUpdateInput,
  AppendHistoryInput,
  CaseSummaryInput,
  CaseSummaryResult,
  CaseListOptions,
  AllCasesListOptions,
  CaseEntry,
  AdminCaseEntry,
  CaseEntryInput,
  CaseEntryListOptions,
  EraseCaseInput,
  AppThread,
  ThreadInput,
  ThreadUpdateInput,
  ReplyInput,
  ThreadListOptions,
  AppRecord,
  RecordInput,
  RecordCreateResult,
  RecordUpdateInput,
  RecordUpsertInput,
  RecordUpsertResult,
  MatchRecordsInput,
  MatchResult,
  BulkUpsertItem,
  BulkUpsertResult,
  BulkDeleteResult,
  BulkDeleteInput,
  RecordListOptions,
  PublicRecordListOptions,
  ResolveAllOptions,
  ResolveAllResult,
  PreviewRuleOptions,
  PreviewRuleResult,
  AggregateInput,
  AggregateResult,
  RelatedResult,
  BotCheckOptions,
} from '../types/appObjects'
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

// ==================== APP NAMESPACE ====================

/** The bot-check answer goes in a header, never in what is stored. */
function botCheckHeaders(token?: string): Record<string, string> | undefined {
  return token ? { 'X-Bot-Check': token } : undefined
}

/** An app's own data in a collection: records, cases, threads and option lists. */
export namespace app {

// ==================== OPTIONS (pickers) ====================

/**
 * Pickers: the small, cached list behind "pick a machine" or "pick a hold reason".
 * docs/admin-lists-and-pickers.md
 */
export namespace options {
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
  export async function list(params: { collectionId: string; appId: string; source: string } & (ListOptions & { q?: string; version?: string })
  ): Promise<import('../types/appOptions').AppOptionsList> {
    checkArgs("app.options.list({ collectionId, appId, source, … })", arguments, false)
    const { collectionId, appId, source, ...opts } = params
    return optionsVia('public', collectionId, appId, source, opts)
  }

  function optionsVia(zone: 'public' | 'admin', collectionId: string, appId: string, source: string, opts: ListOptions & { q?: string; version?: string }): Promise<import('../types/appOptions').AppOptionsList> {
    const query = listQuery({ q: opts.q, version: opts.version, limit: opts.limit, cursor: opts.cursor })
    return request(`/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/options/${encodeURIComponent(source)}${query}`)
  }

  /** The business's reads of value lists: every value, retired ones included. */
  export namespace admin {
    /** A value list as the business sees it. Takes what {@link list} takes. */
    export async function list(params: { collectionId: string; appId: string; source: string } & (ListOptions & { q?: string; version?: string })
    ): Promise<import('../types/appOptions').AppOptionsList> {
    checkArgs("app.options.admin.list({ collectionId, appId, source, … })", arguments, false)
    const { collectionId, appId, source, ...opts } = params
      return optionsVia('admin', collectionId, appId, source, opts)
    }

    /**
     * Save a value list's values, in order (admins). Codes never change and are never lost: a value left
     * out stays, switched off, at the end. → the list as saved.
     */
    export async function setList(listId: string, params: { collectionId: string; appId: string; values: import('../types/appOptions').AppOptionValueInput[] }
    ): Promise<import('../types/appOptions').AppOptionsResult> {
      checkArgs("app.options.admin.setList(listId, { collectionId, appId, values })", arguments, true)
      const { collectionId, appId, values } = params
      return put(`/admin/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/options/${encodeURIComponent(`list:${listId}`)}`, { values })
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `app.options.adminIf(isAdmin).get(…)`. Always admin is `app.options.admin.get(…)`; always public is
   * `app.options.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof options
  export function adminIf(isAdmin: boolean): typeof admin | typeof options
  export function adminIf(isAdmin: boolean): typeof admin | typeof options {
    return pickAdmin('app.options', isAdmin, admin, options)
  }
}

// ==================== CASES ====================

/** An app's cases: things to be worked through to a close, such as a repair or a support request. */
export namespace cases {
  /**
   * Build the base path for cases endpoints
   */
  function basePath(collectionId: string, appId: string, admin: boolean = false): string {
    const zone = admin ? 'admin' : 'public'
    return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/cases`
  }

  /**
   * Create a new case
   * POST /cases
   */
  export async function create(params: { collectionId: string; appId: string } & CaseInput & BotCheckOptions): Promise<AppCase> {
    checkArgs("app.cases.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, botCheckToken, ...input } = params
    return _create(false, collectionId, appId, input, botCheckToken)
  }

  async function _create(admin: boolean, collectionId: string, appId: string, input: CaseInput, botCheckToken?: string): Promise<AdminAppCase> {
    const path = basePath(collectionId, appId, admin)
    return post<AdminAppCase>(path, input, botCheckHeaders(botCheckToken))
  }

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
  export async function list(named: { collectionId: string; appId: string } & CaseListOptions): Promise<ListResult<AppCase>> {
    checkArgs("app.cases.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
    return _list(false, collectionId, appId, params)
  }

  async function _list(admin: boolean, collectionId: string, appId: string, params?: CaseListOptions): Promise<ListResult<AdminAppCase>> {
    const path = basePath(collectionId, appId, admin)
    return request<ListResult<AdminAppCase>>(`${path}${appListQuery(params)}`)
  }

  /**
   * Get a single case by ID
   * GET /cases/:caseId
   */
  export async function get(caseId: string, params: { collectionId: string; appId: string }): Promise<AppCase> {
    checkArgs("app.cases.get(caseId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
    return _get(false, collectionId, appId, caseId)
  }

  async function _get(admin: boolean, collectionId: string, appId: string, caseId: string): Promise<AdminAppCase> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}`
    return request<AdminAppCase>(path)
  }

  /**
   * Update a case
   * PATCH /cases/:caseId
   * Admin can update any field, public (owner) can only update data and owner zones
   */
  export async function update(caseId: string, params: { collectionId: string; appId: string } & CaseUpdateInput): Promise<AppCase> {
    checkArgs("app.cases.update(caseId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
    return _update(false, collectionId, appId, caseId, input)
  }

  async function _update(admin: boolean, collectionId: string, appId: string, caseId: string, input: CaseUpdateInput): Promise<AdminAppCase> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}`
    return patch<AdminAppCase>(path, input)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link cases.create} through the admin route. */
    export async function create(params: { collectionId: string; appId: string } & CaseInput): Promise<AdminAppCase> {
    checkArgs("app.cases.admin.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...input } = params
      return _create(true, collectionId, appId, input)
    }

    /** {@link cases.list} through the admin route. */
    export async function list(named: { collectionId: string; appId: string } & CaseListOptions): Promise<ListResult<AdminAppCase>> {
    checkArgs("app.cases.admin.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
      return _list(true, collectionId, appId, params)
    }

    /** {@link cases.get} through the admin route. */
    export async function get(caseId: string, params: { collectionId: string; appId: string }): Promise<AdminAppCase> {
    checkArgs("app.cases.admin.get(caseId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
      return _get(true, collectionId, appId, caseId)
    }

    /** {@link cases.update} through the admin route. */
    export async function update(caseId: string, params: { collectionId: string; appId: string } & CaseUpdateInput): Promise<AdminAppCase> {
    checkArgs("app.cases.admin.update(caseId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
      return _update(true, collectionId, appId, caseId, input)
    }

    /**
     * Every case in the collection, whichever app raised it, for the people who run the collection: what a
     * staff queue reads. Each case names its `appId`. Takes the filters of `app.cases.admin.list`, and
     * `appId` to narrow it to one app.
     * GET /admin/collection/:collectionId/cases
     *
     * @example
     * ```ts
     * // What is overdue across the business, the most urgent first
     * await app.cases.admin.listAll({ collectionId, overdue: true, orderBy: [{ priority: 'asc' }, { dueAt: 'asc' }] })
     * ```
     */
    export async function listAll(named: { collectionId: string } & AllCasesListOptions): Promise<ListResult<AdminAppCase>> {
      checkArgs("app.cases.admin.listAll({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      return request<ListResult<AdminAppCase>>(`/admin/collection/${encodeURIComponent(collectionId)}/cases${appListQuery(params)}`)
    }

    /** {@link cases.entries} through the admin route: every entry, with who did it. */
    export async function entries(caseId: string, params: { collectionId: string; appId: string } & CaseEntryListOptions): Promise<ListResult<AdminCaseEntry>> {
      checkArgs("app.cases.admin.entries(caseId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...options } = params
      return _entries(true, collectionId, appId, caseId, options)
    }

    /**
     * Add a note for the team or an update for the customer to a case's timeline. An `update` from staff
     * is the case's first response when it has had none. A `change` cannot be written by hand
     * (`INVALID_ENTRY`): the platform writes those as the case changes.
     * POST /cases/:caseId/entries
     */
    export async function addEntry(caseId: string, params: { collectionId: string; appId: string } & CaseEntryInput): Promise<AdminCaseEntry> {
      checkArgs("app.cases.admin.addEntry(caseId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/entries`
      return post<AdminCaseEntry>(path, input)
    }

    /**
     * Erase the customer from a case, for good. It clears the links to the person (contact, signed-in user,
     * company, and the exact item unless the case is marked `evidence`), replaces the three zones with
     * `keep`, and empties every note and update on the timeline.
     * The case, its status history and its dates stay, so reports still add up. It cannot be undone, and it
     * is safe to repeat. Files an entry pointed at are yours to remove first. Answers the case as it now is.
     * POST /cases/:caseId/erase
     */
    export async function erase(caseId: string, params: { collectionId: string; appId: string } & EraseCaseInput): Promise<AdminAppCase> {
      checkArgs("app.cases.admin.erase(caseId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/erase`
      return post<AdminAppCase>(path, input)
    }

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
    export async function query(params: { collectionId: string; appId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("app.cases.admin.query({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...body } = params
      return post<QueryResult>(`${basePath(collectionId, appId, true)}/query`, body)
    }

    /**
     * What a cases query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/app/:appId/cases/query
     */
    export async function queryFields(params: { collectionId: string; appId: string }): Promise<QueryDescription> {
      checkArgs("app.cases.admin.queryFields({ collectionId, appId })", arguments, false)
      const { collectionId, appId } = params
      return request<QueryDescription>(`${basePath(collectionId, appId, true)}/query`)
    }

    /**
     * Soft delete a case
     * DELETE /cases/:caseId
     */
    export async function remove(caseId: string, params: { collectionId: string; appId: string }
    ): Promise<Deleted> {
      checkArgs("app.cases.admin.remove(caseId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}`
      return del<Deleted>(path)
    }

    /**
     * Get aggregate statistics for cases
     * POST /cases/aggregate
     */
    export async function aggregate(params: { collectionId: string; appId: string } & AggregateInput
    ): Promise<AggregateResult> {
      checkArgs("app.cases.admin.aggregate({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...request } = params
      const path = `${basePath(collectionId, appId, true)}/aggregate`
      return post<AggregateResult>(path, request)
    }

    /**
     * Get case summary (admin only)
     * POST /cases/summary
     */
    export async function summary(params: { collectionId: string; appId: string } & CaseSummaryInput
    ): Promise<CaseSummaryResult> {
      checkArgs("app.cases.admin.summary({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...request } = params
      const path = `${basePath(collectionId, appId, true)}/summary`
      return post<CaseSummaryResult>(path, request || {})
    }

    /**
     * Append an entry to case history (admin only)
     * POST /cases/:caseId/history
     */
    export async function appendHistory(caseId: string, params: { collectionId: string; appId: string } & AppendHistoryInput
    ): Promise<AppCase> {
      checkArgs("app.cases.admin.appendHistory(caseId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/history`
      return post<AppCase>(path, input)
    }

    /**
     * Get related threads and records for a case (admin only), both whole in one answer.
     * For a page of either: `threads.list` or `records.list` with `parentType: 'case'` and `parentId`.
     * GET /cases/:caseId/related
     */
    export async function related(caseId: string, params: { collectionId: string; appId: string }
    ): Promise<RelatedResult> {
      checkArgs("app.cases.admin.related(caseId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/related`
      return request<RelatedResult>(path)
    }
    }

  /**
   * A case's timeline, oldest first: `{ items, nextCursor }`. The case's own customer gets the entries
   * written for them (`update`), without who wrote each; the team gets every entry through
   * `app.cases.admin.entries`.
   * GET /cases/:caseId/entries
   */
  export async function entries(caseId: string, params: { collectionId: string; appId: string } & CaseEntryListOptions): Promise<ListResult<CaseEntry>> {
    checkArgs("app.cases.entries(caseId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...options } = params
    return _entries(false, collectionId, appId, caseId, options)
  }

  async function _entries(admin: boolean, collectionId: string, appId: string, caseId: string, options?: CaseEntryListOptions): Promise<ListResult<AdminCaseEntry>> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}/entries`
    return request<ListResult<AdminCaseEntry>>(`${path}${listQuery(options)}`)
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `app.cases.adminIf(isAdmin).get(…)`. Always admin is `app.cases.admin.get(…)`; always public is
   * `app.cases.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof cases
  export function adminIf(isAdmin: boolean): typeof admin | typeof cases
  export function adminIf(isAdmin: boolean): typeof admin | typeof cases {
    return pickAdmin('app.cases', isAdmin, admin, cases)
  }
}

// ==================== THREADS ====================

/** An app's threads: conversations made of replies, such as comments or Q&A. */
export namespace threads {
  /**
   * Build the base path for threads endpoints
   */
  function basePath(collectionId: string, appId: string, admin: boolean = false): string {
    const zone = admin ? 'admin' : 'public'
    return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/threads`
  }

  /**
   * Create a new thread
   * POST /threads
   */
  export async function create(params: { collectionId: string; appId: string } & ThreadInput & BotCheckOptions): Promise<AppThread> {
    checkArgs("app.threads.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, botCheckToken, ...input } = params
    return _create(false, collectionId, appId, input, botCheckToken)
  }

  async function _create(admin: boolean, collectionId: string, appId: string, input: ThreadInput, botCheckToken?: string): Promise<AdminAppThread> {
    const path = basePath(collectionId, appId, admin)
    return post<AdminAppThread>(path, input, botCheckHeaders(botCheckToken))
  }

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
  export async function list(named: { collectionId: string; appId: string } & ThreadListOptions): Promise<ListResult<AppThread>> {
    checkArgs("app.threads.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
    return _list(false, collectionId, appId, params)
  }

  async function _list(admin: boolean, collectionId: string, appId: string, params?: ThreadListOptions): Promise<ListResult<AdminAppThread>> {
    const path = basePath(collectionId, appId, admin)
    return request<ListResult<AdminAppThread>>(`${path}${appListQuery(params)}`)
  }

  /**
   * Get a single thread by ID
   * GET /threads/:threadId
   */
  export async function get(threadId: string, params: { collectionId: string; appId: string }): Promise<AppThread> {
    checkArgs("app.threads.get(threadId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
    return _get(false, collectionId, appId, threadId)
  }

  async function _get(admin: boolean, collectionId: string, appId: string, threadId: string): Promise<AdminAppThread> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}`
    return request<AdminAppThread>(path)
  }

  /**
   * Update a thread
   * PATCH /threads/:threadId
   * Admin can update any field, public (owner) can only update body, tags, data, owner
   */
  export async function update(threadId: string, params: { collectionId: string; appId: string } & ThreadUpdateInput): Promise<AppThread> {
    checkArgs("app.threads.update(threadId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
    return _update(false, collectionId, appId, threadId, input)
  }

  async function _update(admin: boolean, collectionId: string, appId: string, threadId: string, input: ThreadUpdateInput): Promise<AdminAppThread> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}`
    return patch<AdminAppThread>(path, input)
  }

  /**
   * Add a reply to a thread
   * POST /threads/:threadId/reply
   * Atomically appends to replies array, increments replyCount, updates lastReplyAt
   */
  export async function reply(threadId: string, params: { collectionId: string; appId: string } & ReplyInput & BotCheckOptions): Promise<AppThread> {
    checkArgs("app.threads.reply(threadId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, botCheckToken, ...input } = params
    return _reply(false, collectionId, appId, threadId, input, botCheckToken)
  }

  async function _reply(admin: boolean, collectionId: string, appId: string, threadId: string, input: ReplyInput, botCheckToken?: string): Promise<AdminAppThread> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}/reply`
    return post<AdminAppThread>(path, input, botCheckHeaders(botCheckToken))
  }

  /**
   * Delete a single reply from a thread by its reply id (moderation).
   * DELETE /threads/:threadId/reply/:replyId
   * Authorised for the reply's author, the proof owner, or a collection admin.
   */
  export async function removeReply(replyId: string, params: { collectionId: string; appId: string; threadId: string }
  ): Promise<AppThread> {
    checkArgs("app.threads.removeReply(replyId, { collectionId, appId, threadId })", arguments, true)
    const { collectionId, appId, threadId } = params
    const path = `${basePath(collectionId, appId, false)}/${encodeURIComponent(threadId)}/reply/${encodeURIComponent(replyId)}`
    return del<AppThread>(path)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link threads.create} through the admin route. */
    export async function create(params: { collectionId: string; appId: string } & ThreadInput): Promise<AdminAppThread> {
    checkArgs("app.threads.admin.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...input } = params
      return _create(true, collectionId, appId, input)
    }

    /** {@link threads.list} through the admin route. */
    export async function list(named: { collectionId: string; appId: string } & ThreadListOptions): Promise<ListResult<AdminAppThread>> {
    checkArgs("app.threads.admin.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
      return _list(true, collectionId, appId, params)
    }

    /** {@link threads.get} through the admin route. */
    export async function get(threadId: string, params: { collectionId: string; appId: string }): Promise<AdminAppThread> {
    checkArgs("app.threads.admin.get(threadId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
      return _get(true, collectionId, appId, threadId)
    }

    /** {@link threads.update} through the admin route. */
    export async function update(threadId: string, params: { collectionId: string; appId: string } & ThreadUpdateInput): Promise<AdminAppThread> {
    checkArgs("app.threads.admin.update(threadId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
      return _update(true, collectionId, appId, threadId, input)
    }

    /** {@link threads.reply} through the admin route. */
    export async function reply(threadId: string, params: { collectionId: string; appId: string } & ReplyInput): Promise<AdminAppThread> {
    checkArgs("app.threads.admin.reply(threadId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
      return _reply(true, collectionId, appId, threadId, input)
    }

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
    export async function query(params: { collectionId: string; appId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("app.threads.admin.query({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...body } = params
      return post<QueryResult>(`${basePath(collectionId, appId, true)}/query`, body)
    }

    /**
     * What a threads query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/app/:appId/threads/query
     */
    export async function queryFields(params: { collectionId: string; appId: string }): Promise<QueryDescription> {
      checkArgs("app.threads.admin.queryFields({ collectionId, appId })", arguments, false)
      const { collectionId, appId } = params
      return request<QueryDescription>(`${basePath(collectionId, appId, true)}/query`)
    }

    /**
     * Soft delete a thread
     * DELETE /threads/:threadId
     */
    export async function remove(threadId: string, params: { collectionId: string; appId: string }
    ): Promise<Deleted> {
      checkArgs("app.threads.admin.remove(threadId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(threadId)}`
      return del<Deleted>(path)
    }

    /**
     * Get aggregate statistics for threads
     * POST /threads/aggregate
     */
    export async function aggregate(params: { collectionId: string; appId: string } & AggregateInput
    ): Promise<AggregateResult> {
      checkArgs("app.threads.admin.aggregate({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...request } = params
      const path = `${basePath(collectionId, appId, true)}/aggregate`
      return post<AggregateResult>(path, request)
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `app.threads.adminIf(isAdmin).get(…)`. Always admin is `app.threads.admin.get(…)`; always public is
   * `app.threads.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof threads
  export function adminIf(isAdmin: boolean): typeof admin | typeof threads
  export function adminIf(isAdmin: boolean): typeof admin | typeof threads {
    return pickAdmin('app.threads', isAdmin, admin, threads)
  }
}

// ==================== RECORDS ====================

/** An app's records: its own data, one document each, optionally tied to a product, proof or other thing. */
export namespace records {
  /**
   * Build the base path for records endpoints
   */
  function basePath(collectionId: string, appId: string, admin: boolean = false): string {
    const zone = admin ? 'admin' : 'public'
    return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/records`
  }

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
  export async function create(params: { collectionId: string; appId: string } & RecordInput & BotCheckOptions): Promise<RecordCreateResult> {
    checkArgs("app.records.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, botCheckToken, ...input } = params
    return _create(false, collectionId, appId, input, botCheckToken)
  }

  async function _create(admin: boolean, collectionId: string, appId: string, input: RecordInput, botCheckToken?: string): Promise<AdminAppRecord> {
    const path = basePath(collectionId, appId, admin)
    return post<AdminAppRecord>(path, input, botCheckHeaders(botCheckToken))
  }

  /**
   * List records with optional query parameters
   * GET /records
   *
   * Returns `{ items, nextCursor, count }`: the records are in `items`, `count` is how many match in
   * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
   * Search with `q`, sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `startsAt`,
   * `expiresAt`) takes a range: `{ gte, lte }`.
   *
   * Only active records that are live now are returned. To list by `status` (`draft`, `archived`), as the
   * business, use `app.records.admin.list`. `status`, `includeScheduled`, `includeExpired`,
   * `includeDeleted`, `qFields`, `dataFilter`, `contactId` and `companyId` are for that call only: the
   * public list refuses an option it does not read (400 UNKNOWN_PARAMETER).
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
  export async function list(named: { collectionId: string; appId: string } & PublicRecordListOptions): Promise<ListResult<AppRecord>> {
    checkArgs("app.records.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
    return _list(false, collectionId, appId, params)
  }

  async function _list(admin: boolean, collectionId: string, appId: string, params?: RecordListOptions): Promise<ListResult<AdminAppRecord>> {
    const path = basePath(collectionId, appId, admin)
    return request<ListResult<AdminAppRecord>>(`${path}${appListQuery(params)}`)
  }

  /**
   * Get a single record by ID
   * GET /records/:recordId
   */
  export async function get(recordId: string, params: { collectionId: string; appId: string }): Promise<AppRecord> {
    checkArgs("app.records.get(recordId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
    return _get(false, collectionId, appId, recordId)
  }

  async function _get(admin: boolean, collectionId: string, appId: string, recordId: string): Promise<AdminAppRecord> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(recordId)}`
    return request<AdminAppRecord>(path)
  }

  /**
   * Change a record: only the top-level fields given. `data` is one field, so giving `data` REPLACES the
   * whole document: to change one key, read the record and send all of `data` back. This is the route a
   * record's owner uses, and they may change only `data` and `owner`; `app.records.admin.update` may
   * change any field. PATCH /records/:recordId
   *
   * **Replaces:** `data` is replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.
   */
  export async function update(recordId: string, params: { collectionId: string; appId: string } & RecordUpdateInput): Promise<AppRecord> {
    checkArgs("app.records.update(recordId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...input } = params
    return _update(false, collectionId, appId, recordId, input)
  }

  async function _update(admin: boolean, collectionId: string, appId: string, recordId: string, input: RecordUpdateInput): Promise<AdminAppRecord> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(recordId)}`
    return patch<AdminAppRecord>(path, input)
  }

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
   * | 401  | `NOT_SIGNED_IN`       | No auth token and no `X-Edit-Token` header        |
   * | 403  | `FORBIDDEN`           | Policy not enabled, or token does not match       |
   * | 403  | `EDIT_WINDOW_EXPIRED` | `windowMinutes` elapsed since record creation     |
   * | 404  | `NOT_FOUND`           | Record does not exist                             |
   */
  export async function updateWithToken(recordId: string, params: { collectionId: string; appId: string; data: Record<string, unknown>; editToken: string }
  ): Promise<AppRecord> {
    checkArgs("app.records.updateWithToken(recordId, { collectionId, appId, data, editToken })", arguments, true)
    const { collectionId, appId, data, editToken } = params
    const path = `${basePath(collectionId, appId, false)}/${encodeURIComponent(recordId)}`
    return patch<AppRecord>(path, { data }, { 'X-Edit-Token': editToken })
  }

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
  export async function match(params: { collectionId: string; appId: string } & MatchRecordsInput): Promise<MatchResult> {
    checkArgs("app.records.match({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...input } = params
    return _match(false, collectionId, appId, input)
  }

  async function _match(admin: boolean, collectionId: string, appId: string, input: MatchRecordsInput): Promise<AdminMatchResult> {
    const path = `${basePath(collectionId, appId, admin)}/match`
    return post<AdminMatchResult>(path, input)
  }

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
  export async function resolveAll(params: { collectionId: string; appId: string } & ResolveAllOptions): Promise<ResolveAllResult> {
    checkArgs("app.records.resolveAll({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...input } = params
    return _resolveAll(false, collectionId, appId, input)
  }

  async function _resolveAll(admin: boolean, collectionId: string, appId: string, input: ResolveAllOptions): Promise<AdminResolveAllResult> {
    const path = `${basePath(collectionId, appId, admin)}/resolve-all`
    return post<AdminResolveAllResult>(path, input)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link records.create} through the admin route. */
    export async function create(params: { collectionId: string; appId: string } & RecordInput): Promise<AdminAppRecord> {
      checkArgs("app.records.admin.create({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      return _create(true, collectionId, appId, input)
    }

    /** {@link records.list} through the admin route. */
    export async function list(named: { collectionId: string; appId: string } & RecordListOptions): Promise<ListResult<AdminAppRecord>> {
      checkArgs("app.records.admin.list({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...params } = named
      return _list(true, collectionId, appId, params)
    }

    /** {@link records.get} through the admin route. */
    export async function get(recordId: string, params: { collectionId: string; appId: string }): Promise<AdminAppRecord> {
      checkArgs("app.records.admin.get(recordId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return _get(true, collectionId, appId, recordId)
    }

    /**
     * `records.update` through the admin route: any field may change. `data`, if given, replaces the whole document.
     *
     * **Replaces:** `data`, `owner` and `admin` are each replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.
     */
    export async function update(recordId: string, params: { collectionId: string; appId: string } & RecordUpdateInput): Promise<AdminAppRecord> {
      checkArgs("app.records.admin.update(recordId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
      return _update(true, collectionId, appId, recordId, input)
    }

    /** {@link records.match} through the admin route. */
    export async function match(params: { collectionId: string; appId: string } & MatchRecordsInput): Promise<AdminMatchResult> {
      checkArgs("app.records.admin.match({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      return _match(true, collectionId, appId, input)
    }

    /** {@link records.resolveAll} through the admin route. */
    export async function resolveAll(params: { collectionId: string; appId: string } & ResolveAllOptions): Promise<AdminResolveAllResult> {
      checkArgs("app.records.admin.resolveAll({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      return _resolveAll(true, collectionId, appId, input)
    }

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
    export async function query(params: { collectionId: string; appId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("app.records.admin.query({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...body } = params
      return post<QueryResult>(`${basePath(collectionId, appId, true)}/query`, body)
    }

    /**
     * What a records query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/app/:appId/records/query
     */
    export async function queryFields(params: { collectionId: string; appId: string }): Promise<QueryDescription> {
      checkArgs("app.records.admin.queryFields({ collectionId, appId })", arguments, false)
      const { collectionId, appId } = params
      return request<QueryDescription>(`${basePath(collectionId, appId, true)}/query`)
    }

    /**
     * Soft delete a record
     * DELETE /records/:recordId
     */
    export async function remove(recordId: string, params: { collectionId: string; appId: string }
    ): Promise<Deleted> {
      checkArgs("app.records.admin.remove(recordId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(recordId)}`
      return del<Deleted>(path)
    }

    /**
     * Get aggregate statistics for records
     * POST /records/aggregate
     */
    export async function aggregate(params: { collectionId: string; appId: string } & AggregateInput
    ): Promise<AggregateResult> {
      checkArgs("app.records.admin.aggregate({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...request } = params
      const path = `${basePath(collectionId, appId, true)}/aggregate`
      return post<AggregateResult>(path, request)
    }

    /**
     * Restore a soft-deleted record.
     * POST /records/:recordId/restore (admin only)
     */
    export async function restore(recordId: string, params: { collectionId: string; appId: string }
    ): Promise<AppRecord> {
      checkArgs("app.records.admin.restore(recordId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(recordId)}/restore`
      return post<AppRecord>(path, {})
    }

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
    export async function upsert(params: { collectionId: string; appId: string } & RecordUpsertInput
    ): Promise<RecordUpsertResult> {
      checkArgs("app.records.admin.upsert({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/upsert`
      return post<RecordUpsertResult>(path, input)
    }

    /**
     * Upsert up to 500 records in a single transaction.
     * Each row is individually error-isolated — a failure on one row does not
     * abort the others.
     * POST /records/bulk-upsert (admin only)
     */
    export async function bulkUpsert(params: { collectionId: string; appId: string; records: BulkUpsertItem[] }
    ): Promise<BulkUpsertResult> {
      checkArgs("app.records.admin.bulkUpsert({ collectionId, appId, records })", arguments, false)
      const { collectionId, appId, records } = params
      const path = `${basePath(collectionId, appId, true)}/bulk-upsert`
      return post<BulkUpsertResult>(path, { records })
    }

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
    export async function bulkDelete(params: { collectionId: string; appId: string } & BulkDeleteInput
    ): Promise<BulkDeleteResult> {
      checkArgs("app.records.admin.bulkDelete({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/bulk-delete`
      return post<BulkDeleteResult>(path, input)
    }

    /**
     * Preview which products in the collection match a given facetRule.
     * Admin only. Use for live "matches N products" feedback while authoring a rule.
     * POST /records/preview-rule
     */
    export async function previewRule(params: { collectionId: string; appId: string } & PreviewRuleOptions
    ): Promise<PreviewRuleResult> {
      checkArgs("app.records.admin.previewRule({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      const path = `${basePath(collectionId, appId, true)}/preview-rule`
      return post<PreviewRuleResult>(path, input)
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `app.records.adminIf(isAdmin).get(…)`. Always admin is `app.records.admin.get(…)`; always public is
   * `app.records.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof records
  export function adminIf(isAdmin: boolean): typeof admin | typeof records
  export function adminIf(isAdmin: boolean): typeof admin | typeof records {
    return pickAdmin('app.records', isAdmin, admin, records)
  }
}

} // end namespace app

// ==================== HELPERS ====================

const ZONE_FILTERS = new Set(['dataFilter', 'ownerFilter', 'adminFilter'])

/**
 * The query string of a cases / threads / records list, in the order the options were given. Paging and
 * the standard words (`q`, `orderBy`, a date range) go through `listQuery`. Two filters keep their own
 * spelling: `parentIds` is sent comma-joined, and `dataFilter` (with a case's `ownerFilter` and
 * `adminFilter`) as `dataFilter[key]=value` (repeated for an array of values).
 */
function appListQuery(params?: Record<string, any>): string {
  if (!params) return ''
  const parts: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    if (ZONE_FILTERS.has(key) && typeof value === 'object' && !Array.isArray(value)) {
      for (const [sub, subValue] of Object.entries(value as Record<string, unknown>)) {
        for (const v of Array.isArray(subValue) ? subValue : [subValue]) {
          if (v === undefined || v === null) continue
          parts.push(`${encodeURIComponent(`${key}[${sub}]`)}=${encodeURIComponent(String(v))}`)
        }
      }
      continue
    }
    const one = listQuery({ [key]: key === 'parentIds' && Array.isArray(value) ? value.join(',') : value })
    if (one) parts.push(one.slice(1))
  }
  return parts.length ? `?${parts.join('&')}` : ''
}
