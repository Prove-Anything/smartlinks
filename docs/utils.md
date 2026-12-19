# Utility Functions

The smartlinks SDK includes utilities for common tasks like building portal URLs and validating conditional rendering logic.

> **See also:** [API Summary](API_SUMMARY.md) for the complete SDK reference.

## Installation

```typescript
import { utils } from '@proveanything/smartlinks'
```

## Path Builder Utility

Builds full portal URLs by default. Pass in objects (collection, product, batch, etc.) and the function extracts what it needs. Uses `collection.portalUrl` as the domain, or defaults to `https://smartlinks.app`. A short link (a path with the collection's short code in it: `/c/{shortId}/…` or `/gc/{shortId}/…`) goes on `collection.shortCodeUrl` instead: see [Where a short link is printed](#where-a-short-link-is-printed).

### Basic Usage

```typescript
import { utils } from '@proveanything/smartlinks'

// Returns full URL by default (uses collection.portalUrl)
const url = utils.buildPortalPath({
  collection: myCollection,  // uses collection.portalUrl or default domain
  product: myProduct  // ownGtin is read from product, not overridden
})
// Returns: https://portal.smartlinks.io/c/abc123/prod123

// Return just the path (no domain)
const path = utils.buildPortalPath({
  collection: { shortId: 'abc123' },
  productId: 'prod1',
  pathOnly: true  // Set to true for path only
})
// Returns: /c/abc123/prod1

// Or just IDs if you don't have full objects
const url2 = utils.buildPortalPath({
  collection: { shortId: 'abc123' },
  productId: 'prod1'
})
// Returns: https://smartlinks.app/c/abc123/prod1 (default domain)
```

## Path Builder Function

### `buildPortalPath(params)`

Builds a full portal URL based on the provided parameters. Returns full URL by default using `collection.portalUrl` (`collection.shortCodeUrl` for a short link) or `https://smartlinks.app`.

**Parameters:**

- `collection` (required) - Collection object or `{ shortId: string, portalUrl?: string, shortCodeUrl?: string }`  
  Extracts: `shortId`, optional `portalUrl` for base domain, and optional `shortCodeUrl` for the base
  domain of a short link (`portalUrl` is used when it is absent)
  
- `product` (optional) - Full product object  
  Extracts: `id`, `gtin`, and `ownGtin` (ownGtin is a critical product setting - read only, never overridden)
  
- `productId` (optional) - Just a product ID string  
  Use this if you don't have the full product object
  
- `batch` (optional) - Batch object  
  Extracts: `id` and `expiryDate` (the expiry date is used on a GTIN link only)
  
- `batchId` (optional) - Just a batch ID string  
  Use this if you don't have the full batch object (no expiry date)
  
- `variant` (optional) - Variant object OR just a variant ID string  
  - If object: extracts `id`
  - If string: uses as variant ID

  A variant and a batch go on the link whether or not the product has a GTIN: in the GS1 path when
  it has one, as `?variant=` and `?batch=` when it has not
  (see [A variant or batch on the link](#a-variant-or-batch-on-the-link))

- `lot` (optional) - Lot object OR just its lot number  
  - If object: extracts `lotNumber`
  - If string: uses as the lot number

  No GTIN: `?lot={lotNumber}`. GTIN: the lot number in `/10/` (AI 10). A batch wins: given both, the
  link carries the batch and leaves the lot out (see [A lot on the link](#a-lot-on-the-link))
  
- `proof` (optional) - Proof object OR just a proof ID string  
  - If object: extracts `id`  
  - If string: uses as proof ID
  
- `queryParams` (optional) - Additional query parameters object

- `version` (optional) - A collection version's code. Adds `?v=<code>`, for a second link to the same
  product that opens something different (see [versions.md](versions.md)). Leave out for the default version

- `pathOnly` (optional, default: `false`) - Return only the path without domain  
  Set to `true` to get `/c/abc/prod` instead of `https://domain.com/c/abc/prod`
- `customDomain` (optional) - Override custom-domain detection. When a collection is
  served from its own custom domain, a GS1 link resolves `/01/{gtin}` directly (the host
  identifies the collection), so the `/gc/{shortId}` prefix is dropped. Leave unset to
  auto-detect from `collection.redirectUrl` or a non-platform `portalUrl` host.

**Path Formats:**

- Basic product: `/c/{shortId}/{productId}`
- With proof: `/c/{shortId}/{productId}/{proofId}`
- GTIN (own, or on a custom domain): `/01/{gtin}` — when `product.ownGtin` is set, **or** the
  collection is on its own custom domain (bare `/01/` resolves via the host)
- GTIN (not own, on the shared platform domain): `/gc/{shortId}/01/{gtin}`
- GTIN with batch: adds `/10/{batchId}` and optionally `?17={expiryDate}`
- GTIN with variant: adds `/22/{variantId}`
- No GTIN, with variant and/or batch: `/c/{shortId}/{productId}?variant={variantId}&batch={batchId}`
- Lot: GTIN `/10/{lotNumber}`; no GTIN `/c/{shortId}/{productId}?lot={lotNumber}`

**Custom domain behaviour:** On `smartlinks.app`, a non-master GTIN needs the `/gc/{shortId}`
collection prefix so the server can scope it; a master GTIN (`ownGtin`) uses bare `/01/`.
On a collection's **own custom domain**, the host already identifies the collection, so the
generator emits the clean `https://customdomain/01/{gtin}` for any product — no `/gc/` prefix.

### A variant or batch on the link

A link for one variant or one batch of a product carries it in either form, and the page it opens
gets it under the same two names:

| Product | Link | Page address gets |
|---|---|---|
| Has a GTIN | `/01/{gtin}/22/{variantId}/10/{batchId}` | `?variant={variantId}&batch={batchId}` |
| No GTIN | `/c/{shortId}/{productId}?variant={variantId}&batch={batchId}` | the same, passed straight through |

The server's GS1 resolver turns the `/22/` and `/10/` path parts into `?variant=` and `?batch=` when
it sends the visitor on to the page; the `/c/` route keeps its query string as it is. A tag scan puts
the tag's variant and batch on the page address under the same names. So a public page never needs
to know which kind of link brought the visitor.

The Portal hands them to every app shown on that product, the product's home app included, and to the
widgets those apps embed: as the `variantId` and `batchId` props, or under those names on a framed
app's own address. They stay on the address while the visitor moves between apps on the same product.
Read them with `SL.readContext(props)`: `ctx.variantId` and `ctx.batchId` come from the props, else
from `variantId` / `batchId` or the link's own `variant` / `batch` on the address. What a batch or
variant changes is up to each app (a passport shows the batch's own declarations, for example).

A batch's expiry date (`?17=`) is a GS1 value and goes on a GTIN link only. If you pass your own
`queryParams.variant` or `queryParams.batch`, yours is kept and no second copy is added.

### A lot on the link

A lot is a production grouping across several products, named by its lot number (see
[lots.md](lots.md)). A code printed for a lot carries the number:

| Product | Link | Page address gets |
|---|---|---|
| Has a GTIN | `/01/{gtin}/10/{lotNumber}` | `?batch={lotNumber}&lot={lotNumber}` |
| No GTIN | `/c/{shortId}/{productId}?lot={lotNumber}` | `?lot={lotNumber}` |

Either way the server checks that the product is one of the lot's products (and the collection has
lots switched on). On a match it follows the lot's own destination when it has one, and adds
`?recall=1` for a recalled lot. A GS1 `/10/` value can be a batch or a lot, so the server tries the
product's batches first; a `/c/` link says it is a lot. On a collection's own domain the short
`/d/{productId}?lot={lotNumber}` form works the same way.

Pass a batch or a lot, not both: given both, the batch is used and the lot is left out.

### Where a short link is printed

`/c/{shortId}/…` and `/gc/{shortId}/…` only open on the address where the collection's short code
resolves. For most collections that is the portal address. An older collection can hold its short
code on another of the platform's shared domains (`proveanything.com`, `fanconnect.co`), and there
the same path on `smartlinks.app` is not found, or opens another collection.

The API says which address it is: every collection record carries `shortCodeUrl` (`https://host`,
no path) next to `portalUrl`. Both builders use it for a path that has the short code in it, and
`portalUrl` for everything else:

| Path | Built on |
|------|----------|
| `/c/{shortId}/{productId}` (and with a proof) | `shortCodeUrl`, else `portalUrl` |
| `/gc/{shortId}/01/{gtin}` | `shortCodeUrl`, else `portalUrl` |
| `/01/{gtin}` (own GTIN, or a custom domain) | `portalUrl` |

```typescript
// An older collection: portalUrl = https://smartlinks.app, shortCodeUrl = https://proveanything.com
utils.buildPortalPath({ collection, productId: 'prod1' })
// Returns: https://proveanything.com/c/abc123/prod1
```

Pass the collection record as the API returned it and there is nothing to do. If you build a link
by hand (a QR code, a printed label), use `collection.shortCodeUrl ?? collection.portalUrl` as the
base for a path with the short code in it, never `portalUrl` alone. An API that does not send the
field yet gives the same links as before. The shared domains are never treated as a custom domain,
so a GTIN link on one of them keeps its `/gc/{shortId}` prefix.

## Examples

### Full URL (Default Behavior)

```typescript
// Returns full URL using collection.portalUrl
utils.buildPortalPath({
  collection: myCollection,  // uses collection.portalUrl
  product: myProduct
})
// Returns: https://portal.smartlinks.io/c/abc123/prod123

// Without portalUrl, uses default domain
utils.buildPortalPath({
  collection: { shortId: 'abc123' },
  productId: 'prod1'
})
// Returns: https://smartlinks.app/c/abc123/prod1

// With proof object
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  proof: myProof  // extracts id
})
// Returns: https://portal.smartlinks.io/c/abc123/prod123/proof789
```

### Path Only (No Domain)

```typescript
// Set pathOnly: true to get just the path
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  pathOnly: true
})
// Returns: /c/abc123/prod123

// Useful when you need to build your own full URL
const path = utils.buildPortalPath({
  collection: { shortId: 'abc123' },
  productId: 'prod1',
  pathOnly: true
})
const customUrl = `https://mycustomdomain.com${path}`
// Result: https://mycustomdomain.com/c/abc123/prod1
```

### GTIN Paths

```typescript
// Product owns GTIN (ownGtin read from product.ownGtin)
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct  // if myProduct.ownGtin === true
})
// Returns: https://portal.smartlinks.io/01/1234567890123

// Product doesn't own GTIN (shared/master GTIN)
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct  // if myProduct.ownGtin === false
})
// Returns: https://portal.smartlinks.io/gc/abc123/01/1234567890123
```

### With Batch Object or ID

```typescript
// Batch object includes expiry date
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  batch: myBatch  // extracts id and expiryDate
})
// Returns: https://portal.smartlinks.io/01/1234567890123/10/batch456?17=260630

