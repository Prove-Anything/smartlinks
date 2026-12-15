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
// src/api/order.ts
import { checkArgs, checkNotSearch } from "../args.js";
import { request, post, put, del, requestWithOptions } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Order Management API
 *
 * Group scanned tags, proofs, or serial numbers into orders with flexible metadata.
 * Designed for fulfillment, shipping, batch processing, and audit trails.
 */
// The order search's own words. None is part of the standard query, so `orders.query` refuses a call that
// passes one: it is a search written before 3.0.0-alpha.14, when `orders.query` did not exist under that
// meaning (it was the search until alpha.13).
const SEARCH_WORDS = ['query', 'createdAt', 'updatedAt', 'includeItems', 'offset'];
export var orders;
(function (orders) {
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
     * const order = await orders.create({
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
    async function create(params) {
        checkArgs("orders.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders`;
        return post(path, data);
    }
    orders.create = create;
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
     * const order = await orders.get('order_abc123', { collectionId: 'coll_123' })
     * console.log(`Order has ${order.itemCount} items`)
     *
     * // Get order with items
     * const orderWithItems = await orders.get('order_abc123', { collectionId: 'coll_123', includeItems: true })
     * console.log(orderWithItems.items) // Items array available
     * ```
     */
    async function get(orderId, named) {
        checkArgs("orders.get(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const queryParams = new URLSearchParams();
        if (params === null || params === void 0 ? void 0 : params.includeItems)
            queryParams.append('includeItems', 'true');
        const query = queryParams.toString();
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}${query ? `?${query}` : ''}`;
        return request(path);
    }
    orders.get = get;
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
     * const updated = await orders.update('order_abc123', {
     *   collectionId: 'coll_123',
     *   status: 'shipped',
     *   metadata: {
     *     trackingNumber: '1Z999AA10123456784',
     *     shippedAt: '2026-02-02T14:30:00Z'
     *   }
     * })
     * ```
     */
    async function update(orderId, params) {
        checkArgs("orders.update(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}`;
        return put(path, data);
    }
    orders.update = update;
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
     * await orders.remove('order_abc123', { collectionId: 'coll_123' })
     * ```
     */
    async function remove(orderId, params) {
        checkArgs("orders.remove(orderId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}`;
        return del(path);
    }
    orders.remove = remove;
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
     * const { items } = await orders.list({ collectionId: 'coll_123' })
     *
     * // List with filters, page by page
     * let page = await orders.list({ collectionId: 'coll_123', status: 'pending', limit: 50 })
     * while (page.nextCursor) {
     *   page = await orders.list({ collectionId: 'coll_123', status: 'pending', limit: 50, cursor: page.nextCursor })
     * }
     *
     * // Filter by customer with items
     * const customerOrders = await orders.list({
     *   collectionId: 'coll_123',
     *   customerId: 'CUST-789',
     *   expand: ['items']
     * })
     *
     * // Purchase orders from one supplier
     * const purchases = await orders.list({ collectionId: 'coll_123', direction: 'purchase', partyId: supplierId })
     * ```
     */
    async function list(named) {
        checkArgs("orders.list({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders${listQuery(params)}`;
        return request(path);
    }
    orders.list = list;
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
     * const page1 = await orders.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100 })
     *
     * // Get next page
     * if (page1.nextCursor) {
     *   const page2 = await orders.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: page1.nextCursor })
     * }
     * ```
     */
    async function listItems(named) {
        checkArgs("orders.listItems({ collectionId, orderId, … })", arguments, false);
        const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items${listQuery(params)}`;
        return request(path);
    }
    orders.listItems = listItems;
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
     * const updated = await orders.addItems('order_abc123', {
     *   collectionId: 'coll_123',
     *   items: [
     *     { itemType: 'tag', itemId: 'TAG003' },
     *     { itemType: 'proof', itemId: 'proof_xyz' }
     *   ]
     * })
     * console.log(`Order now has ${updated.itemCount} items`)
     * ```
     */
    async function addItems(orderId, params) {
        checkArgs("orders.addItems(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items`;
        return post(path, data);
    }
    orders.addItems = addItems;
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
     * const updated = await orders.removeItems('order_abc123', {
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
     * await orders.lineDone(lineId, { collectionId: 'coll_123', orderId, by: 20 })
     * ```
     */
    async function lineDone(itemId, params) {
        checkArgs("orders.lineDone(itemId, { collectionId, orderId, by })", arguments, true);
        const { collectionId, orderId, by } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/done`;
        return post(path, { by });
    }
    orders.lineDone = lineDone;
    async function removeItems(orderId, params) {
        checkArgs("orders.removeItems(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items`;
        // DELETE with body requires requestWithOptions since del() doesn't send body
        return requestWithOptions(path, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    }
    orders.removeItems = removeItems;
    function validateOrderQuery(data) {
        const query = data.query;
        if (!query)
            return;
        if ((query.batchId || query.variantId) && !query.productId) {
            throw new Error('query.productId is required when using query.batchId or query.variantId');
        }
    }
    /**
     * Advanced query for orders with order-level and item-level filtering.
     * More powerful than the basic list() function.
     *
     * @param collectionId - Identifier of the parent collection
     * @param data - The filters (`query`), plus `orderBy`, the date ranges `createdAt` / `updatedAt`,
     *   `expand: ['items']`, and `limit` and `cursor` for paging. These all sit beside `query`, not inside it.
     * @returns Promise resolving to `{ items, nextCursor }`: the matching orders, and the cursor for the next page (null on the last)
     * @throws ErrorResponse if the request fails
     *
     * @example
     * ```typescript
     * // Find pending orders created in January 2026, newest first
     * const result = await orders.search({
     *   collectionId: 'coll_123',
     *   query: { status: 'pending' },
     *   createdAt: { gte: '2026-01-01T00:00:00Z', lte: '2026-02-01T00:00:00Z' },
     *   orderBy: [{ createdAt: 'desc' }],
     *   limit: 50
     * })
     * console.log(result.items.length)
     *
     * // The next page: the same query with the cursor
     * if (result.nextCursor) {
     *   const next = await orders.search({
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
     * const highPriority = await orders.search({
     *   collectionId: 'coll_123',
     *   query: {
     *     metadata: { priority: 'high' },
     *     minItemCount: 10,
     *     maxItemCount: 100
     *   },
     *   expand: ['items']
     * })
     *
     * // Find orders containing a specific product batch
     * const batchOrders = await orders.search({
     *   collectionId: 'coll_123',
     *   query: {
     *     productId: 'prod_789',
     *     batchId: 'BATCH-2024-001'
     *   },
     *   expand: ['items']
     * })
     *
     * // Find an order containing one of several specific items
     * const matched = await orders.search({
     *   collectionId: 'coll_123',
     *   query: {
     *     items: [
     *       { itemType: 'tag', itemId: 'TAG001' },
     *       { itemType: 'serial', itemId: 'SN12345' }
     *     ]
     *   },
     *   expand: ['items']
     * })
     * ```
     */
    async function search(params) {
        checkArgs("orders.search({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        validateOrderQuery(data);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/search`;
        return post(path, data);
    }
    orders.search = search;
    /**
     * The standard query on orders (admin only): filter, sort, page, count and total in one call, the
     * same as on every resource that has `query` (docs/standard-query.md). For the order search (an order
     * holding a given tag, proof or serial), see `orders.search`.
     * POST /admin/collection/:collectionId/orders/query
     *
     * Fields: id, orderRef, status, direction, source, contactId, customerId, partyId, currency,
     * itemCount, subtotal, shipping, tax, discount, total, refunded, discountCodeId, paidAt, dueAt,
     * createdAt, updatedAt, and `metadata` by path (`"metadata.channel"`). Money is in minor units
     * (1299 is 12.99). A Shop order has source `"shop"`; it is `pending` until paid. Follows an order
     * to its `contact`. Its lines are `orders.items.query`.
     *
     * ```typescript
     * // What the shop took this month, and from how many orders
     * await orders.query({
     *   collectionId,
     *   where: { source: 'shop', paidAt: { gte: '2026-12-01' } },
     *   groupBy: ['currency'],
     *   aggregates: { taken: { sum: 'total' }, orders: { count: true } },
     * })
     * // The ten latest paid orders, with who bought
     * await orders.query({
     *   collectionId,
     *   where: { status: { in: ['paid', 'fulfilled'] } },
     *   orderBy: [{ paidAt: 'desc' }], limit: 10,
     *   select: ['orderRef', 'total', 'currency', 'paidAt'],
     *   expand: { contact: ['firstName', 'email'] },
     * })
     * ```
     */
    async function query(params) {
        checkArgs("orders.query({ collectionId, … })", arguments, false);
        checkNotSearch('orders.query', 'orders.search', params, SEARCH_WORDS);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/query`;
        return post(path, body);
    }
    orders.query = query;
    /**
     * What an orders query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/orders/query
     */
    async function queryFields(params) {
        checkArgs("orders.queryFields({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/query`;
        return request(path);
    }
    orders.queryFields = queryFields;
    /** Order lines: what is on the orders. */
    let items;
    (function (items) {
        /**
         * The standard query on order lines (admin only): what sold, how many and for how much, across
         * every order of the collection in one call (docs/standard-query.md). To read one order's lines,
         * use `orders.listItems`.
         * POST /admin/collection/:collectionId/orders/items/query
         *
         * Fields: id, orderId, itemType, itemId, productId, variantId, batchId, quantity, unit,
         * quantityDone, quantityRefunded, unitAmount, lineTotal, discount, delivery, dueAt, createdAt,
         * `metadata` by path, and its order's orderStatus, orderSource, orderDirection, orderPaidAt and
         * orderContactId. Money is in minor units. Follows a line to its `order` and its `product`.
         *
         * ```typescript
         * // The best sellers: units and money by product, on paid orders only
         * await orders.items.query({
         *   collectionId,
         *   where: { orderStatus: { in: ['paid', 'fulfilled'] } },
         *   groupBy: ['productId'],
         *   aggregates: { units: { sum: 'quantity' }, money: { sum: 'lineTotal' } },
         * })
         * ```
         */
        async function query(params) {
            checkArgs("orders.items.query({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/items/query`;
            return post(path, body);
        }
        items.query = query;
        /**
         * What an order lines query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/orders/items/query
         */
        async function queryFields(params) {
            checkArgs("orders.items.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/items/query`;
            return request(path);
        }
        items.queryFields = queryFields;
    })(items = orders.items || (orders.items = {}));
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
     * const statusReport = await orders.reports({
     *   collectionId: 'coll_123',
     *   groupByStatus: true
     * })
     * console.log(statusReport.ordersByStatus)
     * // { pending: 45, shipped: 123, completed: 789 }
     *
     * // Get comprehensive analytics
     * const fullReport = await orders.reports({
     *   collectionId: 'coll_123',
     *   groupByStatus: true,
     *   groupByProduct: true,
     *   includeItemStats: true,
     *   createdAfter: '2026-01-01T00:00:00Z'
     * })
     * console.log(fullReport.itemStats?.avgItemsPerOrder)
     *
     * // Get top 10 customers by order count
     * const topCustomers = await orders.reports({
     *   collectionId: 'coll_123',
     *   groupByCustomer: true,
     *   topN: 10
     * })
     * ```
     */
    async function reports(named) {
        checkArgs("orders.reports({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const queryParams = new URLSearchParams();
        if (params === null || params === void 0 ? void 0 : params.groupByStatus)
            queryParams.append('groupByStatus', 'true');
        if (params === null || params === void 0 ? void 0 : params.groupByCollection)
            queryParams.append('groupByCollection', 'true');
        if (params === null || params === void 0 ? void 0 : params.groupByCustomer)
            queryParams.append('groupByCustomer', 'true');
        if (params === null || params === void 0 ? void 0 : params.groupByDate)
            queryParams.append('groupByDate', 'true');
        if (params === null || params === void 0 ? void 0 : params.groupByItemType)
            queryParams.append('groupByItemType', 'true');
        if (params === null || params === void 0 ? void 0 : params.groupByProduct)
            queryParams.append('groupByProduct', 'true');
        if (params === null || params === void 0 ? void 0 : params.includeItemStats)
            queryParams.append('includeItemStats', 'true');
        if ((params === null || params === void 0 ? void 0 : params.includeCount) !== undefined)
            queryParams.append('includeCount', params.includeCount.toString());
        if (params === null || params === void 0 ? void 0 : params.topN)
            queryParams.append('topN', params.topN.toString());
        if (params === null || params === void 0 ? void 0 : params.status)
            queryParams.append('status', params.status);
        if (params === null || params === void 0 ? void 0 : params.createdAfter)
            queryParams.append('createdAfter', params.createdAfter);
        if (params === null || params === void 0 ? void 0 : params.createdBefore)
            queryParams.append('createdBefore', params.createdBefore);
        const query = queryParams.toString();
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/reports${query ? `?${query}` : ''}`;
        return request(path);
    }
    orders.reports = reports;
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
     * const analytics = await orders.getAnalytics('order_abc123', { collectionId: 'coll_123' })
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
    async function getAnalytics(orderId, params) {
        checkArgs("orders.getAnalytics(orderId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}`;
        return post(path, {});
    }
    orders.getAnalytics = getAnalytics;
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
     * let timeline = await orders.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123' })
     *
     * timeline.items.forEach(event => {
     *   console.log(`${event.timestamp}: ${event.eventType} by ${event.isAdmin ? 'admin' : 'customer'}`)
     * })
     *
     * // The next page
     * if (timeline.nextCursor) timeline = await orders.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123', cursor: timeline.nextCursor })
     *
     * // Get admin scans only from last week
     * const adminScans = await orders.listTimeline({
     *   collectionId: 'coll_123',
     *   orderId: 'order_abc123',
     *   isAdmin: true,
     *   from: '2026-02-01T00:00:00Z',
     *   limit: 500
     * })
     * ```
     */
    async function listTimeline(named) {
        checkArgs("orders.listTimeline({ collectionId, orderId, … })", arguments, false);
        const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}/timeline`;
        return post(path, params || {});
    }
    orders.listTimeline = listTimeline;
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
     * let locations = await orders.listLocationHistory({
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
     *   locations = await orders.listLocationHistory({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: locations.nextCursor })
     * }
     * ```
     */
    async function listLocationHistory(named) {
        checkArgs("orders.listLocationHistory({ collectionId, orderId, … })", arguments, false);
        const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}/locations`;
        return post(path, params || {});
    }
    orders.listLocationHistory = listLocationHistory;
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
     * const bulk = await orders.getBulkAnalytics({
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
    async function getBulkAnalytics(params) {
        checkArgs("orders.getBulkAnalytics({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/bulk`;
        return post(path, data);
    }
    orders.getBulkAnalytics = getBulkAnalytics;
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
     * const summary = await orders.getCollectionSummary({ collectionId: 'coll_123' })
     *
     * console.log(`Admin activity count: ${summary.adminActivity.count}`)
     * console.log('Scans by day:')
     * summary.scansByDay.forEach(day => {
     *   console.log(`  ${day.date}: ${day.scanCount} scans`)
     * })
     *
     * // Get summary for last 30 days
     * const recentSummary = await orders.getCollectionSummary({
     *   collectionId: 'coll_123',
     *   from: '2026-01-08T00:00:00Z',
     *   to: '2026-02-08T00:00:00Z'
     * })
     * ```
     */
    async function getCollectionSummary(named) {
        checkArgs("orders.getCollectionSummary({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/summary`;
        return post(path, params || {});
    }
    orders.getCollectionSummary = getCollectionSummary;
})(orders || (orders = {}));
