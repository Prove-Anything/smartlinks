import type { ListResult, ListOptions, OrderBy, DateRange } from './list.js';
/**
 * Visibility levels for app objects
 */
export type Visibility = 'public' | 'owner' | 'admin';
/**
 * The older list shape (`data` + `pagination`). `app.cases.list`, `app.threads.list` and
 * `app.records.list` no longer return it: from SDK 3 they return {@link ListResult}
 * (`{ items, nextCursor, count }`). Kept for server functions (`ctx.sl` bookings), which still answer this way.
 *
 * ```json
 * {
 *   "data": [ ...items ],
 *   "pagination": {
 *     "total":   142,
 *     "limit":   10,
 *     "offset":  0,
 *     "hasMore": true
 *   }
 * }
 * ```
 */
export interface PaginatedResult<T> {
    data: T[];
    pagination: {
        /** Total number of matching records in the collection */
        total: number;
        /** Maximum number of items returned in this page */
        limit: number;
        /** Number of items skipped before this page */
        offset: number;
        /** `true` when more pages are available (offset + limit < total) */
        hasMore: boolean;
    };
}
/**
 * Request body for aggregate endpoints
 */
export interface AggregateInput {
    filters?: {
        status?: string;
        category?: string;
        record_type?: string;
        product_id?: string;
        created_at?: {
            gte?: string;
            lte?: string;
        };
        closed_at?: '__notnull__' | {
            gte?: string;
            lte?: string;
        };
        expires_at?: {
            lte?: string;
        };
        updated_at?: {
            gte?: string;
            lte?: string;
        };
        /** Records only: exact match on top-level data keys, one value or any of several. */
        data?: Record<string, string | number | boolean | Array<string | number | boolean>>;
        /** Records only: numeric comparisons on top-level data keys (numbers only; others never match). */
        dataRange?: Record<string, {
            gte?: number;
            gt?: number;
            lte?: number;
            lt?: number;
        }>;
    };
    /**
     * Columns per resource; records also take top-level data keys as `'data.<key>'` (e.g. `'data.location'`),
     * up to 5. Each group comes back with its key under the same name.
     */
    groupBy?: string[];
    /**
     * `'count'`; records also take `'sum:<key>'`, `'avg:<key>'`, `'min:<key>'`, `'max:<key>'` over numbers in a
     * top-level data key (non-numbers ignored) → `sum_<key>`, `avg_<key>`… in the result.
     */
    metrics?: string[];
    timeSeriesField?: string;
    timeSeriesInterval?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
}
/**
 * Response from aggregate endpoints
 */
export interface AggregateResult {
    groups?: ({
        count?: number;
    } & Record<string, unknown>)[];
    timeSeries?: ({
        bucket: string;
        count: number;
    } & Record<string, unknown>)[];
    count?: number;
    avg_close_time_seconds?: number;
    p50_close_time_seconds?: number;
    p95_close_time_seconds?: number;
    total_replies?: number;
    avg_replies?: number;
}
/**
 * Common query parameters for list endpoints. Paging is `limit` and `cursor` (from {@link ListOptions}):
 * pass the previous page's `nextCursor` as `cursor` to get the next page. Each list adds its own
 * `orderBy` (the fields it sorts by). A date field takes a range: `createdAt: { gte, lte }`.
 */
export interface AppObjectListOptions extends ListOptions {
    includeDeleted?: boolean;
    status?: string;
    productId?: string;
    /** Created on or after `gte`, on or before `lte`. */
    createdAt?: DateRange;
    /** Last changed on or after `gte`, on or before `lte`. */
    updatedAt?: DateRange;
}
/**
 * What every app object (a case, a thread, a record) carries, as a public read gives it. The fields that say
 * whose it is (`contactId`, `proofId`, the `owner` block) are there for its owner and the business, not
 * for strangers. The business gets more: see {@link AdminAppObject}.
 */
export interface AppObject {
    id: string;
    collectionId: string;
    appId: string;
    visibility: Visibility;
    productId: string | null;
    /** Its owner and the business only. */
    proofId?: string | null;
    /** Its owner and the business only. */
    contactId?: string | null;
    /**
     * The company it is for, when there is one: a company's id. It is the company at the time it was
     * written, and stays so when the person changes jobs. Its owner and the business only.
     */
    companyId?: string | null;
    /**
     * Who made it, signed in: the user id of the person whose sign-in made it. Set only by the server, from
     * the sign-in, never from the request. `null` when it was filed without a sign-in (a contact id the app
     * named, or a guest): unconfirmed. Trust is "is `userId` set?". Its owner and the business only.
     */
    userId?: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    /** Visible to everyone who can see it. */
    data: Record<string, unknown>;
    /** Its owner and the business only. */
    owner?: Record<string, unknown>;
}
/** What the business gets on top, on an `.admin` read of any app object. */
export interface AdminAppObject {
    /** Business only. */
    admin: Record<string, unknown>;
}
/**
 * App Case object
 */
