# Memberships: paid plans that keep a member's level

A gym, a club, a wine club, a members' area with a monthly fee. People pay for a **plan**, monthly,
yearly or once, and while they are paid up the platform keeps their **level** and their **user groups**
switched on. When it ends, it switches them off.

It builds on what's already there:

| Piece | Where |
|---|---|
| What a member is: a contact with `customFields.level` | [members.md](members.md) |
| Members-only content and screens | [user-groups.md](user-groups.md), server functions |
| Taking money: the seller's own Stripe account | [shop.md](shop.md) (memberships use the shop's Stripe set-up) |
| The membership card in Apple / Google Wallet | [wallet-passes.md](wallet-passes.md) |

The contract in members.md still holds: **whoever manages membership writes the member's `level`**. A
plan does that for you, from Stripe's own confirmation, never from the browser.

**Which word where.** A person becomes a member and holds a subscription. The feature is `memberships`:
the SDK namespace, `ctx.sl.memberships`, the `sl:memberships:*` permissions and the API routes. One
person on one plan is a subscription: `subscriptionId`, `PlanSubscription`, the `subscription.*` events.
(Until SDK 2.2.19 the namespace was `subscriptions`. A business's own plan with SmartLinks is something
else: `billing`.)

---

## The pieces

**A plan** is what members pay for. It is never a product, and never shows in the shop.

```typescript
{
  name: 'Gold',
  term: 'recurring',                         // or 'fixed': one payment, lasts `length`
  grants: { level: 'gold', groups: ['ug_cellar'], rank: 2 },
  includes: { items: [{ productId: 'red-2024', quantity: 3 }] },   // sent each period (optional)
}
```

- `grants.level` goes in the member's `customFields.level`, with `memberUntil` (the paid-until date).
- `grants.groups` are user groups the member joins (members-only pages, screens).
- `grants.rank`: someone holding two plans gets the highest-ranked plan's level.

**A plan's prices**: one per currency and billing period. A recurring plan has `interval` `month` or
`year` (every `intervalCount` of them) and can start with `trialDays`. A fixed plan has one price,
paid once.

**A subscription** (`PlanSubscription`) is one person on one plan. It is what makes them a member:

| `status` | Meaning | Access |
|---|---|---|
| `trialing` | free trial | yes |
| `active` | paid up | yes |
| `past_due` | a payment failed; Stripe is retrying | yes, for up to 30 days |
| `unpaid` | the payment failed for good, or for more than 30 days | no; paying the open invoice (billing page) brings it back |
| `cancelling` | ends at the end of the paid period | yes, until then |
| `ended` | over | no |

`source` is `stripe` (paid) or `manual` (granted by staff: free, honorary, paid in cash).

---

## A join page

```typescript
import { memberships } from '@proveanything/smartlinks'

const { items: plans } = await memberships.plans({ collectionId })
// plans: [{ id, name, description, level, prices: [{ id, amount, currency, interval, intervalCount, trialDays }] }]

plans.forEach((plan) => plan.prices.forEach((p) => console.log(plan.name, memberships.describePrice(p))))
// "Gold £15 a month", "Gold £150 a year"

// Signed in only: a membership belongs to an account.
const { checkoutUrl } = await memberships.start({
  collectionId,
  priceId,
  successUrl: `${location.origin}/welcome`,
  cancelUrl: `${location.origin}/join`,
})
location.href = checkoutUrl
```

The membership exists once Stripe confirms the payment (a few seconds). The welcome page can poll
`memberships.mine({ collectionId })` until it shows `live: true`.

Errors: `SIGN_IN_REQUIRED`, `ALREADY_MEMBER`, `NOT_FOUND` (closed plan), `PAYMENTS_NOT_READY` (the
business hasn't connected Stripe), `INVALID_INPUT` (return pages must be https on your site).

## "My membership"

```typescript
const { items: mine } = await memberships.mine({ collectionId })   // newest first; check `live`
await memberships.cancel(id, { collectionId })                 // ends at the period end; access kept until then
await memberships.resume(id, { collectionId })                 // undo, before the period ends
await memberships.change(id, { collectionId, priceId: otherPriceId })   // up: at once (the difference charged); down: at renewal
const { url } = await memberships.billingLink(id, { collectionId, returnUrl: location.href })  // Stripe's page: card, invoices, cancel at period end
location.href = url
```

## A year paid once, renewed by invitation

Museums, gardens and clubs sell a year paid once (`term: 'fixed'`), not a card that renews. It doesn't
renew by itself: the member is invited to renew (`subscription.expiring`) and pays again.

```typescript
const offer = await memberships.renewal(sub.id, { collectionId })   // null: can't be renewed
if (offer) {
  // offer.price.display: '£60.00', offer.endsAt: when the renewed membership will end
  const { checkoutUrl } = await memberships.renew(sub.id, { collectionId, successUrl: `${location.origin}/welcome` })
  location.href = checkoutUrl
}
```

- Renewing continues the **same membership**: early, the year is added to the current end (nothing is
  lost); after the end, within the plan's grace (30 days), it starts again from now.
- It can't be renewed when it renews by itself (a card plan), it's a one-off (`renewal.mode: 'none'`,
  a summer pass), it was ended by staff or the member, or it ended longer ago than the grace. Then
  they join again.
- A staff grant or an imported member can be renewed by paying: it becomes paid from then.
- **One renewal date for everyone** (`renewal.renewsOn: { month: 4, day: 1 }`, a club year from 1 April):
  the first term runs to the next date, paying for the whole months left (`firstTerm: 'part'`) or the
  full price (`'full'`); `lateJoinMonths: 3` lets someone joining in the last three months have the
  following year too, at the full price. The join price for today is on the plan:
  `plan.prices[i].firstTerm` (`{ amount, endsAt }`). Show it before they pay. A recurring plan can
  have a renewal date too: Stripe bills on it (`firstTerm.billedFrom`) and prorates the start, with no
  free trial.

## Members-only content

Check in a **server function**, never in the browser. Either read the level (members.md), or ask:

```javascript
// capabilities: ["sl:memberships:read"], authority: "caller"
export default async function (event, ctx) {
  const { member, level } = await ctx.sl.memberships.memberOf()   // the signed-in caller
  if (!member) return { status: 403, body: { error: 'MEMBERS_ONLY' } }
  return { body: await loadContentFor(level) }
}
```

A members-only screen can instead be gated by the plan's user group (`userGroups` on the function).

## Server functions: `ctx.sl.memberships`

| Call | Capability |
|---|---|
| `plans()`, `list(params)`, `get(id)`, `mine()`, `memberOf({ contactId \| userId }?)` | `sl:memberships:read` |
| `grant({ planId, contactId?, userId?, endsAt?, note? })`, `end(id)`, `cancel(id, { atPeriodEnd })`, `reapply({ contactId \| userId })` | `sl:memberships:write` |

Joining with a payment is always the member's own Stripe checkout (`memberships.start` in the
browser), never a server function.