// Just batch ID (no expiry)
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  batchId: 'batch456'  // just string, no expiry date
})
// Returns: https://portal.smartlinks.io/01/1234567890123/10/batch456

// A product with no GTIN: the batch rides as a query value
utils.buildPortalPath({
  collection: myCollection,
  product: productWithNoGtin,
  batch: myBatch
})
// Returns: https://portal.smartlinks.io/c/abc123/prod1?batch=batch456
```

### With Variant

```typescript
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  batch: myBatch,
  variant: myVariant  // extracts id
})
// Returns: https://portal.smartlinks.io/01/1234567890123/10/batch456/22/var1?17=260630

// Or just variant ID
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  variant: 'var1'
})
// Returns: https://portal.smartlinks.io/01/1234567890123/22/var1

// A product with no GTIN: the variant rides as a query value
utils.buildPortalPath({
  collection: myCollection,
  product: productWithNoGtin,
  variant: 'var1'
})
// Returns: https://portal.smartlinks.io/c/abc123/prod1?variant=var1
```

### With Query Parameters

```typescript
utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  queryParams: {
    utm_source: 'email',
    utm_campaign: 'launch',
    lang: 'fr'
  }
})
// Returns: https://portal.smartlinks.io/c/abc123/prod123?utm_source=email&utm_campaign=launch&lang=fr
```

## GS1 Digital Links — `buildGs1DigitalLink(params)`

`buildPortalPath` covers portal routing; when you specifically want a **GS1 Digital Link**
with the full range of Application Identifiers (AIs), use `buildGs1DigitalLink`. It emits
path qualifiers in the **canonical GS1 order** — `/01/{gtin}/22/{cpv}/10/{lot}/21/{serial}` —
routes data attributes (expiry, production date, weights, …) to the query string, and applies
the same custom-domain scoping (bare `/01/` on a custom domain or for a master GTIN, `/gc/{shortId}`
otherwise). A `/gc/{shortId}` link is built on `collection.shortCodeUrl` when the collection has one
(see [Where a short link is printed](#where-a-short-link-is-printed)); an explicit `domain` still wins.

**Named inputs** for the common AIs, plus a generic **`ais` map** for anything else:

| Input | AI | Notes |
|-------|----|-------|
| `gtin` / `product.gtin` | 01 | Primary identifier (required) |
| `cpv` | 22 | Real GS1 Consumer Product Variant code (path). Wins over `variant`. |
| `variant` | 22 | Internal variant id, emitted as AI 22 for the SmartLinks resolver. Use `cpv` for a genuine GS1 CPV. |
| `lot` / `batch` | 10 | Batch/lot (path); a batch object also supplies its expiry |
| `serial` | 21 | Specific item — a string, or an object (`serialNumber` ?? `id`, e.g. a proof / serial / virtual id) |
| `expiry` | 17 | Date → `YYMMDD` (query) |
| `ais: { [ai]: value }` | any | Date AIs (11/12/13/15/16/17) formatted `YYMMDD`; qualifier AIs (22/10/21) go in the path; the rest become query attributes |
| `linkType` | — | GS1 `linkType`, added as `?linkType=` |

```typescript
// Variant + lot + serial + expiry, on a custom domain
utils.buildGs1DigitalLink({
  collection,               // portalUrl = https://acme.com
  gtin: '05012345678900',
  variant: 'red',
  lot: 'LOT42',
  serial: proof,            // AI 21 from proof.serialNumber ?? proof.id
  expiry: '2026-06-30',
})
// → https://acme.com/01/05012345678900/22/red/10/LOT42/21/{serial}?17=260630

