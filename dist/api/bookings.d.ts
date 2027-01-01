import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { Booking, AdminBooking, BookingSlot, BookingAllocation, BookingInput, BookingUpdateInput, MoveBookingInput, BookingListOptions, SlotInput, SlotUpdateInput, SlotListOptions, BlockInput, BlockListOptions, FreeBusyOptions, FreeBusyResult, BookingAccessOptions, MessageBookersInput, CancelSlotInput, CancelSlotResult, MessageBookersResult, BookingCheckoutInput, BookingCheckoutResult, BookingPayLinkResult, BookingRefundResult, BookingDoorOptions, BookingDoorList, BookingArrivalsInput, BookingArrivalsResult, BookingTickets } from '../types/bookings.js';
import type { ListResult } from '../types/list.js';
import type { BotCheckOptions } from '../types/appObjects.js';
import type { Deleted } from "../types/common.js";
/** Bookings: what can be booked and when it is free, making and changing a booking, and the staff side. */
export declare namespace bookings {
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
    function create(params: {
        collectionId: string;
        appId: string;
    } & BookingInput & BotCheckOptions): Promise<Booking>;
    /**
     * The signed-in caller's own bookings (public), a page at a time. Takes the same options as
     * {@link list}, except `contactId` and `companyId`. GET /bookings/mine
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await bookings.mine({ collectionId, appId, from: new Date(), orderBy: [{ startsAt: 'asc' }], limit: 20 })
     * ```
     */
    function mine(named: {
        collectionId: string;
        appId: string;
    } & Omit<BookingListOptions, 'contactId' | 'companyId'>): Promise<ListResult<Booking>>;
    /**
     * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
     * GET /bookings/:bookingId
     */
    function get(bookingId: string, params: {
        collectionId: string;
        appId: string;
    } & BookingAccessOptions): Promise<Booking>;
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
    function confirm(bookingId: string, params: {
        collectionId: string;
        appId: string;
    } & (BookingAccessOptions & {
        payment?: 'waive';
    })): Promise<Booking>;
    /**
     * Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its
     * cutoff. `reason` is admin-only (public cancels record 'owner').
     *
     * Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund`
     * (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units.
     * POST /bookings/:bookingId/cancel
     */
    function cancel(bookingId: string, params: {
        collectionId: string;
        appId: string;
    } & (BookingAccessOptions & {
        reason?: string;
        refund?: 'full' | 'none' | number;
    })): Promise<Booking>;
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
    function checkout(params: {
        collectionId: string;
        appId: string;
    } & BookingCheckoutInput & BotCheckOptions): Promise<BookingCheckoutResult>;
    /**
     * The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address).
     * `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and
     * read again in a moment.
     * GET /bookings/by-session/:sessionId
     */
    function bySession(sessionId: string, params: {
        collectionId: string;
        appId: string;
    }): Promise<Booking & {
        confirming: boolean;
    }>;
    /**
     * An approved request's pay link, for an app with its own pay page (the link in the email goes straight
     * to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`.
     * POST /bookings/:bookingId/pay
     */
    function pay(bookingId: string, params: {
        collectionId: string;
        appId: string;
        token: string;
    }): Promise<BookingPayLinkResult>;
    /**
     * Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was).
     * Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time.
     * POST /bookings/:bookingId/move
     */
    function move(bookingId: string, params: {
        collectionId: string;
        appId: string;
    } & BookingAccessOptions & MoveBookingInput): Promise<Booking>;
    /**
     * A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing
     * `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs.
     * GET /bookings/:bookingId/tickets
     */
    function tickets(bookingId: string, params: {
        collectionId: string;
        appId: string;
    } & BookingAccessOptions): Promise<BookingTickets>;
    /**
     * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
     * Public only when the app sets `publicRead.bookings.freebusy: true`.
     * GET /bookings/freebusy
     */
    function freebusy(params: {
        collectionId: string;
        appId: string;
    } & FreeBusyOptions): Promise<FreeBusyResult>;
    /** The times that can be booked: create them (admin), list the open ones, and book or cancel a place. */
    namespace slots {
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
        function list(named: {
            collectionId: string;
            appId: string;
        } & SlotListOptions): Promise<ListResult<BookingSlot>>;
        /** GET /bookings/slots/:slotId */
        function get(slotId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<BookingSlot>;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        namespace admin {
            /** {@link slots.list} through the admin route. */
            function list(named: {
                collectionId: string;
                appId: string;
            } & SlotListOptions): Promise<ListResult<BookingSlot>>;
            /** {@link slots.get} through the admin route. */
            function get(slotId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<BookingSlot>;
            /** Create a slot (admin). POST /bookings/slots */
            function create(params: {
                collectionId: string;
                appId: string;
            } & SlotInput): Promise<BookingSlot>;
            /** Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch */
            function createMany(params: {
                collectionId: string;
                appId: string;
                slots: SlotInput[];
            } & {
                seriesId?: string;
            }): Promise<{
                data: BookingSlot[];
            }>;
            /**
             * Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't
             * change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.
             */
            function update(slotId: string, params: {
                collectionId: string;
                appId: string;
            } & SlotUpdateInput): Promise<BookingSlot>;
            /**
             * Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason
             * 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once.
             * Safe to call again. POST /bookings/slots/:slotId/cancel
             */
            function cancel(slotId: string, params: {
                collectionId: string;
                appId: string;
            } & CancelSlotInput): Promise<CancelSlotResult>;
            /** Delete a slot (admin; refused while places are booked). */
            function remove(slotId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<Deleted>;
        }
        /**
         * The admin functions or the public ones, by the `isAdmin` the host passed in:
         * `bookings.slots.adminIf(isAdmin).get(…)`. Always admin is `bookings.slots.admin.get(…)`; always public is
         * `bookings.slots.get(…)`. Only functions both have can be called through it. It makes no request.
         */
        function adminIf(isAdmin: true): typeof admin;
        function adminIf(isAdmin: false): typeof slots;
        function adminIf(isAdmin: boolean): typeof admin | typeof slots;
    }
    /** Blocked time on a resource with no booking — time off, a closure, maintenance (admin). */
    namespace blocks {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /** Block out time on a resource so nobody can book it: a holiday or maintenance, for example (admin only). */
            function create(params: {
                collectionId: string;
                appId: string;
            } & BlockInput): Promise<BookingAllocation>;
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
            function list(named: {
                collectionId: string;
                appId: string;
            } & BlockListOptions): Promise<ListResult<BookingAllocation>>;
            /** Remove a block, making the time bookable again (admin only). */
            function remove(blockId: string, params: {
                collectionId: string;
                appId: string;
            }): Promise<Deleted>;
        }
    }
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    namespace admin {
        /** {@link bookings.create} through the admin route. */
        function create(params: {
            collectionId: string;
            appId: string;
        } & BookingInput): Promise<AdminBooking>;
        /** {@link bookings.get} through the admin route. */
        function get(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & BookingAccessOptions): Promise<AdminBooking>;
        /** {@link bookings.confirm} through the admin route. */
        function confirm(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & (BookingAccessOptions & {
            payment?: 'waive';
        })): Promise<AdminBooking>;
        /** {@link bookings.cancel} through the admin route. */
        function cancel(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & (BookingAccessOptions & {
            reason?: string;
            refund?: 'full' | 'none' | number;
        })): Promise<AdminBooking>;
        /** {@link bookings.move} through the admin route. */
        function move(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & BookingAccessOptions & MoveBookingInput): Promise<AdminBooking>;
        /** {@link bookings.freebusy} through the admin route. */
        function freebusy(params: {
            collectionId: string;
            appId: string;
        } & FreeBusyOptions): Promise<FreeBusyResult>;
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
        function query(params: {
            collectionId: string;
            appId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a bookings query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/app/:appId/bookings/query
         */
        function queryFields(params: {
            collectionId: string;
            appId: string;
        }): Promise<QueryDescription>;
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
        function list(named: {
            collectionId: string;
            appId: string;
        } & BookingListOptions): Promise<ListResult<Booking>>;
        /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
        function update(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & BookingUpdateInput): Promise<Booking>;
        /**
         * Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A
         * refund Stripe can't take now is retried by the platform (`refundPending: true`).
         * POST /bookings/:bookingId/refund
         */
        function refund(bookingId: string, params: {
            collectionId: string;
            appId: string;
        } & {
            amount?: number;
            reason?: string;
        }): Promise<BookingRefundResult>;
        /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
        function extendHold(bookingId: string, params: {
            collectionId: string;
            appId: string;
            holdMinutes: number;
        }): Promise<Booking>;
        /** confirmed → completed (admin). */
        function complete(bookingId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<Booking>;
        /** confirmed → no_show (admin). */
        function noShow(bookingId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<Booking>;
        /** Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again. */
        function reopen(bookingId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<Booking>;
        /** {@link bookings.tickets} through the admin route: any booking's codes, to print or send again. No links. */
        function tickets(bookingId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<BookingTickets>;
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
        function door(params: {
            collectionId: string;
            appId: string;
        } & BookingDoorOptions): Promise<BookingDoorList>;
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
        function arrivals(params: {
            collectionId: string;
            appId: string;
        } & BookingArrivalsInput): Promise<BookingArrivalsResult>;
        /**
         * Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date
         * range (optionally with one person / room), each send hydrated with their booking ({{ booking }}).
         * No segment to make. POST /bookings/message
         */
        function message(params: {
            collectionId: string;
            appId: string;
        } & MessageBookersInput): Promise<MessageBookersResult>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `bookings.adminIf(isAdmin).get(…)`. Always admin is `bookings.admin.get(…)`; always public is
     * `bookings.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof bookings;
    function adminIf(isAdmin: boolean): typeof admin | typeof bookings;
}
