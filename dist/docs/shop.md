# Shop (basic commerce)

Sell products from any site: physical goods that ship, and digital ones (a file, a proof of ownership, access to
a members' group, or something your app delivers). Buyers pay on Stripe's own checkout page into the **seller's**
Stripe account. SmartLinks prices the basket, holds the stock, records the order, sends the emails your app sets up
and tells integrations.

- **Money is in minor units** (pence, cents): `1299` is £12.99. Prices include VAT.
- **The browser never decides an amount.** The server prices the basket from the shop's prices, and only Stripe's
  webhook marks an order paid.
- **What's for sale:** a product (or variant) with an active price. One price per product per currency.
- **Stock:** with `trackStock`, the shop sells only what stock says is available and holds it while the buyer pays
  (see `docs/operations.md`). An unpaid checkout lets go of its stock when it runs out (30 minutes by default).

## A shop front

```typescript
import { shop } from '@proveanything/smartlinks'

const config = await shop.config(collectionId)            // seller details, shipping rates, policies, ready
const { items } = await shop.products(collectionId)       // what's for sale, with stock and prices

for (const p of items) {
  console.log(p.name, shop.formatMoney(p.amount, p.currency), p.inStock ? '' : 'sold out')
}

// Pay
const { checkoutUrl } = await shop.checkout(collectionId, {
  lines: [{ productId: 'soap', quantity: 2 }],
  shippingRateId: 'std',                                  // needed for physical items when there are several rates
  successUrl: `${location.origin}/thanks`,                // Stripe adds ?session_id=…
  cancelUrl: `${location.origin}/basket`,
})
location.href = checkoutUrl
```

The basket is yours to keep: in the page's state or local storage. `shop.checkout` only needs the lines.

### Browsing: categories, search, sort

`shop.products` also says which categories the shop has: the values of the products' **category** facet (the
platform's own, set on each product in Studio; a seller can pick another facet in the Shop's settings, or none),
in the seller's order, with how many products each has. Filter, search and sort on the server:

```typescript
const { categories } = await shop.products(collectionId)          // [{ key: 'gifts', name: 'Gifts', count: 4 }, …]
const { items } = await shop.products(collectionId, {
  category: 'gifts',      // a category's key
  q: 'lavender',          // words in the name, description, option name or SKU; case and accents ignored
  sort: 'price-low',      // 'featured' (the seller's order, the default), 'price-low', 'price-high', 'newest', 'name'
})
```

`categories` doesn't change with the filters, so it can stay on screen as the shop's menu. Each item carries its
own `categories` keys.

### Back in stock, and a note to the seller

On something sold out, offer "Tell me when it's back": `shop.notifyWhenBack(collectionId, productId, { variantId,
email, pageUrl })`. When the shop has it again, the buyer gets one email: the Shop's "Back in stock" email, on the
`stock.back` event, with `{{ stock.name }}`, `{{ stock.price }}` and `{{ stock.link }}` (the `pageUrl` they asked
on). Requests run out after six months. `shop.admin.stockLevels` says how many are `waiting` for each.

`shop.checkout` takes `note` (up to 500 characters: "It's a gift, no prices inside please"). It's on the order
(`order.note`), in emails as `{{ order.note }}`, and in the order export.

### Sales at a glance

`shop.admin.summary(collectionId, { from?, to? })`: orders, sales, refunds, net, average order, discounts, delivery,
items sold, every day's sales (`byDay`, for a chart), the ten best sellers and how many orders are still `toSend`.
The last 30 days by default, counted by the day paid, like the export.

### Delivery abroad

`config.shipping.rates` (with `freeOver` and `collection`) are the UK's. A shop that sends abroad adds zones in
`config.shipping.zones`: each has a name, its countries (two-letter codes, or `['*']` for everywhere else), its own
options and its own free delivery. Ask where it's going first, then offer that zone's options:

```typescript
const zone = config.shipping.zones?.find((z) => z.countries.includes('FR')) ?? config.shipping.zones?.find((z) => z.countries.includes('*'))
const { checkoutUrl } = await shop.checkout(collectionId, { lines, shipTo: 'FR', shippingRateId: zone.rates[0].id, successUrl, cancelUrl })
```

