import type { ListResult, ListOptions, OrderBy } from './list.js';
export type BookingStatus = 'held' | 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show' | 'waitlisted';
export type BookingVisibility = 'public' | 'owner' | 'admin';
/** A claim on a resource's time: seats on a slot (`capacity`) or exclusive time (`exclusive`). */
export interface BookingAllocation {
    id: string;
    bookingId: string | null;
    slotId: string | null;
    resourceType: string;
    resourceId: string;
    /** The time actually blocked — buffers included. */
    startsAt: string;
    endsAt: string;
    quantity: number;
    mode: 'exclusive' | 'capacity';
    active: boolean;
    sourceSystem?: string | null;
    data: Record<string, any>;
}
export interface Booking {
    id: string;
    collectionId: string;
    appId: string;
    visibility: BookingVisibility;
    /** Admin / owner callers only. */
    contactId?: string;
    /**
     * The company it was booked for, when it was booked on a company's behalf: a company's id. It stays
     * the same when the booking moves to another person. Admin / owner callers only.
     */
    companyId?: string | null;
    /**
     * Who booked it, signed in: their user id, set only from the sign-in. `null` for a guest's booking or one
     * the business made for someone: unconfirmed. Admin / owner callers only.
     */
    userId?: string | null;
    status: BookingStatus;
    /** The customer-visible time (buffers excluded). */
    startsAt: string;
    endsAt: string;
    timezone?: string | null;
    quantity: number;
    holdExpiresAt?: string | null;
    /** Platform flags, e.g. 'hold_expired'. */
    flags: string[];
    /** 'admin' | 'owner' | 'hold_expired' | an app-defined reason. */
    cancelReason?: string | null;
    idempotencyKey?: string | null;
    seriesId?: string | null;
    ref?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    productId?: string | null;
    proofId?: string;
    parentType?: string | null;
    parentId?: string | null;
    createdAt: string;
    updatedAt: string;
    cancelledAt?: string | null;
    data: Record<string, any>;
    /** Owner + admin only. */
    owner?: Record<string, any>;
    allocations: BookingAllocation[];
    /**
     * Anonymous public creates only, when the app enables `publicCreate.bookings.anonymous.edit.editToken`.
     * Returned ONCE — store it to let the guest view / cancel / move / confirm their booking.
     */
    editToken?: string;
    /** A paid booking's payment (read-only; absent when the booking has none). See "Paid bookings". */
    payment?: BookingPayment;
}
/** A booking as the business sees it (`bookings.admin.*`): the public booking, plus its business-only data. */
export interface AdminBooking extends Booking {
    /** Admin only. */
    admin?: Record<string, any>;
}
export interface BookingSlot {
    id: string;
    collectionId: string;
    appId: string;
    visibility: BookingVisibility;
    resourceType?: string | null;
    resourceId?: string | null;
    startsAt: string;
    endsAt: string;
    timezone?: string | null;
    capacity: number;
    booked: number;
    /** capacity - booked */
    remaining: number;
    perContactLimit?: number | null;
    status: 'open' | 'closed' | 'cancelled';
    seriesId?: string | null;
    ref?: string | null;
    customId?: string | null;
    sourceSystem?: string | null;
    productId?: string | null;
    createdAt: string;
    updatedAt: string;
    data: Record<string, any>;
    owner?: Record<string, any>;
    admin?: Record<string, any>;
}
/** One claim in a booking request: seats on a slot, or exclusive time on a resource. */
export type BookingClaimInput = {
    slotId: string;
    quantity?: number;
} | {
    resourceType: string;
    resourceId: string;
    /** Defaults to the booking's startsAt / endsAt. */
    startsAt?: string | Date;
    endsAt?: string | Date;
    /** Admin only (public bookings take buffers from the app's rules). Minutes. */
    bufferBefore?: number;
    bufferAfter?: number;
};
export interface CreateBookingInput {
    /** Seats on one slot … */
    slotId?: string;
    quantity?: number;
    /** … or exclusive time on one resource … */
    resourceType?: string;
    resourceId?: string;
    resource?: {
        type: string;
        id: string;
    };
    startsAt?: string | Date;
    endsAt?: string | Date;
    /** … or several claims at once (all-or-nothing): a stylist and a chair, two tables. */
    allocations?: BookingClaimInput[];
    /** Admin only — public bookings get the status the app's rules enforce. Default 'confirmed'. */
    status?: 'held' | 'pending' | 'confirmed' | 'waitlisted';
    /** For status 'held' (admin: default 15, max 1440). */
    holdMinutes?: number;
    /** Admin only: blocked time around an exclusive claim, in minutes. */
    bufferBefore?: number;
    bufferAfter?: number;
    /** A retried create with the same key returns the first booking instead of booking twice. */
    idempotencyKey?: string;
    /** Admin only — public bookings use the signed-in caller's contact. */
    contactId?: string;
    /** Admin only: the company it is booked for. Left out, it is the contact's primary company at this moment. */
    companyId?: string;
    timezone?: string;
    visibility?: BookingVisibility;
    ref?: string;
    customId?: string;
    sourceSystem?: string;
    productId?: string;
    proofId?: string;
    parentType?: string;
    parentId?: string;
    seriesId?: string;
    data?: Record<string, any>;
    owner?: Record<string, any>;
    /** Admin only. */
    admin?: Record<string, any>;
}
export interface UpdateBookingInput {
    data?: Record<string, any>;
    owner?: Record<string, any>;
    admin?: Record<string, any>;
    visibility?: BookingVisibility;
    ref?: string;
    timezone?: string;
    productId?: string;
    proofId?: string;
    contactId?: string;
    /** The company it is booked for: a company's id, or `null` for none. */
    companyId?: string | null;
    sourceSystem?: string;
    customId?: string;
    flags?: string[];
}
export interface MoveBookingInput {
    slotId?: string;
    resourceType?: string;
    resourceId?: string;
    resource?: {
        type: string;
        id: string;
    };
    startsAt?: string | Date;
    endsAt?: string | Date;
    allocations?: BookingClaimInput[];
    bufferBefore?: number;
    bufferAfter?: number;
}
/**
 * The filters and paging of `ctx.sl.bookings.query` / `mine` in a server function (which pages with
 * `limit` + `offset`). The SDK's `bookings.admin.list` / `bookings.mine` take {@link BookingListOptions}.
 */