## The business's side: `memberships.admin`

For the Memberships app and Studio (collection admins):

```typescript
const gold = await memberships.admin.createPlan({ collectionId, name: 'Gold', grants: { level: 'gold', groups: ['ug_cellar'], rank: 2 } })
await memberships.admin.setPrice(gold.id, { collectionId, amount: 1500, interval: 'month', trialDays: 14 })
await memberships.admin.setPrice(gold.id, { collectionId, amount: 15000, interval: 'year' })

const { items, nextCursor, count } = await memberships.admin.list({ collectionId, live: true, planId: gold.id })
// next page: memberships.admin.list({ collectionId, live: true, planId: gold.id, cursor: nextCursor })
await memberships.admin.grant({ collectionId, planId: gold.id, contactId, note: 'Founding member' })
await memberships.admin.end(subscriptionId, { collectionId })  // a paid one is stopped in Stripe at once

// A year paid once: members are invited to renew 30 and 7 days before the end
const friends = await memberships.admin.createPlan({
  collectionId,
  name: 'Friends', term: 'fixed', length: { unit: 'year', count: 1 }, grants: { level: 'friend' },
  renewal: { remindDays: [30, 7], graceDays: 30, renewsOn: { month: 4, day: 1 }, firstTerm: 'part' },
})
await memberships.admin.setPrice(friends.id, { collectionId, amount: 6000 })   // no interval: paid once
// Ending in the next 30 days, and renewing one paid at the desk
const ending = await memberships.admin.list({ collectionId, live: true, endsBefore: new Date(Date.now() + 30 * 86400000).toISOString() })
await memberships.admin.extend(subscriptionId, { collectionId, note: 'Paid cash at the desk' })
```

- A plan's term can't change once it has prices; make a new plan instead.
- A plan someone has held can't be deleted: close it with `active: false`. The same for a price
  members pay.
- Changing a plan's grants reaches members when their membership next changes, or at once with
  `admin.reapply`.

## Events

`subscription.started`, `.renewed`, `.changed`, `.payment_failed`, `.lapsed`, `.cancelling`, `.ended`,
`.renewing_soon`, `.expiring` go to the business's flows (app `memberships`): the welcome email, a renewal reminder,
"we're sorry to see you go", a staff alert. `subscription.renewed` carries the plan's `includes`, for
whatever sends the quarterly case.

`subscription.renewing_soon` comes 7 days before a paid membership renews, or its free trial turns
paid, once per renewal (never for one that is cancelling, failing or granted by staff). It is what the
renewal reminder email runs on: `{{ membership.renewalPrice.display }}` ("£15.00 a month", the price
the renewal will charge), `{{ membership.currentPeriodEnd }}` (when), `{{ membership.trial }}` (a trial
turning paid). Link the member to their account page, where `billingLink` lets them cancel.

`subscription.expiring` is the invitation to renew a membership that doesn't renew by itself (a year
paid once, a staff grant, an imported member), at each of the plan's `renewal.remindDays` before it
ends (30 and 7 days unless the plan says otherwise; one invitation if it's found with less time left).
Emails get `{{ membership.daysLeft }}`, `{{ membership.endsAt }}`, `{{ membership.renewal.price.display }}`
(what renewing costs) and `{{ membership.renewal.endsAt }}` (`renewal` is null if it can't be renewed).
Link to the page where the member renews (`memberships.renew`). A paid or staff renewal sends
`subscription.renewed` with `renewal: 'paid' | 'staff'`.

The billing page needs no set-up by the business: the platform makes its settings on their Stripe
account. Members change their card, see invoices and cancel there; plan changes go through
`memberships.change`.

## Rules

- Never decide membership in the browser. The browser asks; Stripe's webhook and the platform decide.
- Never take a price from the browser: `start` takes a price id, and the server reads the amount.
- Tell people the price, how often it renews and how to cancel before they pay (UK law).
