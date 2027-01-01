import type { ListResult, ListOptions } from './list.js';
import type { QueryWhere } from './query.js';
export interface InteractionFilterValue {
    interactionId: string;
    scope?: string;
    outcome?: string;
    from?: string;
    to?: string;
}
export type CustomFieldOperator = 'equals' | 'exists' | 'gt' | 'gte' | 'lt' | 'lte' | 'before' | 'after' | 'within_days' | 'older_than_days';
export type OwnershipAttributeOperator = 'equals' | 'exists' | 'gt' | 'gte' | 'lt' | 'lte';
export interface OwnershipAttributePredicate {
    path: string;
    operator: OwnershipAttributeOperator;
    /** Operand: a number for gt/gte/lt/lte, a string for equals; omitted for exists. */
    value?: string | number;
}
export interface OwnershipFacetSelector {
    key: string;
    value: string;
}
export type SegmentFilterRule = {
    field: 'interaction';
    op: 'had' | 'exists';
    value: InteractionFilterValue;
} | {
    field: 'tags';
    op: 'hasSome';
    value: string[];
} | {
    field: 'locale';
    op: 'equals';
    value: string;
} | {
    field: 'source';
    op: 'equals';
    value: string;
} | {
    field: 'createdAt';
    op: 'between';
    value: {
        from?: string;
        to?: string;
    };
} | {
    type: 'custom_field';
    field: string;
    operator: CustomFieldOperator;
    value?: string | number;
} | {
    type: 'ownership';
    productId?: string;
    facet?: OwnershipFacetSelector;
    attribute?: OwnershipAttributePredicate;
    olderThanDays?: number;
    withinDays?: number;
    includeDeleted?: boolean;
} | {
    type: 'filter';
    where?: QueryWhere;
    q?: string;
} | {
    type: 'interaction';
    interactionId: string;
    scope?: string;
    outcome?: string;
    from?: string;
    to?: string;
};
export interface SegmentRecord {
    id: string;
    collectionId: string;
    appId?: string;
    name: string;
    filterType: 'dynamic' | 'static';
    estimatedCount?: number;
    lastCalculatedAt?: string;
    createdAt: string;
    data?: {
        filterRules: SegmentFilterRule[];
        description?: string;
        staticContactIds?: string[];
        [key: string]: unknown;
    };
}
/** `segments.admin.list` options: the filters, plus `limit` and `cursor`. */
export interface SegmentListOptions extends ListOptions {
    appId?: string;
    filterType?: 'dynamic' | 'static';
}
export interface SegmentCalculateResult {
    scheduled: boolean;
    lastCalculatedAt?: string;
    estimatedCount?: number | null;
    note?: string;
}
/** What `segments.admin.recipients` returns: a page of contacts (`count` = how many in all), and sometimes a note. */
export interface RecipientsResult extends ListResult<import('./contact.js').Contact> {
    note?: string;
}
