# Workforce: rotas, clock-in and timesheets from the objects you have

A restaurant rota, a club's marina team, a care round, a factory shift. SmartLinks has **no separate
workforce object**, and you don't need one: each idea lands on an object that already keeps its rule.

| Piece | Where it lives | What it guarantees |
|---|---|---|
| A **person** who works here | A user (so their phone works) + their **contact** + a staff **app record** (`recordType: 'staff'`) | One person, no second people list |
| An **area** (Bar, Kitchen, Marina) | A **container** (a place); a record when there's nothing physical | The tag on the staff-door wall belongs to the place |
| A **role** (barista, RIB driver) | A list on the staff record; a shift asks for one | — |
| A **certificate** (food hygiene, powerboat) | An app record with `expiresAt`, the scan as a file on it | Expiry is queryable |
| A **shift** | A **booking slot**: `resource` = the area, `capacity` = people needed, `data.role` | Repeating shifts are a series (`slots.createMany`) |
| A **person on a shift** | A **booking**, with exclusive time on `rota:<personId>` | Nobody is rostered twice at once |
| Offered / asked for / on / worked / missed | Booking statuses `held` / `pending` / `confirmed` / `completed` / `no_show` | A `held` offer lapses by itself |
| Leave, sickness | A **block** on the person's keys | Other apps can't book them either |
| **Clock in, out, breaks** | **Attestations**, subject = the person's contact, type `clock` | Can't be edited; a correction is a new record with a reason |
| "Sam hasn't clocked in" | The `booking.not_checked_in` event | Said once per shift |
| Timesheet | Worked out from `clock` records, never stored as an editable total | Can't drift from the facts |
| Approved, sent to payroll | Attestations `timesheet.approved`, `timesheet.exported` | "Was this week paid?" has an answer |
| Who may manage, approve, see costs | **User groups**, checked in your server functions | — |
| Badge in on a shared tablet | **Badges** ([badges.md](badges.md)) | A step-in is never a sign-in |

Workforce code runs in **server functions** (`ctx.sl.bookings`, `ctx.sl.attestations`, `ctx.sl.tags`):
the rota is staff data, never something a public page reads directly.

---

## Questions to settle first

1. **Areas and roles.** Which places need people, and which skills does a shift ask for?
2. **Cover.** How many people per area, fixed or driven by demand (covers booked, event places taken)?
3. **How is clock-in proved?** A phone tapping a wall tag, a badge on a shared tablet, or a button in
   the staff app (weakest, but often enough). See "How sure" in [badges.md](badges.md).
4. **Who approves timesheets**, and which payroll system takes them?
5. **Do staff swap shifts themselves**, or ask a manager?

---

## 1. Shifts

```ts
// Friday bar, 18:00–23:00, three people
const shift = await ctx.sl.bookings.slots.create({
  startsAt: '2026-12-18T18:00:00Z', endsAt: '2026-12-18T23:00:00Z',
  capacity: 3, data: { area: barId, role: 'bar' },
})
```

