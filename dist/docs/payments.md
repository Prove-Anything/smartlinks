# Payments

A business connects **one** Stripe account, once, in **Studio → Payments** (Stripe Connect: Stripe's own
set-up pages, no keys to copy). Every app then takes money on that account through SmartLinks. Apps never
hold Stripe keys.

- **The business is the merchant of record**: its name on the card statement, its refunds and disputes, its
  Stripe dashboard. SmartLinks never holds the money. SmartLinks may take a small fee per app (often none).
- **Money is in minor units** (pence, cents): `500` is £5.00.
- **Two ways to take a payment:**
  - **Hosted checkout** for fixed prices the server knows: `shop.checkout` (docs/shop.md), memberships.
    The server prices it and only Stripe's webhook marks it paid.
  - **In-page payment** for pay-what-you-want moments (a donation, a tip): `payments.createIntent`, confirmed
    in the page with Stripe.js (Payment Element, Apple Pay, Google Pay). The browser chooses the amount, so
    don't use it for a fixed price.

## In-page payment (React)

```typescript
import { payments } from '@proveanything/smartlinks'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'

const cfg = await payments.config(collectionId)
if (!cfg.ready) {
  // The business hasn't connected Stripe yet: say so, and point admins to Studio → Payments.
}

// The account id matters: the payment is made on the BUSINESS's account, not SmartLinks'.
const stripePromise = loadStripe(cfg.publishableKey!, { stripeAccount: cfg.accountId! })

const pi = await payments.createIntent(collectionId, {
  appId: 'tap-to-donate',
  amount: 500,             // £5.00
  currency: 'GBP',
  email: donorEmail,       // Stripe's receipt
  reference: campaignId,   // yours, kept on the payment
  metadata: { proofId },   // yours, up to 15 values
})

// <Elements stripe={stripePromise} options={{ clientSecret: pi.clientSecret }}>
//   <PaymentElement /> … await stripe.confirmPayment({ elements, redirect: 'if_required' })
```

`createIntent` refuses with:

| errorCode | When |
|---|---|
| `PAYMENTS_NOT_READY` (409) | The business hasn't connected Stripe, or hasn't finished Stripe's set-up. |
| `APP_NOT_INSTALLED` (404) | The app isn't switched on in this collection. |
| `INVALID_INPUT` (400) | Amount not a whole number of minor units (30 to 5,000,000), or currency not a 3-letter code. |
| `PAYMENT_REFUSED` (400) | Stripe refused it; `errorText` is Stripe's own words (for example below its minimum). |
| `PAYMENTS_NOT_CONFIGURED` (503) | This server has no Stripe platform keys yet. |

### Apple Pay and Google Pay on your own domain

They work on smartlinks.app as they are. On a site's own domain, register it once for the business's account:

```typescript
await payments.admin.registerDomain(collectionId, 'donate.example.org')  // → { applePay: 'active', … }
```

## Admin: the business's account

```typescript
const s = await payments.admin.status(collectionId, { appIds: ['tap-to-donate', 'shop'] })
// { connected, chargesEnabled, payoutsEnabled, detailsSubmitted, fees: [{ appId, percent }] }

const { url } = await payments.admin.connect(collectionId, {
  returnUrl: location.href,   // back here when done (or stopped): read status again
  refreshUrl: location.href,  // the link ran out: make another
})
location.href = url
```

`shop.admin.connect` does the same thing: there is one account per business, whichever app connects it.

```typescript
await payments.admin.disconnect(collectionId)  // → { connected: false, disconnectedAccountId }
```

Disconnecting stops every app taking payments until an account is connected again. SmartLinks forgets the
account; the Stripe account stays the business's own, with its payments. Connecting again makes a new one.

### Reconciling an app's payments

```typescript
let page = await payments.admin.intents(collectionId, { appId: 'tap-to-donate', since: '2026-12-01' })
// page.data: [{ id, amount, status: 'succeeded', created, email, metadata }]
while (page.hasMore) page = await payments.admin.intents(collectionId, { appId: 'tap-to-donate', after: page.next! })
```

Recording a payment is still the app's job (for example an app record after `confirmPayment` succeeds);
reconciling finds the ones a closed browser never recorded.
