# Notes, group D (tasks 16 to 20, and 24)

Nothing was compiled or run. Every signature below is as the docs print it.

Read for all tasks: `llms.txt`, `agent-trial/tasks.md`, `docs/conventions.md`, `docs/reference/index.md`,
`docs/guides.md`, `docs/errors.md`. `README.md` was not needed.

## task16 `quote`

- **Pages:** `docs/reference/functions.md`, `docs/server-functions.md`, `docs/errors.md` ("An app's own server function").
- **Call:** `functions.call<{ price: number }>('quote', { collectionId, appId: 'repairs', body: { size } })`,
  caught with `error instanceof SmartlinksApiError && error.isNotFound()`.
- **Guessed: public or admin.** The task does not say who calls. `functions.call` and `functions.admin.call`
  have the same signature and a function "only runs on its own surface" (server-functions.md, "Invoking an
  http function": "calling an `admin` function on the public endpoint is a `403`"). I took the plain call
  because the task says "Everything else is a public visitor". If `quote` is declared `visibility: admin`
  (the manifest default, per the `visibility` table) this answer gets a 403, not a price.
- **Guessed: passing `appId`.** server-functions.md says "The SDK fills the appId in for you. Initialize with
  your app's id once", and that without one the call falls back to a "deprecated flat path". "Assume the SDK
  is already initialised" does not say whether with an appId, so I pass `appId: 'repairs'` explicitly.
- **Good:** errors.md answers the "not found" part exactly: "check `error.isNotFound()`, not
  `error.errorCode === 'NOT_FOUND'`", because of `FUNCTION_NOT_FOUND` and `APP_NOT_INSTALLED`. Note this means
  `null` is returned for "the function doesn't exist" and "the app isn't installed" as well as for the
  function's own 404; the task wording ("If the API answers not found") allows that.
- **Contradiction between pages (route):** reference/functions.md gives the route as
  `POST /fn/public/collection/:c/app/:appId/functions/:name`; server-functions.md gives
  `POST /public/collection/:collectionId/app/:appId/functions/:name` (and once
  `POST /collection/:collectionId/app/:appId/functions/:name`). Does not change the SDK call.
- **Stale line:** server-functions.md opens with "> **SmartLinks SDK 2.x** (current `latest`)" and then says
  "Install `@proveanything/smartlinks@^3`". Its examples use `SL.functions.call`, the reference uses
  `functions.call`; I assumed the named import `functions` exists as conventions.md and errors.md show for
  `products`.
- **Type looseness:** the reference types `body` as `Record<string, any>` and the default `T` as
  `FunctionCallResult`, which is not defined on the functions reference page. I gave `T` explicitly so it did
  not matter.

## task17 `watchCards`

- **Pages:** `docs/reference/realtime.md`, `docs/realtime.md`.
- **Call:** `realtime.onChange({ collectionId, where: { type: 'record', appId: 'repairs', recordType: 'cards' } }, () => reload())`,
  returning what it returns.
- **Ambiguous: `onChange` or `onStaffChange`.** `onStaffChange` also sends "a change to one of the app's own
  records (`type: 'record'`, with `recordType`)" (realtime.md). For `onChange`, realtime.md says admins hear
  every change and "everyone else hears changes to public things (public app records, products)". The task
  doesn't say who is watching or whether `cards` records are public. I took `onChange` as the general one;
  a non-admin staff member watching non-public `cards` records would hear nothing and would need
  `onStaffChange({ collectionId, appId: 'repairs', where: { type: 'record', recordType: 'cards' } }, …)`.
- **Guessed:** `where.appId` together with `recordType`. The reference comments say "With `type: 'record'`:
  only this app's records" and "only records of this record type"; the guide example uses all three, so I did.
- **Small inconsistency:** conventions.md and the guide name the listener callback `(change) => …`; the
  reference names the status values two ways in one comment ("'created' | 'updated' | 'deleted' (records) or
  'create' | 'update' | 'delete' (products, proofs…)"). Not needed here since I reload on any change,
  including deletes.
- **Truncated doc comment:** reference/realtime.md `RealtimeChangeEvent.type` comment is cut off mid-word
  ("'workOrder' | 'conta").

## task18 `trackView`

- **Pages:** `docs/reference/analytics.md`, `docs/reference/shared-types.md` (`CollectionAnalyticsEvent`,
  `AnalyticsStandardEventFields`), `docs/analytics.md` (searched for `trackPageView` / `page_view` only).
- **Call:** `analytics.browser.trackPageView({ collectionId, productId, appId: 'repairs' })`.
- **Why that one:** the reference says of `trackCollection` "Use this, not `analytics.collection.track`, from a
  page", and `trackPageView` is "`trackCollection` with `eventType` already `'page_view'`. Pass `collectionId`
  and whatever the page is about (`productId`, `appId`)".
- **Mismatch with the task's signature:** the task asks for `Promise<void>`, but the call is synchronous and
  returns `AnalyticsTrackResult` ("Nothing to await: the event is queued"). I made the function `async` and
  ignore the result. `{ queued: false, transport: 'unavailable' }` is not reported as a failure; the task
  didn't ask for it.
- **Guessed:** adding `appId: 'repairs'`. The reference's "(`productId`, `appId`)" suggested it; the task only
  mentions the product.
- **Guessed:** that the code runs in a browser. On a server `analytics.collection.track({ eventType: 'page_view', collectionId, productId })`
  would be the call. The exact `eventType` string `'page_view'` is only in the guide's examples and the
  `trackPageView` description; `AnalyticsEventType` is just `string`.

## task19 `attachPhoto`, `productPhotos`

- **Pages:** `docs/reference/assets.md`, `docs/assets.md`, `docs/reference/shared-types.md` (`Asset`,
  `AdminAsset`, `ListOptions`, `ListResult`), `docs/lists.md`.
- **Calls:** `assets.admin.upload({ file, scope: { type: 'product', collectionId, productId } })`;
  `all((cursor) => assets.listForProduct({ collectionId, productId, limit: 200, cursor }))`.
- **Which URL:** the guide is clear: "`assetUrl`, falling back to `url`" for "A page that has just read the
  asset from the API", and "The answer to an upload already carries `assetUrl`". I return
  `asset.assetUrl ?? asset.url`.
- **Had to decide: both can be null.** `Asset.assetUrl` and `Asset.url` are `string | null`, and the task's
  return type is `string`. The guide lists when `assetUrl` is null (asset management holding the address,
  "could not be written at upload time"); `url` being null too should only happen for private assets, which I
  don't upload. I throw a plain `Error` in that case rather than return `''`. In `productPhotos` I leave out an
  asset with no address.
- **Ambiguous: every page or the first.** The task says "The URLs of the product's assets"; lists.md says
  "`items` is one page, not everything", so I walk every page with `all`.
- **Guessed: `all`'s signature.** `all` and `each` are shown only by example in lists.md and assets.md; I found
  no reference page for them (not in `reference/index.md`), so the type of the `cursor` the callback is given
  (I assume `string | undefined`) is a guess. If it is `string | null`, `cursor` would not fit
  `ListOptions.cursor?: string` and the line would not compile.
- **Contradiction (page size):** reference/assets.md says of `listForProduct` "50 at a time unless you give a
  `limit` (at most 1000)"; conventions.md says "`limit` (50 unless you say, at most 200)". I used 200, which
  is safe under both.
- **Contradiction (where three calls sit):** assets.md says "`assets.admin.replaceFile`, `assets.admin.bulkDelete`
  and `assets.admin.ensureAssetUrl` have no public twin, so they sit on `assets` itself", but names them (and
  the reference lists them) under `assets.admin`. Looks like a sentence left over from before the move.
- **Stale name:** assets.md, "When an upload fails": "`upload`, `replaceFile` and `publicUploadWithToken`
  throw"; the function is `uploadWithToken` everywhere else.
- **Convention break worth knowing:** assets calls take one `options` object with a nested `scope`, and
  `assets.admin.update` / `remove` take `assetId` inside the object, not first. conventions.md says "One
  object, flat" and "The thing's own id comes first". I could not have guessed `scope: { type: 'product', … }`
  from the conventions; the reference was needed. Also three ways to list a product's assets
  (`assets.listForProduct`, `assets.list` with a scope, `products.listAssets`); assets.md says which to use,
  which helped.
- **Error type:** uploads throw `assets.AssetUploadError`, not `SmartlinksApiError` (assets.md), which
  errors.md does not mention. I let it through.
- `Asset.metadata` is `Record<string, any>` in the reference; not touched.

## task20 `toFrench`

- **Pages:** `docs/reference/translations.md`, `docs/translations.md`.
- **Call:** `translations.resolve({ collectionId, targetLanguage: 'fr', texts })`, then each item's
  `translatedText` placed by its `index`.
- **Ambiguous: `resolve` or `lookup`.** Both are public and take the same request. The reference says "From a
  page prefer `translations.resolve`"; the guide says "For browser apps, `resolve(...)` is the recommended
  default" and "For back-office or tooling flows: Use `translations.lookup(...)`". The task doesn't say where
  it runs; I assumed a page. The guide says `resolve` falls back to an in-memory cache when IndexedDB is
  unavailable, so it should also work on a server.
- **Had to decide: a text with no translation.** `TranslationLookupItem.translatedText` is optional
  (`status` can be `'miss'`), and the task returns `string[]`. I return the original text in that position.
  The docs don't say what to show for a miss. With the default `mode: 'cache-fill'` ("a text with no saved
  translation is translated now") a miss should be rare.
- **"Using the business's translations":** I left `mode` at its default, so missing ones are machine
  translated now. If the task meant saved translations only, it would be `mode: 'cache-only'`; the wording of
  the `resolve` description ("using the business's saved translations") made me hesitate.
- **Order:** the reference says "One item per text, in the order given; each carries its `index`". I used
  `index` rather than position, in case an item is missing.
- **Guessed:** I did not pass `sourceLanguage`, `contentType` or `context`; all optional. Every guide example
  passes `sourceLanguage: 'en'`, but the task doesn't give the source language.
- **Empty input:** I return `[]` without calling; the docs don't say what an empty `texts` answers.
- **Type oddity:** `ResolvedTranslationResponse` is not a `ListResult` (no `nextCursor`), while
  `TranslationLookupResponse` is. Not a problem, but it is a `{ items }` answer that isn't the list shape.

## task24 `podcastReady`

- **Pages:** `docs/reference/ai.md` (only the `ai.podcasts.admin` section and the `PodcastStatus`,
  `GeneratePodcastRequest`, `GeneratePodcastResponse`, `PodcastScript` types; found by searching `docs/` for
  "podcast"), `docs/ai.md` ("Podcast Generation").
- **Call:** `ai.podcasts.admin.getStatus(podcastId, { collectionId })`, then `status.status === 'completed'`.
- **Had to decide: what "finished successfully" is.** `PodcastStatus.status` is
  `'generating_script' | 'generating_audio' | 'mixing' | 'completed' | 'failed'`. The guide's own check is
  `status.status === 'completed' && status.result`. I check `status` only: `result` is optional on the type and
  nothing says a completed podcast always carries it, and the task asks about the state, not the result.
- **Verb:** `getStatus` breaks conventions.md's verb table a little (`get` "reads one thing by its id";
  jobs has `jobs.admin.status`). I would have guessed `ai.podcasts.admin.get` or `.status` from the
  conventions; the search found the real name at once.
- **Stale index:** `docs/API_SUMMARY.md` (hit by the search, not otherwise read) still lists
  `podcast.generate` / `podcast.getStatus` under a `### podcast` heading without `.admin` or the plural,
  against reference/ai.md and upgrading-to-3.md. I followed the reference.
- **A missing podcast id** presumably throws a 404; I let it through, as the task doesn't mention it.
