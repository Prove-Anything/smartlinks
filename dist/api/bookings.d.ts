import type { Booking, BookingSlot, BookingAllocation, CreateBookingInput, UpdateBookingInput, MoveBookingInput, BookingListQueryParams, CreateSlotInput, UpdateSlotInput, SlotListQueryParams, CreateBlockInput, BlockListQueryParams, FreeBusyQuery, FreeBusyResponse, BookingAccessOptions, MessageBookersInput, CancelSlotInput, CancelSlotResult, MessageBookersResult, BookingCheckoutInput, BookingCheckoutResult, BookingPayLinkResult, BookingRefundResult, BookingDoorOptions, BookingDoorList, BookingArrivalsInput, BookingArrivalsResult, BookingTickets } from '../types/bookings.js';
import type { PaginatedResponse } from '../types/appObjects.js';
export declare namespace bookings {
    /**
     * Book. All claims succeed together or nothing is written; a clash fails with 409
     * (`SLOT_FULL`, `RESOURCE_TAKEN`, `PER_CONTACT_LIMIT`, …). Pass `idempotencyKey` so a retry never
     * books twice.
     *
     * Public (admin = false): the app's `publicCreate.bookings` rules decide the status and limits; an
     * anonymous guest may get `editToken` back (once) to manage the booking later.
     *
     * POST /bookings
     */
    function create(collectionId: string, appId: string, input: CreateBookingInput, admin?: boolean): Promise<Booking>;
    /** List bookings (admin). GET /bookings */
    function list(collectionId: string, appId: string, params?: BookingListQueryParams, admin?: boolean): Promise<PaginatedResponse<Booking>>;
    /** The signed-in caller's own bookings (public). GET /bookings/mine */
    function mine(collectionId: string, appId: string, params?: BookingListQueryParams): Promise<PaginatedResponse<Booking>>;
    /**
     * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
     * GET /bookings/:bookingId
     */
    function get(collectionId: string, appId: string, bookingId: string, admin?: boolean, opts?: BookingAccessOptions): Promise<Booking>;
    /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
    function update(collectionId: string, appId: string, bookingId: string, input: UpdateBookingInput, admin?: boolean): Promise<Booking>;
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
    function confirm(collectionId: string, appId: string, bookingId: string, admin?: boolean, opts?: BookingAccessOptions & {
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
    function cancel(collectionId: string, appId: string, bookingId: string, admin?: boolean, opts?: BookingAccessOptions & {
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
    function move(collectionId: string, appId: string, bookingId: string, input: MoveBookingInput, admin?: boolean, opts?: BookingAccessOptions): Promise<Booking>;
    /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
    function extendHold(collectionId: string, appId: string, bookingId: string, holdMinutes: number): Promise<Booking>;
    /** confirmed → completed (admin). */
    function complete(collectionId: string, appId: string, bookingId: string): Promise<Booking>;
    /** confirmed → no_show (admin). */
    function noShow(collectionId: string, appId: string, bookingId: string): Promise<Booking>;
    /** Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again. */
    function reopen(collectionId: string, appId: string, bookingId: string): Promise<Booking>;
    /**
     * The door list a staff phone keeps (admin): the bookings on some slots, or in a time window, each with its
     * ticket codes and who has arrived. Read it whole, then again with `since` for only what changed.
     * Name the app's own fields it needs in `data`; without it none are sent. docs/bookings.md, "At the door".
     * GET /bookings/door
     *
     * @example
     * ```typescript
     * const list = await bookings.door(collectionId, appId, { slotIds: [slotId], data: ['notes'] })
     * const changes = await bookings.door(collectionId, appId, { slotIds: [slotId], data: ['notes'], since: list.since })
     * ```
     */
    function door(collectionId: string, appId: string, params: BookingDoorOptions): Promise<BookingDoorList>;
    /**
     * What happened at the door (admin): people let in, marked absent, or a tap taken back. One item with signal, or
     * up to 200 kept on the phone and sent later. Each has its own answer, and sending one again changes nothing.
     * Keep and resend those that answer `try_again`; drop those that answer `invalid`.
     * POST /bookings/arrivals
     *
     * @example
     * ```typescript
     * const { items: [r] } = await bookings.arrivals(collectionId, appId, {
     *   device: 'Front door', items: [{ id: crypto.randomUUID(), type: 'in', code: scanned, slotId }],
     * })
     * if (r.result === 'in') welcome(r.arrived, r.places)
     * ```
     */
    function arrivals(collectionId: string, appId: string, input: BookingArrivalsInput): Promise<BookingArrivalsResult>;
    /**
     * A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing
     * `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs.
     * GET /bookings/:bookingId/tickets
     */
    function tickets(collectionId: string, appId: string, bookingId: string, admin?: boolean, opts?: BookingAccessOptions): Promise<BookingTickets>;
    /**
     * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
     * Public only when the app sets `publicRead.bookings.freebusy: true`.
     * GET /bookings/freebusy
     */
    function freebusy(collectionId: string, appId: string, q: FreeBusyQuery, admin?: boolean): Promise<FreeBusyResponse>;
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
        /** List slots. Public: open, public slots only, each with `remaining`. GET /bookings/slots */
        function list(collectionId: string, appId: string, params?: SlotListQueryParams, admin?: boolean): Promise<PaginatedResponse<BookingSlot>>;
        /** GET /bookings/slots/:slotId */
        function get(collectionId: string, appId: string, slotId: string, admin?: boolean): Promise<BookingSlot>;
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
        function remove(collectionId: string, appId: string, slotId: string): Promise<{
            success: boolean;
        }>;
    }
    /** Blocked time on a resource with no booking — time off, a closure, maintenance (admin). */
    namespace blocks {
        function create(collectionId: string, appId: string, input: CreateBlockInput): Promise<BookingAllocation>;
        function list(collectionId: string, appId: string, params?: BlockListQueryParams): Promise<PaginatedResponse<BookingAllocation>>;
        function remove(collectionId: string, appId: string, blockId: string): Promise<{
            success: boolean;
        }>;
    }
}
