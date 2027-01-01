# Communications (Comms & Broadcasts)

This guide covers the full communications surface of the SDK: transactional sends, multi-channel broadcasts, consent management, push registration, and analytics.

---

## What You Can Do

- **Transactional Send** — Fire a single targeted message to one contact without creating a broadcast record.
- **Broadcasts** — Define and enqueue multi-channel campaigns (email, push, SMS, WhatsApp); preview and test before sending.
- **Comms Settings** — Configure topics and unsubscribe behaviour per collection.
- **Consent & Preferences** — Record opt-ins/outs and per-subject preferences.
- **Method Registration** — Register email, SMS, and Web Push contact methods.
- **Analytics** — Query delivery events, recipient lists, and log custom events.

---

## Transactional Send

Sends a single message to one contact using a template. No broadcast record is created. The send is logged to the contact's communication history with `sourceType: 'transactional'`.

**Endpoint:** `POST /admin/collection/:collectionId/comm/send`

```typescript
import { comms } from '@proveanything/smartlinks'
import type { TransactionalSendRequest } from '@proveanything/smartlinks'

const result = await comms.sendTransactional('collectionId', {
  contactId:  'e4f2a1b0-...',
  templateId: 'warranty-update',
  channel:    'preferred',          // 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet' | 'preferred' (default)
  props:      { claimRef: 'CLM-0042', decision: 'approved' },
  include: {
    productId: 'prod-abc123',       // hydrate product context into template
    appCase:   'c9d1e2f3-...',      // hydrate an app case record
  },
  ref:   'warranty-decision-notification',  // arbitrary string for your own tracking
  appId: 'warrantyApp',
})

if (result.ok) {
  console.log(`Sent via ${result.channel}`, result.messageId)
} else {
  console.error('Send failed:', result.error)
}
```

### Request Body

