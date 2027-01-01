# Person panels

Show what your app knows about a person wherever the business looks at them: "2 bookings, 1 unpaid". Declare
it once. The **CRM's contact page** shows it, and so does **Messages**, beside the emails they send.

A panel is a glance. The work (moving a booking, a refund) stays on your app's own screen, which the panel
opens.

## What you get without one

The platform shows panels of its own, so don't build these:

- **What they own:** the items they hold, where products are on.
- **Bookings:** if your app keeps its bookings in the platform ([bookings.md](bookings.md)), theirs show already:
  coming up and the last few, with what's unpaid. Each row opens your app, so publish the screen in `adminViews`:
  `{ "id": "booking", "path": "/bookings/{bookingId}" }`. Without it, `event` (`{eventId}`, the slot) or `offering`
  (`{offeringId}`) is used; with none, a button opens your app.
- **Orders:** what they bought from the shop. Rows open the Shop; where it is off, the app that publishes
  `{ "id": "order", "path": "/orders/{orderId}" }`.
- **Memberships:** theirs, with when each renews or ends. Rows open the Memberships app, or one that publishes
  `{ "id": "member", "path": "/members/{subscriptionId}" }`.

Declare a panel when you know more than that, or when a row needs a button that does something. **An app with a
person panel of its own gets none of these opening in it,** so yours must show its bookings too.

## Declare it

In `app.manifest.json`:

```json
"panels": [
  { "id": "bookings", "title": "Bookings", "on": "contact", "function": "panelBookings" }
],
"functions": {
  "definitions": [
    { "name": "panelBookings", "trigger": { "type": "http" }, "visibility": "admin", "capabilities": ["sl:bookings:read"] }
  ]
}
```

| Field | Meaning |
|---|---|
| `id` | Letters, digits, `-`, `_`; up to 40. |
| `title` | The heading. |
| `on` | What it is about: `"contact"`. |
| `function` | An **admin** http server function. |
| `tab` | Optional. `true`, or a short title ("Classes"): also a tab on the customer's page with the whole list. |

At most 2 per app. Shown only while the app is installed and switched on. A website can have them too.

## Return the payload

Your function is called with **POST**:

```json
{ "panel": "bookings", "contact": { "id": "…", "userId": null }, "conversation": null }
```

`conversation` is `null` on the contact page. In Messages it is the open conversation (as in
[conversation-extensions.md](conversation-extensions.md#panels)): use its `about` to put the booking they
are writing about first.

It returns a **dashboard card's payload** ([admin-cards.md](admin-cards.md#return-the-payload)):

```ts
import type { AdminCardPayload, PersonPanelRequest } from '@proveanything/smartlinks'

export async function panelBookings(ctx, event): Promise<AdminCardPayload> {
  const { contact, conversation } = event.body as PersonPanelRequest
  const about = conversation?.about?.type === 'booking' ? conversation.about.id : null
  const bookings = await upcomingBookingsOf(ctx, contact.id)     // your own query, kept to one
  if (!bookings.length) return { empty: { text: 'No bookings' } }
  bookings.sort((a, b) => Number(b.id === about) - Number(a.id === about))
  return {
    value: bookings.length, label: bookings.length === 1 ? 'booking' : 'bookings',
    layout: 'dates',
    items: bookings.map((b) => ({
      title: b.title, date: b.startsAt, path: `/bookings/${b.id}`,
      ...(b.paid ? {} : { status: { tone: 'attention', text: 'Unpaid' } }),
      menu: [{ label: 'Change booking', path: `/bookings/${b.id}/change` }, { label: 'Resend ticket', run: 'resend', input: { bookingId: b.id } }],
    })),
    more: { label: 'See all', path: `/bookings?contact=${contact.id}` },
  }
}
```

- **Pick the layout that fits:** rows, pictures, dates, details, a chart ([Rows](admin-cards.md#rows)).
- **Buttons that do something here** (`run`) call this same function again with `action` in the body, beside `contact` and
  `conversation` ([Actions](admin-cards.md#actions)). Check the record is this person's before you change it.
- **Nothing to say:** return `empty`. The contact page leaves an empty panel out.
- **Paths are paths in your own admin.** The business's screen opens your app there.
- **Budgets:** about 2 seconds and 16KB. A slow or failing panel says so and holds up nothing.
- **It runs as the admin who is looking.**

## A tab with the whole list

On the customer's page a panel is a **short summary**: the number, the status, and three rows or one strip of small
pictures. So put what matters first. When there can be more than that, add `"tab"`: the panel's "See all" then opens a
tab beside Profile and Activity, with every row and the same menus and buttons.

Your same function fills it, a page at a time, with `list` in the body:

```json
{ "panel": "bookings", "contact": { "id": "…", "userId": null }, "conversation": null, "list": { "limit": 30, "cursor": null } }
```

Answer `{ items, nextCursor }` (`PersonPanelListPage`): the same rows as the card's, drawn in the card's `layout`.
`nextCursor` is any string you like and comes back as `list.cursor`; leave it out on the last page.

```ts
const { contact, list } = event.body as PersonPanelInput
if (list) {
  const page = await allBookingsOf(ctx, contact.id, list)      // newest first, list.limit at most
  return { items: page.rows.map(asRow), nextCursor: page.next }
}
```

About 8 seconds and 128KB a page. The tab shows only while the panel has something to show. Messages shows the panel, not the
tab.

## Which one to use

| You want | Use |
|---|---|
| What you know about the person | `panels` with `"on": "contact"` (this page) |
| Something about the conversation itself, or for someone who isn't a contact yet | [`conversations.panels`](conversation-extensions.md) |
| A button beside a conversation, or a suggested reply | [`conversations.actions`, `suggestReply`](conversation-extensions.md) |
| A number for the whole business | [`adminCards`](admin-cards.md) |

If an app declares the same `id` in both `panels` and `conversations.panels`, a contact's conversation shows
only the person panel.

## Reading them

`GET /admin/collection/:collectionId/contacts/:contactId/panels` → `{ items: PersonPanel[], nextCursor: null }`.

`GET …/contacts/:contactId/panels/:appId/:panelId/items?limit=&cursor=` → `{ items, nextCursor }`: the whole list, for one with a
`tab`. Draw the first with the card view's `view: 'summary'` and the second with `view: 'full'`.

`POST …/contacts/:contactId/panels/:appId/:panelId/action` with `{ action, input }` runs one of its actions → `{ payload, message }`.
