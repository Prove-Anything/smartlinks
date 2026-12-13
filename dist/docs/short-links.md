# Short links

A business's own short addresses, like bit.ly: `https://prv.bz/Ab3x9Kq`, `https://gtin.app/summer`, or on its own
domain. A link goes to any web address, or to something in SmartLinks: the business's front page, a product, an
item, or any page under its portal. Things in SmartLinks are kept as what they are, so the link follows them when
the business changes its domain or portal. A product link still honours the product's own "Where this scans to".

The destination, name, campaign, UTM fields and end date can change after a code is printed. The code and domain
never change, and a deleted link's code is never given out again.

## Making one

```typescript
import { shortLinks } from '@proveanything/smartlinks'

// To a product, on the default domain (prv.bz), with a random 7-character code
const link = await shortLinks.create({ collectionId, target: { kind: 'product', productId }, name: 'Neck tag' })

// To a web address, with a code of your own, UTM fields and an end date
const promo = await shortLinks.create({
  collectionId,
  target: { kind: 'url', url: 'https://shop.example.com/spring' },
  code: 'spring27',
  campaign: 'Spring 2027',
  utm: { source: 'poster', medium: 'qr', campaign: 'spring27' },
  endsAt: '2027-06-01T00:00:00Z',
  afterEndUrl: 'https://shop.example.com',
})

const free = await shortLinks.checkCode({ collectionId, code: 'spring27' })   // { available, reason }
const where = await shortLinks.domains({ collectionId })                       // prv.bz, gtin.app, its own
```

Web addresses are checked with Google Web Risk: a known phishing or malware address is refused
(`shortLinks.unsafe_url`), and links are checked again daily; one that turns unsafe is switched off
(`status: 'blocked'`). A business can make 500 links a day.

## QR codes and NFC tags

Put `?q` on the address in a QR code and `?n` on one written to an NFC tag (`${link.shortUrl}?q`). The marker is
removed before the redirect and the open is counted as QR or NFC, so "how many people scanned the poster" has
an answer.

## Opens

```typescript
const byDay = await shortLinks.opens(link.id, { collectionId, days: 90 })              // opens, qrOpens, nfcOpens, uniqueVisitors per day
const byCountry = await shortLinks.opens(link.id, { collectionId, by: 'country' })     // { key: 'GB', opens, uniqueVisitors }
const everything = await shortLinks.opensAll({ collectionId, by: 'channel' })
```

Only people count: WhatsApp, iMessage, Slack and email-scanner previews and other bots are recorded but left
out. Locations are city-level at best (from the visitor's network), never a precise point. Unique visitors are
counted with a daily one-way hash; no IP address is kept. Links moved from the old prv.bz keep their daily
totals (`importedDays`), without country or device for those days.

## Changing, pausing, deleting

```typescript
await shortLinks.update(link.id, { collectionId, target: { kind: 'url', url: 'https://example.com/new' } })
await shortLinks.update(link.id, { collectionId, status: 'paused' })   // shows "This link isn't active right now"
await shortLinks.remove(link.id, { collectionId })                      // stops working; opens stay
```

## From a server function

`ctx.sl.shortLinks.create(input)`, `ctx.sl.shortLinks.get(linkId)` and `ctx.sl.shortLinks.opens(linkId, options)`
work on the function's own business. See docs/server-functions.md.
