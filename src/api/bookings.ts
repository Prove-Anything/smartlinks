// src/api/bookings.ts
// Generic booking objects — see docs/bookings.md.
//
// Every function takes `admin` last (default false), like app.cases / app.records:
//   admin = true  → /admin/... — unconditional (Studio users, your app's own server functions)
//   admin = false → /public/... — governed by the app's config: publicCreate.bookings (who may book,
//                   as what status, limits, time rules), ownerActions.bookings (cancel / move /
//                   confirm afterwards) and publicRead.bookings.freebusy.
import { request, post, patch, del, requestWithOptions } from '../http'
import type {
  Booking,
  BookingSlot,
  BookingAllocation,
  CreateBookingInput,
  UpdateBookingInput,
  MoveBookingInput,
  BookingListQueryParams,
  CreateSlotInput,
  UpdateSlotInput,
  SlotListQueryParams,
  CreateBlockInput,
  BlockListQueryParams,
  FreeBusyQuery,
  FreeBusyResponse,
  BookingAccessOptions,
  BookingResourceRef,
  MessageBookersInput,
  CancelSlotInput,
  CancelSlotResult,
  MessageBookersResult,
  BookingCheckoutInput,
  BookingCheckoutResult,
  BookingPayLinkResult,
  BookingRefundResult,
  BookingDoorOptions,
  BookingDoorList,
  BookingArrivalsInput,
  BookingArrivalsResult,
  BookingTickets,
} from '../types/bookings'
import type { PaginatedResponse } from '../types/appObjects'

function basePath(collectionId: string, appId: string, admin: boolean): string {
  const zone = admin ? 'admin' : 'public'
  return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/bookings`
}

function query(params?: Record<string, any>): string {
  if (!params) return ''
  const parts: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    const v = value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join(',') : String(value)
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`)
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

function tokenHeaders(opts?: BookingAccessOptions): Record<string, string> | undefined {
  return opts?.editToken ? { 'X-Edit-Token': opts.editToken } : undefined
}

function refString(r: BookingResourceRef): string {
  return typeof r === 'string' ? r : `${r.type}:${r.id}`
}

export namespace bookings {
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
  export async function create(collectionId: string, appId: string, input: CreateBookingInput, admin: boolean = false): Promise<Booking> {
    return post<Booking>(basePath(collectionId, appId, admin), input)
  }

  /** List bookings (admin). GET /bookings */
  export async function list(collectionId: string, appId: string, params?: BookingListQueryParams, admin: boolean = true): Promise<PaginatedResponse<Booking>> {
    return request<PaginatedResponse<Booking>>(`${basePath(collectionId, appId, admin)}${query(params)}`)
  }

  /** The signed-in caller's own bookings (public). GET /bookings/mine */
  export async function mine(collectionId: string, appId: string, params?: BookingListQueryParams): Promise<PaginatedResponse<Booking>> {
    return request<PaginatedResponse<Booking>>(`${basePath(collectionId, appId, false)}/mine${query(params)}`)
  }