export interface BookingListQueryParams {
    status?: string;
    contactId?: string;
    /** Only those booked for this company (a company's id). */
    companyId?: string;
    slotId?: string;
    resourceType?: string;
    resourceId?: string;
    /** Bookings overlapping [from, to). */
    from?: string | Date;
    to?: string | Date;
    ref?: string;
    customId?: string;
    sourceSystem?: string;
    productId?: string;
    seriesId?: string;
    /** Default 'starts_at:asc'. */
    sort?: string;
    limit?: number;
    offset?: number;
}
/**
 * `bookings.admin.list` / `bookings.mine` options: the filters, plus `limit`, `cursor` and `orderBy`
 * (earliest start first unless you say: `[{ startsAt: 'asc' }]`).
 */
export interface BookingListOptions extends Omit<BookingListQueryParams, 'offset' | 'sort'>, ListOptions {
    orderBy?: OrderBy<'startsAt' | 'endsAt' | 'createdAt' | 'updatedAt' | 'status' | 'ref' | 'customId' | 'sourceSystem'>;
}
export interface CreateSlotInput {
    startsAt: string | Date;
    endsAt: string | Date;
    capacity: number;
    perContactLimit?: number;
    /** What the slot runs on (an instructor, a room) … */
    resourceType?: string;
    resourceId?: string;
    /** … and whether the slot blocks that resource's time (no double-booking across slots). */
    blockResource?: boolean;
    status?: 'open' | 'closed' | 'cancelled';
    timezone?: string;
    visibility?: BookingVisibility;
    seriesId?: string;
    ref?: string;
    customId?: string;
    sourceSystem?: string;
    productId?: string;
    data?: Record<string, any>;
    owner?: Record<string, any>;
    admin?: Record<string, any>;
}
export type UpdateSlotInput = Partial<Omit<CreateSlotInput, 'blockResource' | 'seriesId' | 'resourceType' | 'resourceId'>> & {
    /**
     * Changing a booked slot's time: true moves its bookings with it (an event put back a week). Each says
     * `booking.moved`, so its email goes and its wallet pass takes the new time. Without it: SLOT_HAS_BOOKINGS.
     */
    moveBookings?: boolean;
};
/** `bookings.slots.admin.cancel`: call a slot off. */
export interface CancelSlotInput {
    /** What each paid booking gets back: 'full' (default), 'none', or an amount each (minor units). */
    refund?: 'full' | 'none' | number;
    /** Kept as each booking's cancelReason (default 'slot_cancelled'). */
    reason?: string;
}
export interface CancelSlotResult {
    slot: BookingSlot;
    cancelled: number;
    refunded: number;
    failed: Array<{
        bookingId: string;
        error: string;
    }>;
}
/** `ctx.sl.bookings.slots.query` in a server function (`limit` + `offset`). The SDK's `bookings.slots.list` takes {@link SlotListOptions}. */
export interface SlotListQueryParams {
    status?: string;
    /** Only slots with places left. */
    available?: boolean;
    from?: string | Date;
    to?: string | Date;
    resourceType?: string;
    resourceId?: string;
    productId?: string;
    seriesId?: string;
    ref?: string;
    customId?: string;
    sort?: string;
    limit?: number;
    offset?: number;
}
/** `bookings.slots.list` options: the filters, plus `limit`, `cursor` and `orderBy` (`[{ startsAt: 'asc' }]`). */
export interface SlotListOptions extends Omit<SlotListQueryParams, 'offset' | 'sort'>, ListOptions {
    orderBy?: OrderBy<'startsAt' | 'endsAt' | 'createdAt' | 'updatedAt' | 'status' | 'capacity' | 'ref' | 'customId'>;
}
export interface CreateBlockInput {
    resourceType: string;
    resourceId: string;
    startsAt: string | Date;
    endsAt: string | Date;
    sourceSystem?: string;
    data?: Record<string, any>;
}
/** `ctx.sl.bookings.blocks.query` in a server function (`limit` + `offset`). The SDK's `bookings.blocks.admin.list` takes {@link BlockListOptions}. */
export interface BlockListQueryParams {
    resourceType?: string;
    resourceId?: string;
    from?: string | Date;
    to?: string | Date;
    limit?: number;
    offset?: number;
}
/** `bookings.blocks.admin.list` options: the filters, plus `limit` and `cursor`. */
export interface BlockListOptions extends Omit<BlockListQueryParams, 'offset'>, ListOptions {
}
/** A resource reference: `{ type, id }` or the string form `'record:staff-1'`. */
export type BookingResourceRef = {
    type: string;
    id: string;
} | string;
export interface FreeBusyQuery {
    resources: BookingResourceRef[];
    from: string | Date;
    to: string | Date;
}
export interface FreeBusyInterval {
    start: string;
    end: string;
}
export interface FreeBusyResponse {
    from: string;
    to: string;
    resources: Array<{
        resourceType: string;
        resourceId: string;
        busy: FreeBusyInterval[];
    }>;
}
/** `bookings.admin.message`: a template (or a typed message) to everyone booked on a slot, or in a date range. */
export interface MessageBookersInput {
    /** A comms template of the collection (edited in Studio) … */
    templateId?: string;
    /** … or a message typed by staff ("The car park is closed tomorrow"). Liquid allowed: {{ booking.title }}. */
    message?: {
        subject: string;
        body: string;
        sms?: string;
    };
    channel?: 'email' | 'sms' | 'whatsapp' | 'push' | 'preferred';
    /** Extra Liquid variables, on top of {{ booking }}, {{ contact }} and {{ appConfig }}. */
    props?: Record<string, any>;
    /** Everyone on this slot … */
    slotId?: string;
    /** … or everyone booked in [from, to), optionally with one resource. */
    from?: string | Date;
    to?: string | Date;
    resourceType?: string;
    resourceId?: string;
    /** Default: held, pending, confirmed. */
    statuses?: BookingStatus[];
    ref?: string;
    /** Files on each email, as comms.admin.sendTransactional — `'calendar'` is each person's own booking. */
    attach?: import('./comms.js').EmailAttachmentSpec[];
}
export interface MessageBookersResult {
    matched: number;
    sent: number;
    skipped: {
        noContact: number;
        duplicate: number;
        failed: number;
    };
    failures: Array<{
        bookingId: string;
        error: string;
    }>;
}
/** Public calls on a booking made by an anonymous guest: pass the edit token returned at create. */
export interface BookingAccessOptions {
    editToken?: string;
}
/** What `bookings.admin.list` / `bookings.mine` return: a page of bookings, `nextCursor`, and `count` (how many in all). */
export type BookingList = ListResult<Booking>;
/** What `bookings.slots.list` returns. */
export type SlotList = ListResult<BookingSlot>;
/** What `bookings.blocks.admin.list` returns. */
export type BlockList = ListResult<BookingAllocation>;
/** Error codes a booking call can fail with (HTTP 409 unless noted). */
export type BookingErrorCode = 'SLOT_FULL' | 'SLOT_CLOSED' | 'RESOURCE_TAKEN' | 'PER_CONTACT_LIMIT' | 'QUANTITY_LIMIT' | 'HOLD_EXPIRED' | 'INVALID_STATE' | 'SLOT_OVERBOOKED' | 'SLOT_HAS_BOOKINGS' | 'TOO_SOON' | 'TOO_FAR_AHEAD' | 'IN_THE_PAST' | 'DURATION_NOT_ALLOWED' | 'OUTSIDE_SCHEDULE' | 'NO_SCHEDULE' | 'SCHEDULE_INVALID' | 'CUTOFF_PASSED' | 'FORBIDDEN' | 'NOT_FOUND' | 'BAD_REQUEST' | 'PAYMENT_REQUIRED' | 'PAYMENTS_NOT_READY' | 'PRICE_MISMATCH' | 'NOT_PAID' | 'PRICE_NOT_FOUND' | 'PAYMENT_REFUSED' | 'PAYMENTS_NOT_CONFIGURED';
export interface ScheduleHours {
    /** 'HH:MM' (24h) */
    start: string;
    /** 'HH:MM' (24h); '24:00' allowed. Hours never cross midnight — split them. */
    end: string;
}
export type ScheduleDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export interface ScheduleOverride {
    /** One date (YYYY-MM-DD) … */
    date?: string;
    /** … or an inclusive range. */
    from?: string;
    to?: string;
    /** [] = closed */
    hours: ScheduleHours[];
}
export interface StandardSchedule {
    /** IANA timezone, e.g. 'Europe/London'. */
    timezone: string;
    /** A missing day is closed. */
    weekly?: Partial<Record<ScheduleDay, ScheduleHours[]>>;
    /** Dated exceptions; the last matching one wins over `weekly`. */
    overrides?: ScheduleOverride[];
}
/** One priced line of a paid booking. Amounts are minor units (pence, cents). */
export interface BookingPaymentLine {
    priceId: string;
    label: string;
    unitAmount: number;
    quantity: number;
}
/** A booking's payment, as every booking response shows it (built from the server's own record). */
export interface BookingPayment {
    status: 'awaiting' | 'paid' | 'partially_refunded' | 'refunded' | 'waived';
    total: number;
    currency: string;
    refunded: number;
    lines: BookingPaymentLine[];
    paidAt?: string;
    /** An approved request: pay by then, or the place goes back. */
    payBy?: string;
    /** An approved request waiting for its payment. */
    requested?: boolean;
    /** The pay link of an approved request (the booker and staff only). */
    link?: string;
}
/** A price, in a slot's `data.prices` (ticket types) or the app's `bookingPayments.prices` (services). */
export interface BookingPrice {
    id: string;
    label: string;
    /** Minor units (pence). 0 = free. */
    amount: number;
    /** Appointments: the booked length must be this. */
    durationMinutes?: number;
    /** Appointments: only these resources (staff, rooms) offer it; empty = all. */
    resourceIds?: string[];
    /**
     * For members only: true (any member) … A member is a signed-in person whose contact has a live `level`
     * (customFields.level, memberUntil not passed). A member who doesn't choose gets the lowest price they qualify
     * for; anyone else choosing it gets MEMBERS_ONLY (403).
     */
    members?: boolean;
    /** … or only these levels. */
    levels?: string[];
}
/** The app's `bookingPayments` config (sites/{collectionId}/apps/{appId}), written by admins only. */
export interface BookingPaymentsConfig {
    /**
     * true: close the free way in (a plain create of a priced booking fails with PAYMENT_REQUIRED).
     * false, set explicitly: payment switched off; checkout books for free. Unset: checkout charges priced bookings.
     */
    required?: boolean;
    currency?: string;
    /** Appointments' price list (slots carry their own `data.prices`). */
    prices?: BookingPrice[];
    /** How long the person has on Stripe's page, 30–120 (default 30). The place is held 10 minutes longer. */
    sessionMinutes?: number;
    /** The booker cancelling a paid booking: 'full' refund (default) or 'none'. */
    ownerCancelRefund?: 'full' | 'none';
    /** Requests: hours to pay once approved, 1–168 (default 48). */
    payWithinHours?: number;
    /** Where Stripe sends the person back; `{CHECKOUT_SESSION_ID}` (or `session_id` added) for bySession. */
    successUrl?: string;
    cancelUrl?: string;
    /** Other hosts a page may pass as successUrl / cancelUrl (the business's own site addresses are always allowed). */
    allowedHosts?: string[];
    /** Waiting list: hours a freed place offered to the next person is held for them to pay, 1–168 (default 24). */
    offerHours?: number;
}
/** The app's `bookingReminders` config: when `booking.starts_in` is said (and `booking.ended` after). */
export interface BookingRemindersConfig {
    /** Hours before each date a booking covers (a course's sessions each get theirs). Default [24]; at most three. */
    hoursBefore?: number[];
    /** false: no `booking.ended` follow-up. */
    followUp?: boolean;
    /** true: neither. */
    off?: boolean;
}
/**
 * The app's `bookingInteractions` config: the interaction type (made once with interactions.admin.ensureType) the platform
 * logs each booker's bookings under, for the CRM history: outcomes booked, attended, no_show, cancelled, waitlisted.
 */