export interface AppCase extends AppObject {
    ref: string | null;
    status: string;
    /** Its owner and the business only. */
    priority?: number | null;
    category: string | null;
    closedAt: string | null;
    /**
     * How many times people and apps have saved it. Send it back as `ifRev` to save only if nobody has saved
     * since you read it (docs/app-objects.md "Safe saving and no duplicates").
     */
    rev: number;
    /** On the answer to a create that named a `once` key already used: this is the case made the first time. */
    existing?: true;
}
/**
 * A case as the business sees it (`app.cases.admin.*`).
 *
 * The times below come from the app's response targets (its `caseTargets` setting, docs/app-objects.md
 * "Response targets"). Each is left out while it is empty, so an app with no targets sees none of them.
 */
export interface AdminAppCase extends AppCase, AdminAppObject {
    assignedTo: string | null;
    /** When the first reply from the team is due. */
    firstResponseDueAt?: string;
    /** When the team first replied. Recorded once. */
    firstResponseAt?: string;
    /** When it should be solved by. Moves on by the time the case waits on the customer. */
    dueAt?: string;
    /** Since when the solved-by clock has been stopped, while the status is a waiting one. */
    pausedAt?: string;
    /** When it was flagged for a late first reply (`case.overdue`, target `firstResponse`). */
    firstResponseOverdueAt?: string;
    /** When it was flagged as past its solved-by time (`case.overdue`, target `resolve`). */
    overdueAt?: string;
}
/**
 * One entry on a case's timeline. Entries are only ever added: nothing changes or removes one.
 * - `change`: written by the platform when status, priority, assignee or category changes, a due time is
 *   set by hand, the first reply is recorded or a target is passed. `data` is `{ field, from, to }`.
 * - `note`: words and files for the team. `data` is `{ text?, files?, … }`.
 * - `update`: something for the customer to see. `data` is `{ text?, files?, … }`.
 */
export interface CaseEntry {
    id: string;
    caseId: string;
    kind: 'change' | 'note' | 'update';
    /** Who may read it: the team only, or the case's customer too. */
    visibility: 'staff' | 'customer';
    /** What kind of person or thing did it. */
    byType: 'staff' | 'customer' | 'app' | 'system' | null;
    createdAt: string;
    data: Record<string, unknown>;
}
/** A timeline entry as the business sees it: with who did it. */
export interface AdminCaseEntry extends CaseEntry {
    appId: string;
    /** The login id of who did it, when a person did. */
    by: string | null;
    /** The key it was added with, when it had one. */
    key?: string;
    /** On the answer to an add whose `key` was already on the case: this is the entry added the first time. */
    existing?: true;
}
/** What to keep when a customer is erased from a case (`app.cases.admin.erase`). */
export interface EraseCaseInput {
    /**
     * The whole of what stays in each zone. A zone left out is emptied. Keep what your reports count (the
     * product, the outcome, the money), nothing that says who the customer was.
     */
    keep?: {
        data?: Record<string, unknown>;
        owner?: Record<string, unknown>;
        admin?: Record<string, unknown>;
    };
    /** Erase only if the case is still at this `rev`; otherwise `CONDITION_FAILED` with the case as it now is. */
    ifRev?: number;
}
/** Options for a case's timeline (`app.cases.entries`, `app.cases.admin.entries`). */
export interface CaseEntryListOptions extends ListOptions {
    /** Only entries of this kind. */
    kind?: 'change' | 'note' | 'update';
}
/** A note for the team or an update for the customer. A `change` cannot be written by hand. */
export interface CaseEntryInput {
    kind: 'note' | 'update';
    text?: string;
    /** Files to show with it, as the app stores them (ids or addresses). */
    files?: unknown[];
    /** Anything else the app keeps on the entry, such as `{ offer: 'repair' }`. */
    data?: Record<string, unknown>;
    /**
     * Your own name for this one entry, such as `mail-<message id>` for an emailed reply (200 characters at
     * most). A second add with the same key on the same case writes nothing and answers the first.
     */
    key?: string;
}
/**
 * Input for creating a new case
 */
export interface CaseInput {
    visibility?: Visibility;
    ref?: string;
    status?: string;
    priority?: number;
    category?: string;
    assignedTo?: string;
    /** Solved-by time set by hand, in place of the app's response targets. Staff only. */
    dueAt?: string;
    /** First-reply time set by hand, in place of the app's response targets. Staff only. */
    firstResponseDueAt?: string;
    productId?: string;
    proofId?: string;
    contactId?: string;
    /**
     * The company it is for: a company's id (docs/companies.md). Staff only. Left out, it is the contact's
     * primary company at this moment.
     */
    companyId?: string;
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    /**
     * Your own key for "open this case once", such as a form's submit id (200 characters at most). A second
     * create with the same key in the same app opens nothing and answers the first case, with
     * `existing: true`. Staff only: a customer's create ignores it.
     */
    once?: string;
}
/**
 * Input for updating a case
 */
