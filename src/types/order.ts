/**
 * Order Management Types
 * 
 * Types for grouping scanned tags, proofs, or serial numbers into orders 
 * with flexible metadata.
 */

import type { ListOptions, OrderBy, DateRange } from './list'

/**
 * Represents a single item within an order.
 */
export interface OrderItem {
  id: string                        // UUID
  orderId: string                   // Parent order ID
  itemType: 'tag' | 'proof' | 'serial' | 'product' // Type of item ('product' = a quantity line)
  itemId: string                    // The tag ID, proof ID, or serial number (the product ID on a quantity line)
  collectionId?: string             // Collection ID
  productId?: string                // Product ID
  variantId?: string | null         // Variant ID
  batchId?: string | null           // Batch ID
  quantity: number                  // How many (1 for an identified thing)
  unit?: string | null              // The unit the quantity is in
  quantityDone: number              // Shipped (sales) or received (purchase) so far
  dueAt?: string | null             // When this line is wanted or expected, if different from the order's
  metadata: Record<string, any>     // Item-specific metadata
  createdAt: string                 // ISO 8601 timestamp
  /** The Shop price the line was sold at. Null on a line the Shop didn't sell. */
  priceId?: string | null
  /** The price of one, in minor units (1299 is 12.99). Null on a line the Shop didn't sell. */
  unitAmount?: number | null
  /** The line's total, in minor units. Null on a line the Shop didn't sell. */
  lineTotal?: number | null
  /** How a Shop line reaches the buyer: posted, a download, access, a proof. */
  delivery?: string | null
  /** How many of the line have been refunded. */
  quantityRefunded?: number
  order?: OrderSummary              // Optional order summary (when includeOrder=true)
}

/** Which way an order goes: 'sales' = someone wants it from us; 'purchase' = we want it from a supplier. */
export type OrderDirection = 'sales' | 'purchase'

/** One identified thing on an order. */
export interface OrderItemInput {
  itemType: 'tag' | 'proof' | 'serial' // Required: Type of item
  itemId: string                        // Required: Item identifier
  metadata?: Record<string, any>        // Optional: Item-specific data
}

/** A line of quantity: so many of a product. */
export interface OrderQuantityLineInput {
  itemType?: 'product'
  productId: string                     // Required: The product
  variantId?: string
  quantity: number                      // Required: How many
  unit?: string
  dueAt?: string                        // Optional: When this line is wanted or expected
  metadata?: Record<string, any>
}

/**
 * Summary of order details (included with items when requested).
 */
export interface OrderSummary {
  id: string                        // Order ID
  orderRef?: string                 // Order reference
  status: string                    // Order status
  customerId?: string               // Customer ID
  createdAt: string                 // ISO 8601 timestamp
}

/**
 * Represents an order containing multiple items.
 */
export interface Order {
  id: string                        // UUID
  orgId: string                     // Organization ID
  collectionId: string              // Collection ID
  orderRef?: string                 // Customer's own order reference/ID (e.g., "ORD-12345")
  customerId?: string               // Customer's own customer ID (can map to CRM/contacts)
  status: string                    // e.g., "pending", "processing", "shipped", "completed"
  direction: OrderDirection         // 'sales' (someone wants it from us) or 'purchase' (we want it from a supplier)
  partyId?: string | null           // The supplier, on a purchase order
  /**
   * The company the order is for: the buyer's on a sales order, the supplier on a purchase order. A
   * company's id (docs/companies.md). It is the company at the time of the order.
   */
  companyId?: string | null
  dueAt?: string | null             // When it is wanted or expected
  itemCount: number                 // Cached count of items (maintained automatically)
  metadata: {
    productSummary?: Record<string, number>  // productId -> count (auto-maintained)
    [key: string]: any              // Flexible additional data
  }
  items?: OrderItem[]               // Array of items (only when includeItems=true)
  createdAt: string                 // ISO 8601 timestamp
  updatedAt: string                 // ISO 8601 timestamp
  /** 'shop' for a Shop order; null for one an app or an import recorded. */
  source?: string | null
  /** The contact who bought, when known. */
  contactId?: string | null
  /** The currency the money fields are in (GBP, EUR…). Null on an order with no money on it. */
  currency?: string | null
  /** Before delivery and tax, in minor units (1299 is 12.99). */
  subtotal?: number | null
  /** Delivery, in minor units. */
  shipping?: number | null
  /** Tax, in minor units. */
  tax?: number | null
  /** What the buyer paid or will pay, in minor units. */
  total?: number | null
  /** What has been given back so far, in minor units. */
  refunded?: number
  /** When it was paid. Null until then, and on an order that isn't paid for through the platform. */
  paidAt?: string | null
  /** When an unpaid Shop checkout runs out. */
  expiresAt?: string | null
}

/**
 * Request to create a new order with items.
 */
