# Versions: more than one GS1 Digital Link for one product

A product has one GS1 Digital Link, `https://id.brand.com/01/<gtin>`. Sometimes a brand needs two or more links for the same product that open different things:

- the bottle sold where marketing is allowed, and the same bottle sold where it isn't
- the code on the pack, and the code on the shelf card
- the trade label, and the retail label

These are not different products (the GTIN is the same), not different batches or lots, and not different items. The GS1 parts of the link have no place to say "which label is this". So the link carries one extra query parameter of ours, `v`. That is a **version**.

```
https://id.brand.com/01/05012345678900            the default version
https://id.brand.com/01/05012345678900?v=plain    the "plain" version
```

Both are valid GS1 Digital Links for the same product. A GS1 Digital Link may carry extra query parameters, and a resolver that doesn't know `v` ignores it. What differs is what the page shows.

Versions exist for this one case: both codes must be the product's own GS1 Digital Link. If a GS1 Digital Link isn't needed, two different links or two different pages do the same job with less to set up. (A version works on a plain `/c/…` link too.)

## Which part of the link to use

| What is different | Use | In the link |
|---|---|---|
| The product | its own GTIN | `/01/{gtin}` |
| A real consumer-facing variant (size, colour) | variant / CPV | `/22/{cpv}` |
| The production run | batch or lot | `/10/{lot}` |
| The single item | serial | `/21/{serial}` |
| Nothing about the product: only what the page shows | **version** | `?v={code}` |

## Defining versions

A collection keeps a short list of versions, each a name and a code. It is set in Studio under **Configure → Versions**, and saved on the collection:

```typescript
collection.versions = [
  { title: 'Marketing', code: 'marketing', description: 'Shows the brand story' },
  { title: 'Plain', code: 'plain' },
]
```

The list is on the public collection record, so any app can read it. `utils.collectionVersions(collection)` returns it tidied: entries with a code, in order, each code once, the title falling back to the code.

A link with no `v` is the **default version**. It needs no entry in the list.

Keep codes short and plain (letters, numbers, hyphens, underscores): they are printed inside QR codes.

## Building a link for a version

Pass `version` to either link builder:

```typescript
import { utils } from '@proveanything/smartlinks'

utils.buildGs1DigitalLink({ collection, product, version: 'plain' })
// https://id.brand.com/01/05012345678900?v=plain

utils.buildGs1DigitalLink({ collection, product, lot: 'LOT42', expiry: '2026-06-30', version: 'plain' })
// https://id.brand.com/01/05012345678900/10/LOT42?17=260630&v=plain

utils.buildPortalPath({ collection, productId: 'prod1', version: 'plain' })
// https://smartlinks.app/c/abc123/prod1?v=plain
```

For a link you already have, `utils.withLinkVersion(url, code)` sets it, and `utils.withLinkVersion(url, null)` takes it off:

```typescript
utils.withLinkVersion('https://id.brand.com/01/05012345678900?17=260630', 'plain')
// https://id.brand.com/01/05012345678900?17=260630&v=plain
```

No version (`null`, `undefined` or `''`) builds the default link, with no `v`.

In the tools: the **QR code** button on a product in Items and the destination step in **Print Studio** both offer the collection's versions, and add the code for you.

## Reading the version

```typescript
utils.linkVersion()   // 'plain' on …/01/05012345678900?v=plain, null on the default link
```

The version travels with the visitor:

- The resolver passes every query parameter on when it sends a scan to the Portal.
- The Portal keeps `v` on its address as the visitor moves around.
- An app shown directly in the Portal shares that address. A framed app is handed `v` among its own parameters.

So `utils.linkVersion()` gives the same answer in the Portal and in any app it shows. On a server there is no address: pass one in, `utils.linkVersion({ search: '?v=plain' })`.

## Showing different things

Use a **Version rule** wherever rules (conditions) are offered:

```typescript
await utils.validateCondition({
  condition: {
    type: 'and',
    conditions: [{ type: 'version', versions: ['plain'], contains: true }],
  },
})
```

The check reads the version from the link itself. The conditions editor in `@proveanything/smartlinks-utils-ui` lists the collection's versions, with **Default** for a link with no version. See [utils.md](utils.md#version-conditions) for the rule in full.

Typical uses:

- A **Link Page variant** with a Version rule: the version gets a whole different page.
- A **Portal arrival screen or redirect** with a Version rule.
- Any block or app that takes rules: hide the marketing block on the plain version.

## Things to know

- **A code that isn't in the list is not the default.** A link with `?v=old` after `old` was removed matches no version: rules for the default version don't pass for it either.
- **Printed codes carry the code for good.** Renaming a version is safe; changing or removing its code orphans every QR code already printed with it. Studio warns before saving.
- **A version is not security.** It is in the link, so anyone can change or remove it. Use it to choose what to show, never to guard something private.
- **It is not a batch.** If the two labels really are different production runs, use the lot (`/10/`): that is what it is for, and the expiry date goes with it.
