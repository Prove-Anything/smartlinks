/**
 * Order Management Types
 *
 * Types for grouping scanned tags, proofs, or serial numbers into orders
 * with flexible metadata.
 */
import type { ListOptions, OrderBy, DateRange } from './list.js';
/**
 * Represents a single item within an order.
 */
export interface OrderItem {
    id: string;
    orderId: string;
    itemType: 'tag' | 'proof' | 'serial' | 'product';
    itemId: string;
    collectionId?: string;
    productId?: string;
    variantId?: string | null;
    batchId?: string | null;
    quantity: number;
    unit?: string | null;
    quantityDone: number;
    dueAt?: string | null;
    metadata: Record<string, any>;
    createdAt: string;
    /** The Shop price the line was sold at. Null on a line the Shop didn't sell. */
    priceId?: string | null;
    /** The price of one, in minor units (1299 is 12.99). Null on a line the Shop didn't sell. */
    unitAmount?: number | null;
    /** The line's total, in minor units. Null on a line the Shop didn't sell. */
    lineTotal?: number | null;
    /** How a Shop line reaches the buyer: posted, a download, access, a proof. */
    delivery?: string | null;
    /** How many of the line have been refunded. */
    quantityRefunded?: number;
    order?: OrderSummary;
}
/** Which way an order goes: 'sales' = someone wants it from us; 'purchase' = we want it from a supplier. */
export type OrderDirection = 'sales' | 'purchase';
/** One identified thing on an order. */
export interface OrderItemInput {
    itemType: 'tag' | 'proof' | 'serial';
    itemId: string;
    metadata?: Record<string, any>;
}
/** A line of quantity: so many of a product. */
export interface OrderQuantityLineInput {
    itemType?: 'product';
    productId: string;
    variantId?: string;
    quantity: number;
    unit?: string;
    dueAt?: string;
    metadata?: Record<string, any>;
}
/**
 * Summary of order details (included with items when requested).
 */
export interface OrderSummary {
    id: string;
    orderRef?: string;
    status: string;
    customerId?: string;
    createdAt: string;
}
/**
 * Represents an order containing multiple items.
 */
export interface Order {
    id: string;
    orgId: string;
    collectionId: string;
    orderRef?: string;
    customerId?: string;
    status: string;
    direction: OrderDirection;
    partyId?: string | null;
    /**
     * The company the order is for: the buyer's on a sales order, the supplier on a purchase order. A
     * company's id (docs/companies.md). It is the company at the time of the order.
     */
    companyId?: string | null;
    dueAt?: string | null;
    itemCount: number;
    metadata: {
        productSummary?: Record<string, number>;
        [key: string]: any;
    };
    items?: OrderItem[];
    createdAt: string;
    updatedAt: string;
    /** 'shop' for a Shop order; null for one an app or an import recorded. */
    source?: string | null;
    /** The contact who bought, when known. */
    contactId?: string | null;
    /** The currency the money fields are in (GBP, EUR…). Null on an order with no money on it. */
    currency?: string | null;
    /** Before delivery and tax, in minor units (1299 is 12.99). */
    subtotal?: number | null;
    /** Delivery, in minor units. */
    shipping?: number | null;
    /** Tax, in minor units. */
    tax?: number | null;
    /** What the buyer paid or will pay, in minor units. */
    total?: number | null;
    /** What has been given back so far, in minor units. */
    refunded?: number;
    /** When it was paid. Null until then, and on an order that isn't paid for through the platform. */
    paidAt?: string | null;
    /** When an unpaid Shop checkout runs out. */
    expiresAt?: string | null;
}
/**
 * Request to create a new order with items.
 */
export interface OrderInput {
    items: Array<OrderItemInput | OrderQuantityLineInput>;
    direction?: OrderDirection;
    partyId?: string;
    companyId?: string;
    dueAt?: string;
    orderRef?: string;
    customerId?: string;
    status?: string;
    metadata?: Record<string, any>;
}
/**
 * Query parameters for getting a single order.
 */
export interface OrderGetOptions {
    includeItems?: boolean;
}
/**
 * Request to update an existing order.
 * Items are managed separately via add/remove endpoints.
 */
export interface OrderUpdateInput {
    direction?: OrderDirection;
    partyId?: string | null;
    companyId?: string | null;
    dueAt?: string | null;
    orderRef?: string;
    customerId?: string;
    status?: string;
    metadata?: Record<string, any>;
}
/**
 * Request parameters for listing orders. `limit` (default 100) and `cursor` page the list.
 * `expand: ['items']` brings each order's items along.
 */
export interface OrderListOptions extends ListOptions {
    status?: string;
    orderRef?: string;
    customerId?: string;
    direction?: OrderDirection;
    partyId?: string;
    companyId?: string;
    /** Bring each order's items along: `['items']` (left out by default). */
    expand?: Array<'items'>;
}
/**
 * Request to add items to an existing order.
 */
export interface AddItemsInput {
    items: Array<{
        itemType: 'tag' | 'proof' | 'serial';
        itemId: string;
        metadata?: Record<string, any>;
    }>;
}
/**
 * Request to remove items from an order.
 */
export interface RemoveItemsInput {
    itemIds: string[];
}
/**
 * Request for advanced order querying. `limit` (default 100) and `cursor` page the results.
 * Sorting (`orderBy`), the date ranges (`createdAt`, `updatedAt`) and `expand` sit beside `filter`,
 * not inside it.
 */