// Arbitrary AIs via the generic map
utils.buildGs1DigitalLink({
  collection,
  gtin: '05012345678900',
  ais: { '11': new Date(2025, 0, 1), '3103': '000500' }, // production date + net weight
  linkType: 'gs1:pip',
})
// → https://.../01/05012345678900?11=250101&3103=000500&linkType=gs1%3Apip
```

`buildPortalPath` delegates its GTIN paths to this function, so both stay in sync (and both now
emit qualifiers in canonical `22 → 10 → 21` order).

## Use Cases

### QR Code Generation

```typescript
const qrUrl = utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,  // ownGtin read from product
  batch: currentBatch,  // includes expiry date
  queryParams: { source: 'qr' }
})
// Use qrUrl to generate QR code
```

### Email Campaign Links

```typescript
const emailLink = utils.buildPortalPath({
  collection: myCollection,
  product: featuredProduct,
  queryParams: {
    utm_source: 'newsletter',
    utm_medium: 'email',
    utm_campaign: 'product-launch'
  }
})
```

### NFC Tag Programming

```typescript
const nfcUrl = utils.buildPortalPath({
  collection: myCollection,
  product: myProduct,
  queryParams: { nfc: '1' }
})
// Program NFC tag with nfcUrl
```

### Dynamic Navigation

```typescript
function getProductUrl(product: Product, collection: Collection) {
  return utils.buildPortalPath({
    collection,
    product,  // ownGtin automatically read from product
    batch: product.currentBatch
  })
}
```

## TypeScript Support

The utility function is fully typed:

```typescript
import type { PortalPathParams } from '@evrythng/smartlinks'
import type { Product, Collection } from '@evrythng/smartlinks'