export interface CaseUpdateInput {
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    status?: string;
    priority?: number;
    category?: string;
    assignedTo?: string;
    ref?: string;
    /** The company it is for: a company's id, or `null` for none. Staff only. */
    companyId?: string | null;
    /** Solved-by time set by hand; it then stays put when the priority changes. `null` clears it. Staff only. */
    dueAt?: string | null;
    /** First-reply time set by hand. `null` clears it. Staff only. */
    firstResponseDueAt?: string | null;
    /**
     * For an app that replies its own way: `true` (now) or a time. Recorded once; a second one is ignored.
     * A staff reply in a conversation about the case, in a thread under it, or a staff `update` on its
     * timeline records it without this. Staff only.
     */
    firstResponseAt?: string | true;
    /**
     * Save only if the case is still at this `rev` (the one on the case as you read it). If someone saved
     * since, nothing is written and the call fails with `CONDITION_FAILED` (409); the case as it now is comes
     * with the error as `details.current`. Read it, decide again and save again.
     */
    ifRev?: number;
    /**
     * Timeline entries of your own, written with this change or not at all. 20 at most. One whose `key` is
     * already on the case is skipped. Staff only.
     */
    entries?: CaseEntryInput[];
}
/**
 * Input for appending to case history
 */
export interface AppendHistoryInput {
    entry?: Record<string, unknown>;
    historyTarget?: 'owner' | 'admin';
    status?: string;
    priority?: number;
    assignedTo?: string;
}
/**
 * Request for case summary
 */
export interface CaseSummaryInput {
    period?: {
        from: string;
        to: string;
    };
}
/**
 * Response from case summary endpoint
 */
export interface CaseSummaryResult {
    total: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    trend: {
        week: string;
        count: number;
    }[];
    /** How many cases have had a first reply from the team, and how long it took. */
    firstResponse: {
        count: number;
        avgSeconds: number | null;
        p50Seconds: number | null;
    };
    /** Cases that met and missed each response target. */
    targets: CaseTargetFigures;
    /** Open now and past a target. */
    overdue: number;
    byCategory: (CaseGroupFigures & {
        category: string | null;
    })[];
    byAssignee: (CaseGroupFigures & {
        assignedTo: string | null;
    })[];
}
/** Met and missed for each target. `metShare` is 0 to 1, or `null` when no case had the target. */
export interface CaseTargetFigures {
    firstResponse: {
        met: number;
        missed: number;
        metShare: number | null;
    };
    resolve: {
        met: number;
        missed: number;
        metShare: number | null;
    };
}
/** One row of `byCategory` or `byAssignee` in a case summary. */
export interface CaseGroupFigures {
    total: number;
    firstResponse: {
        count: number;
        avgSeconds: number | null;
        p50Seconds: number | null;
    };
    avgCloseSeconds: number | null;
    targets: CaseTargetFigures;
    overdue: number;
}
/**
 * Query parameters for listing cases
 */
export interface CaseListOptions extends AppObjectListOptions {
    category?: string;
    priority?: string;
    ref?: string;
    /** Only cases with this `customId`. Capitals, and spaces around it, do not matter. */
    customId?: string;
    /** Only cases whose `sourceSystem` is this: one value, or `in:a,b,c`. */
    sourceSystem?: string;
    proofId?: string;
    contactId?: string;
    /** Only those for this company (a company's id). Staff only. */
    companyId?: string;
    assignedTo?: string;
    /** Closed on or after `gte`, on or before `lte`. */
    closedAt?: DateRange;
    /** Due to be solved on or after `gte`, on or before `lte`. Staff only. */
    dueAt?: DateRange;
    /** `true`: only cases that are open and past a response target now. Staff only. */
    overdue?: boolean;
    /**
     * Staff only: filter on top-level keys of the case's `data` zone. Each value is an exact match, an
     * `in:a,b,c` list, or an array of values (any match). Values are text; a stored number or true/false
     * matches its text. 10 keys at most. Example: `{ item: 'Kettle' }`.
     */
    dataFilter?: Record<string, string | string[]>;
    /** Staff only: the same filter on the `owner` zone. */
    ownerFilter?: Record<string, string | string[]>;
    /** Staff only: the same filter on the `admin` zone. Example: `{ coverStatus: 'in', teamId: 'in:north,south' }`. */
    adminFilter?: Record<string, string | string[]>;
    /** Staff only: only cases where one of `qFields` contains these words (capitals do not matter). */
    q?: string;
    /**
     * Staff only: where `q` looks, comma-separated, 8 at most: `ref`, `customId`, and top-level keys of a
     * zone (`data.serial`, `owner.name`, `admin.parcel`; a bare name is a key of `data`). Default
     * `'ref,customId'`.
     */
    qFields?: string;
    /** Sort keys, most important first: `[{ priority: 'desc' }, { createdAt: 'asc' }]`. The two due times are staff only. */
    orderBy?: OrderBy<'createdAt' | 'updatedAt' | 'closedAt' | 'priority' | 'status' | 'category' | 'ref' | 'customId' | 'sourceSystem' | 'dueAt' | 'firstResponseDueAt'>;
}
/** Options for the list of every app's cases in a collection (`app.cases.admin.listAll`). */
export interface AllCasesListOptions extends CaseListOptions {
    /** Only the cases this app raised. Left out: every app's. */
    appId?: string;
}
/**
 * Reply entry in a thread
 */