export interface BookingInteractionsConfig {
    interactionId: string;
}
export interface BookingPriceLine {
    priceId: string;
    quantity?: number;
}
export interface BookingCheckoutInput extends CreateBookingInput {
    /** Ticket types on a slot: the quantities add up to the places taken. */
    lines?: BookingPriceLine[];
    /** An appointment's service (from the price list), or a slot's only ticket type. */
    priceId?: string;
    /** For Stripe's receipt. */
    email?: string;
    /** Default: the app's bookingPayments.successUrl / cancelUrl. Must be on the business's own hosts. */
    successUrl?: string;
    cancelUrl?: string;
    /** A guest's details (as for create): gives them a contact for the confirmation email. */
    customer?: {
        email?: string;
        phone?: string;
        name?: string;
        [k: string]: any;
    };
}
export interface BookingCheckoutResult {
    booking: Booking;
    /** Anonymous guests, once (as for create). */
    editToken?: string;
    /** Go here to pay. null for a free booking, or a request (pay link once approved). */
    checkoutUrl: string | null;
    expiresAt: string | null;
    /** Minor units; 0 when free. */
    total: number;
    currency: string | null;
    /** A request waiting for approval: "we'll email you a link to pay once it's confirmed". */
    request?: boolean;
    /**
     * Full, and the app keeps a waiting list (publicCreate rules.waitlist): they're on it, the price fixed. When a
     * place frees up it's theirs (free) or held for them with a pay link (booking.offered).
     */
    waitlisted?: boolean;
}
export interface BookingPayLinkResult {
    checkoutUrl?: string;
    done?: 'paid' | 'closed';
    url?: string | null;
}
export type BookingRefundResult = Booking & {
    refunded: number;
    refundPending: boolean;
};