const params: PortalPathParams = {
  collection: myCollection,
  product: myProduct
}

const path = utils.buildPortalPath(params)
```

## Condition Validation Utility

The `validateCondition` function helps determine if content should be shown or hidden based on various criteria like geography, device type, user status, dates, and more.

Enable verbose tracing per invocation with `debugConditions`, or set `globalThis.SMARTLINKS_CONDITION_DEBUG = true` in a browser/devtools session to trace every evaluation.

### Basic Usage

```typescript
import { utils } from '@proveanything/smartlinks'

// Check if user is in EU
const canShow = await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'country',
      regions: ['eu'],
      contains: true
    }]
  },
  user: { 
    valid: true, 
    location: { country: 'DE' } 
  }
})

// Multiple conditions with AND logic
const showFeature = await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'user', userType: 'valid' },
      { type: 'device', displays: ['mobile'], contains: true },
      { type: 'date', dateTest: 'after', afterDate: '2026-01-01' }
    ]
  },
  user: { valid: true },
  stats: { mobile: true }
})
```

### Supported Condition Types

#### Country-Based Conditions
Filter by country codes or predefined regions (EU, EEA, UK, North America, Asia Pacific):

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'country',
      regions: ['eu', 'uk'],
      contains: true  // true = show IN these regions, false = hide IN these regions
    }]
  },
  user: { valid: true, location: { country: 'FR' } }
})

// Regions and explicit countries can be combined
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'country',
      regions: ['eu'],
      countries: ['CH'],
      contains: true
    }]
  },
  user: { valid: true, location: { country: 'CH' } }
})

// Or specific countries
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'country',
      countries: ['US', 'CA', 'MX'],
      contains: true
    }]
  },
  user: { valid: true, location: { country: 'US' } }
})
```