export interface ReplyEntry {
    at: string;
    /** The author's contact id: the business only. */
    authorId?: string;
    /** `'user'` when it was written signed in, `'guest'` when not; the business may write its own. */
    authorType?: string;
    /** The signed-in user who wrote it, or `null` (see {@link AppObject.userId}). Never in a public answer. */
    userId?: string | null;
    [key: string]: unknown;
}
/**
 * App Thread object
 */
export interface AppThread extends AppObject {
    slug: string | null;
    title: string | null;
    status: string;
    /** The author's contact id: the business only. */
    authorId?: string | null;
    /** `'user'` when it was made signed in, `'guest'` when not; the business may write its own. */
    authorType: string;
    parentType: string | null;
    parentId: string | null;
    replyCount: number;
    lastReplyAt: string | null;
    body: Record<string, unknown>;
    replies: ReplyEntry[];
    tags: string[];
}
/** A thread as the business sees it (`app.threads.admin.*`). */
export interface AdminAppThread extends AppThread, AdminAppObject {
}
/**
 * Input for creating a new thread
 */
export interface ThreadInput {
    visibility?: Visibility;
    slug?: string;
    title?: string;
    status?: string;
    authorId?: string;
    authorType?: string;
    productId?: string;
    proofId?: string;
    contactId?: string;
    /**
     * The company it is for: a company's id (docs/companies.md). Staff only. Left out, it is the contact's
     * primary company at this moment.
     */
    companyId?: string;
    parentType?: string;
    parentId?: string;
    body?: Record<string, unknown>;
    tags?: string[];
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    /**
     * Optional atomic first reply. Posting a comment no longer needs a separate
     * create-thread-then-reply round trip (which could orphan an empty thread on
     * partial failure). The reply is stored with a generated `id` and timestamp.
     */
    firstReply?: ReplyInput;
}
/**
 * Input for updating a thread
 */
export interface ThreadUpdateInput {
    body?: Record<string, unknown>;
    tags?: string[];
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    title?: string;
    slug?: string;
    status?: string;
    visibility?: Visibility;
    /** The company it is for: a company's id, or `null` for none. Staff only. */
    companyId?: string | null;
}
/**
 * Input for adding a reply to a thread
 */
export interface ReplyInput {
    authorId?: string;
    authorType?: string;
    [key: string]: unknown;
}
/**
 * Query parameters for listing threads
 */
export interface ThreadListOptions extends AppObjectListOptions {
    /** Only threads of this tier. `'public'` is everyone's public threads (a forum's list): without it a signed-in person gets only their own. It never shows more than the caller may see. */
    visibility?: Visibility;
    slug?: string;
    authorId?: string;
    /** Disambiguates the parent entity kind (e.g. "memory", "case", "proof"). */
    parentType?: string;
    /** Anchor to a single app entity id (text — SmartLinks short ids, not UUIDs). */
    parentId?: string;
    /** Batch-fetch threads for many app entities in one call (e.g. a memory feed). */
    parentIds?: string[];
    /** Anchor threads to a proof. For grant-token callers this is the enforced filter. */
    proofId?: string;
    /** Anchor threads to a product (one tier up from proof). */
    productId?: string;
    tag?: string;
    contactId?: string;
    /** Only those for this company (a company's id). Staff only. */
    companyId?: string;
    /** Sort keys, most important first: `[{ lastReplyAt: 'desc' }]`. */
    orderBy?: OrderBy<'createdAt' | 'updatedAt' | 'lastReplyAt' | 'replyCount' | 'status'>;
}
/**
 * A single clause in a FacetRule. Tests one facet key against one or more values (OR semantics).
 */
export interface FacetRuleClause {
    /**
     * Facet key this clause tests, e.g. "brand", "type", "bread-type".
     * Must reference a defined facet on the collection.
     */
    facetKey: string;
    /**
     * One or more facet value keys that satisfy the clause (OR semantics).
     * At least one value required. Server deduplicates and sorts.
     */
    anyOf: string[];
}
/**
 * Multi-clause boolean facet rule: AND across clauses, OR within each clause's anyOf.
 * Mutually exclusive with `scope` on a record.
 */
export interface FacetRule {
    /**
     * All clauses must be satisfied (AND semantics).
     * Must be non-empty; no duplicate facetKey entries.
     */
    all: FacetRuleClause[];
}
/**
 * Runtime context passed to the match endpoint.
 * Describes the caller or item being evaluated against record scopes.
 */
export interface RecordTarget {
    productId?: string;
    variantId?: string;
    proofId?: string;
    batchId?: string;
    /**
     * Facet assignments for the product (e.g. `{ brand: ['samsung'], type: ['tv'] }`).
     * Used exclusively to match FacetRule records via GIN-indexed containment check.
     * Does NOT filter legacy scope.facets arrays (that system is removed in SDK 1.12).
     * Omit to exclude rule records from results.
     */
    facets?: Record<string, string[]>;
}
/**
 * Request body for the bulk-upsert endpoint.
 */
