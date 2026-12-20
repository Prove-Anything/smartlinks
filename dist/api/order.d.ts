import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import { Order, OrderItem, CreateOrderRequest, CreateOrderResponse, GetOrderParams, GetOrderResponse, UpdateOrderRequest, UpdateOrderResponse, ListOrdersRequest, GetOrderItemsParams, AddItemsRequest, AddItemsResponse, RemoveItemsRequest, RemoveItemsResponse, OrderSearchRequest, ReportsParams, ReportsResponse, OrderAnalyticsResponse, TimelineRequest, TagScanEvent, LocationRequest, LocationScan, BulkAnalyticsRequest, BulkAnalyticsResponse, SummaryRequest, CollectionSummaryResponse } from "../types/order.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Orders: what was bought, by whom, and the tags or items handed over for each line. */
export declare namespace orders {
    /** Order lines: what is on the orders. */
    namespace items {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * The standard query on order lines (admin only): what sold, how many and for how much, across
             * every order of the collection in one call (docs/standard-query.md). To read one order's lines,
             * use `orders.admin.listItems`.
             * POST /admin/collection/:collectionId/orders/items/query
             *
             * Fields: id, orderId, itemType, itemId, productId, variantId, batchId, quantity, unit,
             * quantityDone, quantityRefunded, unitAmount, lineTotal, discount, delivery, dueAt, createdAt,
             * `metadata` by path, and its order's orderStatus, orderSource, orderDirection, orderPaidAt and
             * orderContactId. Money is in minor units. Follows a line to its `order` and its `product`.
             *
             * ```typescript
             * // The best sellers: units and money by product, on paid orders only
             * await orders.items.admin.query({
             *   collectionId,
             *   where: { orderStatus: { in: ['paid', 'fulfilled', 'partly-refunded'] } },
             *   groupBy: ['productId'],
             *   aggregates: { units: { sum: 'quantity' }, money: { sum: 'lineTotal' } },
             * })
             * ```
             */
            function query(params: {
                collectionId: string;
            } & StandardQuery): Promise<QueryResult>;
            /**
             * What an order lines query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/orders/items/query
             */
            function queryFields(params: {
                collectionId: string;
            }): Promise<QueryDescription>;
        }
    }
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Create a new order with items.
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - Order creation data including items
         * @returns Promise resolving to a CreateOrderResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const order = await orders.admin.create({
         *   collectionId: 'coll_123',
         *   orderRef: 'ORD-12345',
         *   customerId: 'CUST-789',
         *   items: [
         *     { itemType: 'tag', itemId: 'TAG001' },
         *     { itemType: 'tag', itemId: 'TAG002' },
         *     { itemType: 'serial', itemId: 'SN12345' }
         *   ],
         *   status: 'pending',
         *   metadata: {
         *     shipmentId: 'SHIP-789',
         *     destination: 'Warehouse B'
         *   }
         * })
         * ```
         */
        function create(params: {
            collectionId: string;
        } & CreateOrderRequest): Promise<CreateOrderResponse>;
        /**
         * Get a single order by ID.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param params - Optional parameters (includeItems)
         * @returns Promise resolving to a GetOrderResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Get order without items (faster)
         * const order = await orders.admin.get('order_abc123', { collectionId: 'coll_123' })
         * console.log(`Order has ${order.itemCount} items`)
         *
         * // Get order with items
         * const orderWithItems = await orders.admin.get('order_abc123', { collectionId: 'coll_123', includeItems: true })
         * console.log(orderWithItems.items) // Items array available
         * ```
         */
        function get(orderId: string, named: {
            collectionId: string;
        } & GetOrderParams): Promise<GetOrderResponse>;
        /**
         * Update order status or metadata.
         * Items are managed separately via addItems/removeItems.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Update data (only include fields to update)
         * @returns Promise resolving to an UpdateOrderResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const updated = await orders.admin.update('order_abc123', {
         *   collectionId: 'coll_123',
         *   status: 'shipped',
         *   metadata: {
         *     trackingNumber: '1Z999AA10123456784',
         *     shippedAt: '2026-02-02T14:30:00Z'
         *   }
         * })
         * ```
         */
        function update(orderId: string, params: {
            collectionId: string;
        } & UpdateOrderRequest): Promise<UpdateOrderResponse>;
        /**
         * Delete an order and all its items (cascade delete).
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * await orders.admin.remove('order_abc123', { collectionId: 'coll_123' })
         * ```
         */
        function remove(orderId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * List orders for a collection with optional filters, a page at a time (default 100).
         * Orders are returned in descending order by createdAt (newest first).
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - Optional filters, plus `limit` and `cursor` for paging
         * @returns Promise resolving to `{ items, nextCursor }`: the orders, and the cursor for the next page (null on the last)
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // The first page of orders (without items for better performance)
         * const { items } = await orders.admin.list({ collectionId: 'coll_123' })
         *
         * // List with filters, page by page
         * let page = await orders.admin.list({ collectionId: 'coll_123', status: 'pending', limit: 50 })
         * while (page.nextCursor) {
         *   page = await orders.admin.list({ collectionId: 'coll_123', status: 'pending', limit: 50, cursor: page.nextCursor })
         * }
         *
         * // Filter by customer with items
         * const customerOrders = await orders.admin.list({
         *   collectionId: 'coll_123',
         *   customerId: 'CUST-789',
         *   expand: ['items']
         * })
         *
         * // Purchase orders from one supplier
         * const purchases = await orders.admin.list({ collectionId: 'coll_123', direction: 'purchase', partyId: supplierId })
         * ```
         */
        function list(named: {
            collectionId: string;
        } & ListOrdersRequest): Promise<ListResult<Order>>;
        /**
         * Get items from an order with pagination support.
         * Use this for orders with many items instead of `expand: ['items']`.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param params - Optional `limit` and `cursor` for paging
         * @returns Promise resolving to `{ items, nextCursor }`: the order's items, and the cursor for the next page (null on the last)
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Get first page of items
         * const page1 = await orders.admin.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100 })
         *
         * // Get next page
         * if (page1.nextCursor) {
         *   const page2 = await orders.admin.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: page1.nextCursor })
         * }
         * ```
         */
        function listItems(named: {
            collectionId: string;
            orderId: string;
        } & GetOrderItemsParams): Promise<ListResult<OrderItem>>;
        /**
         * Add additional items to an existing order.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Items to add
         * @returns Promise resolving to an AddItemsResponse object (updated order)
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const updated = await orders.admin.addItems('order_abc123', {
         *   collectionId: 'coll_123',
         *   items: [
         *     { itemType: 'tag', itemId: 'TAG003' },
         *     { itemType: 'proof', itemId: 'proof_xyz' }
         *   ]
         * })
         * console.log(`Order now has ${updated.itemCount} items`)
         * ```
         */
        function addItems(orderId: string, params: {
            collectionId: string;
        } & AddItemsRequest): Promise<AddItemsResponse>;
        /**
         * Remove specific items from an order.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Item IDs to remove
         * @returns Promise resolving to a RemoveItemsResponse object (updated order)
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const updated = await orders.admin.removeItems('order_abc123', {
         *   collectionId: 'coll_123',
         *   itemIds: ['item_001', 'item_002']
         * })
         * ```
         */
        /**
         * Add to (or take from) how much of a line has been shipped or received. Atomic, so two receipts at
         * once both count; it can't go below zero.
         *
         * @example
         * ```typescript
         * // 20 more caps arrived against a purchase order line
         * await orders.admin.lineDone(lineId, { collectionId: 'coll_123', orderId, by: 20 })
         * ```
         */
        function lineDone(itemId: string, params: {
            collectionId: string;
            orderId: string;
            by: number;
        }): Promise<OrderItem>;
        /** Take lines off an order (admin only). */
        function removeItems(orderId: string, params: {
            collectionId: string;
        } & RemoveItemsRequest): Promise<RemoveItemsResponse>;
        /**
         * Advanced query for orders with order-level and item-level filtering.
         * More powerful than the basic list() function.
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - The filters (`filter`), plus `orderBy`, the date ranges `createdAt` / `updatedAt`,
         *   `expand: ['items']`, and `limit` and `cursor` for paging. These all sit beside `filter`, not inside it.
         * @returns Promise resolving to `{ items, nextCursor }`: the matching orders, and the cursor for the next page (null on the last)
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Find pending orders created in January 2026, newest first
         * const result = await orders.admin.search({
         *   collectionId: 'coll_123',
         *   filter: { status: 'pending' },
         *   createdAt: { gte: '2026-01-01T00:00:00Z', lte: '2026-02-01T00:00:00Z' },
         *   orderBy: [{ createdAt: 'desc' }],
         *   limit: 50
         * })
         * console.log(result.items.length)
         *
         * // The next page: the same query with the cursor
         * if (result.nextCursor) {
         *   const next = await orders.admin.search({
         *     collectionId: 'coll_123',
         *     query: { status: 'pending' },
         *     createdAt: { gte: '2026-01-01T00:00:00Z', lte: '2026-02-01T00:00:00Z' },
         *     orderBy: [{ createdAt: 'desc' }],
         *     limit: 50,
         *     cursor: result.nextCursor
         *   })
         * }
         *
         * // Find orders with specific metadata and item count, with their items
         * const highPriority = await orders.admin.search({
         *   collectionId: 'coll_123',
         *   filter: {
         *     metadata: { priority: 'high' },
         *     minItemCount: 10,
         *     maxItemCount: 100
         *   },
         *   expand: ['items']
         * })
         *
         * // Find orders containing a specific product batch
         * const batchOrders = await orders.admin.search({
         *   collectionId: 'coll_123',
         *   filter: {
         *     productId: 'prod_789',
         *     batchId: 'BATCH-2024-001'
         *   },
         *   expand: ['items']
         * })
         *
         * // Find an order containing one of several specific items
         * const matched = await orders.admin.search({
         *   collectionId: 'coll_123',
         *   filter: {
         *     items: [
         *       { itemType: 'tag', itemId: 'TAG001' },
         *       { itemType: 'serial', itemId: 'SN12345' }
         *     ]
         *   },
         *   expand: ['items']
         * })
         * ```
         */
        function search(params: {
            collectionId: string;
        } & OrderSearchRequest): Promise<ListResult<Order>>;
        /**
         * The standard query on orders (admin only): filter, sort, page, count and total in one call, the
         * same as on every resource that has `query` (docs/standard-query.md). For the order search (an order
         * holding a given tag, proof or serial), see `orders.admin.search`.
         * POST /admin/collection/:collectionId/orders/query
         *
         * Fields: id, orderRef, status, direction, source, contactId, companyId, customerId, partyId, currency,
         * itemCount, subtotal, shipping, tax, discount, total, refunded, discountCodeId, paidAt, dueAt,
         * createdAt, updatedAt, and `metadata` by path (`"metadata.channel"`). Money is in minor units
         * (1299 is 12.99). A Shop order has source `"shop"`; it is `pending` until paid. `companyId` is
         * the company the order is for, as it was when the order was made (the supplier, on a purchase
         * order). Follows an order to its `contact` and its `company`. Its lines are `orders.items.admin.query`.
         *
         * ```typescript
         * // What the shop took this month, and from how many orders
         * await orders.admin.query({
         *   collectionId,
         *   where: { source: 'shop', paidAt: { gte: '2026-12-01' } },
         *   groupBy: ['currency'],
         *   aggregates: { taken: { sum: 'total' }, orders: { count: true } },
         * })
         * // The ten latest paid orders, with who bought
         * await orders.admin.query({
         *   collectionId,
         *   where: { status: { in: ['paid', 'fulfilled', 'partly-refunded'] } },
         *   orderBy: [{ paidAt: 'desc' }], limit: 10,
         *   select: ['orderRef', 'total', 'currency', 'paidAt'],
         *   expand: { contact: ['firstName', 'email'] },
         * })
         * ```
         */
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What an orders query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/orders/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
        /**
         * Get reports and aggregations for orders.
         * Provides analytics grouped by status, customer, product, date, etc.
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - Report parameters specifying grouping and filters
         * @returns Promise resolving to a ReportsResponse with aggregated data
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Get order counts by status
         * const statusReport = await orders.admin.reports({
         *   collectionId: 'coll_123',
         *   groupByStatus: true
         * })
         * console.log(statusReport.ordersByStatus)
         * // { pending: 45, shipped: 123, completed: 789 }
         *
         * // Get comprehensive analytics
         * const fullReport = await orders.admin.reports({
         *   collectionId: 'coll_123',
         *   groupByStatus: true,
         *   groupByProduct: true,
         *   includeItemStats: true,
         *   createdAfter: '2026-01-01T00:00:00Z'
         * })
         * console.log(fullReport.itemStats?.avgItemsPerOrder)
         *
         * // Get top 10 customers by order count
         * const topCustomers = await orders.admin.reports({
         *   collectionId: 'coll_123',
         *   groupByCustomer: true,
         *   topN: 10
         * })
         * ```
         */
        function reports(named: {
            collectionId: string;
        } & ReportsParams): Promise<ReportsResponse>;
        /**
         * Get comprehensive scan analytics for all tags in an order.
         * Returns scan counts, timestamps, locations, devices, and per-tag summaries.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @returns Promise resolving to an OrderAnalyticsResponse with scan analytics
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const analytics = await orders.admin.getAnalytics('order_abc123', { collectionId: 'coll_123' })
         *
         * if (analytics.analytics) {
         *   console.log(`Total scans: ${analytics.analytics.totalScans}`)
         *   console.log(`Admin scans: ${analytics.analytics.adminScans}`)
         *   console.log(`Created at: ${analytics.analytics.estimatedCreatedAt}`)
         *   console.log(`Unique locations: ${analytics.analytics.uniqueLocations}`)
         *
         *   analytics.analytics.tagSummaries.forEach(tag => {
         *     console.log(`Tag ${tag.tagId}: ${tag.totalScans} scans`)
         *   })
         * }
         * ```
         */
        function getAnalytics(orderId: string, params: {
            collectionId: string;
        }): Promise<OrderAnalyticsResponse>;
        /**
         * Get chronological timeline of all scan events for an order's tags.
         * Supports filtering by date range and admin/customer scans.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param params - Optional filters (`from` / `to` time window, `isAdmin`), plus `limit` and `cursor` for paging
         * @returns Promise resolving to `{ items, nextCursor, orderRef, orderId }`: the scan events, a page at a
         *   time (`limit` says how many, default 1000), with the order they belong to
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // The first page of scan events
         * let timeline = await orders.admin.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123' })
         *
         * timeline.items.forEach(event => {
         *   console.log(`${event.timestamp}: ${event.eventType} by ${event.isAdmin ? 'admin' : 'customer'}`)
         * })
         *
         * // The next page
         * if (timeline.nextCursor) timeline = await orders.admin.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123', cursor: timeline.nextCursor })
         *
         * // Get admin scans only from last week
         * const adminScans = await orders.admin.listTimeline({
         *   collectionId: 'coll_123',
         *   orderId: 'order_abc123',
         *   isAdmin: true,
         *   from: '2026-02-01T00:00:00Z',
         *   limit: 500
         * })
         * ```
         */
        function listTimeline(named: {
            collectionId: string;
            orderId: string;
        } & TimelineRequest): Promise<ListResult<TagScanEvent> & {
            orderRef: string;
            orderId: string;
        }>;
        /**
         * Get location-based scan history for an order's tags.
         * Shows where the order's tags have been scanned.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param params - Optional `limit` and `cursor` for paging
         * @returns Promise resolving to `{ items, nextCursor, orderRef, orderId }`: the scans that have a location,
         *   a page at a time (`limit` says how many, default 1000), with the order they belong to
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * let locations = await orders.admin.listLocationHistory({
         *   collectionId: 'coll_123',
         *   orderId: 'order_abc123',
         *   limit: 100
         * })
         *
         * locations.items.forEach(scan => {
         *   console.log(`${scan.location} at ${scan.timestamp}`)
         * })
         *
         * // The next page
         * if (locations.nextCursor) {
         *   locations = await orders.admin.listLocationHistory({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: locations.nextCursor })
         * }
         * ```
         */
        function listLocationHistory(named: {
            collectionId: string;
            orderId: string;
        } & LocationRequest): Promise<ListResult<LocationScan> & {
            orderRef: string;
            orderId: string;
        }>;
        /**
         * Get analytics summary for multiple orders at once.
         * Efficient way to retrieve scan data for many orders.
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - Request with array of order IDs and optional date filters
         * @returns Promise resolving to a BulkAnalyticsResponse with summaries
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const bulk = await orders.admin.getBulkAnalytics({
         *   collectionId: 'coll_123',
         *   orderIds: ['order_1', 'order_2', 'order_3'],
         *   from: '2026-01-01T00:00:00Z'
         * })
         *
         * bulk.results.forEach(result => {
         *   if (result.analytics) {
         *     console.log(`${result.orderRef}: ${result.analytics.totalScans} scans`)
         *   }
         * })
         * ```
         */
        function getBulkAnalytics(params: {
            collectionId: string;
        } & BulkAnalyticsRequest): Promise<BulkAnalyticsResponse>;
        /**
         * Get collection-wide analytics summary across all orders.
         * Returns daily scan counts and admin activity overview.
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - Optional date range filters
         * @returns Promise resolving to a CollectionSummaryResponse
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Get all-time collection summary
         * const summary = await orders.admin.getCollectionSummary({ collectionId: 'coll_123' })
         *
         * console.log(`Admin activity count: ${summary.adminActivity.count}`)
         * console.log('Scans by day:')
         * summary.scansByDay.forEach(day => {
         *   console.log(`  ${day.date}: ${day.scanCount} scans`)
         * })
         *
         * // Get summary for last 30 days
         * const recentSummary = await orders.admin.getCollectionSummary({
         *   collectionId: 'coll_123',
         *   from: '2026-01-08T00:00:00Z',
         *   to: '2026-02-08T00:00:00Z'
         * })
         * ```
         */
        function getCollectionSummary(named: {
            collectionId: string;
        } & SummaryRequest): Promise<CollectionSummaryResponse>;
    }
}