#### Device & Platform Conditions
Target specific devices or platforms:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'device',
      displays: ['ios', 'android', 'mobile'],
      contains: true
    }]
  },
  stats: {
    platform: { ios: true },
    mobile: true
  }
})
```

Supported displays: `'android'`, `'ios'`, `'win'`, `'mac'`, `'desktop'`, `'mobile'`

#### User Status Conditions
Check authentication and permissions:

```typescript
// Logged in users only
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'user', userType: 'valid' }]
  },
  user: { valid: true, uid: 'user123' }
})

// Collection admins only
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'user', userType: 'admin' }]
  },
  user: { valid: true, uid: 'user123' },
  collection: { id: 'col1', roles: { 'user123': 'admin' } }
})

// Proof owners only
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'user', userType: 'owner' }]
  },
  user: { valid: true, uid: 'user123' },
  proof: { userId: 'user123' }
})
```

User types: `'valid'`, `'invalid'`, `'owner'`, `'admin'`, `'group'`

`'group'` passes when the signed-in user is in at least one of the named [user groups](user-groups.md).
Name them in `groupIds` (keys or ids), and pass the user's own in `user.groups`:

```typescript
const { userGroups: keys, userGroupIds } = await userGroups.mine(collectionId)

await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'user', userType: 'group', groupIds: ['qc-controller'] }]
  },
  user: { valid: true, uid: 'user123', groups: [...keys, ...userGroupIds] }
})
```

A condition only shows or hides. To protect an action, limit the server function behind it.

#### Date & Time Conditions
Show/hide content based on dates:

```typescript
// Show after specific date
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'date',
      dateTest: 'after',
      afterDate: '2026-06-01'
    }]
  }
})

// Show during date range
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'date',
      dateTest: 'between',
      rangeDate: ['2026-01-01', '2026-12-31']
    }]
  }
})
```

Date tests: `'before'`, `'after'`, `'between'`

#### Product & Tag Conditions
Filter by specific products or product tags:

```typescript
// Specific products
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'product',
      productIds: ['prod1', 'prod2'],
      contains: true
    }]
  },
  product: { id: 'prod1' }
})

// Products with specific tags
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'tag',
      tags: ['premium', 'featured'],
      contains: true
    }]
  },
  product: { id: 'prod1', tags: { premium: true } }
})
```

#### Item Status Conditions
Check proof/item status — claim/ownership state, and authenticity of the
item (proof) the URL points at (via NFC tap or serial proof URL — see
[item-context.md](item-context.md)):

```typescript
// Claim/ownership — unchanged, reads `proof`
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'itemStatus',
      statusType: 'isClaimable'
    }]
  },
  proof: { claimable: true }
})

