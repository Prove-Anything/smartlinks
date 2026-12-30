# Assets

Reference for asset types, endpoints, and public (token-based) uploads.

> **Showing an asset in a page, email or other static content? Use `assetUrl`.** It's the asset's own
> address and always shows its current file, so replacing the file needs no code change or redeploy. See
> [Asset addresses: `assetUrl` vs `url`](#asset-addresses-asseturl-vs-url).

---

## Asset object

```typescript
interface Asset {
  // Identity
  id:           string            // Postgres UUID — stable permanent identifier
  collectionId: string            // owning collection
  site:         string            // alias for collectionId (compat)
  productId:    string | null     // set when scoped to a product
  proofId:      string | null     // set when scoped to a proof (ledger entry)
  appId:        string | null     // app that owns this asset, e.g. 'homepage'

  // File
  url:          string            // address of the current FILE — versioned, changes when the file is replaced
  assetUrl:     string | null     // the ASSET's own address — always its current file; use in static content
                                  // (see "Asset addresses" below)
  thumbnail:    string | null     // CDN URL of WebP thumbnail (max 512px longest edge, no crop)
                                  // Always .webp — null until thumbnail generation has run
  name:         string            // original filename
  cleanName:    string | null     // filename without extension
  assetType:    'Image' | 'Video' | 'Audio' | 'Document'
  fileType:     string | null     // file extension, e.g. 'jpg'
  type:         string | null     // alias for fileType (compat)
  mimeType:     string | null     // e.g. 'image/jpeg'
  contentType:  string | null     // alias for mimeType (compat)
  size:         number | null     // bytes
  width:        number | null     // pixels (images only)
  height:       number | null     // pixels (images only)
  hash:         string | null     // SHA-256 of file content

  // Organisation
  labels:       string[]          // arbitrary string labels for filtering
  description?: string | null     // one line a person wrote or accepted: a picture's default alt text
  suggested?:   AssetSuggestions | null   // tags and a description an AI model suggested, not yet accepted or
                                  // dismissed. Admin answers only (see "Media library" below)
  metadata:     Record<string, any>
  versions:     AssetVersion[]    // previous file versions (populated by replace)

  // Upload provenance
  uploadedBy:        string | null  // Firebase UID of admin uploader
  uploaderContactId: string | null  // contact ID for public/token uploads
  uploadTokenId:     string | null  // upload token used (public uploads)
  uploaderIp:        string | null

  // Lifecycle
  status:    'active' | 'pending_review' | 'deleted'
  createdAt: string   // ISO 8601
  updatedAt: string
  deletedAt: string | null
}

interface AssetVersion {
  url:        string
  mimeType:   string | null
  fileType:   string | null
  size:       number | null
  hash:       string | null
  thumbnail:  string | null
  replacedAt: string
  replacedBy: string | null
}
```

### Thumbnail spec

- Format: WebP, quality 82
- Max 512px on the longest edge — never upscales
- Fit: `inside` (letterbox, no crop)
- SVGs are skipped — `thumbnail` stays null
- URL always ends in `_thumb.webp`

---

## AssetRef — slim embedded shape

When an asset is referenced inside a product or collection document (e.g. `heroImage`), only three fields are stored to keep documents lean:

```typescript
interface AssetRef {
  id:        string        // Postgres UUID — use to fetch the full Asset if needed
  url:       string        // CDN URL of the original file
  thumbnail: string | null // WebP thumbnail URL, or null if not yet generated
}
```

An `AssetRef` has no `assetUrl`, on purpose. A product's image is part of the product record: to change it,
point the record at a new asset (upload, then save the product). That's a record change, so the product's
change event fires and integrations and syndication pick it up. Retailers cache images by URL, so the new
address is what makes them fetch the new image. Show product images from the record, never copied into
static HTML.

Render the thumbnail wherever a compact preview is needed; fall back to `url` if null:

```typescript
function getHeroImageUrl(product: Product): string | null {
  const ref = product.heroImage
  if (!ref) return null
  return ref.thumbnail ?? ref.url
}
```

---

## Admin endpoints

All admin endpoints require authentication. Base path: `/api/admin/collection/:collectionId`

### List assets

```
GET /asset
```

| Parameter   | Type   | Description |
|-------------|--------|-------------|
| `productId` | string | Filter to a specific product |
| `proofId`   | string | Filter to a specific proof |
| `appId`     | string | Filter by owning app |
| `assetType` | string | `Image`, `Video`, `Audio`, `Document` |
| `labels`    | string | Comma-separated label filter (any match) |
| `q`         | string | Free text over the whole library: every word must be in the name, a tag, the description, or a suggested tag or description |
| `sort`      | string | `createdAt` (default), `name`, `size`, `assetType` |
| `order`     | string | `desc` (default), `asc` |
| `limit`     | number | Max results (default 50, max 200) |
| `offset`    | number | Pagination offset |
| `include`   | string | `temporary`, `derived` (comma-separated): also list files that are normally left out |

Lists show only what people put there. Temporary files and files extracted from other files (see
[files.md](files.md)) are left out unless you ask with `include`, so pickers never fill up with them.

**Response:**

```typescript
{ data: Asset[], total: number, limit: number, offset: number }
```

**SDK:**

```typescript
const { data, total } = await Api.asset.listAdmin({
  collectionId: 'my-collection',
  assetType: 'Image',
  labels: 'hero,banner',
  limit: 20,
})
```

---

### Get asset

```
GET /asset/:assetId
```

Returns `Asset` or `404`.

**SDK:** `Api.asset.getAdmin(collectionId, assetId)`

---

### Upload asset

```
POST /asset
```

Use the existing `Api.asset.upload()` method (file) or `Api.asset.uploadFromUrl()` (URL import).

#### Private files

`private: true` keeps the file private. It has no address (`url` and `assetUrl` are `null`, `access: 'private'`),
no list shows it, and it's read only through links that expire. On a collection scope with `admin` and `appId`,
it is one of that **app's own files**: the business's admins can open it by asking, and that app's server side
can open it. Nobody else can, except through a link the app hands out. The Shop keeps the files it sells as
downloads this way.

```ts
const file = await asset.upload({ scope: { type: 'collection', collectionId }, admin: true, appId: 'shop', private: true, file })
const { url, expiresAt } = await asset.linkAdmin(collectionId, file.id)   // 15 minutes; logged
```

`asset.createResumableUpload` takes `private: true` too. A private file's file can't be replaced in place:
upload a new one.

---

### Update asset metadata

```
PUT /asset/:assetId
```

Updates metadata only. Use `/replace` to swap the file.

```typescript
await Api.asset.updateAdmin({
  collectionId: 'my-collection',
  assetId: 'abc123',
  name: 'New display name',
  labels: ['hero', 'featured'],
  description: 'Red trainers on a beach',
})
```

`description` is the file's one-line description in a person's own words, and a picture's default alt text
(at most 500 characters; `''` clears it). It is answered as `asset.description`.

---

### Replace file

```
POST /asset/:assetId/replace
```

Replaces the file; the previous URL is snapshotted into `versions[]`. The id and `assetUrl` stay the same,
and `assetUrl` serves the new file straight away. `url` becomes the new file's address. See
[Asset addresses](#asset-addresses-asseturl-vs-url). For a large file, use a resumable upload with
`replaceAssetId`.

```typescript
await Api.asset.replaceFile({
  collectionId: 'my-collection',
  assetId: 'abc123',
  file: newFile,
  onProgress: (pct) => console.log(pct),
})
```

---

### Delete asset (soft)

```
DELETE /asset/:assetId?graceDays=30
```

Sets `deletedAt` and schedules CDN purge after `graceDays` (default 30). Recoverable until purge.

```typescript
await Api.asset.deleteAdmin({ collectionId: 'my-collection', assetId: 'abc123', graceDays: 7 })
```

---

### Restore asset

```
POST /asset/:assetId/restore
```

Clears `deletedAt`. Asset becomes active again.

```typescript
await Api.asset.restoreAdmin('my-collection', 'abc123')
```

---

### Bulk delete

```
POST /asset/bulk-delete
```

```typescript
await Api.asset.bulkDelete({
  collectionId: 'my-collection',
  assetIds: ['abc123', 'def456'],
  graceDays: 14,
})
// Returns { deleted: 2 }
```

---

## Resumable uploads (large files, e.g. video)

`asset.upload()` is a single request — if the connection drops, the whole file
restarts. For large files on flaky connections (e.g. phone video), use a
**resumable** upload: the file is chunked directly to storage and can be paused,
resumed, and — crucially — **continued after a page reload or app restart**.

```typescript
import { asset } from '@proveanything/smartlinks'

// 1. Open a resumable upload.
const handle = await asset.createResumableUpload({
  file,                                   // a File (input[type=file] / drag-drop)
  scope: { type: 'proof', collectionId, productId, proofId },
  appId: 'photo-memory',
  // token: uploadToken,                  // for public/token uploads (see below)
})

// 2. Persist handle.id so the upload survives a reload.
localStorage.setItem('pendingUpload', handle.id)

// 3. Upload. Resumes automatically from the offset storage already holds.
const uploaded = await handle.start({
  onProgress: (pct) => setProgress(pct),  // 0–100
  signal: abortController.signal,         // optional: cancel a stalled upload
})
localStorage.removeItem('pendingUpload')
```

### Pause / resume, and resume after a reload

```typescript
handle.pause()                            // stop after the current chunk
await handle.resume({ onProgress })       // continue

// After a reload / app kill — rehydrate from the persisted id and the same file:
const saved = localStorage.getItem('pendingUpload')
if (saved) {
  const handle = await asset.resumeUpload(saved, file)
  await handle.start({ onProgress })      // continues, does not restart
}
```

### API

```typescript
namespace asset {
  createResumableUpload(options: CreateResumableUploadOptions): Promise<ResumableUploadHandle>
  resumeUpload(handleId: string, file: File): Promise<ResumableUploadHandle>
}

interface CreateResumableUploadOptions {
  file: File
  scope: { type: 'collection'; collectionId: string }
       | { type: 'product'; collectionId: string; productId: string }
       | { type: 'proof'; collectionId: string; productId: string; proofId: string }
  name?: string
  metadata?: Record<string, any>
  appId?: string
  admin?: boolean          // admin route (default is the public route)
  token?: string           // upload token for public/unauthenticated uploads
  replaceAssetId?: string  // admin: replace this asset's file (any size) instead of creating a new asset
}

interface ResumableUploadHandle {
  readonly id: string      // durable, persistable — pass to resumeUpload() after a reload
  readonly size: number    // total bytes
  start(opts?: { onProgress?: (pct: number) => void; signal?: AbortSignal }): Promise<Asset>
  pause(): void
  resume(opts?: { onProgress?: (pct: number) => void; signal?: AbortSignal }): Promise<Asset>
}
```

**Notes**

- `handle.id` is an opaque string that carries everything needed to resume — persist it as-is.
- On completion, `start()`/`resume()` resolves to the finalized `Asset` record.
- `pause()` causes the in-flight `start()`/`resume()` promise to reject with an `UploadPausedError`; call `resume()` to continue.
- `asset.upload()` also now accepts an `AbortSignal` (`upload({ ..., signal })`) for cancelling a stalled single-shot upload.
- With `replaceAssetId`, the completed upload becomes a new version of that asset (same id and `assetUrl`), so a
  200 MB video can be swapped without touching the pages that show it.

---

## Asset addresses: `assetUrl` vs `url`

An asset is a named thing in the library, such as "Hero image". Its file can be replaced over time, so it has
two addresses:

| Field | Is the address of | When the file is replaced |
|---|---|---|
| `assetUrl` | the **asset**: `https://cdn.smartlinks.app/sites/{collectionId}/a/{assetId}` | stays the same, and shows the new file |
| `url` | the asset's current **file** | becomes the new file's address (the old one moves to `versions[]`) |

### Which to use

| You're showing it in… | Use |
|---|---|
| Static content: a built site's HTML or CSS, an email, a banner, anything written once and published | `assetUrl` |
| A product or collection image (`heroImage`, `additionalImages`, `logoImage`, `headerImage`) | the record's `AssetRef`, read from the record (see [AssetRef](#assetref--slim-embedded-shape)) |
| Version history, a "compare versions" view, an exact file for an audit | `url` and `versions[]` |

```html
<!-- In a built page: swap "Hero image" in the library and this shows the new one, no rebuild -->
<img src="https://cdn.smartlinks.app/sites/my-collection/a/3f0c…" alt="…">
```

```typescript
const hero = await Api.asset.getAdmin('my-collection', heroId)
const src = hero.assetUrl ?? hero.url   // fall back for outside links and older assets
```

### How it behaves

- **Replace** (`replaceFile`, or a resumable upload with `replaceAssetId`): `assetUrl` shows the new file. The CDN
  copy is cleared at once, and browsers re-check within a minute. There's no redeploy and no extra API call.
- **Delete**: `assetUrl` stops serving (the asset is withdrawn). **Restore** brings it back.
- `assetUrl` is `null` for an outside link (an asset that is a link to someone else's file). Fall back to `url`.
- Assets made before asset addresses existed have `assetUrl: null` until they're given one:

```typescript
const a = await Api.asset.ensureAssetUrl('my-collection', 'abc123')
a.assetUrl  // https://cdn.smartlinks.app/sites/my-collection/a/abc123
```

---

## Media library: search, descriptions and suggested tags

The business's library of pictures can be searched on the server, each picture can carry a one-line
description (its default alt text), and an AI model can suggest tags and a description for a person to accept
or dismiss.

### Search

```typescript
const { data, total } = await Api.asset.listAdmin({ collectionId, q: 'red shoe', limit: 50, offset: 0 })
```

Every word must be in the file's name, a tag, its description, or a suggested tag or description, so a picture
can be found before anyone has accepted its suggestions.

### Descriptions and suggestions

| On the asset | What it is |
|---|---|
| `description` | One line a person wrote or accepted. Public: use it as alt text |
| `suggested` | `{ tags, description?, at }`: what an AI model suggested and nobody has dealt with yet, or `null`. **Admin answers only** |

A person's work is never overwritten: the AI writes only to `suggested`. Suggested tags are not in `labels`
until accepted, so tag filters and share rules ignore them. A suggested description is never handed to a page
as alt text until a person accepts it.

```typescript
// Accept some, dismiss the rest. Accepted tags join labels; an accepted description becomes description.
const a = await Api.asset.decideSuggestions(collectionId, assetId, {
  accept: { tags: ['trainers', 'beach'], description: true },
  dismiss: { tags: ['sand'] },
})
await Api.asset.decideSuggestions(collectionId, assetId, { accept: { tags: 'all' } })

// A person's own words instead of the suggested description
await Api.asset.updateAdmin({ collectionId, assetId, description: 'Red trainers on a beach' })

// Look at this picture now (costs a little of the business's AI allowance)
const looked = await Api.asset.suggest(collectionId, assetId)
looked.suggested   // { tags: [...], description: '...', at: '2026-12-29T…' }
```

Suggestions are made by themselves a few seconds after an upload, for the business's own public library
pictures. A private file, a file on a proof or a customer's upload is never looked at.

`asset.suggest` fails with `SUGGESTIONS_OFF` or `NOT_A_LIBRARY_PICTURE` (409), 402 when the AI allowance is used
up, and `NO_ANSWER` (502). Read the code from `error.errorCode`.

### The library's settings, and the pictures already there

```typescript
const { settings, counts, run, estimate } = await Api.asset.library.getSettings(collectionId)
// settings: { suggestions: boolean, language: string | null }
// counts:   { pictures, waiting, toReview }     waiting = never looked at; toReview = suggestions not dealt with
// run:      null | { state: 'running' | 'done' | 'stopped', asked, done, failed, startedAt, endedAt?, reason?, maxUsd }
// estimate: { usdPerPicture, maxPerRun }

await Api.asset.library.updateSettings(collectionId, { suggestions: false })   // the switch
await Api.asset.library.updateSettings(collectionId, { language: 'de' })       // null = follow the tags in use

await Api.asset.library.suggest(collectionId, { limit: 500 })   // look at the pictures never looked at
await Api.asset.library.stop(collectionId)                      // stop the run
```

Each answers the same shape as `getSettings`. A run works in the background: read `run` again to show how far
it is (pictures looked at so far = `done + failed`). It ends with `reason` `finished`, `nothing_left`, `stopped`,
`switched_off`, or `allowance` when the business's AI allowance ran out. `library.suggest` fails with
`SUGGESTIONS_OFF`, `ALREADY_RUNNING` or `NOTHING_WAITING` (409).

---

## Pictures at a width: `sizedUrl` and `srcSet`

Any public library picture can be loaded at 320, 640, 1280 or 1920 pixels wide, as WebP, so a phone does not
download the full-size file. Two helpers write the addresses. They make no request and run the same on a
server and in a browser.

```tsx
import { asset } from '@proveanything/smartlinks'

<img
  src={url}
  srcSet={asset.srcSet(url)}
  sizes="(max-width: 640px) 100vw, 50vw"
  onError={(e) => { e.currentTarget.removeAttribute('srcset'); e.currentTarget.removeAttribute('sizes') }}
/>

const small = asset.sizedUrl(url, 640) ?? url   // one width, for a CSS background or an email
```

| | |
|---|---|
| `asset.sizedUrl(address, width, { apiBase? })` | The picture at one width. Any other number is rounded up to the next width; a picture is never enlarged |
| `asset.srcSet(address, { apiBase? })` | All four widths, as a `srcset` value |
| `asset.SIZED_WIDTHS` | `[320, 640, 1280, 1920]` |

- **`address`** is the picture's `url` or its `assetUrl`. Only a library picture has sizes: an `https` address
  with `/sites/{collectionId}/` in its path (the business is read from the address). For any other address (an
  outside picture, a data or blob address), and for a `.gif` or `.svg`, both answer `undefined`, so the image
  is drawn exactly as before.
- **Take `srcset` off when the picture fails.** A browser does not go back to `src` when a `srcset` address
  fails, and the sized address answers 404 for a picture that is not public now (private, withdrawn, waiting
  for approval, rights ended, deleted). The `onError` above covers it.
- **Give `sizes` a true value** for the place the picture is drawn (full width, half width, a grid cell), or
  the browser picks badly.
- **`apiBase`** is the API root (ending `/api/v1`). Without it the helpers use the one the SDK was set up with
  (`initializeApi`), or the standard one.

The address they write is
`GET {apiBase}/public/collection/{collectionId}/asset/sized?src={address}&w={width}`: a redirect to a copy on
the CDN, made the first time it is asked for and kept. Anyone may call it.

---

## Public (token-based) uploads

For anonymous or contact-initiated uploads from the portal — no admin auth required.

### 1. Request an upload token

```
POST /api/public/collection/:collectionId/asset/token
```

Policy source (important):

- Public upload policy is resolved from the collection-scoped app config at `sites/{collectionId}/apps/{appId}`.
- Global app config (`apps/{appId}`) is not used for this endpoint.
- SDKs/clients that provision app config should save `uploadPolicy` on the collection app document.

Expected app config shape:

```typescript
{
  uploadPolicy: {
    enabled: boolean
    requireLevel?: 'anonymous' | 'contact' | 'owner'
    allowedMimeTypes?: string[]
    maxFileSizeBytes?: number
    reviewRequired?: boolean
    tokenTtlSeconds?: number
    maxUsesPerToken?: number
  }
}
```

```typescript
const { tokenId, expiresAt, policy } = await Api.asset.requestUploadToken({
  collectionId: 'my-collection',
  appId: 'user-gallery',
  contactId: contact.id,   // required when policy requireLevel = 'contact'
})
```

The `policy` describes what the token allows:

```typescript
interface UploadTokenPolicy {
  requireLevel:     'anonymous' | 'contact' | 'owner'
  allowedMimeTypes: string[]
  maxFileSizeBytes: number
  reviewRequired:   boolean   // when true, asset is created as 'pending_review'
  productId:        string | null
  proofId:          string | null
}
```

Tokens are **single-use**, TTL 900 s.

### 2. Upload with token

```typescript
const asset = await Api.asset.publicUploadWithToken({
  collectionId: 'my-collection',
  tokenId,
  file: selectedFile,
  onProgress: (pct) => setProgress(pct),
})
```

Assets are created with `status: 'pending_review'` when `reviewRequired: true`. An admin must review and set `status` to `'active'` before the asset appears publicly.

---

## Writing image fields on products and collections

`heroImage`, `additionalImages` (products), `logoImage`, and `headerImage` (collections) all use the slim `AssetRef` shape when read.

When writing:

- **Pass the `AssetRef` back unchanged** to keep the current image (server detects the UUID and skips re-processing).
- **Pass a URL string or `{ url }`** to import a new file — the server fetches/registers it and returns the resulting `AssetRef`.

```typescript
// Keep existing image
await Api.products.update(collectionId, productId, {
  name: 'New name',
  heroImage: product.heroImage,  // AssetRef — not re-processed
})

// Import a new image
await Api.products.update(collectionId, productId, {
  heroImage: 'https://example.com/new-image.jpg',
})
```