Stripe's address form then only takes an address in that country, so the price paid is the price for where it
goes. Leave `shipTo` out for the UK. A country with no zone is `NOT_DELIVERED_THERE`; collection is UK-only. Prices
and VAT don't change for abroad: tell buyers that import charges may be due when the parcel arrives. The order's
`shippingChoice` carries `country` (and `zone` when abroad).

### Delivery by weight or per item

Any delivery option (the UK's or a zone's) can charge by the parcel: `perItem` adds a charge for each posted item
after the first ("£3.95, then £1 for each extra item"), or `bands` charges by weight (`[{ upTo: 2000, amount: 595 },
{ upTo: 10000, amount: 995 }]`, grams). The seller sets each posted product's weight on its price
(`deliveryConfig: { weight: 900 }`; an option can have its own), and `shop.products` shows it as `weight`. Work out
what to show with the server's own sum:

```typescript
const posted = basket.filter((l) => byId[l.productId].delivery === 'physical')
const parcel = { items: posted.reduce((a, l) => a + l.quantity, 0), weight: posted.reduce((a, l) => a + (byId[l.productId].weight ?? 0) * l.quantity, 0) }
const options = config.shipping.rates.map((r) => ({ ...r, charge: shop.shippingCharge(r, parcel) })).filter((o) => o.charge != null)
```

An option whose bands the parcel is too heavy for comes back `null`: don't offer it (checkout says `TOO_HEAVY`).

### Finish your order (a reminder)

When `config.reminders.checkout` is on, offer a box under the email in the basket, "Email me once if I don't finish",
and send `remind: true` with `basketUrl` (your basket page). If the checkout runs out unpaid, the buyer gets one
"Finish your order" email an hour later (the `order.checkout_reminder` event; `{{ order.basket }}` is the link),
unless they've paid for an order since. The link is your `basketUrl` with `restore` and `rkey` added:

```typescript
const u = new URL(location.href)
const restore = u.searchParams.get('restore'), rkey = u.searchParams.get('rkey')
if (restore && rkey) {
  const { lines, shipTo, discountCode } = await shop.restoreBasket(collectionId, restore, rkey)
  // put the lines back in the basket (anything no longer for sale is refused at checkout as usual)
}
```

### A product's page, and options

`shop.product(collectionId, productId)` is a product's own page: `product` (name, full description, `images`: the
main picture first, then its other pictures) and `options`, what the buyer chooses from.