// Authenticity — reads `itemContext`
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'itemStatus',
      statusType: 'invalidProof'
    }]
  },
  itemContext: { isAuthentic: false, status: 'invalid', source: 'nfc', checkedAt: Date.now() }
})

// Fresh scan vs. duplicate/replayed scan — both authentic, different UX
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'itemStatus',
      statusType: 'isRescan'
    }]
  },
  itemContext: { isAuthentic: true, status: 'rescan', source: 'nfc', checkedAt: Date.now() }
})
```

Status types:
- Claim/ownership (reads `proof`): `'isClaimable'`, `'notClaimable'`, `'isVirtual'`, `'notVirtual'`
- Presence (reads `proof`): `'hasProof'`, `'noProof'` — `noProof` only means *nothing was attempted*, not that an attempt failed
- Authenticity (reads `itemContext`): `'isAuthentic'`, `'notAuthentic'`, `'invalidProof'`, `'isRescan'`
  - `invalidProof` is specifically "an identifier was passed and resolution came back `invalid`/`not-found`", distinct from `noProof`'s "nothing on the URL to check at all"
  - `isAuthentic` is true for both a fresh tap and a rescan. Use `isRescan` (authentic but `status === 'rescan'`) to suppress "first scan" celebration UX without treating the tag as fake

#### Version Conditions
Show different things for different links to the same product: for example two GS1 Digital Links for one bottle, one that shows the marketing page and one that doesn't. The whole feature (why, defining versions, building the links) is in [versions.md](versions.md).

A collection defines its **versions** (`collection.versions`, a `title` and a `code` each). A link or QR code made for a version carries the code as `?v=<code>`; a link with no `v` is the **default version**. A version rule passes or fails by the version on the link the visitor arrived on.

```typescript
// On …/product/123?v=trade this passes; on a plain link it does not.
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'version',
      versions: ['trade'],
      contains: true        // true = "is one of"; false = "is not one of"
    }]
  }
})
```

You don't pass the version in: when `stats.version` is left out, the check reads it from the address (`utils.linkVersion()`). Pass `stats: { version }` only to override it (`null` means the default version), which is how you test a rule or check one on a server.

- An entry in `versions` is a code, or `{ value, title }` as the conditions editor saves it; both read the same.
- The default version is listed as `null` or `''`: `versions: [null]` with `contains: true` means "only on a link with no version".
- `utils.linkVersion()` returns the code on the link, or `null`. It reads the query string and the query part of a `#/…?…` route, so it works in an app shown directly in the Portal (which keeps `v` on its address) and in a framed app (which is handed `v` with its other parameters).
- `utils.versionRulePasses(rule, version)` is the same test on its own, for a host that checks its own rules.

The version is in the link, so anyone can change or remove it. Use it to choose what to show, never to guard something private.

#### Value Comparison Conditions
Compare custom field values:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'value',
      field: 'product.inventory.quantity',  // dot notation
      fieldType: 'integer',
      validationType: 'greater',
      value: 10
    }]
  },
  product: { inventory: { quantity: 25 } }
})
```

Validation types: `'equal'`, `'not'`, `'greater'`, `'less'`
Field types: `'string'`, `'boolean'`, `'integer'`, `'number'`

#### Geofence Conditions
Location-based restrictions using bounding boxes:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'geofence',
      top: 50.0,
      bottom: 40.0,
      left: -10.0,
      right: 5.0,
      contains: true  // true = inside box, false = outside box
    }]
  },
  user: { 
    valid: true, 
    location: { latitude: 45.0, longitude: 0.0 } 
  }
})
```

#### Saved Conditions (by id)
A collection keeps **saved conditions**: named rule sets such as "UK only" or "In the stadium", made in Studio or with the `conditions` API. Check one by id and the SDK loads it from the collection by itself (cached for the page):

