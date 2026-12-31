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
import { checkArgs, checkNotSearch, searchBody } from "../args.js";
import { request, post, put, del, requestWithOptions } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Order Management API
 *
 * Group scanned tags, proofs, or serial numbers into orders with flexible metadata.
 * Designed for fulfillment, shipping, batch processing, and audit trails.
 */
// The order search's own words. None is part of the standard query, so `orders.admin.query` refuses a call that
// passes one: it is a search written before 3.0.0-alpha.14, when `orders.admin.query` did not exist under that
// meaning (it was the search until alpha.13).
const SEARCH_WORDS = ['query', 'filter', 'createdAt', 'updatedAt', 'includeItems', 'offset'];
/** Orders: what was bought, by whom, and the tags or items handed over for each line. */
export var orders;
(function (orders) {
    function validateOrderQuery(data) {
        const query = data.filter;
        if (!query)
            return;
        if ((query.batchId || query.variantId) && !query.productId) {
            throw new Error('filter.productId is required when using filter.batchId or filter.variantId');
        }
    }
    /** Order lines: what is on the orders. */
    let items;
    (function (items) {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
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
            async function query(params) {
                checkArgs("orders.items.admin.query({ collectionId, … })", arguments, false);
                const { collectionId } = params, body = __rest(params, ["collectionId"]);
                const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/items/query`;
                return post(path, body);
            }
            admin.query = query;
            /**
             * What an order lines query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/orders/items/query
             */
            async function queryFields(params) {
                checkArgs("orders.items.admin.queryFields({ collectionId })", arguments, false);
                const { collectionId } = params;
                const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/items/query`;
                return request(path);
            }
            admin.queryFields = queryFields;
        })(admin = items.admin || (items.admin = {}));
    })(items = orders.items || (orders.items = {}));
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * Create a new order with items.
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - Order creation data including items
         * @returns Promise resolving to a Order object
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
        async function create(params) {
            checkArgs("orders.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Get a single order by ID.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param params - Optional parameters (includeItems)
         * @returns Promise resolving to a Order object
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
        async function get(orderId, named) {
            checkArgs("orders.admin.get(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const queryParams = new URLSearchParams();
            if (params === null || params === void 0 ? void 0 : params.includeItems)
                queryParams.append('includeItems', 'true');
            const query = queryParams.toString();
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}${query ? `?${query}` : ''}`;
            return request(path);
        }
        admin.get = get;
        /**
         * Update order status or metadata.
         * Items are managed separately via addItems/removeItems.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Update data (only include fields to update)
         * @returns Promise resolving to an Order object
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
         *
         * **Merges:** `metadata` is merged into the stored one, key by key (one level). Every other field you send replaces what was there.
         */
        async function update(orderId, params) {
            checkArgs("orders.admin.update(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}`;
            return put(path, data);
        }
        admin.update = update;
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
        async function remove(orderId, params) {
            checkArgs("orders.admin.remove(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}`;
            return del(path);
        }
        admin.remove = remove;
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
        async function list(named) {
            checkArgs("orders.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders${listQuery(params)}`;
            return request(path);
        }
        admin.list = list;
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
        async function listItems(named) {
            checkArgs("orders.admin.listItems({ collectionId, orderId, … })", arguments, false);
            const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items${listQuery(params)}`;
            return request(path);
        }
        admin.listItems = listItems;
        /**
         * Add additional items to an existing order.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Items to add
         * @returns Promise resolving to an Order object (updated order)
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
        async function addItems(orderId, params) {
            checkArgs("orders.admin.addItems(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items`;
            return post(path, data);
        }
        admin.addItems = addItems;
        /**
         * Remove specific items from an order.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @param data - Item IDs to remove
         * @returns Promise resolving to a Order object (updated order)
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
        async function lineDone(itemId, params) {
            checkArgs("orders.admin.lineDone(itemId, { collectionId, orderId, by })", arguments, true);
            const { collectionId, orderId, by } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/done`;
            return post(path, { by });
        }
        admin.lineDone = lineDone;
        /** Take lines off an order (admin only). */
        async function removeItems(orderId, params) {
            checkArgs("orders.admin.removeItems(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/${encodeURIComponent(orderId)}/items`;
            // DELETE with body requires requestWithOptions since del() doesn't send body
            return requestWithOptions(path, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }
        admin.removeItems = removeItems;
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
        async function search(params) {
            checkArgs("orders.admin.search({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const body = searchBody("orders.admin.search({ collectionId, filter?, … })", data);
            validateOrderQuery(data);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/search`;
            return post(path, body);
        }
        admin.search = search;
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
        async function query(params) {
            checkArgs("orders.admin.query({ collectionId, … })", arguments, false);
            checkNotSearch('orders.admin.query', 'orders.admin.search', params, SEARCH_WORDS);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/query`;
            return post(path, body);
        }
        admin.query = query;
        /**
         * What an orders query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/orders/query
         */
        async function queryFields(params) {
            checkArgs("orders.admin.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/query`;
            return request(path);
        }
        admin.queryFields = queryFields;
        /**
         * Get reports and aggregations for orders.
         * Provides analytics grouped by status, customer, product, date, etc.
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - Report parameters specifying grouping and filters
         * @returns Promise resolving to a ReportsResult with aggregated data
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
        async function reports(named) {
            checkArgs("orders.admin.reports({ collectionId, … })", arguments, false);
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
        admin.reports = reports;
        /**
         * Get comprehensive scan analytics for all tags in an order.
         * Returns scan counts, timestamps, locations, devices, and per-tag summaries.
         *
         * @param collectionId - Identifier of the parent collection
         * @param orderId - Order ID
         * @returns Promise resolving to an OrderAnalyticsResult with scan analytics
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
        async function getAnalytics(orderId, params) {
            checkArgs("orders.admin.getAnalytics(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}`;
            return post(path, {});
        }
        admin.getAnalytics = getAnalytics;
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
        async function listTimeline(named) {
            checkArgs("orders.admin.listTimeline({ collectionId, orderId, … })", arguments, false);
            const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}/timeline`;
            return post(path, params || {});
        }
        admin.listTimeline = listTimeline;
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
        async function listLocationHistory(named) {
            checkArgs("orders.admin.listLocationHistory({ collectionId, orderId, … })", arguments, false);
            const { collectionId, orderId } = named, params = __rest(named, ["collectionId", "orderId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/${encodeURIComponent(orderId)}/locations`;
            return post(path, params || {});
        }
        admin.listLocationHistory = listLocationHistory;
        /**
         * Get analytics summary for multiple orders at once.
         * Efficient way to retrieve scan data for many orders.
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - Request with array of order IDs and optional date filters
         * @returns Promise resolving to a BulkAnalyticsResult with summaries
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
        async function getBulkAnalytics(params) {
            checkArgs("orders.admin.getBulkAnalytics({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/bulk`;
            return post(path, data);
        }
        admin.getBulkAnalytics = getBulkAnalytics;
        /**
         * Get collection-wide analytics summary across all orders.
         * Returns daily scan counts and admin activity overview.
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - Optional date range filters
         * @returns Promise resolving to a CollectionSummaryResult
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
        async function getCollectionSummary(named) {
            checkArgs("orders.admin.getCollectionSummary({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/orders/analytics/summary`;
            return post(path, params || {});
        }
        admin.getCollectionSummary = getCollectionSummary;
    })(admin = orders.admin || (orders.admin = {}));
})(orders || (orders = {}));
