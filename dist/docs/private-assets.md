# Private assets

Some files must not be open to anyone who has the address: a family's photos, a signed document, a customer's
scan. A **private asset** has no address of its own. Its bytes are kept where only the API can read them, and it
is opened only through **links that expire**. A link copied into a chat, a log or a bookmark stops working within
hours.

| | Public asset (the default) | Private asset |
|---|---|---|
| `access` | `'public'` | `'private'` |
| `url`, `assetUrl`, `thumbnail` | lasting addresses | always `null` |
| How to show it | use `assetUrl` | a link: `asset.link`, a record's `{ $asset }`, or `assets.link` |
| In asset lists and pickers | yes | no (admins ask with `include: ['private']`) |
| Who can open it | anyone with the address | the proof's owner or editors, its uploader, a business admin (logged), anyone who may read a record on its proof that points at it |

Three rules:

1. **Never store a URL.** Store `{ $asset: id }` in the record and let the API fill it in.
2. **Links expire.** Every link has an `expiresAt`: about an hour for showing in a page, 15 minutes for an admin's
   look, never more than a day.
3. **After `expiresAt`, read again.** Read the record again, or call `assets.link(id, { collectionId })`.

## Upload privately

Pass `private: true` to `assets.upload` or `assets.createResumableUpload`. A private asset belongs to a proof:
upload it with a `proof` scope.

```typescript
import { app, assets, assetRef } from '@proveanything/smartlinks'

const scope = { type: 'proof', collectionId, productId, proofId } as const
const handle = await assets.createResumableUpload({ file, scope, appId, private: true })
const photo = await handle.start({ onProgress: setPct })

photo.access      // 'private'
photo.url         // null
photo.link        // { url, thumbnail?, poster?, expiresAt }: show it now, don't keep it
```

The app's upload policy can make every upload private without the app asking: set `uploadPolicy.private: true` in
the app's collection config. Uploads with an upload token follow that policy only.

A private file can't be replaced (409 `PRIVATE_ASSET_REPLACE`): upload a new one and point the record at it.

## Point at it from a record

Store a reference, not the answer:

```typescript
await app.records.create({
  collectionId, appId, productId, proofId,   // the record must be on the asset's own proof
  recordType: 'memory',
  owner: { photo: assetRef(photo) },         // → { $asset: photo.id }
})
```

Every time the API answers the record it fills the reference in for whoever is reading, in the zones that reader
may see:

```json
"photo": {
  "$asset": "6f1e…", "access": "private",
  "url": "https://…", "thumbnail": "https://…", "expiresAt": "2026-12-13T15:00:00Z",
  "mimeType": "image/jpeg", "width": 3024, "height": 4032, "name": "beach.jpg"
}
```

- A private asset in `owner` reaches the proof's owner, editors and read-grant holders; in `data`, everyone who
  may read the record; in `admin`, admins only. To make a photo public, move its reference from `owner` to `data`.
  The bytes don't move.
- A public asset referenced this way is filled with its lasting `url` and `thumbnail` (no `expiresAt`), so one way
  of pointing works for both kinds.
- A reference the reader may not open comes back as `{ $asset, access: 'private' }` with no `url`.

On every write the API strips the filled-in fields and keeps only `$asset`, so saving a record back as it was read
is safe. A new reference to a private asset must be on the record's own proof and given by the proof's owner or
editor or the person who uploaded it; otherwise the write is refused with 422 `PRIVATE_ASSET_NOT_YOURS`.

The type is `RecordAssetRef`. (`AssetRef` is something else: the `{ id, url, thumbnail }` that product and
collection images carry.) `isRecordAssetRef(value)` tells you whether a value is one.

Only app records fill references for now. Cases, threads and `ctx.sl.records` in server functions answer them bare:
call `assets.link` (or `ctx.sl.assets.link`) for those.

## When a link runs out

A page left open, or a record from the SDK's cache, can hold a link past its `expiresAt`.

```typescript
import { assets, assetLinkExpired, type RecordAssetRef } from '@proveanything/smartlinks'

async function photoSrc(ref: RecordAssetRef) {
  if (ref.url && !assetLinkExpired(ref)) return ref.url
  const fresh = await assets.link(ref.$asset, { collectionId })   // 404 if this person may not open it
  return fresh.url
}
```

Do the same when an `<img>` or `<video>` fails to load. `assetLinkExpired` answers `true` a minute before the
link ends, and `false` for public assets, which don't expire. `<PrivateImage>` and `<PrivateVideo>` in
`@proveanything/smartlinks-utils-ui` do all of this for you.

`assets.link` sends the share grant set with `setGrantToken`, so someone opening a shared album gets links for what
the grant lets them read. Links are never kept in the SDK's cache.

Admins use `assets.admin.link(id, { collectionId })`. It answers 15-minute links (`purpose: 'view'` for about an
hour) and logs who opened what. For a public asset it answers its lasting address, with `permanent: true`.

## Files kept privately

`files.keep(id, { collectionId, private: true })` keeps a temporary file for good without publishing it. It
stays private and is read through `files.link` or a `{ $asset }` reference.

## In server functions

`ctx.sl.assets.get`, `read` and `link` see only the function's own app's private assets, and every link is
logged. `ctx.sl.files.keep(id, { private: true })` works as above.

## Don't

- Don't put a link in an email, a wallet pass, a short link or a social preview (`og:image`). Crawlers and mail
  clients open it later, after it has expired. Link to the page instead, which gets its own link when it loads.
- Don't copy `url` into another field "for convenience". A stored link is a stale link.
- Don't expect `url` on an `Asset`: for a private one it's `null`. Use `link` on the upload answer, then
  references.
