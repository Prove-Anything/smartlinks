/**
 * A value a field can be compared with. Dates are ISO 8601 strings, or a time from now that the server
 * works out when the query runs: `"now"`, `"-12 months"`, `"-30 days"`, `"+7 days"` (minute, hour, day,
 * week, month, year).
 */
export type QueryValue = string | number | boolean;
/** How one field is tested. Several tests on one field must all hold. */
export interface QueryFieldTest {
    eq?: QueryValue;
    ne?: QueryValue;
    gt?: QueryValue;
    gte?: QueryValue;
    lt?: QueryValue;
    lte?: QueryValue;
    /** One of these values (1 to 100). */
    in?: QueryValue[];
    /** None of these values (1 to 100). */
    nin?: QueryValue[];
    /** Text containing this, in any case. */
    contains?: string;
    /** Text starting with this, in any case. */
    startsWith?: string;
    /** true: the field is empty. false: it has a value. */
    isNull?: boolean;
    /** A list field (e.g. a contact's tags) holds this value. */
    has?: string;
    /** A list field holds at least one of these. */
    hasAny?: string[];
    /** A list field holds all of these. */
    hasAll?: string[];
}
/**
 * A keyed field (e.g. a product's `facets`) is filtered key by key: `{ brand: "Breville" }` or
 * `{ category: { in: ["Toasters", "Kettles"] } }`. Every key must match.
 */
export type QueryKeyedTest = Record<string, QueryValue | {
    eq?: QueryValue;
    in?: QueryValue[];
}>;
/**
 * What to match. Each entry is `field: value` (equal to) or `field: { op: value }`; all entries must
 * hold. `and`, `or` and `not` combine further conditions (nested up to 4 levels).
 *
 * A document field (an app record's `data`) is reached by path, as a field name: `"data.status"`.
 */
export interface QueryWhere {
    and?: QueryWhere[];
    or?: QueryWhere[];
    not?: QueryWhere;
    [field: string]: QueryValue | QueryFieldTest | QueryKeyedTest | QueryWhere | QueryWhere[] | undefined;
}
/** What a total works out. `count` counts rows; the others take a field (or a path into a document). */
export type QueryAggregateKind = {
    count: true;
} | {
    countDistinct: string;
} | {
    sum: string;
} | {
    avg: string;
} | {
    min: string;
} | {
    max: string;
};
/**
 * One total. It may carry its own `where`, which narrows that total only, so several differently
 * filtered numbers come from one call:
 * `{ all: { count: true }, new: { count: true, where: { createdAt: { gte: "-30 days" } } } }`.
 */
export type QueryAggregate = QueryAggregateKind & {
    where?: QueryWhere;
};
/**
 * A date grouped by a period. The group comes back as text: `"2026-12-27"` (day), `"2026-12-21"` (week,
 * by its Monday), `"2026-12"` (month), `"2026"` (year), in the query's `timeZone`. Any date field that
 * can be filtered can be grouped this way.
 *
 * A date an app keeps INSIDE a document as ISO text (`"data.openedAt"`) is grouped the same way by
 * `day`, `month` or `year` (not `week`), as it is written: no time zone is applied, and a value that is
 * not a date falls in the empty group.
 */