export interface OrderSearchOptions extends ListOptions {
    /**
     * What to sort by, most important first: `createdAt` (the default, newest first), `updatedAt`,
     * `status`, `orderRef`, `customerId` or `itemCount`. Example: `[{ status: 'asc' }, { createdAt: 'desc' }]`.
     */
    orderBy?: OrderBy<'createdAt' | 'updatedAt' | 'status' | 'orderRef' | 'customerId' | 'itemCount'>;
    /** When the order was created: on or after `gte`, on or before `lte`. */
    createdAt?: DateRange;
    /** When the order was last updated: on or after `gte`, on or before `lte`. */
    updatedAt?: DateRange;
    /** Bring each order's items along: `['items']` (left out by default). */
    expand?: Array<'items'>;
    /** The other filters. */
    filter?: {
        status?: string;
        orderRef?: string;
        customerId?: string;
        /** Only this company's orders (a company's id). */
        companyId?: string;
        minItemCount?: number;
        maxItemCount?: number;
        productId?: string;
        batchId?: string;
        variantId?: string;
        itemType?: 'tag' | 'proof' | 'serial';
        itemId?: string;
        itemCollectionId?: string;
        itemMetadata?: Record<string, any>;
        items?: Array<{
            itemType: 'tag' | 'proof' | 'serial';
            itemId: string;
        }>;
        metadata?: Record<string, any>;
    };
}
/**
 * Query parameters for order reports.
 */
export interface ReportsOptions {
    groupByStatus?: boolean;
    groupByCollection?: boolean;
    groupByCustomer?: boolean;
    groupByDate?: boolean;
    groupByItemType?: boolean;
    groupByProduct?: boolean;
    includeItemStats?: boolean;
    includeCount?: boolean;
    topN?: number;
    status?: string;
    createdAfter?: string;
    createdBefore?: string;
}
/**
 * Response from order reports.
 */
export interface ReportsResult {
    totalOrders?: number;
    ordersByStatus?: Record<string, number>;
    ordersByCollection?: Record<string, number>;
    ordersByCustomer?: Record<string, number>;
    ordersByDate?: Record<string, number>;
    itemsByType?: Record<string, number>;
    itemsByProduct?: Record<string, number>;
    itemStats?: {
        totalItems: number;
        avgItemsPerOrder: number;
        maxItemsInOrder: number;
        minItemsInOrder: number;
    };
}
/**
 * Summary of scans for a single tag.
 */
export interface TagScanSummary {
    tagId: string;
    totalScans: number;
    adminScans: number;
    customerScans: number;
    earliestScanAt: string | null;
    earliestAdminScanAt: string | null;
}
/**
 * Complete analytics for an order.
 */
export interface OrderAnalyticsResult {
    orderRef: string;
    orderId: string;
    itemCount: number;
    tagCount: number;
    analytics: {
        totalScans: number;
        adminScans: number;
        customerScans: number;
        earliestScanAt: string;
        latestScanAt: string;
        earliestAdminScanAt: string | null;
        earliestCustomerScanAt: string | null;
        estimatedCreatedAt: string;
        uniqueLocations: number;
        locations: string[];
        uniqueDevices: number;
        devices: string[];
        eventTypes: string[];
        tagSummaries: TagScanSummary[];
    } | null;
    message?: string;
}
/**
 * Individual scan event from timeline.
 */
export interface TagScanEvent {
    codeId: string;
    claimId: string;
    proofId: string | null;
    productId: string | null;
    variantId: string | null;
    batchId: string | null;
    collectionId: string;
    timestamp: string;
    isAdmin: boolean;
    eventType: string | null;
    location: string | null;
    location_accuracy: number | null;
    deviceType: string | null;
    ip: string | null;
    country: string | null;
    sessionId: string | null;
    metadata: Record<string, any> | null;
}
/**
 * Request for timeline analytics. `limit` (default 1000) and `cursor` page the events; the time
 * window is `from` / `to`.
 */
export interface TimelineInput extends ListOptions {
    from?: string;
    to?: string;
    isAdmin?: boolean;
}
/**
 * Request for bulk analytics.
 */
export interface BulkAnalyticsInput {
    orderIds: string[];
    from?: string;
    to?: string;
}
/**
 * Summary analytics for a single order in bulk request.
 */
export interface OrderAnalyticsSummary {
    orderId: string;
    orderRef: string;
    analytics: {
        totalScans: number;
        adminScans: number;
        customerScans: number;
        earliestScanAt: string | null;
        earliestAdminScanAt: string | null;
        estimatedCreatedAt: string | null;
        tagCount: number;
        tagSummaries: TagScanSummary[];
    } | null;
}
/**
 * Response from bulk analytics request.
 */
export interface BulkAnalyticsResult {
    results: OrderAnalyticsSummary[];
}
/**
 * Daily scan count for summary analytics.
 */
export interface DailyScanCount {
    date: string;
    scanCount: number;
}
/**
 * Admin activity event.
 */
export interface AdminActivityEvent {
    timestamp: string;
    eventType: string;
    codeId: string;
}
/**
 * Request for collection summary.
 */
export interface SummaryInput {
    from?: string;
    to?: string;
}
/**
 * Response with collection-wide analytics summary.
 */
export interface CollectionSummaryResult {
    adminActivity: {
        count: number;
        recent: AdminActivityEvent[];
    };
    scansByDay: DailyScanCount[];
    adminScansByDay: DailyScanCount[];
    customerScansByDay: DailyScanCount[];
}