export interface BulkUpsertItem {
    /** Required — logical identifier used as the upsert key */
    ref: string;
    recordType?: string;
    productId?: string | null;
    variantId?: string | null;
    batchId?: string | null;
    proofId?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    startsAt?: string | null;
    expiresAt?: string | null;
    status?: string | null;
    data?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
    /** Facet rule (rule records only). Mutually exclusive with anchor IDs. */
    facetRule?: FacetRule | null;
}
/**
 * Response from the bulk-upsert endpoint.
 */
export interface BulkUpsertResult {
    saved: number;
    failed: number;
    results: Array<{
        index: number;
        status: 'created';
        id: string;
        ref: string;
        created: true;
    } | {
        index: number;
        status: 'updated';
        id: string;
        ref: string;
        created: false;
    } | {
        index: number;
        status: 'error';
        error: string;
    }>;
}
/**
 * Response from the bulk-delete endpoint.
 */
export interface BulkDeleteResult {
    deleted: number;
}
/**
 * Input for the bulk-delete endpoint.
 * Use **refs mode** to delete explicit records by ref,
 * or **scope mode** to delete all records anchored to a scope.
 */
export type BulkDeleteInput = {
    refs: string[];
    recordType?: string;
    scope?: never;
} | {
    scope: {
        productId?: string;
        variantId?: string;
        batchId?: string;
        proofId?: string;
    };
    recordType?: string;
    refs?: never;
};
/**
 * What kind of record was selected in `match()` or `resolveAll()`: the most specific thing it is anchored
 * to, or `rule` where it has a facet rule.
 *
 * `resolveAll()` orders its answer proof, batch, variant, product, rule, collection, and within one of
 * those by `specificity`, highest first. `match()` orders by `specificity` alone, then newest change first.
 */
export type MatchedAt = 'rule' | 'proof' | 'batch' | 'variant' | 'product' | 'collection';
/**
 * Entry in `match()` results — the record fields plus resolution metadata.
 * Extends AppRecord so all record fields are directly accessible.
 */
export interface MatchEntry extends AppRecord {
    /** Which resolution tier caused this record to be selected. */
    matchedAt: MatchedAt;
    /** The rule that fired. Present only when matchedAt === 'rule'. */
    matchedRule?: FacetRule;
    /** Number of clauses in the rule that fired. Present only when matchedAt === 'rule'. */
    matchedClauseCount?: number;
}
/**
 * Response from the match endpoint: `items` are the matched records, most specific first; `count` is
 * how many matched. When you gave a `limit` and there are more, `nextCursor` carries on from there.
 */
export interface MatchResult extends ListResult<MatchEntry> {
    /** Strategy used for this result */
    strategy: 'all' | 'best';
}
/** One matched record, as the business sees it. */
export interface AdminMatchEntry extends MatchEntry, AdminAppObject {
}
/** `app.records.admin.match`: the matched records as the business sees them. */
export interface AdminMatchResult extends MatchResult {
    items: AdminMatchEntry[];
}
/**
 * Request body for the upsert endpoint.
 */
export interface RecordUpsertInput {
    /**
     * The lookup key: the record of this `recordType` with this `ref` is updated, or one is created.
     * Give it unless `singletonPer` is set. With neither, nothing is looked up and a new record is made
     * every time.
     */
    ref?: string;
    recordType?: string;
    productId?: string | null;
    variantId?: string | null;
    batchId?: string | null;
    proofId?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    startsAt?: string | null;
    expiresAt?: string | null;
    status?: string | null;
    data?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
    /** Facet rule (rule records only). Mutually exclusive with anchor IDs. */
    facetRule?: FacetRule | null;
    /**
     * One record of this `recordType` per collection, product, variant, batch or proof. When set (with the
     * id it needs: `productId` for `'product'`, `productId` + `variantId` for `'variant'`, `productId` +
     * `batchId` for `'batch'`, `proofId` for `'proof'`), the record is found by that instead of by `ref`:
     * the one already there is updated, or one is created.
     */
    singletonPer?: 'collection' | 'product' | 'variant' | 'batch' | 'proof';
}
/**
 * Response from the upsert endpoint — includes AppRecord plus a created flag.
 */
export interface RecordUpsertResult extends AppRecord {
    /** true if the record was newly created, false if updated */
    created: boolean;
}
/**
 * Request body for the match endpoint.
 */
export interface MatchRecordsInput {
    /** Required — describes the runtime context to match against */
    target: RecordTarget;
    /**
     * 'all'  — return all matching records (default)
     * 'best' — return the highest-specificity record per recordType
     */
    strategy?: 'all' | 'best';
    /** Limit to a specific recordType */
    recordType?: string;
    /** Maximum records to return. Default 100, max 1000. */
    limit?: number;
    /** A `nextCursor` from the previous answer: carries on from where that one stopped. */
    cursor?: string;
    /** Include records whose startsAt is in the future. Default false. */
    includeScheduled?: boolean;
    /** Include records whose expiresAt is in the past. Default false. */
    includeExpired?: boolean;
    /** Evaluate scheduling relative to this ISO 8601 timestamp. Defaults to now. */
    at?: string;
}
/**
 * App Record object
 */