export interface CreateOrderRequest {
  items: Array<OrderItemInput | OrderQuantityLineInput>
  direction?: OrderDirection              // Optional: 'sales' (default) or 'purchase'
  partyId?: string                        // Optional: The supplier, on a purchase order
  companyId?: string                      // Optional: The company it is for (a company's id)
  dueAt?: string                          // Optional: When it is wanted or expected
  orderRef?: string                       // Optional: Your own order reference/ID
  customerId?: string                     // Optional: Your customer ID
  status?: string                         // Optional: Order status (default: "pending")
  metadata?: Record<string, any>          // Optional: Order-level metadata
}

/**
 * Response from creating an order.
 */
export interface CreateOrderResponse extends Order {}

/**
 * Query parameters for getting a single order.
 */
export interface GetOrderParams {
  includeItems?: boolean            // Optional: Include items array (default: false)
}

/**
 * Response from getting a single order.
 */
export interface GetOrderResponse extends Order {}

/**
 * Request to update an existing order.
 * Items are managed separately via add/remove endpoints.
 */
export interface UpdateOrderRequest {
  direction?: OrderDirection        // Optional: 'sales' or 'purchase'
  partyId?: string | null           // Optional: The supplier
  companyId?: string | null         // Optional: The company it is for (a company's id), or null for none
  dueAt?: string | null             // Optional: When it is wanted or expected
  orderRef?: string                 // Optional: Update order reference
  customerId?: string               // Optional: Update customer ID
  status?: string                   // Optional: Update status
  metadata?: Record<string, any>    // Optional: Merge with existing metadata
}

/**
 * Response from updating an order.
 */
export interface UpdateOrderResponse extends Order {}

/**
 * Request parameters for listing orders. `limit` (default 100) and `cursor` page the list.
 * `expand: ['items']` brings each order's items along.
 */
export interface ListOrdersRequest extends ListOptions {
  status?: string                   // Optional: Filter by status
  orderRef?: string                 // Optional: Filter by order reference
  customerId?: string               // Optional: Filter by customer ID
  direction?: OrderDirection        // Optional: Only sales, or only purchase, orders
  partyId?: string                  // Optional: Filter by supplier
  companyId?: string                // Optional: Only this company's orders (a company's id)
  /** Bring each order's items along: `['items']` (left out by default). */
  expand?: Array<'items'>
}

/**
 * Request to add items to an existing order.
 */
export interface AddItemsRequest {
  items: Array<{
    itemType: 'tag' | 'proof' | 'serial' // Required: Type of item
    itemId: string                        // Required: Item identifier
    metadata?: Record<string, any>        // Optional: Item-specific data
  }>
}

/**
 * Response from adding items to an order.
 */
export interface AddItemsResponse extends Order {}

/**
 * Request to remove items from an order.
 */
export interface RemoveItemsRequest {
  itemIds: string[]                 // Array of OrderItem IDs to remove
}

/**
 * Response from removing items from an order.
 */
export interface RemoveItemsResponse extends Order {}

/**
 * Query parameters for getting order items: `limit` (default 100) and `cursor` page the list.
 */
export interface GetOrderItemsParams extends ListOptions {}

/**
 * Request for advanced order querying. `limit` (default 100) and `cursor` page the results.
 * Sorting (`orderBy`), the date ranges (`createdAt`, `updatedAt`) and `expand` sit beside `filter`,
 * not inside it.
 */
export interface OrderSearchRequest extends ListOptions {
  /**
   * What to sort by, most important first: `createdAt` (the default, newest first), `updatedAt`,
   * `status`, `orderRef`, `customerId` or `itemCount`. Example: `[{ status: 'asc' }, { createdAt: 'desc' }]`.
   */
  orderBy?: OrderBy<'createdAt' | 'updatedAt' | 'status' | 'orderRef' | 'customerId' | 'itemCount'>
  /** When the order was created: on or after `gte`, on or before `lte`. */
  createdAt?: DateRange
  /** When the order was last updated: on or after `gte`, on or before `lte`. */
  updatedAt?: DateRange
  /** Bring each order's items along: `['items']` (left out by default). */
  expand?: Array<'items'>
  /** The other filters. */
  filter?: {
    status?: string
    orderRef?: string
    customerId?: string
    /** Only this company's orders (a company's id). */
    companyId?: string
    minItemCount?: number
    maxItemCount?: number
    productId?: string
    batchId?: string
    variantId?: string
    itemType?: 'tag' | 'proof' | 'serial'
    itemId?: string
    itemCollectionId?: string
    itemMetadata?: Record<string, any>
    items?: Array<{
      itemType: 'tag' | 'proof' | 'serial'
      itemId: string
    }>
    metadata?: Record<string, any>
  }
}

/**
 * Query parameters for order reports.
 */
