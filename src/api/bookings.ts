// src/api/bookings.ts
// Generic booking objects — see docs/bookings.md.
//
// A call that can be made either way has a plain (public) function and a twin in `bookings.admin`, like
// app.cases / app.records:
//   bookings.admin.get(…) → /admin/... — unconditional (Studio users, your app's own server functions)
//   bookings.get(…)       → /public/... — governed by the app's config: publicCreate.bookings (who may book,
//                   as what status, limits, time rules), ownerActions.bookings (cancel / move /
//                   confirm afterwards) and publicRead.bookings.freebusy.
import { checkArgs } from "../args"
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import { request, post, patch, del, requestWithOptions } from '../http'
import type {
  Booking,
  AdminBooking,
  BookingSlot,
  BookingAllocation,
  BookingInput,
  BookingUpdateInput,
  MoveBookingInput,
  BookingListOptions,
  SlotInput,
  SlotUpdateInput,
  SlotListOptions,
  BlockInput,
  BlockListOptions,
  FreeBusyOptions,
  FreeBusyResult,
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
import type { ListResult } from '../types/list'
import type { BotCheckOptions } from '../types/appObjects'
import { listQuery } from '../list'
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

function basePath(collectionId: string, appId: string, admin: boolean): string {
  const zone = admin ? 'admin' : 'public'
  return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/bookings`
}

function queryString(params?: Record<string, any>): string {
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

/** Bookings: what can be booked and when it is free, making and changing a booking, and the staff side. */
export namespace bookings {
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
  export async function create(params: { collectionId: string; appId: string } & BookingInput & BotCheckOptions): Promise<Booking> {
    checkArgs("bookings.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, botCheckToken, ...input } = params
    return _create(false, collectionId, appId, input, botCheckToken)
  }

  async function _create(admin: boolean, collectionId: string, appId: string, input: BookingInput, botCheckToken?: string): Promise<AdminBooking> {
    return post<AdminBooking>(basePath(collectionId, appId, admin), input, botCheckToken ? { 'X-Bot-Check': botCheckToken } : undefined)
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
  export async function mine(named: { collectionId: string; appId: string } & Omit<BookingListOptions, 'contactId' | 'companyId'>): Promise<ListResult<Booking>> {
    checkArgs("bookings.mine({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
    return request<ListResult<Booking>>(`${basePath(collectionId, appId, false)}/mine${listQuery(params)}`)
  }

  /**
   * Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`.
   * GET /bookings/:bookingId
   */
  export async function get(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions): Promise<Booking> {
    checkArgs("bookings.get(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
    return _get(false, collectionId, appId, bookingId, opts)
  }

  async function _get(admin: boolean, collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions): Promise<AdminBooking> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}`
    const headers = tokenHeaders(opts)
    return headers ? requestWithOptions<AdminBooking>(path, { method: 'GET', headers }) : request<AdminBooking>(path)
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
  export async function confirm(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { payment?: 'waive' })): Promise<Booking> {
    checkArgs("bookings.confirm(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
    return _confirm(false, collectionId, appId, bookingId, opts)
  }

  async function _confirm(admin: boolean, collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & { payment?: 'waive' }): Promise<AdminBooking> {
    return post<AdminBooking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/confirm`, opts?.payment ? { payment: opts.payment } : {}, tokenHeaders(opts))
  }

  /**
   * Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its
   * cutoff. `reason` is admin-only (public cancels record 'owner').
   *
   * Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund`
   * (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units.
   * POST /bookings/:bookingId/cancel
   */
  export async function cancel(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number })): Promise<Booking> {
    checkArgs("bookings.cancel(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
    return _cancel(false, collectionId, appId, bookingId, opts)
  }

  async function _cancel(admin: boolean, collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number }): Promise<AdminBooking> {
    const body: Record<string, any> = {}
    if (opts?.reason) body.reason = opts.reason
    if (opts?.refund !== undefined) body.refund = opts.refund
    return post<AdminBooking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/cancel`, body, tokenHeaders(opts))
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
  export async function checkout(params: { collectionId: string; appId: string } & BookingCheckoutInput & BotCheckOptions): Promise<BookingCheckoutResult> {
    checkArgs("bookings.checkout({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, botCheckToken, ...input } = params
    return post<BookingCheckoutResult>(`${basePath(collectionId, appId, false)}/checkout`, input, botCheckToken ? { 'X-Bot-Check': botCheckToken } : undefined)
  }

  /**
   * The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address).
   * `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and
   * read again in a moment.
   * GET /bookings/by-session/:sessionId
   */
  export async function bySession(sessionId: string, params: { collectionId: string; appId: string }): Promise<Booking & { confirming: boolean }> {
    checkArgs("bookings.bySession(sessionId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
    return request<Booking & { confirming: boolean }>(`${basePath(collectionId, appId, false)}/by-session/${encodeURIComponent(sessionId)}`)
  }

  /**
   * An approved request's pay link, for an app with its own pay page (the link in the email goes straight
   * to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`.
   * POST /bookings/:bookingId/pay
   */
  export async function pay(bookingId: string, params: { collectionId: string; appId: string; token: string }): Promise<BookingPayLinkResult> {
    checkArgs("bookings.pay(bookingId, { collectionId, appId, token })", arguments, true)
    const { collectionId, appId, token } = params
    return post<BookingPayLinkResult>(`${basePath(collectionId, appId, false)}/${encodeURIComponent(bookingId)}/pay`, { token })
  }

  /**
   * Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was).
   * Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time.
   * POST /bookings/:bookingId/move
   */
  export async function move(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions & MoveBookingInput): Promise<Booking> {
    checkArgs("bookings.move(bookingId, { collectionId, appId, editToken?, … })", arguments, true)
    const { collectionId, appId, editToken, ...input } = params
    return _move(false, collectionId, appId, bookingId, input, { editToken })
  }

  async function _move(admin: boolean, collectionId: string, appId: string, bookingId: string, input: MoveBookingInput, opts?: BookingAccessOptions): Promise<AdminBooking> {
    return post<AdminBooking>(`${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/move`, input, tokenHeaders(opts))
  }

  /**
   * A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing
   * `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs.
   * GET /bookings/:bookingId/tickets
   */
  export async function tickets(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions): Promise<BookingTickets> {
    checkArgs("bookings.tickets(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
    return _tickets(false, collectionId, appId, bookingId, opts)
  }

  async function _tickets(admin: boolean, collectionId: string, appId: string, bookingId: string, opts?: BookingAccessOptions): Promise<BookingTickets> {
    const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(bookingId)}/tickets`
    const headers = tokenHeaders(opts)
    return headers ? requestWithOptions<BookingTickets>(path, { method: 'GET', headers }) : request<BookingTickets>(path)
  }

  /**
   * Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details.
   * Public only when the app sets `publicRead.bookings.freebusy: true`.
   * GET /bookings/freebusy
   */
  export async function freebusy(params: { collectionId: string; appId: string } & FreeBusyOptions): Promise<FreeBusyResult> {
    checkArgs("bookings.freebusy({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...q } = params
    return _freebusy(false, collectionId, appId, q)
  }

  async function _freebusy(admin: boolean, collectionId: string, appId: string, q: FreeBusyOptions): Promise<FreeBusyResult> {
    const params = { resources: q.resources.map(refString).join(','), from: q.from, to: q.to }
    return request<FreeBusyResult>(`${basePath(collectionId, appId, admin)}/freebusy${queryString(params)}`)
  }

  // ==================== SLOTS ====================

  /** The times that can be booked: create them (admin), list the open ones, and book or cancel a place. */
  export namespace slots {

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
    export async function list(named: { collectionId: string; appId: string } & SlotListOptions): Promise<ListResult<BookingSlot>> {
    checkArgs("bookings.slots.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
      return _list(false, collectionId, appId, params)
    }

    async function _list(admin: boolean, collectionId: string, appId: string, params?: SlotListOptions): Promise<ListResult<BookingSlot>> {
      return request<ListResult<BookingSlot>>(`${basePath(collectionId, appId, admin)}/slots${listQuery(params)}`)
    }

    /** GET /bookings/slots/:slotId */
    export async function get(slotId: string, params: { collectionId: string; appId: string }): Promise<BookingSlot> {
    checkArgs("bookings.slots.get(slotId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
      return _get(false, collectionId, appId, slotId)
    }

    async function _get(admin: boolean, collectionId: string, appId: string, slotId: string): Promise<BookingSlot> {
      return request<BookingSlot>(`${basePath(collectionId, appId, admin)}/slots/${encodeURIComponent(slotId)}`)
    }

    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    export namespace admin {
      /** {@link slots.list} through the admin route. */
      export async function list(named: { collectionId: string; appId: string } & SlotListOptions): Promise<ListResult<BookingSlot>> {
    checkArgs("bookings.slots.admin.list({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...params } = named
        return _list(true, collectionId, appId, params)
      }

      /** {@link slots.get} through the admin route. */
      export async function get(slotId: string, params: { collectionId: string; appId: string }): Promise<BookingSlot> {
    checkArgs("bookings.slots.admin.get(slotId, { collectionId, appId })", arguments, true)
    const { collectionId, appId } = params
        return _get(true, collectionId, appId, slotId)
      }

      /** Create a slot (admin). POST /bookings/slots */
      export async function create(params: { collectionId: string; appId: string } & SlotInput): Promise<BookingSlot> {
      checkArgs("bookings.slots.admin.create({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
        return post<BookingSlot>(`${basePath(collectionId, appId, true)}/slots`, input)
      }

      /** Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch */
      export async function createMany(params: { collectionId: string; appId: string; slots: SlotInput[] } & { seriesId?: string }): Promise<{ data: BookingSlot[] }> {
      checkArgs("bookings.slots.admin.createMany({ collectionId, appId, slots, … })", arguments, false)
      const { collectionId, appId, slots, ...opts } = params
        return post<{ data: BookingSlot[] }>(`${basePath(collectionId, appId, true)}/slots/batch`, { slots, seriesId: opts?.seriesId })
      }

      /**
       * Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't
       * change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.
       */
      export async function update(slotId: string, params: { collectionId: string; appId: string } & SlotUpdateInput): Promise<BookingSlot> {
      checkArgs("bookings.slots.admin.update(slotId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
        return patch<BookingSlot>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`, input)
      }

      /**
       * Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason
       * 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once.
       * Safe to call again. POST /bookings/slots/:slotId/cancel
       */
      export async function cancel(slotId: string, params: { collectionId: string; appId: string } & CancelSlotInput): Promise<CancelSlotResult> {
      checkArgs("bookings.slots.admin.cancel(slotId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
        return post<CancelSlotResult>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}/cancel`, input)
      }

      /** Delete a slot (admin; refused while places are booked). */
      export async function remove(slotId: string, params: { collectionId: string; appId: string }): Promise<Deleted> {
      checkArgs("bookings.slots.admin.remove(slotId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
        return del<Deleted>(`${basePath(collectionId, appId, true)}/slots/${encodeURIComponent(slotId)}`)
      }
        }

    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `bookings.slots.adminIf(isAdmin).get(…)`. Always admin is `bookings.slots.admin.get(…)`; always public is
     * `bookings.slots.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    export function adminIf(isAdmin: true): typeof admin
    export function adminIf(isAdmin: false): typeof slots
    export function adminIf(isAdmin: boolean): typeof admin | typeof slots
    export function adminIf(isAdmin: boolean): typeof admin | typeof slots {
      return pickAdmin('bookings.slots', isAdmin, admin, slots)
    }
  }

  // ==================== BLOCKS ====================

  /** Blocked time on a resource with no booking — time off, a closure, maintenance (admin). */
  export namespace blocks {

    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    export namespace admin {
      /** Block out time on a resource so nobody can book it: a holiday or maintenance, for example (admin only). */
      export async function create(params: { collectionId: string; appId: string } & BlockInput): Promise<BookingAllocation> {
      checkArgs("bookings.blocks.admin.create({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
        return post<BookingAllocation>(`${basePath(collectionId, appId, true)}/blocks`, input)
      }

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
      export async function list(named: { collectionId: string; appId: string } & BlockListOptions): Promise<ListResult<BookingAllocation>> {
      checkArgs("bookings.blocks.admin.list({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...params } = named
        return request<ListResult<BookingAllocation>>(`${basePath(collectionId, appId, true)}/blocks${listQuery(params)}`)
      }

      /** Remove a block, making the time bookable again (admin only). */
      export async function remove(blockId: string, params: { collectionId: string; appId: string }): Promise<Deleted> {
      checkArgs("bookings.blocks.admin.remove(blockId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
        return del<Deleted>(`${basePath(collectionId, appId, true)}/blocks/${encodeURIComponent(blockId)}`)
      }
    }
    }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link bookings.create} through the admin route. */
    export async function create(params: { collectionId: string; appId: string } & BookingInput): Promise<AdminBooking> {
    checkArgs("bookings.admin.create({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...input } = params
      return _create(true, collectionId, appId, input)
    }

    /** {@link bookings.get} through the admin route. */
    export async function get(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions): Promise<AdminBooking> {
    checkArgs("bookings.admin.get(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
      return _get(true, collectionId, appId, bookingId, opts)
    }

    /** {@link bookings.confirm} through the admin route. */
    export async function confirm(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { payment?: 'waive' })): Promise<AdminBooking> {
    checkArgs("bookings.admin.confirm(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
      return _confirm(true, collectionId, appId, bookingId, opts)
    }

    /** {@link bookings.cancel} through the admin route. */
    export async function cancel(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number })): Promise<AdminBooking> {
    checkArgs("bookings.admin.cancel(bookingId, { collectionId, appId, … })", arguments, true)
    const { collectionId, appId, ...opts } = params
      return _cancel(true, collectionId, appId, bookingId, opts)
    }

    /** {@link bookings.move} through the admin route. */
    export async function move(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions & MoveBookingInput): Promise<AdminBooking> {
      checkArgs("bookings.admin.move(bookingId, { collectionId, appId, editToken?, … })", arguments, true)
      const { collectionId, appId, editToken, ...input } = params
      return _move(true, collectionId, appId, bookingId, input, { editToken })
    }

    /** {@link bookings.freebusy} through the admin route. */
    export async function freebusy(params: { collectionId: string; appId: string } & FreeBusyOptions): Promise<FreeBusyResult> {
    checkArgs("bookings.admin.freebusy({ collectionId, appId, … })", arguments, false)
    const { collectionId, appId, ...q } = params
      return _freebusy(true, collectionId, appId, q)
    }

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
    export async function query(params: { collectionId: string; appId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("bookings.admin.query({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...body } = params
      return post<QueryResult>(`${basePath(collectionId, appId, true)}/query`, body)
    }

    /**
     * What a bookings query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/app/:appId/bookings/query
     */
    export async function queryFields(params: { collectionId: string; appId: string }): Promise<QueryDescription> {
      checkArgs("bookings.admin.queryFields({ collectionId, appId })", arguments, false)
      const { collectionId, appId } = params
      return request<QueryDescription>(`${basePath(collectionId, appId, true)}/query`)
    }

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
    export async function list(named: { collectionId: string; appId: string } & BookingListOptions): Promise<ListResult<Booking>> {
      checkArgs("bookings.admin.list({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...params } = named
      return request<ListResult<Booking>>(`${basePath(collectionId, appId, true)}${listQuery(params)}`)
    }

    /** Update zones and descriptive fields (admin). PATCH /bookings/:bookingId */
    export async function update(bookingId: string, params: { collectionId: string; appId: string } & BookingUpdateInput): Promise<Booking> {
      checkArgs("bookings.admin.update(bookingId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...input } = params
      return patch<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}`, input)
    }

    /**
     * Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A
     * refund Stripe can't take now is retried by the platform (`refundPending: true`).
     * POST /bookings/:bookingId/refund
     */
    export async function refund(bookingId: string, params: { collectionId: string; appId: string } & { amount?: number; reason?: string }): Promise<BookingRefundResult> {
      checkArgs("bookings.admin.refund(bookingId, { collectionId, appId, … })", arguments, true)
      const { collectionId, appId, ...opts } = params
      return post<BookingRefundResult>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/refund`, opts || {})
    }

    /** Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made). */
    export async function extendHold(bookingId: string, params: { collectionId: string; appId: string; holdMinutes: number }): Promise<Booking> {
      checkArgs("bookings.admin.extendHold(bookingId, { collectionId, appId, holdMinutes })", arguments, true)
      const { collectionId, appId, holdMinutes } = params
      return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/extend-hold`, { holdMinutes })
    }

    /** confirmed → completed (admin). */
    export async function complete(bookingId: string, params: { collectionId: string; appId: string }): Promise<Booking> {
      checkArgs("bookings.admin.complete(bookingId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/complete`, {})
    }

    /** confirmed → no_show (admin). */
    export async function noShow(bookingId: string, params: { collectionId: string; appId: string }): Promise<Booking> {
      checkArgs("bookings.admin.noShow(bookingId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/no-show`, {})
    }

    /** Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again. */
    export async function reopen(bookingId: string, params: { collectionId: string; appId: string }): Promise<Booking> {
      checkArgs("bookings.admin.reopen(bookingId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return post<Booking>(`${basePath(collectionId, appId, true)}/${encodeURIComponent(bookingId)}/reopen`, {})
    }

    /** {@link bookings.tickets} through the admin route: any booking's codes, to print or send again. No links. */
    export async function tickets(bookingId: string, params: { collectionId: string; appId: string }): Promise<BookingTickets> {
      checkArgs("bookings.admin.tickets(bookingId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return _tickets(true, collectionId, appId, bookingId)
    }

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
    export async function door(params: { collectionId: string; appId: string } & BookingDoorOptions): Promise<BookingDoorList> {
      checkArgs("bookings.admin.door({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...q } = params
      return request<BookingDoorList>(`${basePath(collectionId, appId, true)}/door${queryString(q)}`)
    }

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
    export async function arrivals(params: { collectionId: string; appId: string } & BookingArrivalsInput): Promise<BookingArrivalsResult> {
      checkArgs("bookings.admin.arrivals({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      return post<BookingArrivalsResult>(`${basePath(collectionId, appId, true)}/arrivals`, input)
    }

    /**
     * Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date
     * range (optionally with one person / room), each send hydrated with their booking ({{ booking }}).
     * No segment to make. POST /bookings/message
     */
    export async function message(params: { collectionId: string; appId: string } & MessageBookersInput): Promise<MessageBookersResult> {
      checkArgs("bookings.admin.message({ collectionId, appId, … })", arguments, false)
      const { collectionId, appId, ...input } = params
      return post<MessageBookersResult>(`${basePath(collectionId, appId, true)}/message`, input)
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `bookings.adminIf(isAdmin).get(…)`. Always admin is `bookings.admin.get(…)`; always public is
   * `bookings.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof bookings
  export function adminIf(isAdmin: boolean): typeof admin | typeof bookings
  export function adminIf(isAdmin: boolean): typeof admin | typeof bookings {
    return pickAdmin('bookings', isAdmin, admin, bookings)
  }
}