export interface QueryPeriodGroup {
    field: string;
    by: 'day' | 'week' | 'month' | 'year';
}
/** The standard query body. Everything is optional: an empty query returns the first page. */
export interface StandardQuery {
    where?: QueryWhere;
    /** e.g. `[{ createdAt: "desc" }]`. Only fields that can be sorted on (never an empty-able one). */
    orderBy?: Array<Record<string, 'asc' | 'desc'>>;
    /** Rows per page (1 to 200, default 50), or groups (1 to 500) with groupBy / aggregates. */
    limit?: number;
    /** `nextCursor` from the previous page, with the same `where` and `orderBy`. */
    cursor?: string | null;
    /** Which fields to return. A path into a document can be selected: `"data.status"`. */
    select?: string[];
    /** Also return how many rows match `where` in all (not just this page). */
    count?: boolean;
    /**
     * Group rows by up to 3 fields (or document paths). A date is grouped by a period:
     * `{ field: "createdAt", by: "month" }`. A list field whose `can` includes `group` (a contact's
     * `tags`) counts a row under each value it holds. Returns groups, not rows.
     */
    groupBy?: Array<string | QueryPeriodGroup>;
    /** Named totals, e.g. `{ owners: { countDistinct: "userId" } }`. Returns groups, not rows. */
    aggregates?: Record<string, QueryAggregate>;
    /**
     * Follow a link and return the linked thing inside each row: `["product", "owner"]`, or with the
     * fields wanted `{ owner: ["firstName", "email"] }`. Null where there is nothing linked.
     *
     * With `groupBy`, it names what each group is grouped by: `groupBy: ["productId"]`,
     * `expand: { product: ["name"] }` puts the product inside each group, so a total shows a name, not an
     * id. Only a link that starts at a field in `groupBy`.
     */
    expand?: string[] | Record<string, string[] | true>;
    /**
     * Free text, on the resources whose description has `search` (contacts, companies). Every word must
     * be found. It narrows the rows, the count and the totals, and combines with `where`. An empty string
     * is no search.
     */
    q?: string;
    /** The zone dates are grouped in, e.g. `"Europe/London"`. UTC when left out. */
    timeZone?: string;
}
/** A page of rows. */
export interface QueryRows<T = Record<string, unknown>> {
    items: T[];
    /** Pass as `cursor` for the next page; null on the last page. */
    nextCursor: string | null;
    /** Present when the query asked for `count: true`. */
    count?: number;
}
/** The answer to a query with `groupBy` and/or `aggregates`. */
export interface QueryGroups<G = Record<string, unknown>> {
    groups: G[];
    /** True when there were more groups than `limit`. */
    more: boolean;
}
export type QueryResult<T = Record<string, unknown>, G = Record<string, unknown>> = QueryRows<T> | QueryGroups<G>;
/** One field an installed app declares (its manifest's `data.types`), keyed by the path a query uses: `"data.outcome"`. */
export interface QueryDeclaredField {
    /** The declared kind: `string`, `number`, `date`, `enum`, `ref`… */
    type: string;
    /** Its name on screen. */
    label?: string;
    /** An `enum`'s choices. */
    options?: Array<string | number>;
    /** The value list the choices come from. */
    list?: string;
    /** What a `ref` points at. */
    to?: string;
    /** How to show a number. Money is in minor units. */
    unit?: 'money' | 'minutes' | 'hours' | 'days' | 'percent';
    /** For money: the path of its currency (`"data.currency"`). */
    currencyField?: string;
    /** Personal data: keep it out of emailed files. */
    personal?: boolean;
    /** `filter`, `group`, `group by day, month or year`, `aggregate`, `select`. */
    can: string[];
}
/** One kind of thing an installed app declares, with its fields by path. */
export interface QueryDeclaredType {
    /** Its id, e.g. `"warranty.claim"`. */
    type: string;
    /** For records: the `recordType` to filter on. */
    recordType?: string;
    label: string;
    about?: string;
    fields: Record<string, QueryDeclaredField>;
}
/** What a resource's query can use (from `GET …/query`). */
export interface QueryDescription {
    name: string;
    fields: Record<string, {
        type: 'string' | 'number' | 'boolean' | 'date' | 'list' | 'keyed' | 'json';
        about?: string;
        can: string[];
    }>;
    count: boolean;
    aggregates: boolean;
    /** Present when the resource takes free text (`q`): what it looks in, in plain words. */
    search?: string;
    links: Record<string, {
        to: string;
        by: string;
        about?: string;
    }>;
    limits: {
        limit: number;
        groups: number;
    };
    /** The query shape in a few lines of plain words. */
    shape: string;
    /** App records, cases and threads: the fields the installed app declares. Left out when it declares none. */
    declared?: QueryDeclaredType[];
}
