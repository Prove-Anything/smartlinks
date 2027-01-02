# Admin cards

Cards your app adds to a collection's **dashboard** in SmartLinks Studio — the first thing an admin
sees. "3 new enquiries", "2 questions waiting for an answer", "Your site is live", with a button
straight into your app's admin.

- **Data cards** (the default, any app): you declare the card and an **admin server function** that
  returns a small JSON payload. Studio draws it — a consistent look, no app code in Studio.
- **Component cards** (first-party and approved publishers): a React component from your app's
  `adminCards` bundle, for things a data card can't show (charts, inline edits). It gets the same
  cached payload as its `data` prop.

## Fast by construction

Dashboards that load 20 widgets × 50 calls on every visit are the thing to avoid. So:

1. **One request per dashboard.** Studio calls `adminCards.list(collectionId)` once and gets every
   card back — never one request per card.
2. **Served from a cache.** A card's last payload is kept and shown immediately. On a warm dashboard
   **no card function runs at all.**
3. **Recomputed only when its data changed.** You declare what the card depends on in
   `refresh.on`; when one of those changes (any write through SmartLinks), the card is marked stale and
   recomputed **in the background** the next time someone looks. The new payload arrives over
   SmartLinks Realtime as a `cards` change. Your FAQ count is recounted when an FAQ changes, not on
   every login.
4. **Budgets.** A card function gets about **2 seconds** and **16KB** of output. A slow or failing card
   shows its last payload marked as updating / couldn't refresh — it never holds up the page.

Keep card functions to one cheap query. If a number is expensive (a big aggregate), keep it up to date
yourself as data changes and have the card function read it.

## Declare a card

In `app.manifest.json`:

```json
"adminCards": {
  "cards": [
    {
      "id": "unanswered",
      "title": "FAQ",
      "description": "Questions waiting for an answer",
      "function": "cardUnanswered",
      "sizes": ["small", "medium"],
      "priority": 40,
      "refresh": { "on": ["records:question"], "maxAge": "1d" }
    }
  ]
},
"functions": {
  "files": { "js": { "umd": "functions.umd.js", "esm": "functions.es.js" } },
  "definitions": [
    { "name": "cardUnanswered", "trigger": { "type": "http" }, "visibility": "admin",
      "authority": "collection", "capabilities": ["sl:records:read"] }
  ]
}
```

| Field | |
|---|---|
| `id` | Unique in the app (letters, digits, `-`, `_`; up to 40). |
| `title` | The card's heading (the payload can override it). |
| `description` | One line for the "add a card" picker. |
| `kind` | `data` (default) or `component`. |
| `function` | The **admin** http server function returning the payload. Required for data cards. |
| `component` | Component cards: the export name in the `adminCards` bundle. |
| `sizes` | `small` (3/12), `medium` (6/12), `wide` (8/12), `full` (12/12). First = default. Default `["medium"]`. |
| `priority` | Lower first, until the collection arranges its dashboard. Default 100. |
| `refresh.on` | What the data depends on — see below. |
| `refresh.maxAge` | Recompute at least this often: seconds, or `"30m"`, `"6h"`, `"2d"`. Default 6h, minimum 1m. |

### `refresh.on`

| Value | Changes when |
|---|---|
| `records` | Any of **this app's** records is created, updated or deleted |
| `records:<type>` | This app's records of that `recordType` |
| `bookings` | This app's bookings |
| `cases` | This app's cases |
| `products` | A product in the collection |
| `proofs` | A proof |
| `assets` | An asset |
| `apps` | The collection's installed apps |
| `collection` | The collection itself |
| `settings` / `settings:<group>` | Any settings group / that one |

Data that changes without an event (visit counts, "due this week") — use `maxAge` only.

## Return the payload

The function returns an `AdminCardPayload` — every field optional; return what the card needs.
It's called with **POST** (an http function's default method — no `trigger.methods` needed) and the body
`{ "card": "<card id>" }`, so one function can serve several cards:

```ts
import type { AdminCardPayload } from '@proveanything/smartlinks'

export async function cardUnanswered(ctx): Promise<AdminCardPayload> {
  // One query: the newest 3 open questions, plus the total.
  const open = await ctx.sl.appRecords.query({ recordType: 'question', status: 'open', limit: 3, sort: '-createdAt' })
  const total = open.pagination.total ?? open.data.length
  if (!total) return { value: 0, label: 'questions waiting', status: { tone: 'ok', text: 'All answered' } }
  return {
    value: total,
    label: total === 1 ? 'question waiting' : 'questions waiting',
    status: { tone: 'attention', text: 'Answer them so they show on your site' },
    items: open.data.map((q) => ({ title: q.data.question, meta: q.createdAt, path: `/questions/${q.id}` })),
    todo: [{ text: `Answer ${total} FAQ question${total === 1 ? '' : 's'}`, action: { label: 'Answer', path: '/questions?status=open' } }],
    actions: [{ label: 'Open FAQ', path: '/' }],
  }
}
```

| Field | Shown as |
|---|---|
| `title` | Heading (overrides the declared title) |
| `value`, `label`, `unit` | The big number/value and its caption |
| `trend` | `{ direction: 'up'\|'down'\|'flat', label?, good? }` — `good` picks the colour |
| `status` | `{ tone: 'ok'\|'attention'\|'neutral'\|'error', text }` — `attention`/`error` also go to the To do strip |
| `progress` | `{ done, total, label? }` — a progress bar |
| `chart` | `{ type?: 'bar'\|'line', points: [{ label, value }], unit? }` — one thing, up to 31 points, oldest first; labels like `2027-01` or `2027-01-31` read as dates |
| `details` | Up to 8 facts `{ label, value }`, one to a line ("Level: Gold"); an ISO-date value reads as a date |
| `items`, `layout` | Up to 12 rows, drawn as a `list` (default), as `pictures` or as `dates`: see [Rows](#rows) |
| `more` | `{ label, path \| url }` — the link under the rows, "See all" |
| `todo` | `[{ text, action? }]` — collected into the dashboard's To do strip |
| `actions` | Up to 2 buttons `{ label, path \| url \| run }` — `path` opens your app's admin there; `run` does something here: see [Actions](#actions) |
| `empty` | `{ text, action? }` — shown instead of the body when there's nothing yet |

No HTML, no styling: every card is drawn the same way, in the collection's theme. The same payload is drawn on
Studio's home, on the CRM's contact page and in Messages ([person-panels.md](person-panels.md)).

### Rows

Six layouts cover most cards: a number (`value`), a list, pictures, dates, details and a chart. Pick by what the
person needs to see first:

| Showing | Use |
|---|---|
| Orders, entries, cases | `items` (the default `list`): 3 rows on a medium card, 5 on a wide one |
| Things with a photo: products, assets | `layout: 'pictures'`: 6 tiles on a medium card, 12 on a wide one |
| Bookings, events, appointments | `layout: 'dates'` with a `date` on each row, soonest first |
| Facts about one thing: a membership | `details` |
| A figure over time | `chart` |

Every row has the same parts, whichever the layout. Give the ones you have:

```ts
{
  title: 'Pottery for beginners', subtitle: 'Studio 2',
  date: '2027-01-31T10:00:00Z',                        // or a whole day, '2027-01-31'
  amount: '£25.00', status: { tone: 'attention', text: 'Unpaid' },
  image: 'https://…', path: '/bookings/b1',             // the row opens this (or an https `url`)
  menu: [                                               // the row's "…", up to 4
    { label: 'Change booking', path: '/bookings/b1/change' },
    { label: 'Resend ticket', run: 'resend', input: { bookingId: 'b1' } },
  ],
}
```

`amount` is text: you format the money. Order the rows yourself; the first ones are shown.

### Actions

A button or menu entry opens something (`path`, `url`) or does something on the spot (`run`). Keep `run` for
small things with one obvious result: resend, mark as paid, check in. Anything with choices to make belongs on your
own screen: use `path`.

- The person is always asked first, in the card. `confirm` is the question; without it, the label. `danger: true` draws
  it in red: use it for what can't be undone or costs money.
- On yes, **the card's own function is called again** with `action: { id, input }` in the body. Do it, then return the card
  as it now stands, plus `message`: one line for the person who pressed it.

```ts
import type { AdminCardActionInput, AdminCardAnswer } from '@proveanything/smartlinks'

export async function cardTickets(ctx, event): Promise<AdminCardAnswer | Response> {
  const action = event.body.action as AdminCardActionInput | undefined
  let message: string | undefined
  if (action?.id === 'resend') {
    const booking = await findBooking(ctx, String(action.input.bookingId)) // look it up: never trust the input
    if (!booking) return Response.json({ message: 'That booking is no longer there.' }, { status: 404 })
    await resendTicket(ctx, booking)
    message = `Sent to ${booking.email}`
  }
  return { ...(await drawTickets(ctx)), message }
}
```

- **Check `id` and `input` like any request.** They come from a browser.
- **To say no, answer with a 4xx and a `message`.** It is shown as you wrote it. Any other fault is shown as "couldn't do that
  just now", and nothing is tried twice.
- An action has about 10 seconds. The function needs the write capabilities for what it does.
- On the dashboard the card is then worked out again for everyone, without `action`.

Use **`authority: "collection"`** with read capabilities: a card's payload is cached and shown to every
admin of the collection, so it shouldn't depend on who happened to load it.

## The dashboard and its layout

The layout belongs to the **collection** — every admin sees the same dashboard, set up once (by the
sign-up wizard, or an admin arranging it). It's the `studioHome` settings group:

```json
{ "version": 1, "cards": [ { "key": "faq:unanswered", "size": "small" }, { "key": "platform:products", "hidden": true } ] }
```

Cards not in the layout follow by `priority`, so a newly installed app's cards appear on their own;
an uninstalled app's cards drop out. Save it with `adminCards.saveLayout`.

## Reading the dashboard (hosts)

```ts
import { adminCards, realtime } from '@proveanything/smartlinks'

const { cards, hidden, layout } = await adminCards.list(collectionId)   // display order
realtime.onChange({ collectionId }, { type: 'cards' }, () => reload())  // a card was recomputed
await adminCards.refresh(collectionId, 'faq', 'unanswered')             // the card's refresh button
```

Draw them with the SDK's renderer, so every host (Studio, Forge's preview) shows a card the same
way. Pass your React in; the SDK doesn't bundle React:

```tsx
import React from 'react'
import { createAdminCardViews } from '@proveanything/smartlinks'
const { AdminCardView, AdminCardGrid, AdminCardTodo } = createAdminCardViews(React)

<AdminCardTodo cards={cards} onAction={open} />
<AdminCardGrid>
  {cards.map((c) => <AdminCardView key={c.key} card={c} onAction={open} onRefresh={refresh} />)}
</AdminCardGrid>
```

`onRun(action, card)` runs an action and answers `{ payload, message }`. Leave it out and the card draws no button that has
`run`. The call is `POST /admin/collection/:collectionId/cards/:appId/:cardId/action` with `{ action, input }`.

`words` translates the few words the card says itself.

`onAction(action, card)`: `action.path` opens the card's app admin at that path; `action.url` opens a
link. Colours follow the SDK theme tokens (`--sl-color-*`); override with `--slc-bg`, `--slc-fg`,
`--slc-muted`, `--slc-border`, `--slc-accent`, `--slc-ok`, `--slc-attention`, `--slc-error`,
`--slc-radius`. `normaliseAdminCardPayload(raw)` trims a raw function result exactly as the server
does (for previews).

Each card has `state`: `fresh`, `stale` (last payload, a newer one is coming), `pending` (first
computation still running) or `error` (last attempt failed; `payload` is the last good one).

## Component cards

For first-party and approved publishers. Ship an `adminCards` bundle (built like widgets) and declare
it:

```json
"adminCards": {
  "files": { "js": { "umd": "admin-cards.umd.js", "esm": "admin-cards.esm.js" }, "css": "admin-cards.css" },
  "cards": [ { "id": "visits", "title": "Visitors", "kind": "component", "component": "VisitsCard",
               "function": "cardVisits", "sizes": ["wide", "full"], "refresh": { "maxAge": "1h" } } ]
}
```

The component gets `{ collectionId, appId, size, data, SL, openApp(path?), lang }`. Draw from `data`
(the cached payload of its `function`) — don't fetch on mount; that's what keeps the dashboard fast.
`smartlinks-doctor` checks your cards.
