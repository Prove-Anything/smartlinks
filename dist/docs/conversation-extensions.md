# Conversation extensions

Add your app's own way of working beside a conversation in **Messages' Inbox**:

- **A panel:** "This customer's warranties", "Open cases", "Their last order". **If it is about the person, declare a
  [person panel](person-panels.md) instead**: it shows here and on the CRM's contact page.
- **An action:** a button such as "Make a case", which opens one of your admin screens with the conversation.
- **A suggested reply:** staff ask your app for a reply, and your function writes it.

The conversation itself stays in the platform. Your app never keeps its own copy of the messages. It
keeps its own records (a case, a claim) and links conversations to them with `about` and `links`
(see [comms.md](comms.md)).

---

## Declare them

In `app.manifest.json`:

```json
"conversations": {
  "panels": [
    { "id": "warranties", "title": "Warranties", "function": "panelWarranties", "when": { "contact": true } }
  ],
  "actions": [
    { "id": "make-case", "label": "Make a case", "view": "case.new", "icon": "briefcase" }
  ],
  "suggestReply": { "function": "suggestReply", "label": "Suggest a reply" }
},
"functions": {
  "definitions": [
    { "name": "panelWarranties", "trigger": { "type": "http" }, "visibility": "admin", "capabilities": ["sl:records:read"] },
    { "name": "suggestReply", "trigger": { "type": "http" }, "visibility": "admin", "capabilities": ["sl:ai:write"] }
  ]
}
```

| Field | Meaning |
|---|---|
| `panels[]` | At most 4. `id` (letters, digits, `-`, `_`; up to 40), `title`, `function` (an **admin** http server function). |
| `actions[]` | At most 3. `id`, `label` (up to 40 characters), and `view` (one of your `adminViews`) or `path` (a hash route in your admin). `icon`: a Lucide name. |
| `suggestReply` | One per app. `function`, and `label` (default "Suggest a reply"). |
| `when` | On any of them. Keeps it to the conversations it is for. See below. |

### `when`

| Key | Shown only when |
|---|---|
| `channels` | The conversation is on one of these: `email`, `sms`, `whatsapp`, `chat` (a website chat handed to the team). |
| `contact: true` | The person is a contact. Someone who wrote in and isn't one yet has only an address. |
| `about` | The conversation is `about` one of these record types. |

Messages shows extensions only from apps installed and switched on in the collection.

---

## Panels

Messages calls your function with **POST** and this body:

```json
{
  "panel": "warranties",
  "conversation": {
    "id": "…", "contactId": "…", "address": null, "inboxId": "…", "channel": "email",
    "subject": "My kettle leaks", "status": "open", "about": null, "links": []
  }
}
```

It returns a **dashboard card's payload** (an `AdminCardPayload`, see [admin-cards.md](admin-cards.md)),
and Messages draws it:

```ts
import type { AdminCardPayload, ConversationPanelRequest } from '@proveanything/smartlinks'

export async function panelWarranties(ctx, event): Promise<AdminCardPayload> {
  const { conversation } = event.body as ConversationPanelRequest
  if (!conversation.contactId) return { empty: { text: 'Not a customer yet' } }
  const found = await ctx.sl.appRecords.query({ recordType: 'warranty', contactId: conversation.contactId, limit: 5 })
  if (!found.data.length) return { empty: { text: 'No warranties', action: { label: 'Register one', path: '/warranties/new' } } }
  return {
    value: found.data.length, label: found.data.length === 1 ? 'warranty' : 'warranties',
    items: found.data.map((w) => ({ title: w.data.product, subtitle: `Until ${w.data.until}`, path: `/warranties/${w.id}` })),
  }
}
```

- **Paths are paths in your own admin.** Messages opens your app there.
- **It is called each time someone opens the conversation**, so keep it to one cheap query.
- **Budgets:** about 2 seconds and 16KB. A slow or failing panel shows "couldn't load" and never holds up the rest.
- **It runs as the admin looking at the conversation.**
- **A website can have panels too.** Its admin and event functions run on SmartLinks, not in the site's own worker.

## Actions

An action opens your view with the conversation as params:

| Param | |
|---|---|
| `conversationId` | Always. |
| `contactId` | When the person is a contact. |
| `aboutType`, `aboutId` | When the conversation is about a record. |

Declare the ones your view uses in its `params` ([admin-views.md](admin-views.md)). Optional params arrive
as query params. To link the conversation to the record you make, `PATCH` the conversation's `links`
(or set `about` when you send from it).

## Suggested replies

Your function gets the conversation and its last 20 turns, oldest first, with notes for the team left
out:

```json
{
  "conversation": { "id": "…", "contactId": "…", "channel": "email", "subject": "My kettle leaks", "…": "…" },
  "thread": [
    { "direction": "in", "from": "customer", "channel": "email", "subject": "My kettle leaks", "text": "It leaks from the base.", "at": "2026-12-14T10:00:00Z" },
    { "direction": "out", "from": "business", "channel": "email", "text": "Sorry to hear that…", "at": "…" }
  ]
}
```

`from` is `customer`, `business` (someone at the business) or `assistant` (the inbox's assistant).

It returns a `ConversationSuggestion`:

```json
{ "text": "Thanks Pat, that model is covered…", "sources": [{ "title": "Warranty terms", "url": "https://…" }],
  "why": "In warranty until March", "needsPerson": false }
```

- `text` is required: Markdown, as Messages' composer writes it.
- `sources`: at most 10, shown under the suggestion. `url` must be https.
- `needsPerson: true` marks it for a person to look at before anything is promised.
- **A person always reads it and sends it.** Nothing goes out by itself.
- **Budget:** about 25 seconds. An AI call is fine (its usage is metered to the collection as usual).

The platform's own assistant (set per inbox in Messages) already suggests replies from the business's
knowledge. Suggest replies only when your app knows something it can't: the customer's case, their
warranty, your own rules.

---

## The API Messages uses

```
GET  /admin/collection/:collectionId/conversations/:id/extensions
     → { panels: [{ appId, id, title, payload?, problem? }],
         actions: [{ appId, id, label, view | path, icon?, params }],
         suggesters: [{ appId, label }] }
POST /admin/collection/:collectionId/conversations/:id/suggest   { appId }
     → { suggestion: { appId, label, text, sources, why?, needsPerson } }
```

`problem` is `slow` or `failed`. Another host showing conversations (the CRM's person page) can draw
the same extensions with these.