export interface AppRecord extends AppObject {
    recordType: string | null;
    ref: string | null;
    scopeType: string | null;
    scopeId: string | null;
    customId: string | null;
    customIdNormalized: string | null;
    sourceSystem: string | null;
    status: string | null;
    /** Flat anchor ID, promoted from scope.variantId in SDK 1.12. null = wildcard (matches any value). */
    variantId: string | null;
    /** Flat anchor ID, promoted from scope.batchId in SDK 1.12. */
    batchId: string | null;
    authorId: string | null;
    /** `'user'` when it was made signed in, `'guest'` when not; the business may write its own. */
    authorType: string;
    parentType: string | null;
    parentId: string | null;
    startsAt: string | null;
    expiresAt: string | null;
    /**
     * Numeric specificity score. Server-computed from anchor IDs and facetRule.
     * Higher = more specific. 0 = universal (no anchors, no rule).
     */
    specificity: number;
    /**
     * Facet rule for rule records (ref starts with "rule:").
     * null on all other record types. Mutually exclusive with anchor IDs.
     */
    facetRule: FacetRule | null;
    /** Singleton cardinality key. Server-assigned; opaque to clients. SDK 1.11. */
    singletonKey: string | null;
    metadata: Record<string, unknown> | null;
}
/** A record as the business sees it (`app.records.admin.*`). */
export interface AdminAppRecord extends AppRecord, AdminAppObject {
}
/**
 * Input for creating a new record
 */
export interface RecordInput {
    recordType?: string;
    visibility?: Visibility;
    ref?: string;
    status?: string;
    productId?: string | null;
    variantId?: string | null;
    batchId?: string | null;
    proofId?: string | null;
    contactId?: string;
    /**
     * The company it is for: a company's id (docs/companies.md). Staff only. Left out, it is the contact's
     * primary company at this moment.
     */
    companyId?: string;
    authorId?: string;
    authorType?: string;
    parentType?: string;
    parentId?: string;
    startsAt?: string | null;
    expiresAt?: string | null;
    scopeType?: string | null;
    scopeId?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    /**
     * Opt-in singleton cardinality. When set, the server upserts rather than
     * inserting a duplicate. Values: 'collection' | 'product' | 'variant' | 'batch' | 'proof'
     */
    singletonPer?: string;
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    /** Facet rule (rule records only). Mutually exclusive with anchor IDs. */
    facetRule?: FacetRule | null;
}
/**
 * Input for updating a record
 */
export interface RecordUpdateInput {
    data?: Record<string, unknown>;
    owner?: Record<string, unknown>;
    admin?: Record<string, unknown>;
    status?: string;
    visibility?: Visibility;
    ref?: string;
    recordType?: string;
    productId?: string | null;
    variantId?: string | null;
    batchId?: string | null;
    proofId?: string | null;
    startsAt?: string | null;
    expiresAt?: string | null;
    scopeType?: string | null;
    scopeId?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    /** The company it is for: a company's id, or `null` for none. Staff only. */
    companyId?: string | null;
    metadata?: Record<string, unknown>;
    /** Set/clear facet rule. Send null to remove. */
    facetRule?: FacetRule | null;
}
/**
 * What the business can list records by (`app.records.admin.list`). The public list takes fewer:
 * {@link PublicRecordListOptions}.
 */
export interface RecordListOptions extends AppObjectListOptions {
    /**
     * Any status, or `in:a,b,c`. Admin only: the public list always returns active records and refuses
     * `status` (400 UNKNOWN_PARAMETER).
     */
    status?: string;
    recordType?: string;
    ref?: string;
    /** Filter records whose ref starts with this value */
    refPrefix?: string;
    /** Only records whose `scopeType` is exactly this. */
    scopeType?: string;
    /** Only records whose `scopeId` is exactly this. */
    scopeId?: string;
    customId?: string;
    sourceSystem?: string;
    proofId?: string;
    /** Filter by variantId (indexed flat column) */
    variantId?: string;
    /** Filter by batchId (indexed flat column) */
    batchId?: string;
    /** Full-text filter (case-insensitive substring) on data.label — or on `qFields` (admin) */
    q?: string;
    /**
     * Admin only: which top-level `data` keys `q` searches (comma-separated, max 5).
     * Default `label`. Example: `'value,label'`.
     */
    qFields?: string;
    /**
     * Admin only: filter on top-level `data` keys. Each value is an exact match, an
     * `in:a,b,c` list, or an array of values (any match). Max 10 keys.
     * Example: `{ versionId: 'v1', zone: 'in:on_pack,unclear' }`.
     */
    dataFilter?: Record<string, string | string[]>;
    authorId?: string;
    parentType?: string;
    parentId?: string;
    /** Starts on or after `gte`, on or before `lte`. */
    startsAt?: DateRange;
    /** Expires on or after `gte`, on or before `lte`. */
    expiresAt?: DateRange;
    /** Sort keys, most important first: `[{ updatedAt: 'desc' }]`. */
    orderBy?: OrderBy<'createdAt' | 'updatedAt' | 'startsAt' | 'expiresAt' | 'status' | 'recordType' | 'ref' | 'customId' | 'sourceSystem' | 'scopeType' | 'scopeId' | 'specificity' | 'label'>;
    /** Include records where startsAt is in the future. Admin only. Default false. */
    includeScheduled?: boolean;
    /** Include records where expiresAt is in the past. Admin only. Default false. */
    includeExpired?: boolean;
    /**
     * Evaluate scheduling relative to this ISO 8601 timestamp.
     * Defaults to now.
     */
    at?: string;
    contactId?: string;
    /** Only those for this company (a company's id). Staff only. */
    companyId?: string;
    /** Include soft-deleted records (non-null deletedAt). Admin only. Default false. */
    includeDeleted?: boolean;
}
/**
 * What the public list of records takes (`app.records.list`). It always returns active records that are
 * live now, and refuses an option it does not read (400 UNKNOWN_PARAMETER): the ones left out here are
 * for `app.records.admin.list`.
 */
