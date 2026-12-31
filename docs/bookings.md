# Bookings: slots, bookings and allocations

Generic booking objects for **any** booking app: event tickets, classes, tours, table reservations,
one-to-one appointments, room and equipment hire. The platform gives you the objects and the
guarantees. Your app owns the rest: schedule, policy and UI. Payment can be the platform's too: see
[Paid bookings](#paid-bookings).

```ts
import { bookings, utils } from '@proveanything/smartlinks'
```

---

## What the platform guarantees (and what it doesn't)

| The platform | Your app |
|---|---|
| **No double-booking** of a person / room / table, however many requests arrive at once | The schedule (opening hours) and its UI |
| **No overselling** a slot's capacity | Booking policy: notice, durations, who may book |
| **Atomic** writes: a booking with several parts (a stylist *and* a chair) succeeds whole or not at all | Prices and ticket types (the platform can take the payment and refund: [Paid bookings](#paid-bookings)) |
| **Idempotent** creates (`idempotencyKey`): a retried request never books twice | Queues, waiting rooms, throttling for high-demand sales |
| **Holds** that expire and give the place back | Confirmation / reminder content (flows on booking events) |
| Who may book publicly, by **per-app rules** (like records / cases) | |

---

## The three objects

- **Slot** — a time window with a **capacity**: an event performance, a class, a tour at 2pm. Seats
  are counted (`booked`, `remaining`).
- **Booking** — the customer's reservation and its lifecycle. This is what "my bookings" lists.
- **Allocation** — what a booking actually claims: seats on a slot (`mode: 'capacity'`) or
  exclusive time on a resource (`mode: 'exclusive'`). Most apps never touch these directly: they're
  returned on `booking.allocations`.

**Resources are not a new object.** Staff, rooms, tables and equipment are whatever you already use —
app records, contacts, products — referenced by type + id: `{ resourceType: 'record', resourceId: 'staff-sam' }`.

### Booking statuses

| Status | Holds a place? | Meaning |
|---|---|---|
| `held` | yes, until `holdExpiresAt` | Claimed while the customer pays / confirms; expires automatically |
| `pending` | yes | Claimed, waiting for the business to approve |
| `confirmed` | yes | Booked |
| `completed` / `no_show` | yes (the time was used) | Outcome after the event (admin) |
| `cancelled` | no | `cancelReason`: `admin`, `owner`, `hold_expired` or your own |
| `waitlisted` | no | Waiting; confirming it claims the place if one is free |

---

## Events and classes — slots

```ts
// Admin (Studio, or your app's server function): publish the sessions
const slot = await bookings.slots.create(collectionId, appId, {
  startsAt: '2026-11-14T19:30:00Z', endsAt: '2026-11-14T21:00:00Z',
  capacity: 200,
  perContactLimit: 4,          // max 4 seats per person on this slot, enforced atomically
  data: { title: 'Autumn concert' },
})

// A class that also needs its instructor free: the slot blocks the instructor's time too
await bookings.slots.create(collectionId, appId, {
  startsAt, endsAt, capacity: 12,
  resourceType: 'record', resourceId: 'instructor-ana', blockResource: true,
})

// A series, all-or-nothing (max 500)
await bookings.slots.createMany(collectionId, appId, sessions, { seriesId })

// Public: open slots with places left
const { data } = await bookings.slots.list(collectionId, appId, { from, to, available: true })
data[0].remaining
```

Book seats:

```ts
const booking = await bookings.create(collectionId, appId, { slotId: slot.id, quantity: 2, idempotencyKey })
```

Recurring events are **expanded into concrete slots** (`seriesId`); there's no recurrence rule
stored on a slot.

---

## Appointments — exclusive time on a resource

```ts
await bookings.create(collectionId, appId, {
  resourceType: 'record', resourceId: 'staff-sam',
  startsAt: '2026-11-03T10:00:00Z', endsAt: '2026-11-03T10:30:00Z',
  bufferAfter: 15,             // admin: blocks 10:30–10:45 too (clean-up); the booking still shows 10:00–10:30
}, true)
```

Several resources at once — all-or-nothing:

```ts
await bookings.create(collectionId, appId, {
  startsAt, endsAt,
  allocations: [
    { resourceType: 'record', resourceId: 'stylist-jo' },
    { resourceType: 'record', resourceId: 'chair-2' },
  ],
}, true)
```

A pool with no fixed times (3 kayaks, bookable any time) is three resources; your app picks a free one.

### Blocked time

```ts
await bookings.blocks.create(collectionId, appId, { resourceType: 'record', resourceId: 'staff-sam', startsAt, endsAt, data: { reason: 'training' } })
```

Planned time off usually belongs in your schedule (an override); blocks are for ad-hoc blocked time.

---

## Schedules and free times

**Your app owns the schedule.** Store it however you like — usually an app record. For the time maths,
the SDK ships a pure helper:

```ts
const schedule = {
  timezone: 'Europe/London',
  weekly: { mon: [{ start: '09:00', end: '12:30' }, { start: '13:30', end: '17:00' }], tue: [{ start: '09:00', end: '17:00' }] },
  overrides: [{ from: '2026-12-24', to: '2026-12-28', hours: [] }, { date: '2026-11-07', hours: [{ start: '10:00', end: '13:00' }] }],
}

const fb = await bookings.freebusy(collectionId, appId, { resources: ['record:staff-sam'], from, to }, true)
const times = utils.freeTimes({
  hours: schedule, busy: fb.resources[0].busy,
  from, to, duration: 30, step: 30, bufferAfter: 15, minNotice: 240,
})
// → [{ start, end }, …] in UTC; render in the booker's timezone
```

- Times are **local wall-clock** in `timezone`, so "9 to 5" stays 9 to 5 across daylight-saving changes.
- A missing day is closed; hours never cross midnight (split them); `end` may be `'24:00'`.
- `overrides` win over `weekly` (`hours: []` = closed).
- Also exported: `utils.withinSchedule`, `utils.openIntervals`, `utils.subtractIntervals`, `utils.validateSchedule`.

`freebusy` returns busy intervals only (bookings, blocks, slots that block a resource) — never who
booked. It's collection-wide: a resource is busy whichever app booked it.

---

## Who can book — per-app rules

Exactly like records, cases and threads:

- **Admin calls are unconditional** — Studio users, and **your app's own server functions** (they call
  the admin routes with your app's authority). Pass `admin = true`.
- **Public calls** (`admin = false`, the default for `create`) follow your app's config in
  `sites/{collectionId}/apps/{appId}` (`POST /admin/collection/:cId/apps/:appId`). With no config,
  **public booking is refused** — only admins (and your functions) can book.

Pick a mode per app:

| Mode | Config | Suits |
|---|---|---|
| **Public booking** | `publicCreate.bookings` allows anonymous and/or signed-in callers | "Book an appointment with me", simple events — no server code |
| **Admin-only booking** | no `publicCreate.bookings` | Extra validation, queues, payment-first, high demand: book through your server function |

### `publicCreate.bookings`

```json
{
  "publicCreate": {
    "bookings": {
      "anonymous": {
        "allow": true,
        "enforce": { "status": "held" },
        "limits": { "maxQuantity": 4, "holdMinutes": 15 },
        "rules": { "targets": ["slots"], "minNoticeMinutes": 60, "horizonDays": 90 },
        "edit": { "editToken": true }
      },
      "authenticated": {
        "allow": true,
        "enforce": { "status": "confirmed", "visibility": "owner" },
        "rules": {
          "targets": ["slots", "resources"],
          "schedule": true,
          "resourceTypes": ["record"],
          "durations": [30, 60],
          "minNoticeMinutes": 240,
          "bufferAfter": 15
        }
      }
    }
  }
}
```

| Field | Meaning |
|---|---|
| `enforce.status` | `confirmed` (instant), `pending` (business approves), `held` (pay / confirm next). Default `pending`. The caller can't override it. |
| `enforce.visibility` | Default: `owner` for signed-in, `admin` for anonymous |
| `limits.maxQuantity` | Max seats / claims per booking |
| `limits.holdMinutes` | Hold length for public `held` bookings (default 15, max 60) |
| `rules.targets` | `slots` (only your published slots) and/or `resources` (free-form time). Default `['slots']` |
| `rules.schedule` | **Required for `resources`.** The platform checks the requested time against the resource's schedule: an app record of **your app** with `recordType: 'availability'`, `parentType` / `parentId` = the resource, `data` in the standard shape above |
| `rules.resourceTypes` | Which resource types the public may book |
| `rules.durations` | Allowed lengths in minutes |
| `rules.minNoticeMinutes`, `rules.horizonDays` | How soon / how far ahead |
| `rules.bufferBefore`, `rules.bufferAfter` | Applied to every public booking (the caller can't set buffers) |
| `edit.editToken` | Anonymous only: the create response carries `editToken` **once** — store it so the guest can manage the booking. `edit.windowMinutes` limits how long it works |

Public callers can't set `contactId` (signed-in callers get their own contact; guests none), the
admin zone, buffers, `customId` or `sourceSystem`.

### `ownerActions.bookings` — what the booker may do afterwards

```json
{
  "ownerActions": {
    "bookings": {
      "cancel":  { "allow": true, "cutoffMinutes": 1440 },
      "move":    { "allow": true, "cutoffMinutes": 1440 },
      "confirm": { "allow": true }
    }
  }
}
```

Default: nothing. `cutoffMinutes` = not within that time of the start (`CUTOFF_PASSED`). A late cancel
the business allows: `"cancel": { "allow": true, "cutoffMinutes": 1440, "late": "no_refund" }`: after the
cutoff the booker may still cancel, the place frees up, nothing is refunded (the answer says `late: true`). `move`
re-checks the create rules for the new time. `confirm` turns the booker's own **held** booking into
`confirmed` — only for apps that take no payment (a hold waiting for its payment answers
`PAYMENT_REQUIRED`); `pending` and `waitlisted` are the business's to confirm.

```ts
// Signed-in booker
await bookings.cancel(collectionId, appId, bookingId)
const mine = await bookings.mine(collectionId, appId, { from: new Date() })

// Guest, with the token from create
const b = await bookings.get(collectionId, appId, bookingId, false, { editToken })
await bookings.move(collectionId, appId, bookingId, { slotId: other.id }, false, { editToken })
```

### `publicRead.bookings.freebusy`

`{ "publicRead": { "bookings": { "freebusy": true } } }` lets public pages call `bookings.freebusy`.
Off by default — most apps serve free times through their own function.

---

## In a server function — `ctx.sl.bookings`

When public booking is off, your app books through its own server function. `ctx.sl.bookings` is
the same API, admin-side, for **your app's** bookings only (`sl:bookings:read` / `sl:bookings:write`):

```ts
// manifest: { name: 'book', trigger: { type: 'http' }, visibility: 'public', authority: 'collection',
//             capabilities: ['sl:bookings:write', 'sl:contacts:write'] }
export async function book(ctx, req) {
  const me = await ctx.sl.contacts.forCaller()          // null when signed out
  // … your rules: hours (utils.withinSchedule), a queue token, a member level, a price …
  const b = await ctx.sl.bookings.create({
    resourceType: 'record', resourceId: req.body.staffId,
    startsAt: req.body.startsAt, endsAt: req.body.endsAt, bufferAfter: 10,
    contactId: me?.contactId, status: 'confirmed', idempotencyKey: req.body.requestId,
  })
  return Response.json({ id: b.id, startsAt: b.startsAt })
}
```

`create`, `get`, `query`, `mine` (the caller's own), `update`, `confirm`, `cancel`, `move`,
`extendHold`, `complete`, `noShow`, `reopen`, `door`, `arrivals`, `tickets`, `freebusy`, `checkout`, `refund`, `slots.*`, `blocks.*`. Errors carry `code`,
`status` and `details` exactly as over HTTP. The local test harness
(`@proveanything/smartlinks/testing`) runs bookings in memory with the same rules.

---

## Paid bookings

The platform can take the payment for you: on the business's own Stripe account (connected once in
Studio → Payments), with our fee for your app, and refunds when bookings are cancelled. Your app
names prices; it never handles card details, Stripe keys or webhooks.

**1. Prices, set by admins only.** On a slot, ticket types in `data.prices`; for appointments, the
app's price list in its config, `bookingPayments.prices`. Amounts are minor units (pence).

```ts
await bookings.slots.create(collectionId, appId, {
  startsAt, endsAt, capacity: 40,
  data: { title: 'Santa\'s grotto', prices: [{ id: 'adult', label: 'Adult', amount: 1200 }, { id: 'child', label: 'Child', amount: 600 }] },
})
```

```json
{
  "bookingPayments": {
    "required": true,
    "prices": [{ "id": "cut", "label": "Haircut", "amount": 2500, "durationMinutes": 30, "resourceIds": ["staff-1"] }],
    "ownerCancelRefund": "full",
    "successUrl": "https://example.com/booked",
    "cancelUrl": "https://example.com/book"
  }
}
```

- `required: true` closes the free way in: a plain `bookings.create` of a priced booking fails with
  `PAYMENT_REQUIRED`, so nobody skips the payment by calling the API. `required: false` (set
  explicitly) is payment switched off: `checkout` books for free and the prices stay for later. Unset,
  a priced booking through `checkout` is charged.
- An appointment price is tied to what's booked: the booked length must be its `durationMinutes`, the
  resource one of its `resourceIds` (`PRICE_MISMATCH` otherwise), and the booking's `data.service`
  is set from the price.
- `sessionMinutes` (30–120, default 30): time on Stripe's page; the place is held 10 minutes longer.
  `payWithinHours` (1–168, default 48): for requests, see below. `allowedHosts`: other hosts a page may
  pass as `successUrl` / `cancelUrl` (the business's own hosts only).

**2. Book and pay.**

```ts
const r = await bookings.checkout(collectionId, appId, {
  slotId, lines: [{ priceId: 'adult', quantity: 2 }, { priceId: 'child', quantity: 1 }], // 3 places
  email, customer: { name, email },
})
if (r.checkoutUrl) location.href = r.checkoutUrl          // pay on Stripe's page
else if (r.request) showRequestSent()                      // approval first: a pay link follows
else showBooked(r.booking)                                 // free
// Appointments: { resourceType, resourceId, startsAt, endsAt, priceId: 'cut' }
```

The booking is **held** while the person pays; Stripe's webhook confirms it (`booking.paid`, then
`booking.confirmed` as usual, so your confirmation emails don't change). Not paid in time: cancelled
(`payment_not_completed`) and the places go back at once. On the success page:

```ts
const b = await bookings.bySession(collectionId, appId, new URLSearchParams(location.search).get('session_id')!)
if (b.confirming) setTimeout(reload, 2000) // the webhook is a moment behind
```

Every booking response carries a read-only `payment`: `{ status: 'awaiting' | 'paid' |
'partially_refunded' | 'refunded' | 'waived', total, currency, refunded, lines }`, and emails get it
formatted as `{{ booking.payment.totalText }}`, `{{ booking.payment.lines }}`.

**3. Bookings that need approval** (the rules book as `pending`): nobody pays for a booking they don't
have yet. `checkout` keeps the place and fixes the price, `checkoutUrl: null, request: true`. When
staff confirm it (`bookings.confirm(…, true)`), it becomes a hold until the pay-by time and
`booking.payment_requested` fires: put `{{ booking.payment.link }}` and `{{ booking.payment.payByText }}`
in that flow's email. The link goes straight to Stripe; an app with its own pay page calls
`bookings.pay(collectionId, appId, bookingId, token)`. Unpaid by then, the place goes back. Staff can
confirm without payment with `{ payment: 'waive' }` (paid in cash).

**4. Cancelling and refunds.** The booker cancelling (per `ownerActions.bookings.cancel`) is refunded
by `bookingPayments.ownerCancelRefund` (`'full'`, default, or `'none'`). Staff choose:
`bookings.cancel(…, true, { refund: 'full' | 'none' | 500 })`. A refund without cancelling:
`bookings.refund(collectionId, appId, bookingId, { amount })`. A refund Stripe can't take right away is
retried by the platform; the booking is flagged `refund_failed` after three tries. A paid booking
moves only to a place at the same price.

Events: `booking.paid`, `booking.refunded`, `booking.payment_requested`, `booking.payment_refunded` (paid
after the place had gone: refunded in full and flagged `refunded_no_place`). Flags on the booking:
`paid_late`, `payment_mismatch`, `refunded_no_place`, `refund_failed`.

In a server function, `ctx.sl.bookings.checkout({ …, status: 'held' | 'pending' })` does the same
without the public rules; `ctx.sl.bookings.refund(id, { amount })`. In the local test harness there is
no Stripe: `checkoutUrl` is pretend and `ctx.sl.bookings.payWith(bookingId)` stands in for the payment.

**Your own payments instead.** Nothing here is required: an app that takes payment its own way (its own
Stripe keys, credits, vouchers) uses holds and confirm as below.

## Payments your app takes itself, and high-demand sales

The platform gives you what your own payment or credits flow needs:

1. Create the booking **`held`** (claims the place; `holdMinutes`).
2. Take payment. Slow step? `bookings.extendHold(…, minutes)` (admin; capped at 24h from creation).
3. **Confirm after payment** — from your function or payment webhook handler. Confirm is idempotent, so
   a repeated webhook is harmless. A run-out hold fails with `HOLD_EXPIRED`.
4. If it's never confirmed, the hold expires within a minute: the booking becomes `cancelled`
   (`cancelReason: 'hold_expired'`) and the place goes back. Void the payment intent on the
   `booking.hold_expired` event.

Keep payment references, amounts, credits and refunds in the booking's `admin` / `owner` zones.

**High demand** (queues, lotteries, bot checks): turn public booking **off** so the only way in is
your server function; it checks the queue token / per-person limit / throttle, then creates a short
`held` booking. The platform guarantees nothing is oversold however many requests arrive.

---

## At the door

Every booking has ticket codes: one for the whole party, and one for each place, so friends can arrive apart.
A place counts once, whichever phone scans it. The calls work the same with signal and without: a phone
keeps the list, keeps what happened, and sends it later.

```ts
// 1. The list a staff phone keeps: bookings, ticket codes, who is in. Name the app's own fields it needs.
let list = await SL.bookings.door(collectionId, appId, { slotIds: [slotId], data: ['notes'] })
let cursor = list.nextCursor            // over 500 bookings: read the other pages too
// 2. Every so often, only what changed. Replace those bookings, and drop the ones in `gone`.
const changes = await SL.bookings.door(collectionId, appId, { slotIds: [slotId], data: ['notes'], since: list.since })

// 3. Someone arrives. The phone makes each id: sending the same one again changes nothing.
const tap = { id: crypto.randomUUID(), type: 'in', code: scanned, slotId, at: new Date() }
const { items: [r] } = await SL.bookings.arrivals(collectionId, appId, { device: 'Front door', items: [tap] })
if (r.result === 'in') show(`${r.arrived} of ${r.places} in`)

// 4. A wrong tap.
await SL.bookings.arrivals(collectionId, appId, { items: [{ id: crypto.randomUUID(), type: 'undo', itemId: tap.id }] })
```

Appointments ask for a day instead: `{ from, to }`, with `resourceType` and `resourceId` for one person's.

**What came of it.** Without `letIn`, anything but `in` lets nobody in. With `letIn: true` (they have already
gone in, decided with no signal) it is recorded with what was wrong, and uses up the ticket.

| `result` | Means |
|---|---|
| `in` / `absent` | Done |
| `already_in` | That place is in. `first` says when, and on which phone |
| `count_needed` | A party's code with several still to come: ask how many, send `count` |
| `too_many` | More people than places left |
| `wrong_slot` | A ticket for something else: `slot` says what |
| `not_confirmed` | Waiting, held or cancelled: `status` says which |
| `session_needed` | A course: say which date, with `session` (its start) |
| `undone` / `nothing_to_undo` | |
| `unknown` | No such ticket in this app |
| `invalid` | The item is wrong (`message`). Don't send it again |
| `try_again` | A fault on the platform's side. Keep it and send it again |

- **No signal:** find the code in the list, show the answer, keep the item, and send up to 200 at a time later. If
  two phones let the same ticket in, the second hears `already_in`, and both show on the list.
- **Count people from `counted` arrivals only.** The rest are there to be shown.
- **The list goes on a phone**, so the app's own `data` is left out unless named. Don't ask for health answers you
  don't need at a door.
- **A course** (`data.sessions` on the slot) has arrivals for each date, and `course: true` in place of `arrived`.
- **Attended:** a booking is marked `completed` once it is over and someone came, or `no_show` if everyone was
  marked absent, so don't complete it at the door. An app where arriving isn't being seen (a waiting room) sets
  `bookingArrivals: { complete: false }` in its config.
- Once someone is in, the booker can't cancel or move it (`ALREADY_ARRIVED`). Staff can; moving it to a new
  time clears its arrivals.

**The guest's tickets.** `SL.bookings.tickets(collectionId, appId, bookingId, false, { editToken })` answers each ticket
with a `link`: a page with its QR code that needs no sign-in, to open or send to a friend. Flow emails have
`{{ booking.ticketsLink }}` and `{{ booking.qrImage }}`. Staff read any booking's codes with
`bookings.tickets(collectionId, appId, bookingId, true)`. A ticket's `id` is text to send back, not a UUID.

**Taking an outcome back.** `bookings.reopen` puts a `completed` or `no_show` booking back to `confirmed`, and either can be
swapped straight for the other. No confirmation goes again; emails already sent stay sent.

---

## Errors

Booking calls fail with HTTP 409 and an `errorCode` you can show or act on:

| Code | When |
|---|---|
| `SLOT_FULL` | Not enough places left (`details.remaining`) |
| `SLOT_CLOSED` | The slot isn't open |
| `RESOURCE_TAKEN` | The time isn't free on that resource (`details` names it) |
| `PER_CONTACT_LIMIT` / `QUANTITY_LIMIT` | Per-person / per-booking limit |
| `HOLD_EXPIRED` | The hold ran out before confirm / move |
| `INVALID_STATE` | e.g. confirming a cancelled booking |
| `SLOT_OVERBOOKED` / `SLOT_HAS_BOOKINGS` | Lowering capacity below what's booked / changing a booked slot's time or deleting it |
| `TOO_SOON` / `TOO_FAR_AHEAD` / `IN_THE_PAST` / `DURATION_NOT_ALLOWED` | Public time rules |
| `OUTSIDE_SCHEDULE` / `NO_SCHEDULE` / `SCHEDULE_INVALID` | Public schedule check |
| `CUTOFF_PASSED` | Owner action inside its cutoff |
| `PAYMENT_REQUIRED` | A priced booking made without `checkout`, or confirming one that isn't paid |
| `PAYMENTS_NOT_READY` | The business hasn't connected Stripe yet (Studio → Payments) |
| `PRICE_MISMATCH` | The price doesn't fit what's booked (length, staff), or a paid move to another price |
| `NOT_PAID` | Refunding a booking with no payment |
| `ALREADY_ARRIVED` | The booker cancelling or moving a booking someone has arrived on |
| `NOT_CONFIRMED` | The booker's tickets, before the place is theirs (`details.status`) |
| `PRICE_NOT_FOUND` (400) | Unknown `priceId`, or several ticket types and no `lines` |

`403 FORBIDDEN` when the app's rules don't allow the call; `404` for unknown ids.

---

## Events

Recorded after each write commits, for flows and app functions (`trigger: { type: 'event', eventTypes: [...] }`):

`booking.created`, `booking.confirmed`, `booking.cancelled`, `booking.moved`, `booking.completed`,
`booking.no_show`, `booking.reopened`, `booking.hold_expired`, `booking.waitlisted`, `booking.offered`, `booking.starts_in`,
`booking.ended`, `slot.full`, `slot.place_freed`, `slot.cancelled`; paid bookings add `booking.paid`,
`booking.refunded`, `booking.payment_requested`, `booking.payment_refunded`.
Context: `{ appId, status, slotIds }` (bookings) / `{ appId, remaining }` (slots).

### Reminders and follow-ups — `booking.starts_in`, `booking.ended`

The platform says `booking.starts_in` once per lead time before **each date** a confirmed booking covers
(every session of a course), and `booking.ended` once after its last date. So a reminder is a flow like
any other email: no cron function. Lead times are the app's `bookingReminders`:

```json
{ "bookingReminders": { "hoursBefore": [24, 2], "followUp": true } }
```

Default `[24]`, at most three, 1–168 hours each; `{ "off": true }` says neither, `followUp: false` no
`booking.ended`. A booking made inside a lead time isn't reminded for it. In the template,
`{{ booking.next.when.dateTime }}` is the date the reminder is about.

### The waiting list

When a session is full and the app keeps a waiting list (`publicCreate.bookings.<who>.rules.waitlist: true`,
or `ctx.sl.bookings.checkout({ …, waitlist: true })` in a function), the booking joins it as `waitlisted`
(`booking.waitlisted`), its price fixed; `checkout` answers `waitlisted: true`. When places free up the
platform offers them in the order people joined, within a minute:

- **free:** the next person is booked in (`booking.confirmed`, flag `from_waitlist`): your confirmation
  email goes as usual.
- **paid:** the place is held for them for `bookingPayments.offerHours` (24 by default, never past the
  start) with a pay link (`booking.offered`; `{{ booking.payment.link }}` in the email). If they don't
  pay, the place goes to the next person.

### Members

A member is whoever the collection's **entitlements** say is one (`entitlements.md`): a signed-in person
with a live membership (customFields `level`, `memberUntil` not passed: what Memberships keeps, or staff
set by hand) or a loyalty member (the brand's lookup, or the loyalty fields on their contact). Their
tier is the membership's level or the loyalty tier. On a slot:

- a price option for members: `{ "id": "member", "label": "Members", "amount": 0, "members": true }` (any
  member), or `"levels": ["Gold"]` (those tiers, by name, any case). A member who doesn't choose a price
  gets the lowest they qualify for; anyone else choosing it gets `MEMBERS_ONLY` (403).
- members only: `data.membersOnly: true` (or `["Gold"]`): only signed-in members (of those tiers) can book.

The entitlements fallback never makes anyone a member here: when no source answers, the booker pays the
ordinary price. A guest's email never makes them a member.

### Bookings in the person's history

Make one interaction type in your admin with `interactions.ensureType` and keep its id in your app config
as `bookingInteractions: { interactionId }`. The platform then logs each booker's bookings in the CRM
(outcomes `booked`, `attended`, `no_show`, `cancelled`, `waitlisted`), including paid bookings Stripe's
webhook confirms. Don't log them from your app as well.

---

## Confirmations and messages

Nothing is emailed by default: your app decides what goes out, in **flows on booking events**, with
**templates the business can reword in Studio** (Comms → Templates). The platform does the sending,
the hydration and the consent.

### Flows on booking events

A site, or an app on behalf of a business, sets them up through the cloud blueprint
(`cloud/flows.json` in a site; `POST /admin/collection/:cId/blueprint/apply` with
`{ appId, blueprint: { templates, flows } }` from an app's admin screen). Additive: re-applying never
removes what is there, and a template edited in Studio keeps its edits unless the blueprint sends new
wording.

```json
{
  "templates": {
    "booking-confirmed": { "name": "You're booked", "email": { "subject": "{{ booking.serviceName }} on {{ booking.when.date }}", "body": "<p>Hi {{ contact.firstName }}, see you at {{ booking.when.time }}.</p>" }, "sms": { "body": "Booked: {{ booking.when.shortDate }} {{ booking.when.time }}" } },
    "booking-requested": { "name": "Request received", "email": { "subject": "We got your request", "body": "<p>We'll confirm shortly.</p>" } },
    "staff-new-booking": { "name": "You've been booked", "email": { "subject": "New appointment", "body": "<p>{{ booking.customer.name }}, {{ booking.when.dateTime }}</p>" } }
  },
  "flows": [
    { "when": { "event": "booking.confirmed" }, "do": [{ "send": "booking-confirmed", "to": "contact" }, { "send": "staff-new-booking", "to": "resource" }, { "send": "team-new-booking", "to": "team" }] },
    { "when": { "event": "booking.created", "status": "pending" }, "do": [{ "send": "booking-requested", "to": "contact" }] }
  ]
}
```

- `when.event`: `booking.created` / `confirmed` / `cancelled` / `moved` / `completed` / `no_show` /
  `hold_expired`, `slot.full` / `slot.place_freed`; `when.status` narrows to the booking's status at the
  time (`"pending"` for "request received").
- `to`: `contact` — the booker, by their preferred channel (`channel` to force one; a template needs an
  `sms` part to go by text); `team` — the collection's team addresses; an **address** (`"hello@bloom.com"`,
  or a list of up to 10) — a particular inbox, written out: never built from what someone sent
  (`{{ … }}` is refused), at most 200 a day per template; `resource` — the booked
  person or room: a resource that is a contact, or a record with `data.email` / `data.contactId`.
  A **public** resource record (a staff profile the booking page lists) keeps its address on a
  **private child record** instead (`visibility: 'admin'`, `parentType: 'record'`, `parentId` = the
  resource) — the platform looks there too, and the address never ships with the public listing.
- Any step can also take `replyTo` — an address, or `"contact"` (replies go to the person the event is
  about: a team notification answered straight to the booker) — and `cc` / `bcc` (written-out addresses,
  same rules as `to`, counted in the same daily cap; over it the person still gets their email, without the
  copies). A site's `cloud/email.json` (`{ "fromName", "replyTo" }`) sets the name the business's emails come
  from and their default reply-to; the From address is the business's verified domain.
- `attach` on a step adds files (at most 5, 10 MB in all): `"calendar"` — the booking as an `.ics` invite
  that drops straight into the person's calendar (a cancelled booking's invite cancels it there);
  `{ "asset": "<assetId>" }` — a file in the collection's assets (terms, a price list);
  `{ "function": "<name>" }` — your app's own function makes it (a receipt PDF: server-functions.md,
  "Making an email attachment"). E.g. `{ "send": "booking-confirmed", "to": "contact", "attach": ["calendar"] }`.
  One that can't be made is left out; the email still goes.
- Who gets what, in templates: `{{ booking }}` is the booking **ready-formatted**: its fields and
  `data`, plus `serviceName`, `staffName`, `customer`, `durationMinutes`, `when` (`date`,
  `shortDate`, `time`, `endTime`, `dateTime`, `timezone` — in the business's timezone) and, when the
  recipient's timezone is known and differs, `whenFor` (the same in theirs); `editToken` only when the
  recipient is the booker (a guest's manage link). `{{ contact }}` is the recipient; `{{ appConfig }}`
  the app's public config (a booking page's address, the business name) for sends to the contact.

### Who is reachable

A **guest** who books with an email or phone gets a **contact** (found by that identity or made,
filling only empty fields: a form's details never overwrite a known contact), and so does a customer
**staff book in by hand** (`customer: { name, email, phone }` on the body or in `data`). Admin
creates may pass `contactId` instead. A booking with no contact gets no messages: show the booker why
an email is worth giving.

### Messaging everyone booked — `bookings.message`

No list to build, no segment to save: send a template to everyone on a slot, or everyone booked in a
window (optionally with one resource), each hydrated with **their own** booking.

```ts
// Everyone on tomorrow's 10:00 class
await SL.bookings.message(collectionId, appId, { templateId, slotId })
// Everyone booked with Sam next week, by email even if they prefer texts
await SL.bookings.message(collectionId, appId, { templateId, channel: 'email', from, to, resourceType: 'record', resourceId: samId })
// Everyone on the class, each with their own calendar invite
await SL.bookings.message(collectionId, appId, { templateId, slotId, attach: ['calendar'] })
// → { matched, sent, skipped: { noContact, duplicate, failed }, failures: [{ bookingId, reason }] }
```

`attach` takes the same files as `comms.sendTransactional` (comms.md, "Attachments"); `'calendar'` is
each person's own booking.

A message typed by staff instead of a template: `message: { subject, body, sms? }` (Liquid allowed, so
`{{ booking.title }}` and `{{ contact.firstName }}` work).

```ts
await SL.bookings.message(collectionId, appId, { slotId, message: { subject: 'Car park closed', body: 'Please park on Mill Lane, {{ contact.firstName }}.' } })
```

Statuses default to held, pending and confirmed; at most 500 recipients per call (narrow the window
for more). One message per contact on a slot, one per booking in a window. Also
`ctx.sl.bookings.message(input)` in a server function (`sl:bookings:write`).

### What `{{ booking }}` knows

Besides the booking's own fields and `when` (formatted in the slot's time zone: a booking takes its
slot's `timezone`, so always set one on slots): `title`, `location`, `host` (from the booking's `data`,
else its slot's: `title`, `location`, `teacher`), `sessions` (a course's dates, each with `when`), `next`
(the next date), and for the booker `walletLink`: an "Add to Wallet" page for this booking that needs no
sign-in.

### Calling off and moving a session

```ts
// Called off: every booking cancelled and refunded in full; slot.cancelled once, booking.cancelled each
// (cancelReason 'slot_cancelled', so your email can say "we've had to cancel").
const { cancelled, refunded, failed } = await SL.bookings.slots.cancel(collectionId, appId, slotId)
// Put back a week: the bookings move with it (booking.moved each: the email goes, passes update).
await SL.bookings.slots.update(collectionId, appId, slotId, { startsAt, endsAt, moveBookings: true })
```

### After paying, back to the business's site

`successUrl` / `cancelUrl` may be any of the business's own site addresses (its site on
smartlinks.host, a domain it connected), so send the page the person booked on.

---

## API reference

All take `(collectionId, appId, …)`; `admin` is the last parameter where both exist.

| Call | Admin | Public |
|---|---|---|
| `bookings.create(input, admin?)` | any status, any field | per `publicCreate.bookings` |
| `bookings.list(params?)` | ✓ | — (use `mine`) |
| `bookings.mine(params?)` | — | signed-in booker |
| `bookings.get(id, admin?, { editToken }?)` | ✓ | booker / token |
| `bookings.update(id, input)` | ✓ | — |
| `bookings.confirm / cancel / move(…, admin?, { editToken }?)` | ✓ | per `ownerActions.bookings` |
| `bookings.extendHold / complete / noShow / reopen` | ✓ | — |
| `bookings.door(q) / arrivals(input)` | ✓ | — |
| `bookings.tickets(id, admin?, { editToken }?)` | ✓ | booker / token |
| `bookings.freebusy(q, admin?)` | ✓ | if `publicRead.bookings.freebusy` |
| `bookings.message(input)` | ✓ | — |
| `bookings.slots.create / createMany / update / remove / cancel` | ✓ | — |
| `bookings.slots.list / get(…, admin?)` | ✓ | open, public slots |
| `bookings.blocks.create / list / remove` | ✓ | — |
| `utils.freeTimes / withinSchedule / openIntervals / subtractIntervals / validateSchedule` | pure helpers | |

REST: `/{admin|public}/collection/:cId/app/:appId/bookings[/slots|/blocks|/slots/:id/cancel|/freebusy|/mine|/:id[/confirm|/cancel|/move|/extend-hold|/complete|/no-show|/reopen|/tickets]|/door|/arrivals]`.
