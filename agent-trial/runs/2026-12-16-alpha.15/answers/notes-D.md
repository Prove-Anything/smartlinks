# Notes: Group D (task16 to task20)

Nothing was run or compiled. Everything below comes from `llms.txt`, `README.md` and `docs\` only.

## Reading done for the whole group, in order

1. `llms.txt`
2. `docs/conventions.md` (whole)
3. `docs/reference/index.md` (whole)
4. `docs/reference/functions.md`, `realtime.md`, `analytics.md`, `assets.md`, `translations.md` (whole, opened together)
5. `docs/server-functions.md` (whole, about 1,250 lines; roughly 60 of them were about calling a function from the browser)
6. `docs/realtime.md` (whole)
7. `docs/reference/shared-types.md` (only the sections for `AdminAsset`, `Asset`, `AssetLink`, `AnalyticsStandardEventFields`, `CollectionAnalyticsEvent`, `ListOptions`, `ListResult`)
8. A text search of `docs/` and `README.md` for `SmartlinksApiError`, `FunctionCallOptions`, `FunctionCallResult`, then the matching parts of `README.md` (Error Handling), `docs/API_SUMMARY.md` (lines 314-373 and 14118-14143), `docs/upgrading-to-3.md` (Errors section), `docs/overview.md` (Error Handling), `docs/reference/errors.md`, `docs/reference/_setup.md` (one search)
9. `docs/analytics.md`, `docs/translations.md`, `docs/assets.md` (whole)

Conventions + the reference index + the five namespace pages were enough to pick every call. The guides were needed to settle details the reference pages leave out (see each task). The one thing that took real hunting was the error class for task16.

---

## task16 `quote`

**Pages:** conventions.md, reference/functions.md, server-functions.md, then the error search (README.md, API_SUMMARY.md, upgrading-to-3.md, overview.md, reference/errors.md).

**Call:** `functions.call<{ price: number }>('quote', { collectionId, appId: 'repairs', body: { size } })`, wrapped in `try/catch`; `error instanceof SmartlinksApiError && error.isNotFound()` gives `null`, anything else is rethrown.

**Guessed / ambiguous / missing:**

- **`SmartlinksApiError` has no reference page.** conventions.md says "The SDK throws it as `SmartlinksApiError`" and stops. overview.md says "Errors are described on reference/errors.md", but that page is the `errors.report` namespace (reporting an error to the log) and says nothing about the class. I found its members only by text search: README.md "Error Handling" and API_SUMMARY.md list `statusCode`, `code`, `errorCode`, `details`, `url`, `isNotFound()` and so on. API_SUMMARY.md is not linked from `llms.txt`, conventions or the reference index, so someone following the stated reading order would not reach it. That the class is importable from the package root I took from the import lines in README.md and auth-kit.md.
- **Two pages disagree on where the string code is.** README.md and upgrading-to-3.md say `error.errorCode` (`'NOT_FOUND'`). API_SUMMARY.md lists no `errorCode` property and says the string code is in `error.details?.errorCode` or `error.details?.error`. I avoided both by using `isNotFound()`, which every page agrees on.
- **Which "not found"?** conventions.md says a missing thing is `404 NOT_FOUND`. server-functions.md gives different codes for this very call: `404 FUNCTION_NOT_FOUND`, `404 APP_NOT_INSTALLED`, and a function may return its own `Response` with a 404. upgrading-to-3.md adds that answers from an app's own functions "keep their own error shapes". So matching `errorCode === 'NOT_FOUND'` would likely miss the real cases; I matched the status (`isNotFound()` = 404) and treat every 404 as "not found". If the task meant only one particular code, this is broader than intended.
- **Public or admin?** The task doesn't say "admin", so I used the public `functions.call`, not `functions.admin.call`. If `quote` is declared `visibility: admin` the public call answers 403 (server-functions.md) and that error goes through.
- **`appId`.** server-functions.md says the SDK fills it in from `initializeApi({ appId })`, and falls back to a deprecated path if there is none. The trial says "already initialised" without saying with which appId, so I passed `appId: 'repairs'` myself. `FunctionCallOptions` (which holds `appId`, `channel`, `stepIn`) is named in the signature on reference/functions.md but its fields are not listed on that page or on shared-types.md; I found them only in API_SUMMARY.md and in a server-functions.md example.
- `FunctionCallResult` is also not defined in the reference pages (API_SUMMARY.md says it is `any`). I gave the type argument so it doesn't matter.
- server-functions.md opens with "SmartLinks SDK 2.x (current `latest`)" and then says install `@^3`, and its examples use an `SL.` prefix; I assumed the named import `functions` is the same thing.

**Sure after:** the call itself, quickly (reference page + one guide section). The error handling took the longest of anything in the group.

---

## task17 `watchCards`

**Pages:** conventions.md (the listener rule), reference/realtime.md, realtime.md.

**Call:** `realtime.onChange({ collectionId, where: { type: 'record', appId: 'repairs', recordType: 'cards' } }, () => reload())`, returning what it returns (the stop function).

**Guessed / ambiguous / missing:**

- `type: 'record'` is only in the guide (realtime.md "Types: product, proof, asset, record, …"). On the reference page `RealtimeChangeFilter.type` is plain `string` with no list of values, so the reference alone would not have told me the value.
- `onChange` or `onStaffChange`? realtime.md says `onChange` reaches admins for everything and everyone else for "public app records"; `onStaffChange` reaches the app's user groups and admins, and also carries the app's own records. The task says neither who is watching nor whether `cards` records are public. I chose `onChange` because the task says "whenever an app record … changes" and the guide's first example is exactly this. If `cards` records are not public and the watcher is staff rather than an admin, `onStaffChange` would be the right one.
- I added `appId: 'repairs'` to the filter. The task says "an app record of type `cards`", and the trial header says the app is `repairs`. Without it another app's `cards` records would also trigger a reload.
- The guide notes a bulk change arrives as `{ type: 'product' }` with no id; it does not say whether records are batched the same way or whether such a batch event keeps `recordType`. I assumed the filter still matches.

**Sure after:** two pages. This was the clearest task.

---

## task18 `trackView`

**Pages:** reference/analytics.md, shared-types.md (`CollectionAnalyticsEvent`, `AnalyticsStandardEventFields`), analytics.md.

**Call:** `analytics.browser.trackPageView({ eventType: 'page_view', collectionId, productId })`. It is synchronous and fire-and-forget; the function is `async` only to match the required `Promise<void>`, and there is nothing to await.

**Guessed / ambiguous / missing:**

- **Two ways to do the same thing, and no page says which to prefer.** `analytics.collection.track({ eventType: 'page_view', collectionId, productId })` is the guide's "Track a page view" quick start; `analytics.browser.trackPageView(…)` is in "Browser Helpers", described as for "replacing older portal-style tracking code". I chose the browser helper because the trial says browser environment and the guide says it fills in `sessionId`, `visitorId`, `deviceType`, `path` and referrer, which the plain call would leave empty. Either should type-check.
- **The `analytics.browser.*` functions have no descriptions on the reference page**, only signatures. Nothing says which `eventType` `trackPageView` sends (I assume `'page_view'`) or whether it requires `collectionId` at run time (its parameter is `Partial<CollectionAnalyticsEvent>`, so the type doesn't). I pass `eventType: 'page_view'` explicitly so the result doesn't depend on that undocumented default; if the helper overwrites it, it's the same value.
- `AnalyticsEventType` is just `string`. `'page_view'` is the spelling used in every guide example; there is no list of the standard event names in the reference.
- I did not set `appId`. The guide's examples set it to the app showing the page (`'homepage'`); the task doesn't ask for it. Adding `appId: 'repairs'` would be reasonable.
- "The business's analytics" I read as the collection's web-events (`analytics.collection` / `trackPageView`), not `interactions` and not `analytics.tag`. The guide's "use analytics when… / use interactions when…" section made that clear.
- The return value (`{ queued, transport }`) is ignored, as the signature asks for `void`. A `transport: 'unavailable'` result is silently dropped.

**Sure after:** one reference page and the guide's first 200 lines; the remaining doubt is which of the two calls is the intended one.

---

## task19 `attachPhoto`, `productPhotos`

**Pages:** reference/assets.md, shared-types.md (`Asset`, `AdminAsset`, `AssetLink`, `ListOptions`, `ListResult`), assets.md, and the "Files — ctx.sl.assets" part of server-functions.md (read in passing).

**Calls:**

- `attachPhoto`: `assets.admin.upload({ file, scope: { type: 'product', collectionId, productId } })`, then `asset.assetUrl ?? asset.url`; throws if both are null.
- `productPhotos`: `assets.listForProduct({ collectionId, productId, limit: 200 })`, then again with `cursor` until `nextCursor` is null; each asset mapped to `assetUrl ?? url`, nulls dropped.

**Guessed / ambiguous / missing:**

- **"Its URL" is one of three fields.** `Asset` has `url` (the current file, changes on replace, null when private), `assetUrl` (the asset's lasting address, null for older assets and outside links, and, going by the `assets.management.decide` line on the reference page ("approves the file… giving it its asset address"), possibly null until approved; I did not open asset-management.md) and `link.url` (private assets). Both `url` and `assetUrl` are `string | null`, while the task wants `string`. I followed the one snippet in assets.md that picks between them (`hero.assetUrl ?? hero.url`). For a just-uploaded public photo I can't tell from the docs whether `assetUrl` is filled in straight away. If the checker expects `asset.url` specifically, mine returns a different (but valid) address.
- **`assets.upload` versus `assets.admin.upload`.** The reference has both with the same options; the plain one says only "Upload an asset file", the admin one "Upload a file as the business (the admin route)". Conventions say the plain function is the public one, yet the guide says "All admin endpoints require authentication… Upload asset: use the existing `Api.asset.upload()`", which reads as if the plain one is the admin upload. The task says admin, so I used `assets.admin.upload`, but which route the plain `upload` uses and who may call it is not stated anywhere I read.
- **The assets guide is still written in SDK 2 style**, which contradicts conventions.md and the reference: `Api.asset.admin.list(…)` (singular `asset`, `Api.` prefix), `Api.asset.admin.get(collectionId, assetId)` and `Api.asset.admin.restore('my-collection', 'abc123')` (two positional ids; the reference says `get(assetId, { collectionId })`), `Api.asset.ensureAssetUrl('my-collection', 'abc123')`. I trusted the reference page.
- **Several asset calls break the "id first, then one object" rule** and the reference is the only place that shows it: `assets.get(options)`, `assets.remove(options)`, `assets.admin.update(options)`, `assets.admin.remove(options)` take a single options object with `assetId` inside, and `upload`/`list`/`get` take a nested `scope: { type, collectionId, … }` rather than flat ids. Not used here except `upload`, but guessing from conventions would have been wrong.
- **Three ways to list a product's assets:** `assets.listForProduct({ collectionId, productId })`, `assets.list({ scope: { type: 'product', … } })` and `products.listAssets` (seen in the index, page not opened). I took `listForProduct` because its description says "(public)".
- The guide's `Asset` block lists `site`, `uploadedBy`, `uploaderContactId` etc. on `Asset`; the reference puts the uploader fields on `AdminAsset` only and has no `site`. Not needed here, but they disagree.
- Whether a public list hides private assets and ones awaiting review I took from scattered sentences (assets.md, reference `approve`/`reject`); I drop any item with no address rather than rely on it.
- I did not pass `appId` on upload (optional; the task says "an asset of the product", not "of the app").
- To stay clear of a possible `exactOptionalPropertyTypes` setting I never pass `cursor: undefined`, and I typed the page structurally instead of importing the `Asset` type (the docs don't say outright that every reference type is exported from the package root, though conventions imply it).

**Sure after:** the reference page gave the signatures at once; deciding which URL field to return needed the whole assets guide and is still a judgment call.

---

## task20 `toFrench`

**Pages:** reference/translations.md, translations.md.

**Call:** `translations.resolve({ collectionId, targetLanguage: 'fr', texts })`; then each `items[n].translatedText` is placed at `items[n].index`, starting from a copy of the input so any text with no translation stays as it was. An empty input returns `[]` without a request.

**Guessed / ambiguous / missing:**

- **`resolve` and `lookup` have no descriptions on the reference page** (signatures only). The difference (resolve = local cache first, only misses go to the server, order kept; lookup = raw server call) is only in the guide, which recommends `resolve` for browser apps. I followed that.
- **`translatedText` is optional** (`translatedText?: string`) and no page says when it is missing. `TranslationItemStatus` has `'miss'` and `'passthrough'`, and `mode` can be `'cache-fill'` or `'cache-only'`, but the default `mode` is not stated anywhere I read. I assumed the default fills misses with a machine translation, and that a missing `translatedText` means "use the source text". The task wants `string[]`, so some fallback was forced.
- **Order.** The guide says `resolve` "preserves the original input order, including duplicates", and each item has `index`. I place by `index` rather than trusting array position, which works under either reading; the docs don't say outright that `index` is the position in the `texts` I sent (as opposed to the position among the misses sent to the server), so that is an assumption.
- `targetLanguage: 'fr'`: the guide's own examples use `'fr'`; the format of language codes (`fr` vs `fr-FR`) is not specified on the reference page.
- I left out `sourceLanguage` (optional; the task doesn't give one), `contentType` (default not stated; I assume plain text) and `context`. The guide says "always pass `context` for ambiguous strings", but the task gives none.
- "Using the business's translations" I read as this collection-scoped translation store (which honours the business's edits and rules), not the `i18n` namespace (static app strings) and not the AI `translate` tool.
- `ResolvedTranslationResponse` is `{ targetLanguage, sourceLanguage?, mode?, items }`, whereas `TranslationLookupResponse` extends `ListResult` (so has `nextCursor`). A reader could wonder whether a long batch is paged; I assumed one item per text in one answer, as the reference says for lookup ("One item per text sent").

**Sure after:** two pages. Clear apart from the optional `translatedText`.

---

## Summary of the gaps that mattered most

1. `SmartlinksApiError` is not in the generated reference; the page overview.md points to (reference/errors.md) is about something else; README.md/upgrading-to-3.md and API_SUMMARY.md disagree about `errorCode`; and for server functions the real 404 codes are `FUNCTION_NOT_FOUND` / `APP_NOT_INSTALLED`, not the `NOT_FOUND` conventions.md promises.
2. Types named in signatures but defined nowhere in the reference pages (`FunctionCallOptions`, `FunctionCallResult`), and whole groups of functions with signatures but no description (`analytics.browser.*`, `translations.resolve` / `lookup`), so the choice between near-duplicates (`collection.track` vs `browser.trackPageView`; `resolve` vs `lookup`; `assets.upload` vs `assets.admin.upload`; `listForProduct` vs `list` vs `products.listAssets`) rests on the guides.
3. docs/assets.md is still in SDK 2 call style and contradicts the reference; and "the asset's URL" can mean `url` or `assetUrl`, both nullable.