Put a person on it with a booking that takes a seat on the slot **and** exclusive time on their own
rota key, both or neither. The key stops them being on two shifts at once, and keeps the rota apart from
other apps that book the same person (a hairdresser's Appointments key stays free for haircuts):

```ts
await ctx.sl.bookings.create({
  contactId: jane.contactId, status: 'confirmed',
  allocations: [
    { slotId: shift.id, quantity: 1 },
    { resourceType: 'rota', resourceId: jane.id, startsAt: shift.startsAt, endsAt: shift.endsAt },
  ],
})
```

**Open shifts** are slots with places left; staff ask with a `pending` booking, a manager confirms.
**Offers to a pool** use the waitlist with a timed hold ([bookings.md](bookings.md)).

**Swaps** move a shift to someone else in one step, so it is never empty in between:

```ts
await ctx.sl.bookings.reassign(bookingId, {
  contactId: priya.contactId,
  replace: [{ from: `rota:${tom.id}`, to: `rota:${priya.id}` }],
})
```

**Leave** is a block on every key the person has (`rota` and any other app's key for them), so off is off
everywhere:

```ts
for (const [resourceType, resourceId] of [['rota', jane.id], ['record', jane.appointmentsStaffId]]) {
  await ctx.sl.bookings.blocks.create({ resourceType, resourceId, startsAt, endsAt, data: { reason: 'leave' } })
}
```

## 2. Cover against demand

How busy will it be? Count other apps' bookings over the evening, with no names:

```ts
const d = await ctx.sl.bookings.demand({
  from: '2026-12-18T17:00:00Z', to: '2026-12-18T23:00:00Z',
  bucket: '1h', apps: ['restaurant', 'events'], timezone: 'Europe/London',
})
// d.rows: per app and hour, places booked on its slots (84 covers, 120 event places) … compare with the people on shift
```

Your cover rule (one on the floor per 20 covers) lives in your code or the app's settings.

## 3. Clock-in

A clock record is an attestation about the person. Prove the tap first when a wall tag is used:

```ts
const tap = await ctx.sl.tags.verifyTap({ claimSetId, code, d, c, purpose: 'clock' })
if (!tap.valid || !tap.fresh) throw new Error('Tap the staff-door tag again')

await ctx.sl.attestations.create({
  subjectType: 'contact', subjectId: caller.contactId,
  attestationType: 'clock',
  value: { kind: 'in', area: barId, shiftId: bookingId, via: 'tag', tagId: tap.tag.id },
})
```

`kind` is `in`, `out`, `break` or `back`. On a shared tablet, the person steps in with their badge and
your function reads who they are from `ctx.caller` ([badges.md](badges.md)); record `via: 'badge'` and the
level.

**Mistakes are corrected, never edited.** A correction points at the record it replaces and needs a
reason; lists leave corrected records out unless you ask (`withCorrected: true`):

```ts
await ctx.sl.attestations.create({
  subjectType: 'contact', subjectId: sam.contactId, attestationType: 'clock',
  recordedAt: '2026-12-18T23:05:00Z', value: { kind: 'out' },
  correctsId: wrongRecord.id, reason: 'Forgot to clock out; confirmed by the duty manager',
})
```

## 4. "Hasn't clocked in"

Switch on the check in the app's settings, then handle the event in a flow like any booking email:

```json
"bookingCheckIn": { "attestationType": "clock", "kind": "in", "graceMinutes": 10, "earlyMinutes": 60 }
```

Ten minutes after a confirmed shift starts with no `clock` `in` since an hour before it,
`booking.not_checked_in` fires once. Send the manager the shift and who else is free
(`ctx.sl.bookings.freebusy`).

## 5. Timesheets and payroll

Hours come straight from the clock records. Read the week's `clock` entries for everyone (corrected
ones are already left out), pair each `in` with the next `out`, and subtract breaks:

```ts
const entries = await ctx.sl.attestations.list({   // an array, oldest first not guaranteed: sort it
  attestationType: 'clock', recordedAfter: weekStart, recordedBefore: weekEnd, limit: 1000,
})
// group by subjectId, sort by time, pair in → out … then show planned (bookings) against worked
```

`ctx.sl.attestations.summary({ subjects, attestationType, groupBy: 'week', bySubject: true })` gives counts
and totals of a numeric value per person per week, for a quick "who clocked in how often".

When a manager approves, record it, and export **only approved totals**:

```ts
await ctx.sl.attestations.create({
  subjectType: 'contact', subjectId: jane.contactId, attestationType: 'timesheet.approved',
  value: { periodStart, periodEnd, ordinaryHours: 38.5, otherHours: 4, by: caller.userId },
})
```

A CSV (person, payroll id from the staff record, period, hours) is the first way out. A connector
([connectors.md](connectors.md)) to the payroll system comes next; whichever sends it records
`timesheet.exported` with the payroll system's reference.

## 6. Who may do what

User groups say what someone may do in the software: `rota-managers` publish and reassign, `payroll`
approves and exports, everyone else sees their own shifts. Check them in each function
([user-groups.md](user-groups.md)). Roles on the staff record (barista, RIB driver) say what someone can
do at work; don't mix the two.

## Don't

- **Don't store hours as an editable number.** Work them out from `clock` records.
- **Don't edit or delete a clock record.** Correct it, with a reason.
- **Don't use an app's own booking key for shifts.** Use `rota:<personId>`.
- **Don't send customer booking emails for shifts.** Give the rota app its own flows.
- **Don't build pay rules, tax or contracts.** Stop at approved hours; payroll does the rest.

## Switching it on

Badges and shared devices need the `workforce` capability ([badges.md](badges.md#switching-it-on)).
Rotas, clock records and timesheets don't: they use bookings and attestations, which every business has.