A product can be sold in **options** (sizes, colours: the product's variants). The seller lists them on the
product's price (`metadata.options: ['S', 'M', 'L']`, in order); each sells at its own price if the seller set one
for that variant, else at the product's price, and each has its own stock. In `shop.products` such a product
appears once per option, with the same `productId` and its own `variantId` / `variantName`; group by `productId`
for a grid ("from £15.00", "Choose a size"). Put the chosen one in the basket as `{ productId, variantId }`:
checkout refuses the product without one of its options (`OPTION_REQUIRED`), and the order line is named
"Farm T-shirt (Medium)".

```typescript
const { product, options } = await shop.product(collectionId, 'farm-tee')
const pick = options.find((o) => o.variantName === 'Medium' && o.inStock)
basket.push({ productId: product.id, variantId: pick.variantId, quantity: 1 })

// The seller's side: sell the T-shirt in three sizes, Medium for more
await shop.admin.setPrice(collectionId, { productId: 'farm-tee', amount: 1500, trackStock: true, metadata: { options: ['S', 'M', 'L'] } })
await shop.admin.setPrice(collectionId, { productId: 'farm-tee', variantId: 'M', amount: 1700, trackStock: true })
```

**Return pages** (`successUrl`, `cancelUrl`) must be on one of the business's own addresses: smartlinks.app, its
name on smartlinks.host, or a domain it connected in Studio (its own site, `shop.brand.com`), or a host listed in
the shop's checkout settings. Anything else is refused with `INVALID_INPUT`. Stripe can't be shown inside a frame:
send the whole window (`window.top.location.href = checkoutUrl` from an embedded page).

**Payments:** the seller connects Stripe once, in Studio → Payments, and every app that takes money shares that
account (`docs/payments.md`). The site never holds Stripe keys.

**Before paying, show** (UK consumer law, and it's what `config` is for):
- the seller's name, address and email
- the returns policy (`config.policies.returns`)
- delivery costs and times

Leave the buy button off while `config.ready` is false.

**Digital items** end the buyer's 14-day right to cancel once delivered, so ask for agreement: a checkbox that sends
`acceptances: { digitalImmediate: true }`. Without it, checkout refuses with `DIGITAL_CONSENT_REQUIRED`.

**Signing in:** guests can buy physical goods and downloads. A **proof** or **access** goes to an account, so those
items have `needsSignIn: true`. Ask the person to sign in first, or checkout refuses with `SIGN_IN_REQUIRED`.

### The buyer's order page (after the sale)

Most buyers check out as guests, so an order has its own page that works without an account. Pass
`orderPageUrl` to `shop.checkout` (a page on your site, like the return pages); the confirmation email then links
to it with the order and its key added (`{{ order.page }}`).

```typescript
// From the email's link: ?orderId=…&key=…
const order = await shop.order(collectionId, orderId, key)      // signed-in buyers need no key for their own
order.aftercare   // { canCancel, canReturn, returnUntil, requests }

// No link to hand? Order number + email
const { orderId, key } = await shop.findOrder(collectionId, { reference: 'AB12CD34', email })

// Ask the shop: it goes on the order for the team, who refund it. Nothing is paid back by this call.
await shop.requestChange(collectionId, orderId, { kind: 'cancel', key })                          // nothing sent yet
await shop.requestChange(collectionId, orderId, { kind: 'return', key, lines: [{ itemId, quantity: 1 }], reason: 'Too small' })
```

A return can be asked for until `returnUntil`: the shop's `returns.days` (30 by default) after the last parcel went.
Every buyer view of an order (`orderBySession`, `myOrders`, `order`) carries its `key`, so the thank-you page can link
to the order page.

**The seller's side:** a request arrives as a note on the order (`attention`, codes `CANCEL_REQUESTED`,
`RETURN_REQUESTED`) and fires `order.needs_attention`. Refund it as usual; when goods came back, refund with
`returned: true` and they go back into stock. Then `shop.admin.resolveAttention(collectionId, orderId, index)`.

### Receipts (and VAT invoices)

Every paid order has a receipt, numbered in the shop's own sequence (00001, 00002 …) in the order payments arrive.
When the seller is VAT-registered it is a VAT invoice: the seller's VAT number, the tax point (`paidAt`), the rate the
order was sold at, and the VAT on each line and on delivery (they add up to the order's VAT exactly).

```typescript
const r = await shop.receipt(collectionId, orderId, key)          // the buyer (key, or signed in)
const r2 = await shop.admin.receipt(collectionId, orderId)          // the seller
r.kind        // 'vat' | 'receipt'
r.lines       // [{ name, quantity, unitAmount, discount, total, vat, net }]
r.totals      // { net, vat, total }

// A business buyer wants their own name and address on it (a full VAT invoice):
await shop.setReceiptDetails(collectionId, orderId, { key, name: 'Bath Spa Ltd', address: '3 Spa Lane\nBath BA1 2BB', vatNumber: 'GB123456789' })
```

Print it from your page (the Shop app's receipt page prints or saves as PDF). Refunds are listed under it with their
dates; the receipt itself still shows what was sold.

### The thank-you page

```typescript
const sessionId = new URLSearchParams(location.search).get('session_id')
let order = await shop.orderBySession(collectionId, sessionId!)
// Stripe's message can take a moment: 'pending-payment' means "check again in a second or two"
if (order.status === 'pending-payment') { /* wait and ask again */ }
order.downloads   // [{ name, url }] for bought files, once paid
```

### My orders

```typescript
const { items } = await shop.myOrders(collectionId)       // signed in: their orders, newest first, with downloads
```

### Errors

`checkout` fails plainly, with nothing charged:

| Code | Meaning |
|---|---|
| `SHOP_NOT_READY` | The seller hasn't finished setting up (details, returns policy, Stripe) |
| `NOT_FOR_SALE` | No active price for an item |
| `OUT_OF_STOCK` | Not enough available; `details` says which |
| `SHIPPING_REQUIRED` | Choose a shipping rate |
| `SIGN_IN_REQUIRED` | A proof or access item needs a signed-in buyer |
| `DIGITAL_CONSENT_REQUIRED` | Digital items need `acceptances.digitalImmediate` |
| `INVALID_INPUT` | For example, a return page that isn't one of the business's own addresses |
| `PAYMENT_UNAVAILABLE` | Stripe couldn't be reached; try again |

## Discount codes

A seller makes codes in the Shop app (or `shop.admin.createDiscount`); the buyer types one in the basket. The
server works out the discount when it prices the basket, so the shop front never decides an amount: check the
code with `shop.checkDiscount`, show what it takes off, then send it with the checkout.

```typescript
const lines = basket.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity }))

// "Have a code?" → Apply
try {
  const q = await shop.checkDiscount(collectionId, { code: typed, lines, shippingRateId, email })
  // q.discount (off the goods), q.delivery (delivery waived), q.total, q.free, q.needsAddress
  showDiscount(`${q.code}: −${shop.formatMoney(q.discount, q.currency)}`)
  appliedCode = q.code
} catch (e: any) {
  showCodeError(e.errorText)          // plain words, for the buyer: "This code has ended."
}

// Pay, with the code
const r = await shop.checkout(collectionId, { lines, shippingRateId, discountCode: appliedCode, successUrl, cancelUrl })
location.href = r.checkoutUrl          // Stripe's page shows the code and the amount off
```

- **One code per order.** Codes aren't case-sensitive.
- What a code can do: a percentage **or** an amount off, and/or **free delivery**; a **minimum spend** (on the
  goods it applies to); **start and end dates**; a **use limit**; **once per customer** (by account, or by email
  for a guest: pass `email`, or `DISCOUNT_EMAIL_REQUIRED`); **only some products**.
- The checkout checks the code again and holds one of its uses while the buyer pays; a checkout that runs out
  gives it back. Two buyers can't both take a code's last use.
- **Card minimum:** a discount never leaves less than the smallest card payment (30p, 50 cents): it is lowered
  instead. `checkDiscount` already shows the lowered amount.
- **Free orders:** a code that leaves nothing to pay skips Stripe. `checkout` confirms the order at once and
  returns `free: true` with `checkoutUrl` = your success page (`session_id=free_…`, which `orderBySession`
  reads as usual). A guest must give `email`; if something is posted (`q.needsAddress`), send
  `shippingAddress: { name, line1, line2?, city, postal_code }` (UK).
- **On the order:** `order.discount` (off the goods), `order.discountCode` (`{ code, amount, delivery, … }`),
  and each line's `discount` (the buyer paid `lineTotal − discount`). Refunds pay back what was paid. In
  emails: `{{ order.discount.code }}`, `{{ order.discount.amount }}` ("£4.80").

| Code | The buyer sees |
|---|---|
| `DISCOUNT_NOT_FOUND` | We don't recognise that code |
| `DISCOUNT_NOT_STARTED` / `DISCOUNT_ENDED` | Not yet / no longer valid |
| `DISCOUNT_USED_UP` | Used up |
| `DISCOUNT_ALREADY_USED` | Once per customer, and they've used it |
| `DISCOUNT_EMAIL_REQUIRED` | Once per customer: give an email or sign in |
| `DISCOUNT_MIN_SPEND` | Spend more (`details.minSpend`, minor units) |
| `DISCOUNT_NOT_APPLICABLE` | Nothing in the basket it applies to (or nothing posted, for free delivery) |
| `DISCOUNT_CHANGED` | The seller changed the code while the buyer was paying: check again |
| `EMAIL_REQUIRED` / `ADDRESS_REQUIRED` | A free order needs an email / a delivery address |

The seller's side:

```typescript
await shop.admin.createDiscount(collectionId, { code: 'SUMMER10', percentOff: 10, endsAt: '2027-09-01T00:00:00Z', usageLimit: 100 })
await shop.admin.createDiscount(collectionId, { code: 'FREEPOST', freeDelivery: true, minSpend: 2000 })
await shop.admin.createDiscount(collectionId, { code: 'BOOKS5', amountOff: 500, productIds: ['ebook'], oncePerCustomer: true })

const { items } = await shop.admin.listDiscounts(collectionId)   // each with uses and paying
await shop.admin.updateDiscount(collectionId, id, { active: false })   // switch off
await shop.admin.removeDiscount(collectionId, id)                // only if no order used it (DISCOUNT_IN_USE)
await shop.admin.listOrders(collectionId, { discountCodeId: id }) // the orders that used it
```

## The seller's side (`shop.admin`)

For the Shop app and Studio (collection admins).

```typescript
// Set up
const s = await shop.admin.settings(collectionId)   // s.readiness.missing: what's still needed; s.fee: SmartLinks' rate
await shop.admin.updateSettings(collectionId, {
  seller: { name: 'Hill Farm Soaps', address: '1 High St, Bath', email: 'hello@hillfarm.test' },
  policies: { returns: 'Return unused items within 30 days.' },
  shipping: { rates: [{ id: 'std', label: 'Standard', amount: 395, days: '2-3 working days' }], freeOver: 5000 },
  checkout: { successUrl: 'https://hillfarm.smartlinks.host/thanks', cancelUrl: 'https://hillfarm.smartlinks.host/basket' },
})
const { url } = await shop.admin.connect(collectionId, { returnUrl, refreshUrl })  // the seller finishes on Stripe
await shop.admin.connectStatus(collectionId)       // { connected, chargesEnabled, payoutsEnabled }

// Put things on sale
await shop.admin.setPrice(collectionId, { productId: 'soap', amount: 1200, trackStock: true })
// A download sells files uploaded for it: the shop's own private files, never a picture on the product
const file = await asset.upload({ scope: { type: 'collection', collectionId }, admin: true, appId: 'shop', private: true, file: pdf })
await shop.admin.setPrice(collectionId, {
  productId: 'soap-book', amount: 800, delivery: 'digital',
  deliveryConfig: { kind: 'download', assetIds: [file.id], maxDownloads: 5 },
  metadata: { fileNames: [file.name] },
})
const { url } = await asset.linkAdmin(collectionId, file.id)   // the seller checks it: 15 minutes, logged
await shop.admin.setPrice(collectionId, { productId: 'founder-cert', amount: 2500, delivery: 'digital', deliveryConfig: { kind: 'proof' } })

// Orders
const { items } = await shop.admin.listOrders(collectionId, { toSend: true }) // paid or partly refunded, goods still to post
await shop.admin.ship(collectionId, orderId, { carrier: 'Royal Mail', trackingNumber: 'AB123456789GB' })
await shop.admin.refund(collectionId, orderId, { lines: [{ itemId, quantity: 1 }], reason: 'Arrived damaged' })

// A spreadsheet of orders for the accountant: one row per order, by the date paid
const file = await shop.admin.exportOrders(collectionId, { from: '2026-10-01', to: '2026-12-31' })
const a = document.createElement('a')
a.href = URL.createObjectURL(new Blob([file.csv], { type: file.contentType }))
a.download = file.filename
a.click()

// Stock: what's left to sell, and low-stock alerts to the team
await shop.admin.updateSettings(collectionId, { stockAlerts: { at: 5 } })      // 5 or fewer left: tell the team
await shop.admin.updatePrice(collectionId, priceId, { metadata: { ...price.metadata, lowStockAt: 2 } })  // this one: at 2
const { items: stock } = await shop.admin.stockLevels(collectionId)            // [{ priceId, left, level, low }]
```

**Order export** columns: Order, Date paid, Status, Customer, Email, Items ("2 × Lavender soap; 1 × The soap
book"), Currency, Items total, Discount, Discount code, Delivery, Total, VAT included, Refunded, SmartLinks fee,
Delivery method, and the address. Money is in pounds and pence (`12.34`); never-paid checkouts are left out
unless `status` names them; up to 20,000 orders a file (`truncated` past that).

**Low-stock alerts** go when a checkout takes a product from above its level to at or below it, at most once a
day per product: a `stock.low` event on the shop's app, for a flow to email the team (below). A product
already low isn't announced on every sale; a restock re-arms it.

**An order's life:**

| Status | Meaning |
|---|---|
| `pending-payment` | At Stripe's checkout. Stock is held. |
| `expired` | Not paid in time, or cancelled. Stock released. |
| `paid` | Paid. Digital lines are delivered at once; physical ones wait to be shipped. |
| `fulfilled` | Everything sent or delivered. |
| `partly-refunded` / `refunded` | Money given back through Stripe. |

Anything that needs a look is in `order.attention`, for example a payment that didn't match (`AMOUNT_MISMATCH`)
or stock that sold out while the buyer was paying late (`STOCK_SHORT`).

**Delivery kinds** (`deliveryConfig.kind` on a digital price):

| Kind | What the buyer gets |
|---|---|
| `download` | Links to the files, by email and on the thank-you page (signed, 7 days; `maxDownloads` per file). Each opens the file through a link that works for 15 minutes and saves it under its own name |
| `proof` | A proof of ownership per unit, minted for their account |
| `access` | Membership of a user group (`userGroupId`), for members-only content |
| `app` | Your app delivers it on `order.paid`, then calls `shop.admin.markDelivered` |

**Download files are private.** The files a download sells are the selling app's own private files: upload them
with `asset.upload({ …, admin: true, appId: 'shop', private: true })` (large files: `asset.createResumableUpload`
with `private: true`). They have no address of their own and no list shows them, so nobody can open one without
buying it. A price refuses anything else, such as a picture already on the product, with `NOT_A_SHOP_FILE`
(422). An app selling through the shop with its own `appId` uploads files under that id.

### Moving a shop in (importing products with their prices)

A shop moving from Shopify, WooCommerce, Etsy or Squarespace brings its products through the business's normal
product import (a spreadsheet, a connected store, pasted links), not a separate shop import. When the Shop is on,
that import puts the products on sale in the same run: create the products first, then send what the old shop
knew about selling them, up to 200 products a call:

```typescript
const { results, counts } = await shop.admin.importSale(collectionId, {
  items: [
    { productId: 'soap', amount: 1200, compareAtAmount: 1500, weight: 120, stock: 40 },
    { productId: 'tee', weight: 200, options: [            // Shopify's Option1 values
      { name: 'Small', sku: 'TEE-S', amount: 1500, stock: 3 },
      { name: 'Large', sku: 'TEE-L', amount: 1700, stock: 0 },
    ] },
  ],
})
// counts: { products: 2, prices: 3, optionsAdded: 2, failed: 0 }; results[i].problems: plain-English reasons
```

- **Options** are the product's variants, found by name (any case) or added, and listed on the product's price
  in the order given. An option gets a price of its own only when it differs from the product's; the product's
  price is the cheapest option's when it isn't given ("from £15").
- **Stock** is set to the count given, not added to, in the shop's stock place (Settings), else a "Shop stock"
  place made once. Giving any stock turns stock tracking on. A count lower than what other places already hold
  isn't changed; the result says so.
- **Running it again updates**: prices are replaced, options found again by name, stock set again. What the
  import doesn't say (stock tracking, weight, low-stock levels) stays as the seller set it.
- A product already sold another way (a download, access, a proof, an app) is left alone and reported. A bad
  value anywhere (an amount that isn't whole minor units, a product with no price at all) refuses the whole call
  with `INVALID_INPUT` before anything is written.

## Search engines and shopping listings

The shop is a piece inside a site, never a site of its own: the site (Hub, Portal, a website) owns its pages,
sitemap and page titles, and the product's name, description and pictures are the product's. The Shop adds only
the sale.

- **On a product's page.** Hub and Portal ask the Shop's executor (`getSEO`) while they build a product page for
  search engines: it adds the product's schema.org `offers` (price, currency, in stock or sold out, any "was"
  price; a range for a product with options). Hub folds it into its own Product. Nothing to call.
- **Shopping listings.** `shop.feedUrl(collectionId)` is the shop's product feed, for Google Merchant Center's
  free listings and Meta Commerce Manager (Facebook and Instagram). Both fetch it on a schedule: posted goods
  only, one item per product or option, linking to each product's page.

```ts
const url = shop.feedUrl(collectionId)
// Products on the shop's own website rather than their SmartLinks pages:
await shop.admin.updateSettings(collectionId, { feed: { productUrl: 'https://hillfarm.co.uk/products/{id}' } })
```

Google and Meta only list products from a website the seller has claimed, so the links should be on the
business's own domain (its SmartLinks address on a domain it owns, or its own website).

## Emails, flows and integrations

Nothing is emailed by default. The selling app (the shop's `appId`, `shop` unless set) decides what goes out, in
flows on order events, with templates the business can reword in Studio. They're set up the same way as booking
emails (`docs/bookings.md`, "Confirmations and messages"): a site's `cloud/flows.json`, or
`POST /admin/collection/:cId/blueprint/apply` with `{ appId, blueprint: { templates, flows } }`.

```json
{
  "templates": {
    "order-confirmed": { "name": "Order confirmation", "email": { "subject": "Order {{ order.reference }}: thank you", "body": "<p>Thanks {{ contact.firstName }}. Total {{ order.total }}.</p>{% for f in order.downloads %}<p><a href=\"{{ f.url }}\">{{ f.name }}</a></p>{% endfor %}" } },
    "order-shipped": { "name": "On its way", "email": { "subject": "Your order is on its way", "body": "<p>{{ order.tracking.carrier }} {{ order.tracking.number }}</p>" } },
    "staff-new-order": { "name": "New order", "email": { "subject": "New order {{ order.reference }}: {{ order.total }}", "body": "<p>{{ order.shippingMethod }}</p>" } }
  },
  "flows": [
    { "when": { "event": "order.paid" }, "do": [{ "send": "order-confirmed", "to": "contact" }, { "send": "staff-new-order", "to": "team" }] },
    { "when": { "event": "order.shipped" }, "do": [{ "send": "order-shipped", "to": "contact" }] }
  ]
}
```

- **Events:** `order.paid`, `order.shipped`, `order.fulfilled`, `order.refunded`, `order.expired`,
  `order.needs_attention`, and `stock.low` (a product running low: `{{ stock.name }}`, `{{ stock.left }}`,
  `{{ stock.level }}`, `{{ stock.soldOut }}`, read when the email goes; send it `"to": "team"`). `when.status` narrows to the order's status; `when.delivery` (`physical` /
  `digital`) to orders with a line delivered that way.
- **`{{ order }}`:** `reference`, `status`, `placedAt`, `subtotal`, `shipping`, `shippingMethod`, `vat`, `total`,
  `refunded` (all formatted, such as "£12.99"), `lines[]` (`name`, `quantity`, `unitPrice`, `total`, `delivery`),
  `shippingAddress`, `tracking` (`carrier`, `number`, `url`), `seller`, `hasDigital`, `hasPhysical`, and
  `downloads[]` (`name`, `url`). Download links go only to the buyer.
- **Integrations:** `order` is a flow source, so an order can go to a courier, a finance system or a fulfilment
  partner. The delivery address leaves only under the `raw` identity policy; otherwise just the country.
- **Interactions:** set `interaction.interactionId` in the settings to record a purchase interaction when an order
  is paid.

## SmartLinks' fee

SmartLinks may take a small fee per sale, as Stripe's application fee. SmartLinks sets it per app, and sometimes per
business; sellers can't change it. Each price records the app that put it on sale (`appId`, `shop` by default),
and the fee follows that app. It's never charged on shipping. The seller sees their rate in
`shop.admin.settings().fee`.

Another app can sell through the same calls by passing its own `appId` on `setPrice`. It must be installed in the
collection. Its order emails come from its own flows when it's the shop's `appId`.