| Field | Type | Description |
|-------|------|-------------|
| `contactId` | `string` | **Required.** Contact to send to. |
| `templateId` | `string` | **Required.** Template to render. |
| `channel` | `'email' \| 'sms' \| 'whatsapp' \| 'push' \| 'wallet' \| 'preferred'` | Channel to send on. `'preferred'` (default) picks the contact's best available channel. |
| `props` | `Record<string, unknown>` | Extra variables merged into template rendering. |
| `include` | object | Hydration flags — see table below. |
| `ref` | `string` | Arbitrary reference string stored with the event. |
| `appId` | `string` | App identifier, used for context/logging. |
| `attach` | `EmailAttachmentSpec[]` | Files on the email — see [Attachments](#attachments). |

**`include` fields:**

| Field | Type | Description |
|-------|------|-------------|
| `collection` | `boolean` | Include collection data in template context. |
| `productId` | `string` | Hydrate a specific product. |
| `proofId` | `string` | Hydrate a specific proof. |
| `user` | `boolean` | Include the requesting user's data. |
| `appCase` | `string` | Hydrate an app case record by ID. |
| `appThread` | `string` | Hydrate an app thread record by ID. |
| `appRecord` | `string` | Hydrate an app record by ID. |

### Response

```typescript
// Success
{ ok: true; channel: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet'; messageId?: string; attachmentsLeftOut?: string[] }

// Failure
{ ok: false; error: string }
```

### Attachments

`attach` puts files on the email (email only — ignored when the send goes by text or push). At most 5
files and 10 MB in all; PDF, Word / Excel / PowerPoint, images, text, CSV and calendar files.

```typescript
await comms.sendTransactional(collectionId, {
  contactId, templateId: 'booking-confirmed', appId: 'appointment-booking',
  include: { booking: bookingId },
  attach: [
    'calendar',                                   // the booking's .ics invite (needs include.booking + appId)
    { asset: 'a1b2c3' },                          // a file uploaded to the collection's assets
    { function: 'receiptPdf' },                   // the app's own server function makes it
    { filename: 'Quote.pdf', contentType: 'application/pdf', content: base64 },  // a file you made
    { filename: 'Report.pdf', file: signedUrl },  // a private file you made (pdf.create return: 'signedUrl')
  ],
})
```

A malformed list is refused (`transactional.attach_invalid`). A file that can't be made at send time
(a missing asset, a function that fails) is left out and listed in `attachmentsLeftOut` — the email
still goes. The request body is capped at 10 MB, so for big files make a private file and pass `file`.
`bookings.message` takes the same `attach` (`'calendar'` is each person's own booking).

---

## Messaging one person from an app

Every app sends through the platform: a booking reminder, a cancellation, an event update, "we got your
entry". You never set up email or SMS yourself. Each message:
- goes out on the person's preferred channel, or one you name;
- respects their opt-outs;
- is logged with your app;
- shows in the Messages app and on the contact's Activity in the CRM.

**From server code** (`sl:messages:write`):

```js
const out = await ctx.sl.messages.send({
  to: 'caller',                              // or contactId
  templateId: 'tpl_booking_cancelled',       // or message: { subject, body, sms?, languages? }
  include: { booking: bookingId },           // hydrates {{ booking }}, as comm/send
  about: { type: 'booking', id: bookingId, view: 'booking', params: { bookingId }, label: 'Sat 3pm' },
})
if (!out.ok) ctx.log('not sent', { reason: out.reason }) // 'opted_out' | 'no_channel' | 'no_contact' | 'template_not_found'
```

**From an admin screen:** `SL.comms.sendTransactional(collectionId, { contactId, message | templateId, about, category: 'service', appId })`.

- **Service messages only.** A confirmation, a reminder, a cancellation or an update. Marketing goes out
  as a campaign, with its opt-in and unsubscribe.
- **Someone who can't be reached is an answer, not an error.** `ctx.sl.messages.send` returns
  `{ ok: false, reason }`; only a real failure throws.
- **A typed message** is plain text with Liquid (`{{ contact.firstName }}`), sent exactly like a template:
  `{ subject, body, sms? }`.

### More than one language

A business can write its emails in several languages, and each customer gets theirs. The main words stay where
they are and the others sit beside them, in the same fields:

```js
const message = {
  subject: 'Your repair is ready', body: 'Come and collect it.',
  language: 'en', // what these are written in; left out, the business's main language
  languages: {
    de: { subject: 'Ihre Reparatur ist fertig', body: 'Sie können sie abholen.' },
  },
}
await ctx.sl.messages.send({ contactId, message })
```

- **Don't work out the language yourself.** Send every language you have. The platform picks the one the
  person reads and writes dates and money to match.
- **The same shape everywhere:** on a saved template's channels (`channels.email.languages.de`), on a message,
  and in your app's own email settings, so a setting can be passed straight to a send.
- **Nothing is translated for the business.** A language that isn't written, or is missing its subject or
  body, sends the main words, never half of each.
- **Codes:** `de`, `fr-CA`, `zh-Hans`. Somebody who reads `de-AT` gets `de`.
- **Where a person's language comes from:** the Language on their contact (`locale`). When it is empty, the
  first thing they do on the business's site or app fills it from their browser. Staff can change it, and it is
  never overwritten by a guess.
- `language: 'de'` on the send itself asks for one language, whatever theirs is: for a "send me a test".
- An approved WhatsApp template stays in its one language.

### Replies that come back to your app

An answer to your app's message normally goes to the business, and your app never sees it. Add
`replies: 'app'` and what they write back to that one message, by email, text or WhatsApp, comes to Messages and
to your app:

```js
const out = await ctx.sl.messages.send({
  contactId,
  message: { subject: 'New reply in your thread', body: '{{ contact.firstName }}, reply to answer.' },
  about: { type: 'thread', id: threadId },
  replies: 'app',
})
if (out.ok && !out.repliesTo) ctx.log('answers to this one go to the business')
```

- **It needs** `about`, naming one of your app's own records, and the `sl:replies:read` permission as well as
  `sl:messages:write`. Without them the call throws.
- **The answer says whether it worked.** `repliesTo` is `'app'`, or `null` when replies can't come back: it
  went as a push or wallet message, from a sender nobody can reply to, or replies are not switched on. It was
  still sent. Only invite people to reply when you can rely on it.
- **An email is exact; a text is a good guess.** An email says which message it answers. A text is taken to
  answer the last message that person was sent: see "Texts and WhatsApp" in
  [server-functions.md](server-functions.md#texts-and-whatsapp).
- **To hear the replies,** add a function that listens for `message.replied:thread`: see
  [server-functions.md](server-functions.md#hearing-replies-to-your-messages), which also lists the replies your
  app is not told about.
- **From server code only.** The admin-screen call has no `replies`.

### What a message is about

`about: { appId?, type, id, view?, params?, label? }` names the record the message was sent for, and the
admin screen that shows it. `view` and `params` are one of your manifest `adminViews`
([admin-views.md](admin-views.md)).
- **Where it shows:** the Message log shows "Bookings · Sat 3pm", and it is a link to your screen. A reply
  opens a conversation that links to the same record.
- **Defaults:** `appId` defaults to your app.
- **Ids only:** never put content in it.
- **Reading it back:** the log can be filtered by it: `GET /admin/collection/:id/comm/query/events?aboutType=booking&aboutId=B-123`,
  or `app=<appId>` for everything your app sent.

## Broadcasts

Broadcasts are multi-channel campaigns defined and managed under a collection. Create a broadcast record in the platform first, then use the SDK to preview, test, and enqueue.

**Import:**
```typescript
import { broadcasts } from '@proveanything/smartlinks'
import type { BroadcastSendRequest } from '@proveanything/smartlinks'
```

### Preview

Render a broadcast template for a given channel without sending.

```typescript
const preview = await broadcasts.preview('collectionId', 'broadcastId', {
  email: 'user@example.com',       // optional: override recipient email for preview
  channelOverride: 'push',         // force a specific channel
  props: { productId: 'prod_123' },
  hydrate: true,
  include: { product: true, proof: true }
})
// preview.ok      — true
// preview.channel — the channel it was rendered for: 'email' | 'push' | 'sms' | 'whatsapp'
// email: preview.html, preview.subject · push: preview.payload, preview.subject · sms and whatsapp: preview.body
```

### Test Send

Send a single test message to a contact.

```typescript
await broadcasts.sendTest('collectionId', 'broadcastId', {
  contactId: 'contact_123',
  props: { promo: 'JAN' }
})
```

### Enqueue Production Send

Enqueue a background send to all recipients. When `channel` is omitted the broadcast's own mode setting drives channel selection:
- `preferred` — picks the best single channel per recipient.
- `channels` / `all` — sends on every enabled channel.

```typescript
const body: BroadcastSendRequest = {
  pageSize: 200,
  hydrate: true,
  include: { product: true, proof: true, user: true }
}
await broadcasts.send('collectionId', 'broadcastId', body)
```

### Manual Send

```typescript
await broadcasts.sendManual('collectionId', 'broadcastId', { /* overrides */ })
```

### Topic Targeting and Consent

A broadcast must declare a `topic` under `broadcast.data.topic` (e.g. `newsletter`, `critical`). The topic key must match one defined in your collection's comms settings, and consent enforcement uses it at send time.

Consent resolution order (per recipient, per channel):
1. `preferences._default.topicsByChannel[channel][topic]`
2. `preferences._default.channels[channel]`
3. `preferences._default.topics[topic]`
4. Subject-specific preferences (when hydrating a subject context)

Minimal broadcast data shape (`attach` is optional — uploaded assets only, the same files on every email):
```json
{
  "data": {
    "topic": "newsletter",
    "attach": [{ "asset": "a1b2c3" }],
    "channelSettings": {
      "mode": "preferred",
      "channels": [
        { "channel": "email", "enabled": true, "priority": 1, "templateId": "tmpl_newsletter_email" },
        { "channel": "push",  "enabled": true, "priority": 2 }
      ]
    }
  }
}
```

### Append Recipients and Events

```typescript
// Append a single delivery event
await broadcasts.append('collectionId', {
  broadcastId: 'broadcastId',
  contactId:   'contact_123',
  channel:     'email',
  eventType:   'delivered',
  outcome:     'success'
})

// Append bulk events
await broadcasts.appendBulk('collectionId', {
  params: { broadcastId: 'broadcastId', channel: 'push' },
  ids:    ['contact_1', 'contact_2'],
  idField: 'contactId'
})

// List recipients
const recips = await broadcasts.recipients('collectionId', 'broadcastId', { limit: 50 })
```

---

## Admin Comms Settings

Configure unsubscribe behaviour and topics per collection.

**Base path:** `admin/collection/:collectionId/comm.settings`

### Get Settings

```typescript
import { comms } from '@proveanything/smartlinks'
const { settings } = await comms.getSettings('collectionId', { includeSecret: true })
// settings.unsub — { requireToken, hasSecret }
// settings.topics — map of topic key → config
```

### Patch Settings

```typescript
await comms.patchSettings('collectionId', {
  unsub: { requireToken: true, secret: '<your-secret>' },
  topics: { /* ... */ }
})
```

To clear the unsubscribe secret, send `secret: ''`.

### Topics Config

Each topic key maps to a config object:

```json
{
  "newsletter": {
    "label": "Newsletter",
    "description": "Occasional updates and stories",
    "classification": "marketing",
    "defaults": {
      "policy": "opt-in",
      "byChannel": { "email": "opt-in", "push": "opt-in" },
      "channels": { "email": true, "push": true, "sms": false }
    },
    "rules": {
      "allowChannels": ["email", "sms", "push"],
      "allowUnsubscribe": true
    },
    "required": false
  },
  "critical": {
    "label": "Critical Notices",
    "classification": "transactional",
    "defaults": {
      "policy": "opt-out",
      "channels": { "email": true, "push": true }
    },
    "rules": { "allowChannels": ["email", "push"], "allowUnsubscribe": false },
    "required": true
  }
}
```

- `classification`: `'transactional'` or `'marketing'` — used by the UI when no explicit policy is set.
- `defaults.policy`: `'opt-in'` or `'opt-out'` — fallback policy for channels not overridden by `byChannel`.
- `required: true` and `rules.allowUnsubscribe: false` — use for critical/mandatory messages.

### Unsubscribe Tokens

If `unsub.requireToken` is true, public unsubscribe calls must include a `token` query param.

Token generation (topic opt-out):
```
basis = "${contactId}:${topic}"
token = sha256(basis + ":" + unsub.secret)   // hex
```

Token generation (channel opt-out):
```
basis = "${contactId}:channel:${channel}"
token = sha256(basis + ":" + unsub.secret)
```

Browser helper:
```typescript
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

const token = await sha256Hex(`${contactId}:${topic}:${secret}`)
```

---

## Public Comms API

All public endpoints live under `public/collection/:collectionId/comm/*` and do not require an API key.

### Get Topics

```typescript
const { topics } = await comms.getPublicTopics('collectionId')
```

Each topic carries UI metadata:
- `classification`: `'transactional'` | `'marketing'`
- `defaults.policy`: `'opt-in'` | `'opt-out'`
- `defaults.byChannel[channel]`: per-channel override

Helper to resolve effective policy for a toggle UI:
```typescript
type Policy = 'opt-in' | 'opt-out'

function effectivePolicy(topic: any, channel: 'email' | 'sms' | 'push' | 'wallet'): Policy {
  return (
    topic?.defaults?.byChannel?.[channel] ??
    topic?.defaults?.policy ??
    (topic?.classification === 'marketing' ? 'opt-in' : 'opt-out')
  ) as Policy
}
```

### Sign-up with double opt-in (newsletters)

For a sign-up form — works signed out. SmartLinks emails the address a "confirm your subscription"
link; nothing is consented until it's clicked. The answer is always the same, so the form can't be
used to find out who's registered.

```typescript
await comms.signup('collectionId', {
  email: 'sam@example.com',
  topics: ['newsletter'],
  templateId: config.confirmationTemplateId, // YOUR confirmation email (required)
  fields: { firstName: 'Sam', customFields: { favouriteStore: 'Leeds' } }, // optional
  appId: 'my-newsletter',
})
// → { ok: true, pending: true }  — tell the visitor to check their inbox
```

- **The confirmation email is the app's own** (emails belong to the app that runs the flow — there is
  no platform default): a template in the collection, created and edited in the app's admin, e.g.
  `SL.template.create(collectionId, { name: 'Confirm your subscription', type: 'email', engine: 'liquid',
  subject: 'Please confirm your subscription', body: '…<a href="{{ action_url }}">Yes, subscribe me</a>…' })`.
  It gets `{{ action_url }}` (the confirm link), `{{ topics }}` (labels) and `{{ contact.firstName }}`.
- **Form answers** (`fields`) are applied only once the address is confirmed, and only to the
  contact's empty fields — a sign-up can never overwrite someone else's details.

- Topics must exist in the collection's comm settings. Give a newsletter topic
  `defaults.policy: 'opt-in'`: broadcasts on an opt-in topic only reach people who said yes
  (confirmed sign-ups), never the whole contact list.
- Confirming turns on the email channel and the topics, and marks the address verified.
- Don't use `contact.publicUpsert` + `comms.upsertConsent` for a signed-out form: consent calls act only
  for the signed-in contact. `comms.signup` is the signed-out path.
- Set comm settings `signup.confirmedUrl` (https) to send people to your own "thanks" page after
  they confirm (`?confirmed=1`, or `0` for an expired link); otherwise SmartLinks shows a short page.

### Consent (Default)

Record a contact's default channel and topic opt-ins. These calls (consent, preferences, subscribe,
methods, push/email/SMS registration) act for the **signed-in** contact — `contactId` may be omitted
to mean "me"; only collection admins may name another contact. An email registered here is verified
only if it's the one the user signed in with; any other address is sent a confirmation link.

```typescript
await comms.upsertConsent('collectionId', {
  contactId: 'contact_123',
  channels:        { email: true, push: true },
  topics:          { newsletter: true, critical: true },
  topicsByChannel: { email: { newsletter: true }, push: { critical: true } }
})
```

### Preferences (Subject-Specific)

Record consent specific to a product, proof, or other subject. Omit `subject` to update defaults.

```typescript
await comms.upsertPreferences('collectionId', {
  contactId: 'contact_123',
  subject:   { type: 'product', id: 'prod_1' },
  channels:  { email: true },
  topics:    { updates: true }
})
```

### Subscribe / Unsubscribe (Subject)

Manage subscriptions to a specific subject (e.g. product updates, proof alerts).

```typescript
// Subscribe
const { subscriptionId } = await comms.subscribe('collectionId', {
  contactId: 'contact_123',
  subject:   { type: 'proof', id: 'prf_1', productId: 'prod_1' },
  subscribe: true,
  source:    'api'
})

// Unsubscribe (same call, subscribe: false)
await comms.subscribe('collectionId', {
  contactId: 'contact_123',
  subject:   { type: 'proof', id: 'prf_1', productId: 'prod_1' },
  subscribe: false,
  source:    'api'
})
```

### Check Subscription

```typescript
const r = await comms.checkSubscription('collectionId', {
  contactId:   'contact_123',
  subjectType: 'proof',
  subjectId:   'prf_1',
  productId:   'prod_1'
})
// r.subscribed === true | false
```

### Resolve Subscriptions

Find contacts that are subscribed to a subject using identity hints.

```typescript
const res = await comms.resolveSubscriptions('collectionId', {
  subject: { type: 'product', id: 'prod_1' },
  hints:   { userId: 'user_1', email: 'user@example.com' }
})
```

### List and Register Methods

```typescript
// List registered methods for a contact
const { methods } = await comms.listMethods('collectionId', {
  contactId: 'contact_123',
  type: 'email'          // optional filter: 'email' | 'sms' | 'push'
})

// Register email
await comms.registerEmail('collectionId', {
  contactId: 'contact_123',
  email: 'user@example.com'
})

// Register SMS
await comms.registerSms('collectionId', {
  contactId: 'contact_123',
  phone: '+12065550100'
})
```

### Unsubscribe (Public Link / One-Click)

```typescript
await comms.unsubscribe('collectionId', {
  contactId: 'contact_123',
  topic:     'newsletter',
  token:     '<sha256-hex-when-requireToken-is-true>'
})
```

Omit `topic` to unsubscribe from all. Omit `channel` to apply across all channels.

---

## Push Registration

Web Push requires a service worker and the browser's Push API.

### 1. Fetch the VAPID Public Key

```typescript
import { comms } from '@proveanything/smartlinks'
const { publicKey } = await comms.getPushVapidPublicKey('collectionId')
```

### 2. Subscribe in the Service Worker

```typescript
const registration = await navigator.serviceWorker.ready
const subscription = await registration.pushManager.subscribe({
  userVisibleOnly: true,
  applicationServerKey: urlBase64ToUint8Array(publicKey),
})
const subJson = subscription.toJSON() as any
```

### 3. Register the Method

```typescript
await comms.registerPush('collectionId', {
  contactId: 'contact_123',
  endpoint:  subscription.endpoint,
  keys:      subJson?.keys,
  meta:      { userId: 'user_1' }
})
```

### VAPID Key Utility

```typescript
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const output = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) output[i] = rawData.charCodeAt(i)
  return output
}
```

---

## Analytics

### Query Events by User / Contact

```typescript
const events = await comms.queryByUser('collectionId', {
  userId: 'user_123',
  limit:  100
})
```

### Recipient IDs for a Source

```typescript
const ids = await comms.queryRecipientIds('collectionId', {
  broadcastId: 'br_456'
})
```

### Recipients Without an Action

```typescript
const withoutOpen = await comms.queryRecipientsWithoutAction('collectionId', {
  broadcastId: 'br_456',
  actionId:    'open'
})
```

### Recipients With an Action

```typescript
const withClick = await comms.queryRecipientsWithAction('collectionId', {
  broadcastId:    'br_456',
  actionId:       'click',
  includeOutcome: true    // returns RecipientWithOutcome[] instead of RecipientId[]
})
```

### Log Events

```typescript
// Single event
await comms.logCommunicationEvent('collectionId', {
  eventType: 'opened',
  channel:   'email',
  contactId: 'contact_123'
})

// Bulk events (same params applied to all IDs)
await comms.logBulkCommunicationEvents('collectionId', {
  params: { broadcastId: 'br_456', channel: 'email', eventType: 'delivered' },
  ids:    ['contact_1', 'contact_2', 'contact_3'],
  idField: 'contactId'
})
```

---

## End-to-End Admin Workflow

A typical sequence from setup to delivery:

```typescript
import { comms, broadcasts } from '@proveanything/smartlinks'

// 1. Configure topics and unsubscribe rules
await comms.patchSettings('collectionId', {
  unsub: { requireToken: true, secret: process.env.UNSUB_SECRET },
  topics: {
    newsletter: {
      label: 'Newsletter', classification: 'marketing',
      defaults: { policy: 'opt-in', channels: { email: true, push: true } },
      rules: { allowChannels: ['email', 'push', 'sms'], allowUnsubscribe: true }
    }
  }
})

// 2. Register contact methods (done at contact creation / profile update)
await comms.registerEmail('collectionId', { contactId: 'c_123', email: 'user@example.com' })

// 3. Record consent (done when user confirms opt-in)
await comms.upsertConsent('collectionId', {
  contactId: 'c_123',
  channels: { email: true }, topics: { newsletter: true }
})

// 4a. Transactional: send a one-off triggered message
const result = await comms.sendTransactional('collectionId', {
  contactId: 'c_123', templateId: 'order-confirmed',
  channel: 'email', props: { orderId: 'ORD-001' }
})

// 4b. Broadcast: preview → test → enqueue
const preview = await broadcasts.preview('collectionId', 'br_spring', {
  channelOverride: 'email', hydrate: true, include: { product: true }
})
await broadcasts.sendTest('collectionId', 'br_spring', { contactId: 'c_123' })
await broadcasts.send('collectionId', 'br_spring', { pageSize: 200, hydrate: true })
```

---

## Prerequisites

| Feature | Requirement |
|---------|-------------|
| Email | SendGrid credentials (env or collection comms settings) |
| Push | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` env vars |
| SMS | Twilio credentials (env or collection comms settings) |
| Wallet | Google Wallet issuer + service account |
| Hydration | Set `hydrate: true` and populate `include` on broadcast/transactional sends |
