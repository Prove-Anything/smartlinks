import type { Booking, AdminBooking, BookingSlot, BookingAllocation, CreateBookingInput, UpdateBookingInput, MoveBookingInput, BookingListOptions, CreateSlotInput, UpdateSlotInput, SlotListOptions, CreateBlockInput, BlockListOptions, FreeBusyQuery, FreeBusyResponse, BookingAccessOptions, MessageBookersInput, CancelSlotInput, CancelSlotResult, MessageBookersResult, BookingCheckoutInput, BookingCheckoutResult, BookingPayLinkResult, BookingRefundResult } from '../types/bookings.js';
import type { ListResult } from '../types/list.js';
import type { Deleted } from "../types/common.js";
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
    function create(collectionId: string, appId: string, input: CreateBookingInput): Promise<Booking>;
    /**
     * List bookings (admin), a page at a time. `count` is how many match in all. `from` / `to` pick
     * the bookings overlapping that time; `orderBy` sorts (earliest start first unless you say). There
     * is no public list: a signed-in booker uses {@link mine}. GET /bookings
     *
     * @example
     * ```typescript
     * const from = new Date()
     * let page = await bookings.list(collectionId, appId, { status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50 })
     * page.items      // Booking[]
     * page.count      // how many match in all
     * while (page.nextCursor) {
     *   page = await bookings.list(collectionId, appId, { status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    function list(collectionId: string, appId: string, params?: BookingListOptions): Promise<ListResult<Booking>>;
    /**
     * The signed-in caller's own bookings (public), a page at a time. Takes the same options as
     * {@link list}, except `contactId`. GET /bookings/mine
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await bookings.mine(collectionId, appId, { from: new Date(), orderBy: [{ startsAt: 'asc' }], limit: 20 })
     * ```
     */
    function mine(collectionId: string, appId: string, params?: Omit<BookingListOptions, 'contactId'>): Promise<ListResult<Booking>>;
    /**
     * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
     * GET /bookings/:bookingId
     */
    function get(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions): Promise<Booking>;
    /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
    function update(collectionId: string, appId: string, bookingId: string, input: UpdateBookingInput): Promise<Booking>;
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
    function confirm(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & {
        payment?: 'waive';
    }): Promise<Booking>;
    /**
     * Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its
     * cutoff. `reason` is admin-only (public cancels record 'owner').
     *
     * Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund`
     * (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units.
     * POST /bookings/:bookingId/cancel
     */
    function cancel(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & {
        reason?: string;
        refund?: 'full' | 'none' | number;
    }): Promise<Booking>;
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
    function checkout(collectionId: string, appId: string, input: BookingCheckoutInput): Promise<BookingCheckoutResult>;
    /**
     * The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address).
     * `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and
     * read again in a moment.
     * GET /bookings/by-session/:sessionId
     */
    function bySession(collectionId: string, appId: string, sessionId: string): Promise<Booking & {
        confirming: boolean;
    }>;
    /**
     * An approved request's pay link, for an app with its own pay page (the link in the email goes straight
     * to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`.
     * POST /bookings/:bookingId/pay
     */
    function pay(collectionId: string, appId: string, bookingId: string, token: string): Promise<BookingPayLinkResult>;
    /**
     * Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A
     * refund Stripe can't take now is retried by the platform (`refundPending: true`).
     * POST /bookings/:bookingId/refund
     */
    function refund(collectionId: string, appId: string, bookingId: string, opts?: {
        amount?: number;
        reason?: string;
    }): Promise<BookingRefundResult>;
    /**
     * Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was).
     * Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time.
     * POST /bookings/:bookingId/move
     */
    function move(collectionId: string, appId: string, bookingId: string, input: MoveBookingInput, opts?: BookingAccessOptions): Promise<Booking>;
    /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
    function extendHold(collectionId: string, appId: string, bookingId: string, holdMinutes: number): Promise<Booking>;
    /** confirmed → completed (admin). */
    function complete(collectionId: string, appId: string, bookingId: string): Promise<Booking>;
    /** confirmed → no_show (admin). */
    function noShow(collectionId: string, appId: string, bookingId: string): Promise<Booking>;
    /**
     * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
     * Public only when the app sets `publicRead.bookings.freebusy: true`.
     * GET /bookings/freebusy
     */
    function freebusy(collectionId: string, appId: string, q: FreeBusyQuery): Promise<FreeBusyResponse>;
    /**
     * Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date
     * range (optionally with one person / room), each send hydrated with their booking ({{ booking }}).
     * No segment to make. POST /bookings/message
     */
    function message(collectionId: string, appId: string, input: MessageBookersInput): Promise<MessageBookersResult>;
    namespace slots {
        /** Create a slot (admin). POST /bookings/slots */
        function create(collectionId: string, appId: string, input: CreateSlotInput): Promise<BookingSlot>;
        /** Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch */
        function createMany(collectionId: string, appId: string, slots: CreateSlotInput[], opts?: {
            seriesId?: string;
        }): Promise<{
            data: BookingSlot[];
        }>;
        /**
         * List slots, a page at a time. Public: open, public slots only, each with `remaining`.
         * `from` / `to` pick the slots in that time; `orderBy` sorts them.
         * GET /bookings/slots
         *
         * @example
         * ```typescript
         * const { items, nextCursor, count } = await bookings.slots.list(collectionId, appId, {
         *   from, to, available: true, orderBy: [{ startsAt: 'asc' }], limit: 50,
         * })
         * ```
         */
        function list(collectionId: string, appId: string, params?: SlotListOptions): Promise<ListResult<BookingSlot>>;
        /** GET /bookings/slots/:slotId */
        function get(collectionId: string, appId: string, slotId: string): Promise<BookingSlot>;
        /**
         * Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't
         * change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.
         */
        function update(collectionId: string, appId: string, slotId: string, input: UpdateSlotInput): Promise<BookingSlot>;
        /**
         * Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason
         * 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once.
         * Safe to call again. POST /bookings/slots/:slotId/cancel
         */
        function cancel(collectionId: string, appId: string, slotId: string, input?: CancelSlotInput): Promise<CancelSlotResult>;
        /** Delete a slot (admin; refused while places are booked). */
        function remove(collectionId: string, appId: string, slotId: string): Promise<Deleted>;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        namespace admin {
            /** {@link slots.list} through the admin route. */
            function list(collectionId: string, appId: string, params?: SlotListOptions): Promise<ListResult<BookingSlot>>;
            /** {@link slots.get} through the admin route. */
            function get(collectionId: string, appId: string, slotId: string): Promise<BookingSlot>;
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
        function create(collectionId: string, appId: string, input: CreateBlockInput): Promise<BookingAllocation>;
        /**
         * The blocks on a resource and/or in a date range (`from` / `to`), a page at a time (`limit`,
         * `cursor`). GET /bookings/blocks
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await bookings.blocks.list(collectionId, appId, {
         *   resourceType: 'record', resourceId: 'staff-1', from: '2026-12-01T00:00:00Z', to: '2027-01-01T00:00:00Z', limit: 50,
         * })
         * ```
         */
        function list(collectionId: string, appId: string, params?: BlockListOptions): Promise<ListResult<BookingAllocation>>;
        function remove(collectionId: string, appId: string, blockId: string): Promise<Deleted>;
    }
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    namespace admin {
        /** {@link bookings.create} through the admin route. */
        function create(collectionId: string, appId: string, input: CreateBookingInput): Promise<AdminBooking>;
        /** {@link bookings.get} through the admin route. */
        function get(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions): Promise<AdminBooking>;
        /** {@link bookings.confirm} through the admin route. */
        function confirm(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & {
            payment?: 'waive';
        }): Promise<AdminBooking>;
        /** {@link bookings.cancel} through the admin route. */
        function cancel(collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & {
            reason?: string;
            refund?: 'full' | 'none' | number;
        }): Promise<AdminBooking>;
        /** {@link bookings.move} through the admin route. */
        function move(collectionId: string, appId: string, bookingId: string, input: MoveBookingInput, opts?: BookingAccessOptions): Promise<AdminBooking>;
        /** {@link bookings.freebusy} through the admin route. */
        function freebusy(collectionId: string, appId: string, q: FreeBusyQuery): Promise<FreeBusyResponse>;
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
