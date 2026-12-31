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
// src/api/bookings.ts
// Generic booking objects — see docs/bookings.md.
//
// A call that can be made either way has a plain (public) function and a twin in `bookings.admin`, like
// app.cases / app.records:
//   bookings.admin.get(…) → /admin/... — unconditional (Studio users, your app's own server functions)
//   bookings.get(…)       → /public/... — governed by the app's config: publicCreate.bookings (who may book,
//                   as what status, limits, time rules), ownerActions.bookings (cancel / move /
//                   confirm afterwards) and publicRead.bookings.freebusy.
import { checkArgs } from "../args.js";
import { request, post, patch, del, requestWithOptions } from '../http.js';
import { listQuery } from '../list.js';
import { pickAdmin } from "../adminIf.js";
function basePath(collectionId, appId, admin) {
    const zone = admin ? 'admin' : 'public';
    return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/bookings`;
}
function queryString(params) {
    if (!params)
        return '';
    const parts = [];
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null)
            continue;
        const v = value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join(',') : String(value);
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
    }
    return parts.length ? `?${parts.join('&')}` : '';
}
function tokenHeaders(opts) {
    return (opts === null || opts === void 0 ? void 0 : opts.editToken) ? { 'X-Edit-Token': opts.editToken } : undefined;
}
function refString(r) {
    return typeof r === 'string' ? r : `${r.type}:${r.id}`;
}
/** Bookings: what can be booked and when it is free, making and changing a booking, and the staff side. */
export var bookings;
(function (bookings) {
    /**
     * Book. All claims succeed together or nothing is written; a clash fails with 409
     * (`SLOT_FULL`, `RESOURCE_TAKEN`, `PER_CONTACT_LIMIT`, …). Pass `idempotencyKey` so a retry never
     * books twice.
     *
     * Public (`bookings.create`; `bookings.admin.create` books as the business): the app's `publicCreate.bookings` rules decide the status and limits; an
     * anonymous guest may get `editToken` back (once) to manage the booking later.
     *
     * POST /bookings
     */
    async function create(params) {
        checkArgs("bookings.create({ collectionId, appId, … })", arguments, false);
        const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
        return _create(false, collectionId, appId, input, botCheckToken);
    }
    bookings.create = create;
    async function _create(admin, collectionId, appId, input, botCheckToken) {
        return post(basePath(collectionId, appId, admin), input, botCheckToken ? { 'X-Bot-Check': botCheckToken } : undefined);
    }
    /**
     * The signed-in caller's own bookings (public), a page at a time. Takes the same options as
     * {@link list}, except `contactId` and `companyId`. GET /bookings/mine
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await bookings.mine({ collectionId, appId, from: new Date(), orderBy: [{ startsAt: 'asc' }], limit: 20 })
     * ```
     */
    async function mine(named) {
        checkArgs("bookings.mine({ collectionId, appId, … })", arguments, false);
        const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
        return request(`${basePath(collectionId, appId, false)}/mine${listQuery(params)}`);
    }
    bookings.mine = mine;
    /**
     * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
     * GET /bookings/:bookingId
     */
    async function get(bookingId, params) {
        checkArgs("bookings.get(bookingId, { collectionId, appId, … })", arguments, true);
        const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
        return _get(false, collectionId, appId, bookingId, opts);
    }
    bookings.get = get;
    async function _get(admin, collectionId, appId, bookingId, opts) {
        const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}`;
        const headers = tokenHeaders(opts);
        return headers ? requestWithOptions(path, { method: 'GET', headers }) : request(path);
    }
    /**
     * held / pending / waitlisted → confirmed (idempotent). A held booking whose hold has run out fails
     * with HOLD_EXPIRED. Public: only the booker's own hold, when `ownerActions.bookings.confirm` allows.
     *
     * Paid bookings: a booking waiting for its payment is confirmed by the payment (PAYMENT_REQUIRED
     * otherwise). Admin confirming a REQUEST that has a price turns it into a hold with a pay link for the
     * booker (`payment.link`, emailed through `booking.payment_requested`); `{ payment: 'waive' }` confirms
     * without payment (paid in cash, a free place).
     * POST /bookings/:bookingId/confirm
     */
    async function confirm(bookingId, params) {
        checkArgs("bookings.confirm(bookingId, { collectionId, appId, … })", arguments, true);
        const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
        return _confirm(false, collectionId, appId, bookingId, opts);
    }
    bookings.confirm = confirm;
    async function _confirm(admin, collectionId, appId, bookingId, opts) {
        return post(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/confirm`, (opts === null || opts === void 0 ? void 0 : opts.payment) ? { payment: opts.payment } : {}, tokenHeaders(opts));
    }
    /**
     * Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its
     * cutoff. `reason` is admin-only (public cancels record 'owner').
     *
     * Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund`
     * (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units.
     * POST /bookings/:bookingId/cancel
     */
    async function cancel(bookingId, params) {
        checkArgs("bookings.cancel(bookingId, { collectionId, appId, … })", arguments, true);
        const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
        return _cancel(false, collectionId, appId, bookingId, opts);
    }
    bookings.cancel = cancel;
    async function _cancel(admin, collectionId, appId, bookingId, opts) {
        const body = {};
        if (opts === null || opts === void 0 ? void 0 : opts.reason)
            body.reason = opts.reason;
        if ((opts === null || opts === void 0 ? void 0 : opts.refund) !== undefined)
            body.refund = opts.refund;
        return post(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/cancel`, body, tokenHeaders(opts));
    }
    // ==================== PAID BOOKINGS (docs/bookings.md, "Paid bookings") ====================
    /**
     * Book and pay. The same rules as `create` (public), then the app's `bookingPayments` decide:
     *   - pay now (the rules book as held / confirmed): the booking is held while the person pays on
     *     Stripe's page → go to `checkoutUrl`; Stripe's webhook confirms it.
     *   - a request (the rules book as pending): priced, nothing paid, `checkoutUrl: null`; staff approving it
     *     sends the booker a pay link.
     *   - free (no prices): booked the normal way, `checkoutUrl: null`.
     * Name prices by id (`lines` for ticket types on a slot, `priceId` for an appointment's service); the
     * server sets every amount.
     * POST /bookings/checkout
     */
    async function checkout(params) {
        checkArgs("bookings.checkout({ collectionId, appId, … })", arguments, false);
        const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
        return post(`${basePath(collectionId, appId, false)}/checkout`, input, botCheckToken ? { 'X-Bot-Check': botCheckToken } : undefined);
    }
    bookings.checkout = checkout;
    /**
     * The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address).
     * `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and
     * read again in a moment.
     * GET /bookings/by-session/:sessionId
     */
    async function bySession(sessionId, params) {
        checkArgs("bookings.bySession(sessionId, { collectionId, appId })", arguments, true);
        const { collectionId, appId } = params;
        return request(`${basePath(collectionId, appId, false)}/by-session/${encodeURIComponent(sessionId)}`);
    }
    bookings.bySession = bySession;
    /**
     * An approved request's pay link, for an app with its own pay page (the link in the email goes straight
     * to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`.
     * POST /bookings/:bookingId/pay
     */
    async function pay(bookingId, params) {
        checkArgs("bookings.pay(bookingId, { collectionId, appId, token })", arguments, true);
        const { collectionId, appId, token } = params;
        return post(`${basePath(collectionId, appId, false)}/${encodeURIComponent(bookingId)}/pay`, { token });
    }
    bookings.pay = pay;
    /**
     * Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was).
     * Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time.
     * POST /bookings/:bookingId/move
     */
    async function move(bookingId, params) {
        checkArgs("bookings.move(bookingId, { collectionId, appId, editToken?, … })", arguments, true);
        const { collectionId, appId, editToken } = params, input = __rest(params, ["collectionId", "appId", "editToken"]);
        return _move(false, collectionId, appId, bookingId, input, { editToken });
    }
    bookings.move = move;
    async function _move(admin, collectionId, appId, bookingId, input, opts) {
        return post(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/move`, input, tokenHeaders(opts));
    }
    /**
     * A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing
     * `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs.
     * GET /bookings/:bookingId/tickets
     */
    async function tickets(bookingId, params) {
        checkArgs("bookings.tickets(bookingId, { collectionId, appId, … })", arguments, true);
        const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
        return _tickets(false, collectionId, appId, bookingId, opts);
    }
    bookings.tickets = tickets;
    async function _tickets(admin, collectionId, appId, bookingId, opts) {
        const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/tickets`;
        const headers = tokenHeaders(opts);
        return headers ? requestWithOptions(path, { method: 'GET', headers }) : request(path);
    }
    /**
     * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
     * Public only when the app sets `publicRead.bookings.freebusy: true`.
     * GET /bookings/freebusy
     */
    async function freebusy(params) {
        checkArgs("bookings.freebusy({ collectionId, appId, … })", arguments, false);
        const { collectionId, appId } = params, q = __rest(params, ["collectionId", "appId"]);
        return _freebusy(false, collectionId, appId, q);
    }
    bookings.freebusy = freebusy;
    async function _freebusy(admin, collectionId, appId, q) {
        const params = { resources: q.resources.map(refString).join(','), from: q.from, to: q.to };
        return request(`${basePath(collectionId, appId, admin)}/freebusy${queryString(params)}`);
    }
    // ==================== SLOTS ====================
    /** The times that can be booked: create them (admin), list the open ones, and book or cancel a place. */
    let slots;
    (function (slots_1) {
        /**
         * List slots, a page at a time. Public: open, public slots only, each with `remaining`.
         * `from` / `to` pick the slots in that time; `orderBy` sorts them.
         * GET /bookings/slots
         *
         * @example
         * ```typescript
         * const { items, nextCursor, count } = await bookings.slots.list({
         *   collectionId,
         *   appId,
         *   from, to, available: true, orderBy: [{ startsAt: 'asc' }], limit: 50,
         * })
         * ```
         */
        async function list(named) {
            checkArgs("bookings.slots.list({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
            return _list(false, collectionId, appId, params);
        }
        slots_1.list = list;
        async function _list(admin, collectionId, appId, params) {
            return request(`${basePath(collectionId, appId, admin)}/slots${listQuery(params)}`);
        }
        /** GET /bookings/slots/:slotId */
        async function get(slotId, params) {
            checkArgs("bookings.slots.get(slotId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return _get(false, collectionId, appId, slotId);
        }
        slots_1.get = get;
        async function _get(admin, collectionId, appId, slotId) {
            return request(`${basePath(collectionId, appId, admin)}/slots/${encodeURIComponent(slotId)}`);
        }
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        let admin;
        (function (admin) {
            /** {@link slots.list} through the admin route. */
            async function list(named) {
                checkArgs("bookings.slots.admin.list({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
                return _list(true, collectionId, appId, params);
            }
            admin.list = list;
            /** {@link slots.get} through the admin route. */
            async function get(slotId, params) {
                checkArgs("bookings.slots.admin.get(slotId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return _get(true, collectionId, appId, slotId);
            }
            admin.get = get;
            /** Create a slot (admin). POST /bookings/slots */
            async function create(params) {
                checkArgs("bookings.slots.admin.create({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/slots`, input);
            }
            admin.create = create;
            /** Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch */
            async function createMany(params) {
                checkArgs("bookings.slots.admin.createMany({ collectionId, appId, slots, … })", arguments, false);
                const { collectionId, appId, slots } = params, opts = __rest(params, ["collectionId", "appId", "slots"]);
                return post(`${basePath(collectionId, appId, true)}/slots/batch`, { slots, seriesId: opts === null || opts === void 0 ? void 0 : opts.seriesId });
            }
            admin.createMany = createMany;
            /**
             * Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't
             * change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.
             */
            async function update(slotId, params) {
                checkArgs("bookings.slots.admin.update(slotId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return patch(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`, input);
            }
            admin.update = update;
            /**
             * Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason
             * 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once.
             * Safe to call again. POST /bookings/slots/:slotId/cancel
             */
            async function cancel(slotId, params) {
                checkArgs("bookings.slots.admin.cancel(slotId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}/cancel`, input);
            }
            admin.cancel = cancel;
            /** Delete a slot (admin; refused while places are booked). */
            async function remove(slotId, params) {
                checkArgs("bookings.slots.admin.remove(slotId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return del(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`);
            }
            admin.remove = remove;
        })(admin = slots_1.admin || (slots_1.admin = {}));
        function adminIf(isAdmin) {
            return pickAdmin('bookings.slots', isAdmin, admin, slots);
        }
        slots_1.adminIf = adminIf;
    })(slots = bookings.slots || (bookings.slots = {}));
    // ==================== BLOCKS ====================
    /** Blocked time on a resource with no booking — time off, a closure, maintenance (admin). */
    let blocks;
    (function (blocks) {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
            /** Block out time on a resource so nobody can book it: a holiday or maintenance, for example (admin only). */
            async function create(params) {
                checkArgs("bookings.blocks.admin.create({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/blocks`, input);
            }
            admin.create = create;
            /**
             * The blocks on a resource and/or in a date range (`from` / `to`), a page at a time (`limit`,
             * `cursor`). GET /bookings/blocks
             *
             * @example
             * ```typescript
             * const { items, nextCursor } = await bookings.blocks.admin.list({
             *   collectionId,
             *   appId,
             *   resourceType: 'record', resourceId: 'staff-1', from: '2026-12-01T00:00:00Z', to: '2027-01-01T00:00:00Z', limit: 50,
             * })
             * ```
             */
            async function list(named) {
                checkArgs("bookings.blocks.admin.list({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
                return request(`${basePath(collectionId, appId, true)}/blocks${listQuery(params)}`);
            }
            admin.list = list;
            /** Remove a block, making the time bookable again (admin only). */
            async function remove(blockId, params) {
                checkArgs("bookings.blocks.admin.remove(blockId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return del(`${basePath(collectionId, appId, true)}/blocks/${encodeURIComponent(blockId)}`);
            }
            admin.remove = remove;
        })(admin = blocks.admin || (blocks.admin = {}));
    })(blocks = bookings.blocks || (bookings.blocks = {}));
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link bookings.create} through the admin route. */
        async function create(params) {
            checkArgs("bookings.admin.create({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _create(true, collectionId, appId, input);
        }
        admin.create = create;
        /** {@link bookings.get} through the admin route. */
        async function get(bookingId, params) {
            checkArgs("bookings.admin.get(bookingId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
            return _get(true, collectionId, appId, bookingId, opts);
        }
        admin.get = get;
        /** {@link bookings.confirm} through the admin route. */
        async function confirm(bookingId, params) {
            checkArgs("bookings.admin.confirm(bookingId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
            return _confirm(true, collectionId, appId, bookingId, opts);
        }
        admin.confirm = confirm;
        /** {@link bookings.cancel} through the admin route. */
        async function cancel(bookingId, params) {
            checkArgs("bookings.admin.cancel(bookingId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
            return _cancel(true, collectionId, appId, bookingId, opts);
        }
        admin.cancel = cancel;
        /** {@link bookings.move} through the admin route. */
        async function move(bookingId, params) {
            checkArgs("bookings.admin.move(bookingId, { collectionId, appId, editToken?, … })", arguments, true);
            const { collectionId, appId, editToken } = params, input = __rest(params, ["collectionId", "appId", "editToken"]);
            return _move(true, collectionId, appId, bookingId, input, { editToken });
        }
        admin.move = move;
        /** {@link bookings.freebusy} through the admin route. */
        async function freebusy(params) {
            checkArgs("bookings.admin.freebusy({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, q = __rest(params, ["collectionId", "appId"]);
            return _freebusy(true, collectionId, appId, q);
        }
        admin.freebusy = freebusy;
        /**
         * The standard query on an app's bookings (admin only): filter, sort, page, count and total in one
         * call, reaching into a booking's own fields by path (docs/standard-query.md). To page through
         * bookings with their allocations, use `bookings.admin.list`.
         * POST /admin/collection/:collectionId/app/:appId/bookings/query
         *
         * Fields: id, status, contactId, companyId, startsAt, endsAt, timezone, quantity, flags, cancelReason,
         * seriesId, ref, customId, visibility, productId, proofId, parentType, parentId, holdExpiresAt,
         * cancelledAt, createdAt, updatedAt, and the documents data, owner and admin, reached by path:
         * `"data.room"`. Follows a booking to its `contact`, its `company` and its `product`.
         *
         * ```typescript
         * // How many places are booked next week, by day's status
         * await bookings.admin.query({
         *   collectionId, appId,
         *   where: { startsAt: { gte: '2026-12-21', lt: '2026-12-28' } },
         *   groupBy: ['status'],
         *   aggregates: { bookings: { count: true }, places: { sum: 'quantity' } },
         * })
         * // Who is coming tomorrow
         * await bookings.admin.query({
         *   collectionId, appId,
         *   where: { status: 'confirmed', startsAt: { gte: '2026-12-16', lt: '2026-12-17' } },
         *   orderBy: [{ startsAt: 'asc' }], select: ['ref', 'startsAt', 'quantity'],
         *   expand: { contact: ['firstName', 'lastName', 'email'] },
         * })
         * ```
         */
        async function query(params) {
            checkArgs("bookings.admin.query({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, body = __rest(params, ["collectionId", "appId"]);
            return post(`${basePath(collectionId, appId, true)}/query`, body);
        }
        admin.query = query;
        /**
         * What a bookings query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/app/:appId/bookings/query
         */
        async function queryFields(params) {
            checkArgs("bookings.admin.queryFields({ collectionId, appId })", arguments, false);
            const { collectionId, appId } = params;
            return request(`${basePath(collectionId, appId, true)}/query`);
        }
        admin.queryFields = queryFields;
        /**
         * List bookings (admin), a page at a time. `count` is how many match in all. `from` / `to` pick
         * the bookings overlapping that time; `orderBy` sorts (earliest start first unless you say). There
         * is no public list: a signed-in booker uses {@link mine}. GET /bookings
         *
         * @example
         * ```typescript
         * const from = new Date()
         * let page = await bookings.admin.list({ collectionId, appId, status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50 })
         * page.items      // Booking[]
         * page.count      // how many match in all
         * while (page.nextCursor) {
         *   page = await bookings.admin.list({ collectionId, appId, status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        async function list(named) {
            checkArgs("bookings.admin.list({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
            return request(`${basePath(collectionId, appId, true)}${listQuery(params)}`);
        }
        admin.list = list;
        /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
        async function update(bookingId, params) {
            checkArgs("bookings.admin.update(bookingId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return patch(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}`, input);
        }
        admin.update = update;
        /**
         * Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A
         * refund Stripe can't take now is retried by the platform (`refundPending: true`).
         * POST /bookings/:bookingId/refund
         */
        async function refund(bookingId, params) {
            checkArgs("bookings.admin.refund(bookingId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, opts = __rest(params, ["collectionId", "appId"]);
            return post(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/refund`, opts || {});
        }
        admin.refund = refund;
        /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
        async function extendHold(bookingId, params) {
            checkArgs("bookings.admin.extendHold(bookingId, { collectionId, appId, holdMinutes })", arguments, true);
            const { collectionId, appId, holdMinutes } = params;
            return post(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/extend-hold`, { holdMinutes });
        }
        admin.extendHold = extendHold;
        /** confirmed → completed (admin). */
        async function complete(bookingId, params) {
            checkArgs("bookings.admin.complete(bookingId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return post(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/complete`, {});
        }
        admin.complete = complete;
        /** confirmed → no_show (admin). */
        async function noShow(bookingId, params) {
            checkArgs("bookings.admin.noShow(bookingId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return post(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/no-show`, {});
        }
        admin.noShow = noShow;
        /** Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again. */
        async function reopen(bookingId, params) {
            checkArgs("bookings.admin.reopen(bookingId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return post(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/reopen`, {});
        }
        admin.reopen = reopen;
        /** {@link bookings.tickets} through the admin route: any booking's codes, to print or send again. No links. */
        async function tickets(bookingId, params) {
            checkArgs("bookings.admin.tickets(bookingId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return _tickets(true, collectionId, appId, bookingId);
        }
        admin.tickets = tickets;
        /**
         * The door list a staff phone keeps (admin): the bookings on some slots, or in a time window, each with its
         * ticket codes and who has arrived. Read it whole, then again with `since` for only what changed.
         * Name the app's own fields it needs in `data`; without it none are sent. docs/bookings.md, "At the door".
         * GET /bookings/door
         *
         * @example
         * ```typescript
         * const list = await bookings.admin.door({ collectionId, appId, slotIds: [slotId], data: ['notes'], limit: 500 })
         * const changes = await bookings.admin.door({ collectionId, appId, slotIds: [slotId], data: ['notes'], since: list.since })
         * ```
         */
        async function door(params) {
            checkArgs("bookings.admin.door({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, q = __rest(params, ["collectionId", "appId"]);
            return request(`${basePath(collectionId, appId, true)}/door${queryString(q)}`);
        }
        admin.door = door;
        /**
         * What happened at the door (admin): people let in, marked absent, or a tap taken back. One item with signal, or
         * up to 200 kept on the phone and sent later. Each has its own answer, and sending one again changes nothing.
         * Keep and resend those that answer `try_again`; drop those that answer `invalid`.
         * POST /bookings/arrivals
         *
         * @example
         * ```typescript
         * const { items: [r] } = await bookings.admin.arrivals({
         *   collectionId, appId, device: 'Front door',
         *   items: [{ id: crypto.randomUUID(), type: 'in', code: scanned, slotId }],
         * })
         * if (r.result === 'in') welcome(r.arrived, r.places)
         * ```
         */
        async function arrivals(params) {
            checkArgs("bookings.admin.arrivals({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return post(`${basePath(collectionId, appId, true)}/arrivals`, input);
        }
        admin.arrivals = arrivals;
        /**
         * Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date
         * range (optionally with one person / room), each send hydrated with their booking ({{ booking }}).
         * No segment to make. POST /bookings/message
         */
        async function message(params) {
            checkArgs("bookings.admin.message({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return post(`${basePath(collectionId, appId, true)}/message`, input);
        }
        admin.message = message;
    })(admin = bookings.admin || (bookings.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('bookings', isAdmin, admin, bookings);
    }
    bookings.adminIf = adminIf;
})(bookings || (bookings = {}));