```typescript
import { utils, conditions } from '@proveanything/smartlinks'

const show = await utils.validateCondition({
  conditionId: 'nfCmuWDY',
  collection: { id: 'col1' },
  user: { valid: true, location: { country: 'GB' } },
})

// Admin: list, create, change, remove
const all = await conditions.list('col1', true)
await conditions.create('col1', { title: 'UK only', type: 'and', conditions: [{ type: 'country', countries: ['GB'], contains: true }] })
```

A rule can also refer to another saved condition, for reuse:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{
      type: 'condition',
      conditionId: 'mobile-users-condition',
      passes: true  // true = must pass, false = must fail
    }]
  },
  collection: { id: 'col1' },
})
```

- A saved condition that's switched off (`disabled: true`) passes for everyone; so does one that can't be found.
- Pass `fetchCondition: async (collectionId, conditionId) => ConditionSet | null` to load them your own way (from data you already have, or in a test).

### Combining Conditions (AND/OR Logic)

```typescript
// AND logic (all must pass)
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'user', userType: 'valid' },
      { type: 'device', displays: ['mobile'], contains: true },
      { type: 'country', regions: ['eu'], contains: true }
    ]
  },
  user: { valid: true, location: { country: 'FR' } },
  stats: { mobile: true }
})

// OR logic (any can pass)
await utils.validateCondition({
  condition: {
    type: 'or',
    conditions: [
      { type: 'user', userType: 'admin' },
      { type: 'product', productIds: ['featured1'], contains: true }
    ]
  },
  user: { valid: false },
  product: { id: 'featured1' }
})
```

### Common Use Cases

#### Page Rendering Control
```typescript
const showPremiumContent = await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'user', userType: 'valid' },
      { type: 'tag', tags: ['premium'], contains: true }
    ]
  },
  user: { valid: true },
  product: { id: 'prod1', tags: { premium: true } }
})

if (showPremiumContent) {
  // Render premium content
}
```

#### Regional Feature Rollout
```typescript
const showNewFeature = await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'country', regions: ['northamerica'], contains: true },
      { type: 'date', dateTest: 'after', afterDate: '2026-03-01' }
    ]
  },
  user: { valid: true, location: { country: 'US' } }
})

### Debug Logging

Trace which condition is being evaluated, whether it passed, and why:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'user', userType: 'valid' },
      { type: 'country', regions: ['eu'], contains: true }
    ]
  },
  user: { valid: true, location: { country: 'DE' } },
  debugConditions: true
})

// Or enable globally in the browser console/devtools
globalThis.SMARTLINKS_CONDITION_DEBUG = true
```

If you want to route logs somewhere specific, pass a logger:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'user', userType: 'valid' }]
  },
  user: { valid: true },
  debugConditions: {
    label: 'checkout-gate',
    logger: (...args) => console.log(...args)
  }
})
```
```

#### Mobile-Only Features
```typescript
const showMobileFeature = await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [
      { type: 'device', displays: ['mobile'], contains: true }
    ]
  },
  stats: { mobile: true, platform: { ios: true } }
})
```

### Available Regions

Predefined regions for country conditions:
- **eu** - European Union (27 member states)
- **eea** - European Economic Area (EU + EFTA countries)
- **uk** - United Kingdom
- **northamerica** - US, CA, MX
- **asiapacific** - AU, NZ, JP, KR, SG, HK, TW, TH, MY, PH, ID, VN, IN

## More Examples

See [examples/utils-demo.ts](../examples/utils-demo.ts) for comprehensive examples.

## Related Documentation

- **[API Summary](API_SUMMARY.md)** - Complete SDK reference with all namespaces and functions
- **[QR Codes](API_SUMMARY.md#qr)** - QR code lookup functions that work with generated paths
- **[NFC](API_SUMMARY.md#nfc)** - NFC tag claiming and validation
- **[Item Context](item-context.md)** - `itemContext` prop delivered to containers describing the item (proof) the URL points at and whether it's authentic
- **[Collections](API_SUMMARY.md#collection)** - Collection management functions
- **[Products](API_SUMMARY.md#product)** - Product CRUD operations
- **[Batches](API_SUMMARY.md#batch)** - Batch management
- **[Proofs](API_SUMMARY.md#proof)** - Proof creation and claiming