export interface ReportsParams {
  groupByStatus?: boolean
  groupByCollection?: boolean
  groupByCustomer?: boolean
  groupByDate?: boolean
  groupByItemType?: boolean
  groupByProduct?: boolean
  includeItemStats?: boolean
  includeCount?: boolean            // default: true
  topN?: number                     // for customer/product grouping (default: 10)
  status?: string
  createdAfter?: string             // ISO 8601 date
  createdBefore?: string            // ISO 8601 date
}

/**
 * Response from order reports.
 */
export interface ReportsResponse {
  totalOrders?: number
  ordersByStatus?: Record<string, number>
  ordersByCollection?: Record<string, number>
  ordersByCustomer?: Record<string, number>
  ordersByDate?: Record<string, number>
  itemsByType?: Record<string, number>
  itemsByProduct?: Record<string, number>
  itemStats?: {
    totalItems: number
    avgItemsPerOrder: number
    maxItemsInOrder: number
    minItemsInOrder: number
  }
}

/**
 * Summary of scans for a single tag.
 */
export interface TagScanSummary {
  tagId: string
  totalScans: number
  adminScans: number
  customerScans: number
  earliestScanAt: string | null
  earliestAdminScanAt: string | null
}

/**
 * Complete analytics for an order.
 */
export interface OrderAnalyticsResponse {
  orderRef: string
  orderId: string
  itemCount: number
  tagCount: number
  analytics: {
    totalScans: number
    adminScans: number
    customerScans: number
    earliestScanAt: string              // ISO 8601
    latestScanAt: string                // ISO 8601
    earliestAdminScanAt: string | null  // ISO 8601
    earliestCustomerScanAt: string | null // ISO 8601
    estimatedCreatedAt: string          // ISO 8601 - earliest admin scan or earliest scan
    uniqueLocations: number
    locations: string[]                 // Array of location strings
    uniqueDevices: number
    devices: string[]                   // Array of device types
    eventTypes: string[]                // e.g., ["scan_tag", "verify_tag"]
    tagSummaries: TagScanSummary[]
  } | null                              // null if no tags found
  message?: string                      // Only present if no tags found
}

/**
 * Individual scan event from timeline.
 */
export interface TagScanEvent {
  codeId: string
  claimId: string
  proofId: string | null
  productId: string | null
  variantId: string | null
  batchId: string | null
  collectionId: string
  timestamp: string                     // ISO 8601
  isAdmin: boolean
  eventType: string | null              // e.g., "scan_tag"
  location: string | null               // GPS coordinates or location string
  location_accuracy: number | null
  deviceType: string | null
  ip: string | null
  country: string | null
  sessionId: string | null
  metadata: Record<string, any> | null
}

/**
 * Request for timeline analytics. `limit` (default 1000) and `cursor` page the events; the time
 * window is `from` / `to`.
 */
export interface TimelineRequest extends ListOptions {
  from?: string                         // ISO 8601 start date filter
  to?: string                           // ISO 8601 end date filter
  isAdmin?: boolean                     // Filter by admin scans only
}

/**
 * Location-based scan event.
 */
export interface LocationScan extends TagScanEvent {
  // Inherits all TagScanEvent fields
}

/**
 * Request for location history: `limit` (default 1000) and `cursor` page the scans.
 */
export interface LocationRequest extends ListOptions {}

/**
 * Request for bulk analytics.
 */
export interface BulkAnalyticsRequest {
  orderIds: string[]                    // Array of order IDs
  from?: string                         // ISO 8601 start date filter
  to?: string                           // ISO 8601 end date filter
}

/**
 * Summary analytics for a single order in bulk request.
 */
export interface OrderAnalyticsSummary {
  orderId: string
  orderRef: string
  analytics: {
    totalScans: number
    adminScans: number
    customerScans: number
    earliestScanAt: string | null
    earliestAdminScanAt: string | null
    estimatedCreatedAt: string | null
    tagCount: number
    tagSummaries: TagScanSummary[]
  } | null
}

/**
 * Response from bulk analytics request.
 */
export interface BulkAnalyticsResponse {
  results: OrderAnalyticsSummary[]
}

/**
 * Daily scan count for summary analytics.
 */
export interface DailyScanCount {
  date: string                          // YYYY-MM-DD
  scanCount: number
}

/**
 * Admin activity event.
 */
export interface AdminActivityEvent {
  timestamp: string                     // ISO 8601
  eventType: string
  codeId: string
  // Additional fields from scan events
}

/**
 * Request for collection summary.
 */
export interface SummaryRequest {
  from?: string                         // ISO 8601 start date filter
  to?: string                           // ISO 8601 end date filter
}

/**
 * Response with collection-wide analytics summary.
 */
export interface CollectionSummaryResponse {
  adminActivity: {
    count: number
    recent: AdminActivityEvent[]        // Last 100 events
  }
  scansByDay: DailyScanCount[]
  adminScansByDay: DailyScanCount[]
  customerScansByDay: DailyScanCount[]
}