  /**
   * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
   * GET /bookings/:bookingId
   */
  export async function get(collectionId: string, appId: string, bookingId: string, admin: boolean = false, opts?: BookingAccessOptions): Promise<Booking> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}`
    const headers = tokenHeaders(opts)
    return headers ? requestWithOptions<Booking>(path, { method: 'GET', headers }) : request<Booking>(path)
  }

  /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
  export async function update(collectionId: string, appId: string, bookingId: string, input: UpdateBookingInput, admin: boolean = true): Promise<Booking> {
    return patch<Booking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}`, input)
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
  export async function confirm(collectionId: string, appId: string, bookingId: string, admin: boolean = false, opts?: BookingAccessOptions & { payment?: 'waive' }): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/confirm`, opts?.payment ? { payment: opts.payment } : {}, tokenHeaders(opts))
  }

  /**
   * Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its
   * cutoff. `reason` is admin-only (public cancels record 'owner').
   *
   * Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund`
   * (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units.
   * POST /bookings/:bookingId/cancel
   */
  export async function cancel(collectionId: string, appId: string, bookingId: string, admin: boolean = false, opts?: BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number }): Promise<Booking> {
    const body: Record<string, any> = {}
    if (opts?.reason) body.reason = opts.reason
    if (opts?.refund !== undefined) body.refund = opts.refund
    return post<Booking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/cancel`, body, tokenHeaders(opts))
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
  export async function checkout(collectionId: string, appId: string, input: BookingCheckoutInput): Promise<BookingCheckoutResult> {
    return post<BookingCheckoutResult>(`${basePath(collectionId, appId, false)}/checkout`, input)
  }

  /**
   * The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address).
   * `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and
   * read again in a moment.
   * GET /bookings/by-session/:sessionId
   */
  export async function bySession(collectionId: string, appId: string, sessionId: string): Promise<Booking & { confirming: boolean }> {
    return request<Booking & { confirming: boolean }>(`${basePath(collectionId, appId, false)}/by-session/${encodeURIComponent(sessionId)}`)
  }

  /**
   * An approved request's pay link, for an app with its own pay page (the link in the email goes straight
   * to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`.
   * POST /bookings/:bookingId/pay
   */
  export async function pay(collectionId: string, appId: string, bookingId: string, token: string): Promise<BookingPayLinkResult> {
    return post<BookingPayLinkResult>(`${basePath(collectionId, appId, false)}/${encodeURIComponent(bookingId)}/pay`, { token })
  }

  /**
   * Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A
   * refund Stripe can't take now is retried by the platform (`refundPending: true`).
   * POST /bookings/:bookingId/refund
   */
  export async function refund(collectionId: string, appId: string, bookingId: string, opts?: { amount?: number; reason?: string }): Promise<BookingRefundResult> {
    return post<BookingRefundResult>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/refund`, opts || {})
  }

  /**
   * Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was).
   * Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time.
   * POST /bookings/:bookingId/move
   */
  export async function move(collectionId: string, appId: string, bookingId: string, input: MoveBookingInput, admin: boolean = false, opts?: BookingAccessOptions): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/move`, input, tokenHeaders(opts))
  }

  /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
  export async function extendHold(collectionId: string, appId: string, bookingId: string, holdMinutes: number): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/extend-hold`, { holdMinutes })
  }

  /** confirmed → completed (admin). */
  export async function complete(collectionId: string, appId: string, bookingId: string): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/complete`, {})
  }

  /** confirmed → no_show (admin). */
  export async function noShow(collectionId: string, appId: string, bookingId: string): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/no-show`, {})
  }

  /** Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again. */
  export async function reopen(collectionId: string, appId: string, bookingId: string): Promise<Booking> {
    return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/reopen`, {})
  }

  // ==================== AT THE DOOR (docs/bookings.md, "At the door") ====================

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
  export async function door(collectionId: string, appId: string, params: BookingDoorOptions): Promise<BookingDoorList> {
    return request<BookingDoorList>(`${basePath(collectionId, appId, true)}/door${query(params)}`)
  }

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
  export async function arrivals(collectionId: string, appId: string, input: BookingArrivalsInput): Promise<BookingArrivalsResult> {
    return post<BookingArrivalsResult>(`${basePath(collectionId, appId, true)}/arrivals`, input)
  }

  /**
   * A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing
   * `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs.
   * GET /bookings/:bookingId/tickets
   */
  export async function tickets(collectionId: string, appId: string, bookingId: string, admin: boolean = false, opts?: BookingAccessOptions): Promise<BookingTickets> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/tickets`
    const headers = tokenHeaders(opts)
    return headers ? requestWithOptions<BookingTickets>(path, { method: 'GET', headers }) : request<BookingTickets>(path)
  }

  /**
   * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
   * Public only when the app sets `publicRead.bookings.freebusy: true`.
   * GET /bookings/freebusy
   */
  export async function freebusy(collectionId: string, appId: string, q: FreeBusyQuery, admin: boolean = false): Promise<FreeBusyResponse> {
    const params = { resources: q.resources.map(refString).join(','), from: q.from, to: q.to }
    return request<FreeBusyResponse>(`${basePath(collectionId, appId, admin)}/freebusy${query(params)}`)
  }

  /**
   * Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date
   * range (optionally with one person / room), each send hydrated with their booking ({{ booking }}).
   * No segment to make. POST /bookings/message
   */
  export async function message(collectionId: string, appId: string, input: MessageBookersInput): Promise<MessageBookersResult> {
    return post<MessageBookersResult>(`${basePath(collectionId, appId, true)}/message`, input)
  }

  // ==================== SLOTS ====================

  export namespace slots {
    /** Create a slot (admin). POST /bookings/slots */
    export async function create(collectionId: string, appId: string, input: CreateSlotInput): Promise<BookingSlot> {
      return post<BookingSlot>(`${basePath(collectionId, appId, true)}/slots`, input)
    }

    /** Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch */
    export async function createMany(collectionId: string, appId: string, slots: CreateSlotInput[], opts?: { seriesId?: string }): Promise<{ data: BookingSlot[] }> {
      return post<{ data: BookingSlot[] }>(`${basePath(collectionId, appId, true)}/slots/batch`, { slots, seriesId: opts?.seriesId })
    }

    /** List slots. Public: open, public slots only, each with `remaining`. GET /bookings/slots */
    export async function list(collectionId: string, appId: string, params?: SlotListQueryParams, admin: boolean = false): Promise<PaginatedResponse<BookingSlot>> {
      return request<PaginatedResponse<BookingSlot>>(`${basePath(collectionId, appId, admin)}/slots${query(params)}`)
    }

    /** GET /bookings/slots/:slotId */
    export async function get(collectionId: string, appId: string, slotId: string, admin: boolean = false): Promise<BookingSlot> {
      return request<BookingSlot>(`${basePath(collectionId, appId, admin)}/slots/${encodeURIComponent(slotId)}`)
    }

    /**
     * Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't
     * change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.
     */
    export async function update(collectionId: string, appId: string, slotId: string, input: UpdateSlotInput): Promise<BookingSlot> {
      return patch<BookingSlot>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`, input)
    }

    /**
     * Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason
     * 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once.
     * Safe to call again. POST /bookings/slots/:slotId/cancel
     */
    export async function cancel(collectionId: string, appId: string, slotId: string, input: CancelSlotInput = {}): Promise<CancelSlotResult> {
      return post<CancelSlotResult>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}/cancel`, input)
    }

    /** Delete a slot (admin; refused while places are booked). */
    export async function remove(collectionId: string, appId: string, slotId: string): Promise<{ success: boolean }> {
      return del<{ success: boolean }>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`)
    }
  }

  // ==================== BLOCKS ====================

  /** Blocked time on a resource with no booking — time off, a closure, maintenance (admin). */
  export namespace blocks {
    export async function create(collectionId: string, appId: string, input: CreateBlockInput): Promise<BookingAllocation> {
      return post<BookingAllocation>(`${basePath(collectionId, appId, true)}/blocks`, input)
    }

    export async function list(collectionId: string, appId: string, params?: BlockListQueryParams): Promise<PaginatedResponse<BookingAllocation>> {
      return request<PaginatedResponse<BookingAllocation>>(`${basePath(collectionId, appId, true)}/blocks${query(params)}`)
    }

    export async function remove(collectionId: string, appId: string, blockId: string): Promise<{ success: boolean }> {
      return del<{ success: boolean }>(`${basePath(collectionId, appId, true)}/blocks/${encodeURIComponent(blockId)}`)
    }
  }
}