export type PublicRecordListOptions = Omit<RecordListOptions, 'status' | 'includeScheduled' | 'includeExpired' | 'includeDeleted' | 'qFields' | 'dataFilter' | 'contactId' | 'companyId'>;
/**
 * Request body for the resolve-all endpoint.
 * Returns every applicable record for a product context across all tiers.
 */
export interface ResolveAllOptions {
    /** Product context to evaluate records against. */
    context: {
        productId?: string;
        variantId?: string;
        batchId?: string;
        proofId?: string;
        /**
         * Facet assignments for the product: what each record's `facetRule` is checked against.
         * e.g. { "brand": "samsung", "type": ["tv", "laptop"] }
         */
        facets?: Record<string, string | string[]>;
    };
    /** Limit to a specific record type. Omit to return all types. */
    recordType?: string;
    /** Only return records belonging to these tiers. */
    tiers?: Array<MatchedAt>;
    /** The most to return. Default 500; at most 1000 in one answer (carry on with `cursor`). */
    limit?: number;
    /** A `nextCursor` from the previous answer: carries on from where that one stopped. */
    cursor?: string;
    /** Point-in-time for scheduling evaluation (ISO 8601). Defaults to now. */
    at?: string;
    /** Include records whose startsAt is in the future. Default false. */
    includeScheduled?: boolean;
    /** Include records whose expiresAt is in the past. Default false. */
    includeExpired?: boolean;
}
/**
 * Response from the resolve-all endpoint: `items` are every applicable record sorted by precedence
 * (most specific first), each at most once; `count` is how many were returned. When you gave a `limit`
 * and there are more, `nextCursor` carries on from there.
 */
export interface ResolveAllResult extends ListResult<ResolveAllEntry> {
    /** The context echoed back from the request (for verification). */
    context: RecordTarget;
    /** true if the result was capped at the safety limit. */
    truncated: boolean;
}
/** `app.records.admin.resolveAll`: every applicable record, as the business sees it. */
export interface AdminResolveAllResult extends ResolveAllResult {
    items: AdminResolveAllEntry[];
}
/** One applicable record, as the business sees it. */
export interface AdminResolveAllEntry extends ResolveAllEntry {
    record: AdminAppRecord;
}
export interface ResolveAllEntry {
    record: AppRecord;
    matchedAt: MatchedAt;
    specificity: number;
    matchedRule?: FacetRule;
    matchedClauseCount?: number;
}
/**
 * Request body for the preview-rule endpoint.
 */
export interface PreviewRuleOptions {
    /** The facet rule to evaluate (same validation as on record create). */
    facetRule: FacetRule;
    /** Filter to a specific record type for context. */
    recordType?: string;
    /** Max matching products to return in sample. Default 50, max 200. */
    limit?: number;
}
/**
 * Response from the preview-rule endpoint.
 */
export interface PreviewRuleResult {
    /** Sample of products whose facet assignments satisfy the rule. */
    matchingProducts: Array<{
        productId: string;
        name?: string;
        facets: Record<string, string[]>;
    }>;
    /** Total products in the collection matching the rule. */
    total: number;
    /** Server-canonicalized rule (sorted keys, deduped values) — for display. */
    rule: FacetRule;
}
/**
 * Response from case related endpoint
 */
export interface RelatedResult {
    threads: AppThread[];
    records: AppRecord[];
}
/** One limit: at most `max` calls in `windowSeconds`. */
export interface RateLimitWindow {
    max: number;
    windowSeconds: number;
}
/**
 * Limits on public calls made without a sign-in. `false` turns a limit off.
 * `perEmail` applies to the contact step only (`contacts.upsert`).
 */
export interface PublicCreateRateLimit {
    /** Per caller's address. An address can be a whole venue's Wi-Fi, so be generous. */
    perAddress?: RateLimitWindow | false;
    /** Per typed email or phone: the contact step only. */
    perEmail?: RateLimitWindow | false;
    /** Every no-sign-in call of this kind for the app, together. */
    perApp?: RateLimitWindow;
}
/**
 * The bot-check answer for a public create made without a sign-in, when the app's `publicCreate` branch
 * (or, for the contact step, the contacts settings) has `botCheck` on. It is sent as a header, never stored.
 */
export interface BotCheckOptions {
    /** The Cloudflare Turnstile widget's answer. */
    botCheckToken?: string;
}
/**
 * Top-level public-create policy stored under the `publicCreate` key of an
 * app config document.  Controls which caller types may create objects on
 * **public** App Objects endpoints.
 *
 * Set via `POST /api/v1/admin/collection/:collectionId/apps/:appId` with the
 * policy as the request body (merged over any existing config).
 *
 * The server reads this document at request time — no cache invalidation or
 * service restart is required after changing it.
 */
export interface PublicCreatePolicy {
    cases?: PublicCreateObjectRule;
    threads?: PublicCreateObjectRule;
    records?: PublicCreateObjectRule;
}
/**
 * Per-object-type rule within a {@link PublicCreatePolicy}.
 * Each caller class (`anonymous`, `authenticated`) has its own independent
 * branch so you can apply different enforcement for each.
 */
export interface PublicCreateObjectRule {
    /** Rules for unauthenticated (anonymous) callers */
    anonymous?: PublicCreateBranch;
    /** Rules for authenticated (signed-in contact) callers */
    authenticated?: PublicCreateBranch;
}
/**
 * Policy branch for a single caller class.
 *
 * ### Visibility enforcement guard-rails
 *
 * The server silently corrects misconfigured visibility values:
 *
 * | Caller type     | `enforce.visibility` supplied | Server overrides to  |
 * |-----------------|-------------------------------|----------------------|
 * | `anonymous`     | `'owner'`                     | `'admin'`            |
 * | `authenticated` | `'public'`                    | `'owner'`            |
 *
 * These guards exist because anonymous callers have no identity to own a
 * record, and `'public'` visibility for authenticated-only objects would be
 * a misconfiguration.
 */
export interface PublicCreateBranch {
    /** Whether creation is permitted for this caller class */
    allow: boolean;
    /**
     * Limits on creating without a sign-in (`anonymous` branch). Off unless set. Over a limit the call fails
     * with 429 `RATE_LIMITED` and a `Retry-After`. Signed-in callers are never limited here.
     */
    rateLimit?: PublicCreateRateLimit;
    /**
     * Ask for a bot check (Cloudflare Turnstile) before creating without a sign-in. The page shows the
     * widget and passes its answer as `botCheckToken` on the create call. Without it: 403
     * `BOT_CHECK_REQUIRED`; a wrong one: 403 `BOT_CHECK_FAILED`; checking unavailable: 503
     * `BOT_CHECK_UNAVAILABLE` (never waved through).
     */
    botCheck?: boolean;
    /**
     * Field values merged **over** the caller's request body before writing.
     * Use this to lock down `visibility` and `status` regardless of what the
     * client sends.
     */
    enforce?: {
        visibility?: 'public' | 'owner' | 'admin';
        status?: string;
    };
    /**
     * Anonymous edit-token configuration.
     * **Records only** — ignored for cases and threads.
     *
     * When `editToken: true`, the server generates a one-time 256-bit hex token
     * on anonymous record creation, stores it in `admin.editToken` (never
     * exposed to public / owner responses), and returns it **once** in the
     * creation response under the `editToken` key.
     *
     * The client can then pass that token as the `X-Edit-Token` header on
     * `PATCH /records/:recordId` to amend the `data` zone without
     * authentication.
     *
     * @see {@link RecordCreateResult} — creation response shape
     * @see {@link records.updateWithToken} — SDK method for the amendment call
     */
    edit?: {
        /** Enable edit-token generation on anonymous record creation */
        editToken: boolean;
        /**
         * Optional expiry window in minutes from `createdAt`.
         * After this many minutes the token is rejected with HTTP 403
         * `EDIT_WINDOW_EXPIRED`.  Omit for no expiry.
         */
        windowMinutes?: number;
    };
}
/**
 * Response from `app.records.create()` when the caller is anonymous and the
 * app's `publicCreate.records.anonymous.edit.editToken` policy is `true`.
 *
 * The `editToken` field is present **only on the creation response** — it is
 * stored in the record's `admin` zone and never returned again.  Store it
 * client-side immediately.
 *
 * Use `app.records.updateWithToken()` to amend the record's `data` zone with
 * this token.
 *
 * @example
 * ```ts
 * const response = await app.records.create({
 *   collectionId,
 *   appId,
 *   recordType: 'payment',
 *   visibility: 'public',
 *   data: { amount: 9900, currency: 'USD' },
 * })
 * // response.editToken is present when the policy has editToken: true
 * const editToken = response.editToken
 * ```
 */
export interface RecordCreateResult extends AppRecord {
    /**
     * Short-lived edit token.  Present only when:
     * 1. The caller is anonymous, AND
     * 2. The app policy has `publicCreate.records.anonymous.edit.editToken: true`
     *
     * This value is returned **once** and cannot be retrieved again.
     */
    editToken?: string;
}
