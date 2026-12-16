---
title: Upgrading to SDK 3
description: What changed between SDK 2 and SDK 3, and how to move each call. The same changes are in upgrade/3.json as data.
category: Platform
---

# Upgrading to SDK 3

SDK 3 is SDK 2 with three things made the same everywhere:

1. **Every list returns one shape and pages one way.** `{ items, nextCursor, count? }`, with `limit` and
   `cursor`. SDK 2 had nine list shapes and six ways to page.
2. **Every error has one shape**, with one style of code.
3. **What was marked deprecated in SDK 2 is gone.**

Nothing is renamed for its own sake. A call that isn't a list and wasn't deprecated is the same call.

SDK 3 asks the API for version `2027-01` ([API versions](api-versions.md)). **SDK 2 keeps working**: it
asks for `2026-11`, and the API keeps answering it as it always has. Move when you're ready, one app at a
time.

The changes below are also in `upgrade/3.json` in this package, as data: one entry for each renamed or
removed name, each list whose shape changed and each option that went. Scripts and AI agents should read
that file; this page explains it.

## How to move an app

Set the dependency to `^3` and install. Update `@proveanything/smartlinks-utils-ui` and
`@proveanything/smartlinks-auth-ui` to their SDK 3 versions if the app uses them. Then run
`npx smartlinks-upgrade`: it shows the move as five passes, with every place left in each.

**Do the passes in order, one at a time. A pass is finished when its check passes, not when it looks
finished.** Different kinds of change fail in different ways, and the ones nothing complains about are
the ones that get missed when everything is done in one go.

| | Pass | What it is | Finished when |
|---|---|---|---|
| 1 | `automatic` | The renames and dropped arguments the script makes itself | `npx smartlinks-upgrade --write` has run |
| 2 | `replace` | Calls that no longer exist, and options that went. Each needs a decision | `npx smartlinks-upgrade --check replace` finds nothing |
| 3 | `lists` | Every list returns `{ items, nextCursor, count? }` and takes the standard words | the app type-checks, and `--check lists` finds nothing |
| 4 | `pages` | A list that used to return everything now returns one page: all of them, or a page? | `--check pages` finds nothing |
| 5 | `errors` | Error codes compared as text, the SDK read from `window` | `--check errors` finds nothing |

Then build, run `npx smartlinks-doctor`, run the app's own tests, and try each screen that lists
something.

`--check` exits 0 when nothing is left and 2 when something is, so a script or an agent can use it as a
gate. `--check pages` (or any pass) prints only that pass's places.

**In pass 3, `any` hides a call from the type-check.** `(SL as any).batch.list(…)` or
`const res: any = await x.list()` compiles whatever it does with the answer, so the type-check passes
without having looked at it. On the first real app moved, 11 of its 17 list calls were like this. The
script marks each one **typed `any`** and the pass is not finished while any is left: take the `any`
away so the type-check can do the work, or go through the call and note it (`// sl-upgrade: ok <why>`).

**Pass 4 is the one to take slowly.** Nothing else catches it: code that reads `.items` from a list that
used to return everything compiles, runs, and is wrong once there are more than 50. The script counts a
call as decided when it says how many it wants (`limit`), follows the pages (`cursor`, or it sits inside
`all()` / `each()`), or carries a note from a person:

```typescript
// sl-upgrade: ok the picker shows the first few on purpose
const { items } = await lots.list(collectionId)
```

The same note settles a place in pass 5 that is right as it is. It never excuses a call that no longer
exists.

Apps built in Forge move with the **Move to SDK 3** upgrade step, which goes through these passes.

### An app that embeds other apps

A few apps load other apps' widgets themselves, with a loader of their own, instead of the host's
`EmbeddedWidget` prop. **Such an app should not move to SDK 3 until it uses the host's `EmbeddedWidget`.**
Its loader hands its own SDK to whatever it embeds, and puts it on `window.SL`. On SDK 3 that gives SDK 3
to every embedded app built for SDK 2, and replaces the page's SDK 2 for every other older app on the
page. The host's `EmbeddedWidget` chooses the SDK each embedded app was built for.

The script flags this in pass 5 (a loader that names the SDK's global, or that puts things on `window`),
and `smartlinks-doctor` warns about a hand-rolled loader on any SDK. The rule behind it: `window.SL` is the
host's, and is SDK 2. An app on SDK 3 never writes to it.

### What `smartlinks-upgrade` does

It reads `upgrade/3.json` and your source, and finds SDK calls by what a name is bound to, not by how
it's spelled: `product.get(…)` only counts where `product` is the SDK's (an import, `SL.product`, or a
name taken from one of those). A variable of your own called `product` is never touched.

| It changes (with `--write`) | It lists for you, by pass |
|---|---|
| Calls that only changed name: `product.get` → `products.get`, `jobs.listJobs` → `jobs.list`, with the import | Every removed call, with what replaces it, and options that went |
| Renamed types, with their imports | Every call to a list whose result changed, and any option it passes that is gone |
| The admin flag: `products.get(id, pid, true)` → `products.admin.get(id, pid)`, and a `false` dropped | Every call to a list that used to return everything, until it is decided |
| The argument that went from `collection.list`, `authKit.list` and the one-route calls | An admin flag passed as a variable, to choose by hand |
| `sharedDependencies` in the manifest, to `v8` | Error codes compared with a dotted or camel-case string |
| | Old `attestation` writes, to leave alone |
| | Every delete whose answer is read where it is made |

Where the new name is already a variable in a file (`const products = await product.list(…)` is
common), it imports the SDK's under another name: `products as productsApi`. Running it twice changes
nothing the second time. It never installs, builds, commits or releases.

`--write` records the SDK version it brought the code to in `.smartlinks-upgrade.json`, at the top of
the app. **Commit that file with the app.** A later SDK 3 release can change a name again, and each
change in the table says which release it arrived in: the script makes only the changes newer than the
recorded version. That matters for the one name that changed hands. `products.query` was the product
search and is the standard query now, so the script can only tell an upgraded call from one still to
move by knowing what it has already done. For an app moved before this file existed, say where its
code is once: `npx smartlinks-upgrade --from 3.0.0-alpha.12 --write`.

### `query` means one thing

In SDK 3 a function called `query` is the [standard query](standard-query.md), on every resource that
has one, and nothing else has the name:

| SDK 2 | SDK 3 | What it is |
|---|---|---|
| `products.standardQuery` | `products.query` | the standard query on products (the business only) |
| `products.query` | `products.search` | free text and the product filters; the same arguments and answer |
| `order.query` | `orders.search` | free text and the order filters |
| `interactions.query` | `interactions.listEvents` | a filtered list of events |
| `facets.query`, `facets.publicQuery` | `facets.counts`, `facets.publicCounts` | counts per facet value |
| `comms.query…` | `comms.list…` | filtered lists |
| `claimSet.tagQuery` | `claimSets.getTagSummaryForProduct` | one summary |

The script moves every one of these. Two things stand behind it for `products.query`, the name that
changed hands:

- **The type-check.** The search's own words (`q`, `query`, `includeDeleted`, and `createdAt` /
  `updatedAt` as ranges) are not part of the standard query, so a call that was missed does not compile.
- **The function itself.** Called with any of those words, `products.query` throws `SdkRenamedCallError`
  before anything is sent, and names `products.search`.

What neither catches: a call through `any` that passes only paging, like
`products.query({ collectionId, limit: 20 })`. It still returns products, sorted by name unless
you say otherwise and without `meta`. The script lists calls it cannot type for you to check.

## Lists

Every function that lists returns a `ListResult<T>`:

```typescript
// SDK 2: each list had its own shape
const tagList   = await tags.list(collectionId)                    // { tags, limit, offset }
const { orders } = await order.list(collectionId, { offset: 50 })  // { orders, limit, offset }
const all        = await products.list(collectionId)               // [...]
const page       = await app.records.list(collectionId, appId)     // { data, pagination: { total, hasMore, … } }

// SDK 3: one shape
const { items }              = await tags.list(collectionId)
const { items, nextCursor }  = await order.list(collectionId, { limit: 50 })
const { items, nextCursor }  = await products.list(collectionId)        // the first 50, not all of them
const { items, count }       = await app.records.list(collectionId, appId)
```

What to change at each call:

| SDK 2 | SDK 3 |
|---|---|
| The list itself (`const xs = await x.list()`), or under its own name (`.tags`, `.orders`, `.data`, `.results`, …) | `.items` |
| `total`, `pagination.total`, `page.total` | `count` (the total; absent where the server doesn't know it) |
| `hasMore`, `pagination.hasMore`, `more` | `nextCursor !== null` |
| `offset`, `page`, `startAfter`, `lastId`, `from` used as a place to carry on | `cursor`: pass the last page's `nextCursor` |
| `pageSize`, `perPage` | `limit` |
| `limit` and `offset` echoed back in the answer | gone: you already know what you asked for |
| Other fields beside the list (`meta`, `mode`, `scanned`, …) | still there, beside `items` |

Paging by offset is gone, so "jump to page 7" is gone with it. Page forward with the cursor; for a
numbered pager, use the [standard query](standard-query.md), which counts and sorts.

To fetch everything, don't loop by hand:

```typescript
import { all, each, tags } from '@proveanything/smartlinks'

const everyTag = await all((cursor) => tags.list(collectionId, { cursor }))
for await (const t of each((cursor) => tags.list(collectionId, { cursor }))) { /* … */ }
```

### A list is one page now, even where it used to be everything

This is the change most likely to break an app quietly. In SDK 2 many lists returned everything in one
answer: products, variants, batches, the proofs of a product, forms, templates, lots, claim sets, the
members of a group, an app's config items. In SDK 3 every list returns **50 items unless you pass
`limit`**, and `nextCursor` says whether there are more.

```typescript
// SDK 2: every variant of the product
const variants = await variant.list(collectionId, productId)

// SDK 3, when you need them all (to filter, count, look one up, fill a picker)
const variants = await all((cursor) => variant.list(collectionId, productId, { limit: 200, cursor }))

// SDK 3, when you show a page
const { items, nextCursor } = await variant.list(collectionId, productId, { limit: 20 })
```

The upgrade report marks every such call **"used to return everything"**, and the table at the end of
this guide marks them "one page now". Code that only reads `.items` compiles and runs, and is wrong
once there are more than 50.

The exception is a small fixed set: a page's widgets, the facet definitions, config fields, the
connectors that exist, a look-up by ids. Those always come back whole, with `nextCursor: null`, and
their functions take no `limit` or `cursor` (the API refuses them). More in [Lists](lists.md).

### One word for search, sort, dates and related things

Where a list can do one of these, it now says it the same way as every other list. The older spelling
is gone from the types, and the API refuses it by name (`This list has no "search" parameter. Use "q".`).

| To | SDK 2 (varied by list) | SDK 3 |
|---|---|---|
| Search | `search`, `query`, `query.search` | `q` |
| Sort | `sort: 'createdAt:desc'`, `sort` + `order`, `sortBy` + `sortOrder`, `order: 'ASC'` | `orderBy: [{ createdAt: 'desc' }]` |
| Filter on a date field | `createdFrom` / `createdTo`, `recordedAfter` / `recordedBefore`, `query.createdAfter` / `Before`, `createdAt: 'gte:…'` | `createdAt: { gte, lte }` (the field's own name) |
| Bring related things along | `includeItems: true`, `expandFacets`, `includes: ['assets']`, `include` | `expand: ['items']` |
| Time window of a log or schedule | `from` / `to` (`since` on the error log) | `from` / `to` |

```typescript
// SDK 2
await app.cases.list(c, appId, { sort: '-createdAt', createdAt: 'gte:2026-11-01' })
await products.query(c, { query: { search: 'oak', updatedAfter: since }, sort: [{ field: 'name', direction: 'asc' }] })
await order.list(c, { includeItems: true })
await knowledge.publicSearch(c, { query: 'descale', k: 3 })

// SDK 3
await app.cases.list(c, appId, { orderBy: [{ createdAt: 'desc' }], createdAt: { gte: '2026-11-01T00:00:00Z' } })
await products.search({ collectionId: c, q: 'oak', updatedAt: { gte: since }, orderBy: [{ name: 'asc' }] })
await order.list(c, { expand: ['items'] })
await knowledge.publicSearch(c, { q: 'descale', limit: 3 })
```

Three things to watch:

- **A bare sort field used to mean descending** on app records, cases, threads and bookings
  (`sort: 'createdAt'` was newest first). `orderBy` always says the direction.
- **A date is a full date and time.** A plain date, a `gte:` prefix or an operator the list doesn't have
  used to be ignored without a word; now it is refused. `gte` and `lte` include the moment you give.
- **A list sorts by the fields it names** and brings along the things it names; anything else is refused,
  with the ones it has. The option types list them.

**A common pattern to fix while you're here:** fetching a whole list and filtering or counting it in the
browser. That worked on small collections and falls over on large ones. Ask the server instead, with the
[standard query](standard-query.md).

## Renamed and removed

Everything marked `@deprecated` in SDK 2 is removed, except the old `attestation` namespace (see
[What hasn't changed](#what-hasnt-changed)).

A namespace of stored things is plural, as [docs/conventions.md](conventions.md) says: `collection` is
`collections`, and likewise `asset`, `batch`, `claimSet`, `contact`, `crate`, `form`, `location`, `order`,
`partner`, `proof`, `template` and `variant` (`product` was already `products`). `wallet` is `walletPasses`, so it can't be read as a payment
wallet. Only the namespace changed:
every call keeps its name and arguments, and `smartlinks-upgrade` renames them, imports included.

Verbs follow the same rulebook: a read of many is `list`, one record by another key is `getBy<Key>`,
turning codes people hold into what they name is `resolve`, and replacing a whole setting is `set`. So
`products.lookupSN` is `products.getBySerial`, `getSN` is `listSerials`, `app.options.get` is `app.options.list`,
`tags.lookupTags` is `tags.resolve`, `nfc.lookupTag` is `nfc.resolveTag`, `proofs.findByProduct` is
`proofs.listForProduct`, `authKit.load` is `authKit.publicGet`, and `save…` / `put` / `patch…` are `set…`,
`upsert…`, `create` or `update…`. One pair swaps meaning: `secrets.set` (a secret with a generated ref) is
`secrets.create`, and `secrets.put` (the named secret your server functions read) is `secrets.setValue`.
Arguments and answers are unchanged, and `smartlinks-upgrade` renames every call.

<!-- upgrade-table:names:start -->
**Renamed** (the same call under a new name):

| SDK 2 | SDK 3 | Note |
|---|---|---|
| `ContactSchema` | `ContactSchemaResponse` |  |
| `MobileAdminBundleManifest` | `AdminMobileBundleManifest` |  |
| `MobileAdminComponentManifest` | `AdminMobileComponentManifest` |  |
| `product.clone` | `products.clone` |  |
| `product.create` | `products.create` |  |
| `product.createClaimWindow` | `products.createClaimWindow` |  |
| `product.get` | `products.get` | The whole `product` namespace (singular) is gone: use `products`. |
| `product.getSN` | `products.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `product.list` | `products.list` | Then treat it as a list: `products.list` returns ListResult<ProductResponse>. |
| `product.listAssets` | `products.listAssets` | Then treat it as a list: `products.listAssets` returns ListResult<AssetResponse>. |
| `product.lookupSN` | `products.getBySerial` | A serial number reads one record: `getBySerial`. |
| `product.publicCreateClaim` | `products.publicCreateClaim` |  |
| `product.publicLookupClaim` | `products.publicGetByClaim` | It reads one thing by a code, like `getBySerial`. |
| `product.refresh` | `products.refresh` |  |
| `product.remove` | `products.remove` |  |
| `product.update` | `products.update` |  |
| `product.updateClaimWindow` | `products.updateClaimWindow` |  |
| `ScannerEventSubscriber` | `AdminMobileEventCallback` |  |
| `async.enqueueAsyncJob` | `jobs.enqueue` | The `async` namespace is gone: starting and following a job live in `jobs` with listing them. |
| `async.getAsyncJobStatus` | `jobs.status` |  |
| `jobs.listJobs` | `jobs.list` | Then treat it as a list: `jobs.list` returns ListResult<Job>. |
| `jobs.getJob` | `jobs.get` |  |
| `collection.getUsers` | `collections.listUsers` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByUser` | `proofs.listByUser` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByProduct` | `proofs.listByProduct` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByBatch` | `proofs.listByBatch` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `appConfiguration.deleteConfig` | `appConfiguration.removeConfig` | Deleting is `remove` in every namespace. |
| `appConfiguration.getData` | `appConfiguration.listData` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `appConfiguration.deleteDataItem` | `appConfiguration.removeDataItem` | Deleting is `remove` in every namespace. |
| `appConfiguration.getWidgets` | `appConfiguration.listWidgets` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `userAppData.deleteConfig` | `userAppData.removeConfig` | Deleting is `remove` in every namespace. |
| `asset.deleteAdmin` | `assets.admin.remove` | Deleting is `remove` in every namespace, and the business's asset calls are in `assets.admin`. |
| `asset.listAdmin` | `assets.admin.list` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.getAdmin` | `assets.admin.get` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.updateAdmin` | `assets.admin.update` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.restoreAdmin` | `assets.admin.restore` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.linkAdmin` | `assets.admin.link` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `authKit.deleteAccount` | `authKit.removeAccount` | Deleting is `remove` in every namespace. |
| `claimSet.getAll` | `claimSets.list` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `claimSet.getAllTags` | `claimSets.listTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `claimSet.getAssignedTags` | `claimSets.listAssignedTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `batch.getPublic` | `batches.publicGet` | A public call starts with `public`, as the other 45 do. |
| `batch.getBatchTags` | `batches.listTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `variant.getPublic` | `variants.publicGet` | A public call starts with `public`, as the other 45 do. |
| `knowledge.deleteSet` | `knowledge.removeSet` | Deleting is `remove` in every namespace. |
| `knowledge.deleteSource` | `knowledge.removeSource` | Deleting is `remove` in every namespace. |
| `template.getAll` | `templates.list` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `template.del` | `templates.remove` | Deleting is `remove` in every namespace. |
| `template.getAllowed` | `templates.listAllowed` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `template.getPublic` | `templates.publicGet` | A public call starts with `public`, as the other 45 do. |
| `template.getAllowedGlobal` | `templates.listAllowedGlobal` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `location.getPublic` | `locations.publicGet` | A public call starts with `public`, as the other 45 do. |
| `order.getItems` | `orders.listItems` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `order.getTimeline` | `orders.listTimeline` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `order.getLocationHistory` | `orders.listLocationHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `app.threads.deleteReply` | `app.threads.removeReply` | Deleting is `remove` in every namespace. |
| `loyalty.getMemberHistory` | `loyalty.listMemberHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `loyalty.publicGetMe` | `loyalty.publicListMine` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `loyalty.publicGetMineHistory` | `loyalty.publicListMineHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `integrations.deleteFlow` | `integrations.removeFlow` | Deleting is `remove` in every namespace. |
| `config.getFields` | `config.listFields` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `config.getProofTypes` | `config.listProofTypes` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `subscriptions.plans` | `memberships.plans` | The `subscriptions` namespace is `memberships` (from SDK 2.2.20 too): it names the feature, as its routes do. The row is still a subscription (`subscriptionId`, `subscription.*` events). |
| `subscriptions.start` | `memberships.start` |  |
| `subscriptions.mine` | `memberships.mine` |  |
| `subscriptions.cancel` | `memberships.cancel` |  |
| `subscriptions.resume` | `memberships.resume` |  |
| `subscriptions.change` | `memberships.change` |  |
| `subscriptions.billingLink` | `memberships.billingLink` |  |
| `subscriptions.describePrice` | `memberships.describePrice` |  |
| `subscriptions.admin.listPlans` | `memberships.admin.listPlans` |  |
| `subscriptions.admin.getPlan` | `memberships.admin.getPlan` |  |
| `subscriptions.admin.createPlan` | `memberships.admin.createPlan` |  |
| `subscriptions.admin.updatePlan` | `memberships.admin.updatePlan` |  |
| `subscriptions.admin.removePlan` | `memberships.admin.removePlan` |  |
| `subscriptions.admin.setPrice` | `memberships.admin.setPrice` |  |
| `subscriptions.admin.updatePrice` | `memberships.admin.updatePrice` |  |
| `subscriptions.admin.removePrice` | `memberships.admin.removePrice` |  |
| `subscriptions.admin.list` | `memberships.admin.list` |  |
| `subscriptions.admin.get` | `memberships.admin.get` |  |
| `subscriptions.admin.grant` | `memberships.admin.grant` |  |
| `subscriptions.admin.cancel` | `memberships.admin.cancel` |  |
| `subscriptions.admin.resume` | `memberships.admin.resume` |  |
| `subscriptions.admin.change` | `memberships.admin.change` |  |
| `subscriptions.admin.end` | `memberships.admin.end` |  |
| `subscriptions.admin.reapply` | `memberships.admin.reapply` |  |
| `Membership` | `PlanSubscription` | The row is a subscription to a plan. `MembershipStatus` (is this person a member, and at what level) keeps its name. |
| `asset.admin.get` | `assets.admin.get` | The `asset` namespace is `assets` in SDK 3: stored things are plural (docs/conventions.md). |
| `asset.admin.list` | `assets.admin.list` |  |
| `asset.admin.remove` | `assets.admin.remove` |  |
| `asset.admin.restore` | `assets.admin.restore` |  |
| `asset.admin.update` | `assets.admin.update` |  |
| `asset.AssetUploadError` | `assets.AssetUploadError` |  |
| `asset.UploadPausedError` | `assets.UploadPausedError` |  |
| `asset.bulkDelete` | `assets.bulkDelete` |  |
| `asset.createResumableUpload` | `assets.createResumableUpload` |  |
| `asset.ensureAssetUrl` | `assets.ensureAssetUrl` |  |
| `asset.get` | `assets.get` |  |
| `asset.getForCollection` | `assets.getForCollection` |  |
| `asset.getForProduct` | `assets.getForProduct` |  |
| `asset.getForProof` | `assets.getForProof` |  |
| `asset.list` | `assets.list` |  |
| `asset.listForCollection` | `assets.listForCollection` |  |
| `asset.listForProduct` | `assets.listForProduct` |  |
| `asset.listForProof` | `assets.listForProof` |  |
| `asset.publicUploadWithToken` | `assets.publicUploadWithToken` |  |
| `asset.remove` | `assets.remove` |  |
| `asset.replaceFile` | `assets.replaceFile` |  |
| `asset.requestUploadToken` | `assets.requestUploadToken` |  |
| `asset.resumeUpload` | `assets.resumeUpload` |  |
| `asset.upload` | `assets.upload` |  |
| `asset.uploadFromUrl` | `assets.uploadFromUrl` |  |
| `batch.create` | `batches.create` | The `batch` namespace is `batches` in SDK 3: stored things are plural (docs/conventions.md). |
| `batch.findInCollection` | `batches.resolve` | Turning a code into what it names is `resolve`. |
| `batch.get` | `batches.get` |  |
| `batch.getSN` | `batches.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `batch.list` | `batches.list` |  |
| `batch.listTags` | `batches.listTags` |  |
| `batch.lookupSN` | `batches.getBySerial` | A serial number reads one record: `getBySerial`. |
| `batch.publicGet` | `batches.publicGet` |  |
| `batch.remove` | `batches.remove` |  |
| `batch.searchInCollection` | `batches.searchInCollection` |  |
| `batch.update` | `batches.update` |  |
| `claimSet.assignClaims` | `claimSets.assignClaims` | The `claimSet` namespace is `claimSets` in SDK 3: stored things are plural (docs/conventions.md). |
| `claimSet.create` | `claimSets.create` |  |
| `claimSet.createTag` | `claimSets.createTag` |  |
| `claimSet.get` | `claimSets.get` |  |
| `claimSet.getReport` | `claimSets.getReport` |  |
| `claimSet.getTagSummary` | `claimSets.getTagSummary` |  |
| `claimSet.importTags` | `claimSets.importTags` |  |
| `claimSet.list` | `claimSets.list` |  |
| `claimSet.listAssignedTags` | `claimSets.listAssignedTags` |  |
| `claimSet.listTags` | `claimSets.listTags` |  |
| `claimSet.ranges.addMember` | `claimSets.ranges.addMember` |  |
| `claimSet.ranges.assign` | `claimSets.ranges.assign` |  |
| `claimSet.ranges.close` | `claimSets.ranges.close` |  |
| `claimSet.ranges.create` | `claimSets.ranges.create` |  |
| `claimSet.ranges.exportFile` | `claimSets.ranges.exportFile` |  |
| `claimSet.ranges.get` | `claimSets.ranges.get` |  |
| `claimSet.ranges.importUids` | `claimSets.ranges.importUids` |  |
| `claimSet.ranges.instructions` | `claimSets.ranges.instructions` |  |
| `claimSet.ranges.list` | `claimSets.ranges.list` |  |
| `claimSet.ranges.next` | `claimSets.ranges.next` |  |
| `claimSet.ranges.recordTag` | `claimSets.ranges.recordTag` |  |
| `claimSet.ranges.removeMember` | `claimSets.ranges.removeMember` |  |
| `claimSet.ranges.resume` | `claimSets.ranges.resume` |  |
| `claimSet.ranges.tags` | `claimSets.ranges.tags` |  |
| `claimSet.ranges.update` | `claimSets.ranges.update` |  |
| `claimSet.remove` | `claimSets.remove` |  |
| `claimSet.tagQuery` | `claimSets.getTagSummaryForProduct` |  |
| `claimSet.update` | `claimSets.update` |  |
| `claimSet.updateClaimData` | `claimSets.updateClaimData` |  |
| `collection.admin.get` | `collections.admin.get` | The `collection` namespace is `collections` in SDK 3: stored things are plural (docs/conventions.md). |
| `collection.admin.getSettings` | `collections.admin.getSettings` |  |
| `collection.assignSN` | `collections.assignSN` |  |
| `collection.checkHubAvailability` | `collections.checkHubAvailability` |  |
| `collection.claimHub` | `collections.claimHub` |  |
| `collection.create` | `collections.create` |  |
| `collection.get` | `collections.get` |  |
| `collection.getAppsConfig` | `collections.getAppsConfig` |  |
| `collection.getByDomain` | `collections.getByDomain` |  |
| `collection.getByHub` | `collections.getByHub` |  |
| `collection.getDomainStatus` | `collections.getDomainStatus` |  |
| `collection.getSN` | `collections.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `collection.getSettings` | `collections.getSettings` |  |
| `collection.getShortId` | `collections.getShortId` |  |
| `collection.inviteUser` | `collections.inviteUser` |  |
| `collection.list` | `collections.list` |  |
| `collection.listUsers` | `collections.listUsers` |  |
| `collection.lookupSN` | `collections.getBySerial` | A serial number reads one record: `getBySerial`. |
| `collection.readiness` | `collections.readiness` |  |
| `collection.registerDomain` | `collections.registerDomain` |  |
| `collection.releaseDomain` | `collections.releaseDomain` |  |
| `collection.remove` | `collections.remove` |  |
| `collection.setUserAccess` | `collections.setUserAccess` |  |
| `collection.update` | `collections.update` |  |
| `collection.updateSettings` | `collections.updateSettings` |  |
| `contact.create` | `contacts.create` | The `contact` namespace is `contacts` in SDK 3: stored things are plural (docs/conventions.md). |
| `contact.erase` | `contacts.erase` |  |
| `contact.findDuplicates` | `contacts.listDuplicates` | Reads many: `list…`. |
| `contact.get` | `contacts.get` |  |
| `contact.getUser` | `contacts.getUser` |  |
| `contact.linkLogin` | `contacts.linkLogin` |  |
| `contact.list` | `contacts.list` |  |
| `contact.lookup` | `contacts.resolve` | Turning a code into what it names is `resolve`. |
| `contact.merge` | `contacts.merge` |  |
| `contact.publicGetMine` | `contacts.publicGetMine` |  |
| `contact.publicGetSchema` | `contacts.publicGetSchema` |  |
| `contact.publicUpdateMine` | `contacts.publicUpdateMine` |  |
| `contact.publicUpsert` | `contacts.publicUpsert` |  |
| `contact.query` | `contacts.query` |  |
| `contact.queryFields` | `contacts.queryFields` |  |
| `contact.remove` | `contacts.remove` |  |
| `contact.search` | `contacts.search` |  |
| `contact.update` | `contacts.update` |  |
| `contact.upsert` | `contacts.upsert` |  |
| `crate.create` | `crates.create` | The `crate` namespace is `crates` in SDK 3: stored things are plural (docs/conventions.md). |
| `crate.get` | `crates.get` |  |
| `crate.list` | `crates.list` |  |
| `crate.remove` | `crates.remove` |  |
| `crate.update` | `crates.update` |  |
| `form.admin.get` | `forms.admin.get` | The `form` namespace is `forms` in SDK 3: stored things are plural (docs/conventions.md). |
| `form.admin.list` | `forms.admin.list` |  |
| `form.create` | `forms.create` |  |
| `form.get` | `forms.get` |  |
| `form.list` | `forms.list` |  |
| `form.remove` | `forms.remove` |  |
| `form.update` | `forms.update` |  |
| `location.create` | `locations.create` | The `location` namespace is `locations` in SDK 3: stored things are plural (docs/conventions.md). |
| `location.createGlobal` | `locations.createGlobal` |  |
| `location.getPublicForCollection` | `locations.getPublicForCollection` |  |
| `location.publicGet` | `locations.publicGet` |  |
| `location.search` | `locations.search` |  |
| `order.addItems` | `orders.addItems` | The `order` namespace is `orders` in SDK 3: stored things are plural (docs/conventions.md). |
| `order.create` | `orders.create` |  |
| `order.get` | `orders.get` |  |
| `order.getAnalytics` | `orders.getAnalytics` |  |
| `order.getBulkAnalytics` | `orders.getBulkAnalytics` |  |
| `order.getCollectionSummary` | `orders.getCollectionSummary` |  |
| `order.lineDone` | `orders.lineDone` |  |
| `order.list` | `orders.list` |  |
| `order.listItems` | `orders.listItems` |  |
| `order.listLocationHistory` | `orders.listLocationHistory` |  |
| `order.listTimeline` | `orders.listTimeline` |  |
| `order.query` | `orders.search` |  |
| `order.remove` | `orders.remove` |  |
| `order.removeItems` | `orders.removeItems` |  |
| `order.reports` | `orders.reports` |  |
| `order.update` | `orders.update` |  |
| `partner.claimSets` | `partners.claimSets` | The `partner` namespace is `partners` in SDK 3: stored things are plural (docs/conventions.md). |
| `partner.createClaimSet` | `partners.createClaimSet` |  |
| `partner.get` | `partners.get` |  |
| `partner.getClaimSet` | `partners.getClaimSet` |  |
| `partner.list` | `partners.list` |  |
| `partner.lookupTags` | `partners.resolveTags` | Turning a code into what it names is `resolve`. |
| `partner.tagAttempts` | `partners.tagAttempts` |  |
| `proof.acceptTransfer` | `proofs.acceptTransfer` | The `proof` namespace is `proofs` in SDK 3: stored things are plural (docs/conventions.md). |
| `proof.admin.get` | `proofs.admin.get` |  |
| `proof.cancelTransfer` | `proofs.cancelTransfer` |  |
| `proof.claim` | `proofs.claim` |  |
| `proof.claimProduct` | `proofs.claimProduct` |  |
| `proof.create` | `proofs.create` |  |
| `proof.createGrant` | `proofs.createGrant` |  |
| `proof.findByProduct` | `proofs.listForProduct` | Reads many: `list…`. |
| `proof.get` | `proofs.get` |  |
| `proof.getTransfer` | `proofs.getTransfer` |  |
| `proof.list` | `proofs.list` |  |
| `proof.listByBatch` | `proofs.listByBatch` |  |
| `proof.listByProduct` | `proofs.listByProduct` |  |
| `proof.listByUser` | `proofs.listByUser` |  |
| `proof.listGrants` | `proofs.listGrants` |  |
| `proof.migrate` | `proofs.migrate` |  |
| `proof.query` | `proofs.query` |  |
| `proof.queryFields` | `proofs.queryFields` |  |
| `proof.redeemGrant` | `proofs.redeemGrant` |  |
| `proof.remove` | `proofs.remove` |  |
| `proof.revokeGrant` | `proofs.revokeGrant` |  |
| `proof.transfer` | `proofs.transfer` |  |
| `proof.update` | `proofs.update` |  |
| `proof.updateValues` | `proofs.updateValues` |  |
| `template.create` | `templates.create` | The `template` namespace is `templates` in SDK 3: stored things are plural (docs/conventions.md). |
| `template.get` | `templates.get` |  |
| `template.getGlobal` | `templates.getGlobal` |  |
| `template.list` | `templates.list` |  |
| `template.listAllowed` | `templates.listAllowed` |  |
| `template.listAllowedGlobal` | `templates.listAllowedGlobal` |  |
| `template.publicGet` | `templates.publicGet` |  |
| `template.remove` | `templates.remove` |  |
| `template.render` | `templates.render` |  |
| `template.renderSource` | `templates.renderSource` |  |
| `template.update` | `templates.update` |  |
| `template.uploadAsset` | `templates.uploadAsset` |  |
| `variant.create` | `variants.create` | The `variant` namespace is `variants` in SDK 3: stored things are plural (docs/conventions.md). |
| `variant.get` | `variants.get` |  |
| `variant.getSN` | `variants.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `variant.list` | `variants.list` |  |
| `variant.lookupSN` | `variants.getBySerial` | A serial number reads one record: `getBySerial`. |
| `variant.publicGet` | `variants.publicGet` |  |
| `variant.remove` | `variants.remove` |  |
| `variant.update` | `variants.update` |  |
| `wallet.addLinks` | `walletPasses.addLinks` | `wallet` is `walletPasses` in SDK 3: it holds Apple and Google Wallet passes, not a payment wallet. |
| `wallet.byCode` | `walletPasses.byCode` |  |
| `wallet.get` | `walletPasses.get` |  |
| `wallet.issue` | `walletPasses.issue` |  |
| `wallet.list` | `walletPasses.list` |  |
| `wallet.message` | `walletPasses.message` |  |
| `wallet.messageAll` | `walletPasses.messageAll` |  |
| `wallet.mine` | `walletPasses.mine` |  |
| `wallet.status` | `walletPasses.status` |  |
| `wallet.update` | `walletPasses.update` |  |
| `wallet.voidPass` | `walletPasses.voidPass` |  |
| `functions.callAdmin` | `functions.admin.call` | The business's server functions are in `functions.admin`, like every other admin call. |
| `adminCards.saveLayout` | `adminCards.setLayout` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `app.options.saveList` | `app.options.setList` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `authKit.load` | `authKit.publicGet` | The public read of a sign-in kit: `publicGet` (`get` is the admin read). |
| `batches.findInCollection` | `batches.resolve` | Turning a code into what it names is `resolve`. |
| `batches.lookupSN` | `batches.getBySerial` | A serial number reads one record: `getBySerial`. |
| `batches.getSN` | `batches.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `collections.lookupSN` | `collections.getBySerial` | A serial number reads one record: `getBySerial`. |
| `collections.getSN` | `collections.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `comms.patchSettings` | `comms.updateSettings` | Changes the fields given: `updateSettings`. |
| `contacts.findDuplicates` | `contacts.listDuplicates` | Reads many: `list…`. |
| `contacts.lookup` | `contacts.resolve` | Turning a code into what it names is `resolve`. |
| `containers.findForItem` | `containers.listForItem` | Reads many: `list…`. |
| `files.put` | `files.create` | Makes a new file: `create`. |
| `integrations.saveConnectorInstallation` | `integrations.setConnectorInstallation` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `knowledge.saveSet` | `knowledge.upsertSet` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `nfc.lookupTag` | `nfc.resolveTag` | Turning a code into what it names is `resolve`. |
| `partners.lookupTags` | `partners.resolveTags` | Turning a code into what it names is `resolve`. |
| `products.lookupSN` | `products.getBySerial` | A serial number reads one record: `getBySerial`. |
| `products.getSN` | `products.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `proofs.findByProduct` | `proofs.listForProduct` | Reads many: `list…`. |
| `qr.lookupShortCode` | `qr.resolveShortCode` | Turning a code into what it names is `resolve`. |
| `secrets.set` | `secrets.create` | Makes a secret with a generated ref: `create`. Saving a named secret is `setValue` (was `put`). |
| `secrets.put` | `secrets.setValue` | Saves the named secret your server functions read: `setValue`. (`secrets.set` is now `create`.) |
| `tagCodes.lookup` | `tagCodes.resolve` | Turning a code into what it names is `resolve`. |
| `tags.lookupTags` | `tags.resolve` | Turning a code into what it names is `resolve`. |
| `translations.saveRules` | `translations.setRules` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `variants.lookupSN` | `variants.getBySerial` | A serial number reads one record: `getBySerial`. |
| `variants.getSN` | `variants.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `app.options.get` | `app.options.list` | It returns a list: `list` (`get` never returns a list). |
| `app.options.admin.get` | `app.options.admin.list` | It returns a list: `list` (`get` never returns a list). |
| `ProductResponse` | `Product` | One name per thing. A public product no longer declares the business-only `admin` block: `products.admin.*` answers `AdminProduct`. |
| `PublicProduct` | `Product` | `Product` is now the public product; the business view is `AdminProduct`. |
| `CollectionResponse` | `Collection` | One name per thing. `Collection` is the public collection (`roles` only when the signed-in person has a role); `collections.admin.*` answers `AdminCollection`. |
| `ProofResponse` | `Proof` | One name per thing. `proofs.admin.*` answers `AdminProof`, with the business-only `admin` block. |
| `AssetResponse` | `Asset` | One name per thing. A public asset no longer carries who uploaded it; `assets.admin.*` answers `AdminAsset`. |
| `FileRecord` | `AdminAsset` | Files are the business's own, so a file is an `AdminAsset`. |
| `integrations.saveConnectorOAuthApp` | `integrations.setConnectorOAuthApp` | Verbs: `set` replaces one whole setting. |
| `shop.findOrder` | `shop.resolveOrder` | Turning codes people hold (an order number and an email) into the thing they name is `resolve`; `find` isn't used (docs/conventions.md). |
| `shop.order` | `shop.getOrder` | Reading one thing by its id is `get`. The seller's view stays `shop.admin.getOrder`; `shop.adminIf(isAdmin).getOrder` chooses. |
| `shop.receipt` | `shop.getReceipt` | Reading one thing by its id is `get`. |
| `shop.admin.stockLevels` | `shop.admin.listStockLevels` | It reads many, so it is a `list`. |
| `shop.admin.resolveAttention` | `shop.admin.clearAttention` | `resolve` is for turning codes into things; a note dealt with is cleared. |
| `shop.admin.receipt` | `shop.admin.getReceipt` | Reading one thing by its id is `get`. |
| `signInHistory.contact` | `signInHistory.listForContact` | It reads many, so it is a `list`; a contact's, like `proofs.listForProduct`. |
| `signInHistory.staff` | `signInHistory.listStaff` | It reads many, so it is a `list`. |
| `signInHistory.platform` | `signInHistory.listForUser` | It reads many, so it is a `list`; one person's. |
| `integrations.connectorActionOptions` | `integrations.getConnectorActionOptions` | Every call starts with its verb. |
| `products.query` | `products.search` | `query` is the standard query now (below). The product search keeps its arguments and its answer under `search`. |
| `products.standardQuery` | `products.query` | The standard query has the name `query` on every resource. |
| `products.standardQueryFields` | `products.queryFields` |  |
| `interactions.query` | `interactions.listEvents` | A filtered list of events. |
| `facets.query` | `facets.counts` | It returns counts per facet value, not rows. |
| `facets.publicQuery` | `facets.publicCounts` | It returns counts per facet value, not rows. |
| `comms.queryByUser` | `comms.listByUser` | A filtered list. |
| `comms.queryRecipientIds` | `comms.listRecipientIds` | A filtered list. |
| `ProductQueryRequest` | `ProductSearchRequest` |  |
| `QueryOrdersRequest` | `OrderSearchRequest` |  |
| `AdminInteractionsQueryRequest` | `ListInteractionEventsRequest` |  |
| `FacetQueryRequest` | `FacetCountsRequest` |  |
| `FacetQueryResponse` | `FacetCountsResponse` |  |

**Removed** (no like-for-like call):

| SDK 2 | Do this instead |
|---|---|
| `tags.lookupTagsQuery` | Use `tags.resolve`. The same look-up as `tags.resolve`, sent as a GET with the ids in one comma-separated string. Use `tags.resolve({ collectionId, tagIds: [...] })`: the ids are a list. |
| `AblyTokenRequest` | Went with `realtime.getPublicToken` and `realtime.getAdminToken`: see `realtime.onMine`. |
| `AdminListAssetsResponse` | Use `ListResult<Asset>`. What `assets.admin.list` returns: the list is `items`. |
| `AgentToolsResponse` | Use `ListResult<AgentToolDefinition>`. What `ai.agent.listTools` returns: the list is `items`. |
| `ai.generateContent` | Use `ai.chat.completions.create`. A different call: it takes chat messages, not `contents`, and answers in the chat-completions shape (`choices[0].message.content`). `ai.chat.completions.create(collectionId, { messages: [{ role: "user", content }] })`. |
| `Asset.thumbnails` | Use `Asset.thumbnail`. One thumbnail address (`string \| null`), not a map of sizes. |
| `asset.uploadAsset` | Use `assets.upload`. Takes one options object: `assets.upload({ file, scope, … })` (type UploadAssetOptions). |
| `BatchCreateRequest.id` | The server generates the batch id. Don't send one. |
| `BroadcastList` | Use `ListResult<BroadcastRecord>`. What `broadcasts.list` returns: the list is `items`. |
| `ClaimSetRangeTagsPage` | Use `ListResult<ClaimSetRangeTag>`. What `claimSets.ranges.tags` returns: the list is `items`. |
| `comms.queryRecipientsWithAction` | Use `comms.listRecipientsWithInteraction`. It posted to an address the API never had, so it never worked. The real call takes `interactionId` (not `actionId`) and returns a list of ids, or of `{ id, outcome }` with `includeOutcome: true`. |
| `comms.queryRecipientsWithoutAction` | Use `comms.listRecipientsWithoutInteraction`. It posted to an address the API never had, so it never worked. The real call takes `interactionId` (not `actionId`) and returns a list of ids. |
| `CommsRecipientsWithActionQuery` | Use `CommsRecipientsWithInteractionQuery`. `actionId` is `interactionId`. |
| `CommsRecipientsWithoutActionQuery` | Use `CommsRecipientsWithoutInteractionQuery`. `actionId` is `interactionId`. |
| `ContactListResponse` | Use `ListResult<Contact>`. What `contacts.list` returns: the list is `items`. |
| `ContactSearchResponse` | Use `ListResult<Contact>`. What `contacts.search` returns: the list is `items`. |
| `ContainerItemsResponse` | Use `ListResult<ContainerItem>`. What `containers.listItems` and `containers.publicListItems` return: the list is `items`. |
| `evaluateCondition` | Use `evaluateConditions`. Takes the field's whole condition list: `evaluateConditions(property.conditions, property.showWhen, values)`. |
| `FailedRecordList` | Use `ListResult<FailedRecord> & { direction: FlowDirection; }`. What `integrations.listFailed` returns: the list is `items`. |
| `FindItemsByAttributeParams` | Went with `orders.findItemsByProduct`: see `orders.search`. |
| `FindItemsByAttributeResponse` | Went with `orders.findItemsByProduct`: see `orders.search`. |
| `FindOrdersByAttributeParams` | Went with `orders.findOrdersByProduct`: see `orders.search`. |
| `FindOrdersByAttributeResponse` | Went with `orders.findOrdersByProduct`: see `orders.search`. |
| `FirebaseTimestamp` | Dates are ISO 8601 strings or a Date: `BatchCreateRequest.expiryDate` and `BatchUpdateRequest.expiryDate` are `string \| Date`. |
| `FlowList` | Use `ListResult<IntegrationFlow>`. What `integrations.listFlows` returns: the list is `items`. |
| `GetOrderIdsParams` | Went with `orders.getOrderIdsByAttribute`: see `orders.search`. |
| `GetOrderIdsResponse` | Went with `orders.getOrderIdsByAttribute`: see `orders.search`. |
| `GetOrderItemsResponse` | Use `ListResult<OrderItem>`. What `orders.listItems` returns: the list is `items`. |
| `InteractionTypeList` | Use `ListResult<InteractionTypeRecord>`. What `interactions.list` and `interactions.publicList` return: the list is `items`. |
| `JobsPage` | Use `ListResult<Job>`. What `jobs.list` returns: the list is `items`. |
| `JourneyList` | Use `ListResult<JourneyRecord>`. What `journeys.list` returns: the list is `items`. |
| `JourneyStepRecipientsResponse` | Use `ListResult<string>`. What `journeysAnalytics.recipients` returns: the list is `items`. |
| `ListContainersResponse` | Use `ListResult<Container>`. What `containers.list` returns: the list is `items`. |
| `ListCratesResponse` | Use `ListResult<Crate>`. What `crates.list` returns: the list is `items`. |
| `ListLotProductsResponse` | Use `ListResult<LotProductSummary>`. What `lots.listProducts` and `lots.publicListProducts` return: the list is `items`. |
| `ListLotsResponse` | Use `ListResult<Lot>`. What `lots.list` and `lots.publicList` return: the lots are `items`. |
| `ListOrdersResponse` | Use `ListResult<Order>`. What `orders.list` returns: the list is `items`. |
| `ListTagsResponse` | Use `ListResult<Tag>`. What `tags.list` returns: the list is `items`. |
| `LocationResponse` | Use `ListResult<LocationScan> & { orderRef: string; orderId: string; }`. What `orders.listLocationHistory` returns: the list is `items`. |
| `LocationSearchResponse` | Use `ListResult<Location>`. What `locations.search` returns: the list is `items`. |
| `LookupByProductParams` | Went with `orders.findByProduct`: see `orders.search`. |
| `LookupByProductResponse` | Went with `orders.findByProduct`: see `orders.search`. |
| `LookupOrdersRequest` | Went with `orders.lookup`: see `orders.search`. |
| `LookupOrdersResponse` | Went with `orders.lookup`: see `orders.search`. |
| `LoyaltyPaginatedResult` | Use `ListResult<T>`. `loyalty.listMembers` returns `ListResult<LoyaltyMember>`; `loyalty.listMemberHistory` returns `ListResult<LoyaltyTransaction>`; `loyalty.publicListMineHistory` returns `ListResult<LoyaltyTransaction>`. |
| `LoyaltyPaginationParams` | Use `ListOptions`. `limit` and `cursor`; there is no `offset`. |
| `order.findByProduct` | Use `orders.search`. The API never had this address, so the call could only fail. Use `orders.search(collectionId, { query: { productId } })`. |
| `order.findItemsByProduct` | Use `orders.search`. The API never had this address, so the call could only fail. Use `orders.search(collectionId, { query: { productId }, includeItems: true })` and read each order's items. |
| `order.findOrdersByProduct` | Use `orders.search`. The API never had this address, so the call could only fail. Use `orders.search(collectionId, { query: { productId } })`. |
| `order.getOrderIdsByAttribute` | Use `orders.search`. The API never had this address, so the call could only fail. Use `orders.search` with `productId`, `batchId` or `variantId` in `query`, and read the ids from `items`. |
| `order.lookup` | Use `orders.search`. The API never had this address, so the call could only fail. Find the orders that hold items with `orders.search(collectionId, { query: { items: [{ itemType, itemId }] } })`. |
| `PaymentList` | Use `ListResult<PaymentRecord>`. What `payments.admin.intents` returns: the list is `items`. |
| `product.find` | Use `products.search`. A different body (type ProductSearchRequest). Returns a list and pages with `limit` + `cursor`. |
| `product.publicFind` | Use `products.get` when you know the id, `products.search` to search. The server retired this route some time ago. |
| `ProductQueryResponse` | Use `ListResult<Product> & { meta?: ProductSearchMeta; }`. What `products.search` returns: the list is `items`. |
| `PublicListContainersResponse` | Use `ListResult<Container>`. What `containers.publicList` returns: the list is `items`. |
| `QueryOrdersResponse` | Use `ListResult<Order>`. What `orders.search` returns: the list is `items`. |
| `realtime.getAdminToken` | Use `realtime.onMine`. The SDK gets its own tokens. Subscribe with `realtime.onMine({ collectionId }, onMessage)`. |
| `realtime.getPublicToken` | The SDK gets its own tokens. Subscribe with `realtime.channel(name, { collectionId, appId })` or `realtime.onChange({ collectionId, where }, onChange)`. |
| `RealtimeTokenRequest` | Went with `realtime.getPublicToken`. |
| `RecordTypesResponse` | Use `ListResult<RecordTypeInfo>`. What `integrations.listRecordTypes` returns: the list is `items`. |
| `ReverseTagLookupResponse` | Use `ListResult<Tag>`. What `tags.byRef` returns: the list is `items`. |
| `RunItemList` | Use `ListResult<FlowRunItem>`. What `integrations.listRunItems` returns: the list is `items`. |
| `RunList` | Use `ListResult<FlowRun>`. What `integrations.listRuns` and `integrations.listEntityRuns` return: the list is `items`. |
| `SecretList` | Use `ListResult<SecretMeta>`. What `secrets.listOwn` and `secrets.list` return: the list is `items`. |
| `SegmentList` | Use `ListResult<SegmentRecord>`. What `segments.list` returns: the list is `items`. |
| `ShopPage` | Use `ListResult<T>`. `shop.myOrders` returns `ListResult<ShopBuyerOrder>`; `shop.admin.listPrices` returns `ListResult<ShopPrice>`; `shop.admin.listOrders` returns `ListResult<ShopAdminOrder>`. |
| `site.ready` | Sites are server-rendered and nothing waits for the signal. Delete the call. |
| `SkillsListResponse` | Use `ListResult<SkillDescriptor>`. What `ai.skills.list` returns: the list is `items`. |
| `TimelineResponse` | Use `ListResult<TagScanEvent> & { orderRef: string; orderId: string; }`. What `orders.listTimeline` returns: the list is `items`. |
| `TranslationListResponse` | Use `ListResult<TranslationRecord>`. What `translations.list` returns: the list is `items`. |
| `VariantCreateRequest.id` | The server generates the variant id. Don't send one. |
| `claimSet.makeClaim` | The API has no such route (every call was a 404). Assign a tag with `claimSets.assignClaims`, or attach one to a thing with `tagCodes.attach`. |
| `DeleteCrateResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `DeleteOrderResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `DeleteTagResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `AddServiceAccountToCollectionInput` | `serviceAccounts.addTo(id, { collectionId, otherCollectionId, access })` names its fields directly. |
| `ShopSort` | Use `OrderBy<'amount' \| 'createdAt' \| 'name'>`. `shop.products` sorts with the standard `orderBy` (see its `sort` option). |
| `SignInHistoryPage` | Use `ListResult<SignInEntry>`. Every list answers `{ items, nextCursor }` as `ListResult`. |
| `LookupTagsQueryRequest` | Use `LookupTagsRequest`. `tagIds` is a list, not a comma-separated string. |
| `ConversationPanelPayload` | Use `AdminCardPayload`. One name per thing: a panel function returns an `AdminCardPayload`. |

**Changed again during the SDK 3 alphas** (only an app already on an alpha has these names; `smartlinks-upgrade` makes each change once, going by the version it recorded in `.smartlinks-upgrade.json`):

| SDK 3 alpha | SDK 3 | From | Note |
|---|---|---|---|
| `products.admin.query` | `products.admin.search` | 3.0.0-alpha.13 | The product search as the business. |
| `orders.query` | `orders.search` | 3.0.0-alpha.13 | The order filters are a search; `query` is the standard query (below). |
| `comms.queryRecipientsWithInteraction` | `comms.listRecipientsWithInteraction` | 3.0.0-alpha.13 | A filtered list. |
| `comms.queryRecipientsWithoutInteraction` | `comms.listRecipientsWithoutInteraction` | 3.0.0-alpha.13 | A filtered list. |
| `claimSets.tagQuery` | `claimSets.getTagSummaryForProduct` | 3.0.0-alpha.13 | It returns one summary: the set's codes assigned to a product. |
| `ProductQueryMeta` | `ProductSearchMeta` | 3.0.0-alpha.13 |  |
| `products.publicLookupClaim` | `products.publicGetByClaim` | 3.0.0-alpha.15 | It reads one thing by a code, like `getBySerial`. |
| `tags.resolveQuery` | `tags.resolve` (by hand) | 3.0.0-alpha.13 | The same look-up as `tags.resolve`, sent as a GET with the ids in one comma-separated string. Use `tags.resolve({ collectionId, tagIds: [...] })`: the ids are a list. |

<!-- upgrade-table:names:end -->

## The admin flag

In SDK 2 a function that can be called both ways took `true` at the end (or in the middle) for the admin
route: `app.records.list(collectionId, appId, params, true)`. Nothing in the name said which you got, and
the default was not the same everywhere (`bookings.get` was public without it, `bookings.list` admin).

In SDK 3 the plain function is the public one, and the admin one is its twin in `.admin`, the way
`memberships.admin` and `payments.admin` already were:

```ts
await app.records.list({ collectionId, appId, ...params })                 // public: what a visitor may see
await app.records.admin.list({ collectionId, appId, ...params })           // the business's own view
await app.records.adminIf(isAdmin).list({ collectionId, appId, ...params }) // whichever isAdmin says
```

A screen that serves staff and visitors alike passes on the `isAdmin` the host gave it through
`<namespace>.adminIf(isAdmin)`, which hands back `.admin` or the namespace itself. It sends no request,
and only functions both have can be called through it. It is written with a variable only: a fixed
choice is `.admin.list` or the plain `.list`.

- `smartlinks-upgrade --write` moves every call that passes `true`, and drops a `false`. A call with no
  flag was the public one and stays as it is. A flag passed as a variable (`list(…, isAdmin)`, or
  `{ admin: isAdmin }`) moves into the switch: `app.records.adminIf(isAdmin).list(…)`. A flag worked out
  in the call itself (`{ admin: user.isAdmin() }`) it lists, to move by hand.
- A call that was missed still works the way it did: the plain function is the public one, as the
  call without a flag always was. In TypeScript a `true` left behind is one argument too many, so the
  type-check finds it. In JavaScript it is ignored and the call goes to the public route: search for
  `, true)` on these functions if the app has JavaScript files.
- Where a call only has one route, the flag just went: `app.records.remove`, `app.cases.remove`,
  `app.threads.remove` and the three `aggregate` calls are admin only, `bookings.list` and
  `bookings.update` too; `app.threads.removeReply` is public only. These are under
  [Options that went](#options-that-went).
- The business's asset calls moved the same way: `asset.listAdmin` is `asset.admin.list`, and
  `getAdmin`, `updateAdmin`, `removeAdmin` and `restoreAdmin` likewise.

### Public and admin answers

A public call answers the public type, and its `.admin` twin answers `AdminX`, which extends it with what
only the business gets:

| Public | Admin adds |
|---|---|
| `Product` | `AdminProduct`: `admin` |
| `Collection` (`roles` only for someone with a role) | `AdminCollection`: `roles`, `admin` |
| `Proof` | `AdminProof`: `admin` |
| `Asset` | `AdminAsset`: `uploadedBy`, `uploaderContactId`, `uploadTokenId`, `uploaderIp` |
| `AppCase`, `AppThread`, `AppRecord` | `AdminAppCase` and the others: `orgId`, `admin` (cases: `assignedTo`) |
| `Booking` | `AdminBooking`: `admin` |
| `SettingsGroup<T>` | `AdminSettingsGroup<T>`: `admin`, `owner`, `systemPrivate` |
| `Public<T>` (app config, data items) | `T` |

Through `adminIf(isAdmin)` an answer may be either, so reading an admin-only field needs a check first
(`if ('admin' in product) …`). That is the point: a screen that reads it without the check would work
for staff and show nothing to visitors, and now it doesn't type-check. Fields that depend on who is
signed in (`owner`, `contactId`, `proofId`, `priority`, a thread's `authorId`) are optional on the
public type. `ProductResponse`, `CollectionResponse`, `ProofResponse`, `AssetResponse` and
`PublicProduct` are gone (the tool renames them); `FileRecord` is `AdminAsset`.
- The same goes for `admin: true` inside an options object: `appConfiguration.getConfig({ …, admin: true })`
  is `appConfiguration.admin.getConfig({ … })`, and likewise `getWidgetInstance`, `listWidgetInstances`,
  `listData`, `getDataItem`, `assets.upload`, `assets.uploadFromUrl`, `assets.createResumableUpload` and
  `app.options.get`. Writing and deleting app configuration (`setConfig`, `removeConfig`, `setDataItem`,
  `removeDataItem`) is only ever the business's, so there the option just went. Options built elsewhere
  (`getConfig(opts)`) are listed when their type could carry `admin`.
- `functions.callAdmin` is `functions.admin.call`.
- An app that uses `@proveanything/smartlinks-utils-ui` or `@proveanything/smartlinks-auth-ui` needs their
  3.x lines (3.0.0-alpha.0 or later): 2.x calls the SDK the SDK 2 way, so on SDK 3 its calls fail on the SDK 2
  shapes (auth-ui's contact sync among them) and UI utils' admin screens would make public calls.
  `smartlinks-upgrade` names an older one under "Packages to update first".

<!-- upgrade-table:admin:start -->
47 functions. `smartlinks-upgrade --write` moves a call that passes `true`, as an argument or as `admin: true` in its options.

| SDK 2, with `true` | SDK 3 |
|---|---|
| `collections.get` | `collections.admin.get` |
| `collections.getSettings` | `collections.admin.getSettings` |
| `products.get` | `products.admin.get` |
| `products.list` | `products.admin.list` |
| `products.search` | `products.admin.search` |
| `products.listAssets` | `products.admin.listAssets` |
| `proofs.get` | `proofs.admin.get` |
| `forms.get` | `forms.admin.get` |
| `forms.list` | `forms.admin.list` |
| `conditions.list` | `conditions.admin.list` |
| `conditions.get` | `conditions.admin.get` |
| `app.cases.create` | `app.cases.admin.create` |
| `app.cases.list` | `app.cases.admin.list` |
| `app.cases.get` | `app.cases.admin.get` |
| `app.cases.update` | `app.cases.admin.update` |
| `app.threads.create` | `app.threads.admin.create` |
| `app.threads.list` | `app.threads.admin.list` |
| `app.threads.get` | `app.threads.admin.get` |
| `app.threads.update` | `app.threads.admin.update` |
| `app.threads.reply` | `app.threads.admin.reply` |
| `app.records.create` | `app.records.admin.create` |
| `app.records.list` | `app.records.admin.list` |
| `app.records.get` | `app.records.admin.get` |
| `app.records.update` | `app.records.admin.update` |
| `app.records.match` | `app.records.admin.match` |
| `app.records.resolveAll` | `app.records.admin.resolveAll` |
| `bookings.create` | `bookings.admin.create` |
| `bookings.get` | `bookings.admin.get` |
| `bookings.confirm` | `bookings.admin.confirm` |
| `bookings.cancel` | `bookings.admin.cancel` |
| `bookings.move` | `bookings.admin.move` |
| `bookings.freebusy` | `bookings.admin.freebusy` |
| `bookings.slots.list` | `bookings.slots.admin.list` |
| `bookings.slots.get` | `bookings.slots.admin.get` |
| `appConfiguration.getConfig({ …, admin: true })` | `appConfiguration.admin.getConfig` |
| `appConfiguration.getWidgetInstance({ …, admin: true })` | `appConfiguration.admin.getWidgetInstance` |
| `appConfiguration.listWidgetInstances({ …, admin: true })` | `appConfiguration.admin.listWidgetInstances` |
| `appConfiguration.listData({ …, admin: true })` | `appConfiguration.admin.listData` |
| `appConfiguration.getDataItem({ …, admin: true })` | `appConfiguration.admin.getDataItem` |
| `assets.upload({ …, admin: true })` | `assets.admin.upload` |
| `assets.uploadFromUrl({ …, admin: true })` | `assets.admin.uploadFromUrl` |
| `assets.createResumableUpload({ …, admin: true })` | `assets.admin.createResumableUpload` |
| `app.options.list({ …, admin: true })` | `app.options.admin.list` |
| `appConfiguration.setConfig({ …, admin: true })` | `appConfiguration.setConfig({ … })` (always the business) |
| `appConfiguration.removeConfig({ …, admin: true })` | `appConfiguration.removeConfig({ … })` (always the business) |
| `appConfiguration.setDataItem({ …, admin: true })` | `appConfiguration.setDataItem({ … })` (always the business) |
| `appConfiguration.removeDataItem({ …, admin: true })` | `appConfiguration.removeDataItem({ … })` (always the business) |
<!-- upgrade-table:admin:end -->

## Arguments: the thing's own id, then one named object

Every call follows one rule ([docs/conventions.md](conventions.md)): **at most one positional argument, the
id of the thing the call is about; everything else is named, in one object.** SDK 2's ids in a row are gone,
so two ids can no longer be swapped without anyone noticing.

```ts
// SDK 2
await products.get(collectionId, productId)
await products.update(collectionId, productId, { name })
await app.records.list(collectionId, appId, { recordType: 'tip', limit: 20 })
// SDK 3
await products.get(productId, { collectionId })
await products.update(productId, { collectionId, name })
await app.records.list({ collectionId, appId, recordType: 'tip', limit: 20 })
```

- **What moves:** `smartlinks-upgrade --write` rewrites each call. The body and options are merged into the
  one object; data whose keys you choose stays under its own name (`data` on `products.clone`).
- **What a person checks:** a call whose arguments are spread from an array, or passes more than the
  function took, or an object that already holds one of the ids. The script lists each one.
- **What can't slip through:** an SDK 2-shaped call doesn't type-check against SDK 3 (a string where an
  object goes), and where the types are loose (`as any`), SDK 3 itself refuses it at once with
  `SdkArgumentsError` (`code: 'SDK_ARGUMENTS'`), naming the call and its SDK 3 form, before anything is sent.

<!-- upgrade-table:arguments:start -->
762 functions so far. `smartlinks-upgrade --write` moves each call; a call already written the SDK 3 way is left as it is.

| SDK 2 | SDK 3 |
|---|---|
| `products.get(collectionId, productId)` | `products.get(productId, { collectionId })` |
| `products.list(collectionId, options)` | `products.list({ collectionId, … })` |
| `products.create(collectionId, data)` | `products.create({ collectionId, … })` |
| `products.update(collectionId, productId, data)` | `products.update(productId, { collectionId, … })` |
| `products.remove(collectionId, productId)` | `products.remove(productId, { collectionId })` |
| `products.search(collectionId, body)` | `products.search({ collectionId, … })` |
| `products.query(collectionId, body)` | `products.query({ collectionId, … })` |
| `products.queryFields(collectionId)` | `products.queryFields({ collectionId })` |
| `products.clone(collectionId, productId, body)` | `products.clone(productId, { collectionId, data })` |
| `products.listAssets(collectionId, productId, options)` | `products.listAssets({ collectionId, productId, … })` |
| `products.createClaimWindow(collectionId, productId, body)` | `products.createClaimWindow({ collectionId, productId, data })` |
| `products.updateClaimWindow(collectionId, productId, claimId, body)` | `products.updateClaimWindow(claimId, { collectionId, productId, data })` |
| `products.refresh(collectionId, productId)` | `products.refresh(productId, { collectionId })` |
| `products.listSerials(collectionId, productId, startIndex, count)` | `products.listSerials({ collectionId, productId, startIndex, count })` |
| `products.getBySerial(collectionId, productId, codeId)` | `products.getBySerial(codeId, { collectionId, productId })` |
| `products.publicGetByClaim(collectionId, productId, claimId)` | `products.publicGetByClaim(claimId, { collectionId, productId })` |
| `products.publicCreateClaim(collectionId, productId, body)` | `products.publicCreateClaim({ collectionId, productId, … })` |
| `products.admin.get(collectionId, productId)` | `products.admin.get(productId, { collectionId })` |
| `products.admin.list(collectionId, options)` | `products.admin.list({ collectionId, … })` |
| `products.admin.search(collectionId, body)` | `products.admin.search({ collectionId, … })` |
| `products.admin.listAssets(collectionId, productId, options)` | `products.admin.listAssets({ collectionId, productId, … })` |
| `app.records.create(collectionId, appId, input)` | `app.records.create({ collectionId, appId, … })` |
| `app.records.query(collectionId, appId, body)` | `app.records.query({ collectionId, appId, … })` |
| `app.records.queryFields(collectionId, appId)` | `app.records.queryFields({ collectionId, appId })` |
| `app.records.list(collectionId, appId, params)` | `app.records.list({ collectionId, appId, … })` |
| `app.records.get(collectionId, appId, recordId)` | `app.records.get(recordId, { collectionId, appId })` |
| `app.records.update(collectionId, appId, recordId, input)` | `app.records.update(recordId, { collectionId, appId, … })` |
| `app.records.updateWithToken(collectionId, appId, recordId, data, editToken)` | `app.records.updateWithToken(recordId, { collectionId, appId, data, editToken })` |
| `app.records.remove(collectionId, appId, recordId)` | `app.records.remove(recordId, { collectionId, appId })` |
| `app.records.aggregate(collectionId, appId, request)` | `app.records.aggregate({ collectionId, appId, … })` |
| `app.records.restore(collectionId, appId, recordId)` | `app.records.restore(recordId, { collectionId, appId })` |
| `app.records.upsert(collectionId, appId, input)` | `app.records.upsert({ collectionId, appId, … })` |
| `app.records.match(collectionId, appId, input)` | `app.records.match({ collectionId, appId, … })` |
| `app.records.bulkUpsert(collectionId, appId, records)` | `app.records.bulkUpsert({ collectionId, appId, records })` |
| `app.records.bulkDelete(collectionId, appId, input)` | `app.records.bulkDelete({ collectionId, appId, … })` |
| `app.records.resolveAll(collectionId, appId, input)` | `app.records.resolveAll({ collectionId, appId, … })` |
| `app.records.previewRule(collectionId, appId, input)` | `app.records.previewRule({ collectionId, appId, … })` |
| `app.records.admin.create(collectionId, appId, input)` | `app.records.admin.create({ collectionId, appId, … })` |
| `app.records.admin.list(collectionId, appId, params)` | `app.records.admin.list({ collectionId, appId, … })` |
| `app.records.admin.get(collectionId, appId, recordId)` | `app.records.admin.get(recordId, { collectionId, appId })` |
| `app.records.admin.update(collectionId, appId, recordId, input)` | `app.records.admin.update(recordId, { collectionId, appId, … })` |
| `app.records.admin.match(collectionId, appId, input)` | `app.records.admin.match({ collectionId, appId, … })` |
| `app.records.admin.resolveAll(collectionId, appId, input)` | `app.records.admin.resolveAll({ collectionId, appId, … })` |
| `proofs.query(collectionId, body)` | `proofs.query({ collectionId, … })` |
| `proofs.queryFields(collectionId)` | `proofs.queryFields({ collectionId })` |
| `proofs.get(collectionId, productId, proofId, include)` | `proofs.get(proofId, { collectionId, productId, include })` |
| `proofs.list(collectionId, options)` | `proofs.list({ collectionId, … })` |
| `proofs.create(collectionId, productId, request)` | `proofs.create({ collectionId, productId, … })` |
| `proofs.update(collectionId, productId, proofId, values)` | `proofs.update(proofId, { collectionId, productId, … })` |
| `proofs.updateValues(collectionId, productId, proofId, values)` | `proofs.updateValues(proofId, { collectionId, productId, values })` |
| `proofs.claim(collectionId, productId, proofId, values)` | `proofs.claim(proofId, { collectionId, productId, … })` |
| `proofs.claimProduct(collectionId, productId, values)` | `proofs.claimProduct({ collectionId, productId, … })` |
| `proofs.remove(collectionId, productId, proofId)` | `proofs.remove(proofId, { collectionId, productId })` |
| `proofs.listByUser(collectionId, userId, options)` | `proofs.listByUser({ collectionId, userId, … })` |
| `proofs.listByProduct(collectionId, productId, options)` | `proofs.listByProduct({ collectionId, productId, … })` |
| `proofs.listForProduct(collectionId, productId, query)` | `proofs.listForProduct({ collectionId, productId, … })` |
| `proofs.listByBatch(collectionId, productId, batchId, options)` | `proofs.listByBatch({ collectionId, productId, batchId, … })` |
| `proofs.migrate(collectionId, productId, proofId, data)` | `proofs.migrate(proofId, { collectionId, productId, … })` |
| `proofs.createGrant(collectionId, productId, proofId, options)` | `proofs.createGrant({ collectionId, productId, proofId, … })` |
| `proofs.listGrants(collectionId, productId, proofId, options)` | `proofs.listGrants({ collectionId, productId, proofId, … })` |
| `proofs.revokeGrant(collectionId, productId, proofId, grantId)` | `proofs.revokeGrant(grantId, { collectionId, productId, proofId })` |
| `proofs.redeemGrant(collectionId, productId, proofId, token, options)` | `proofs.redeemGrant(proofId, { collectionId, productId, token, … })` |
| `proofs.transfer(collectionId, productId, proofId, options)` | `proofs.transfer(proofId, { collectionId, productId, … })` |
| `proofs.acceptTransfer(collectionId, productId, proofId, options)` | `proofs.acceptTransfer(proofId, { collectionId, productId, … })` |
| `proofs.cancelTransfer(collectionId, productId, proofId, options)` | `proofs.cancelTransfer(proofId, { collectionId, productId, … })` |
| `proofs.getTransfer(collectionId, productId, proofId)` | `proofs.getTransfer(proofId, { collectionId, productId })` |
| `proofs.admin.get(collectionId, productId, proofId, include)` | `proofs.admin.get(proofId, { collectionId, productId, include })` |
| `collections.checkHubAvailability(collectionId, name)` | `collections.checkHubAvailability(collectionId, { name })` |
| `collections.claimHub(collectionId, hubName)` | `collections.claimHub(collectionId, { hubName })` |
| `collections.registerDomain(collectionId, domain, target)` | `collections.registerDomain(collectionId, { domain, target })` |
| `collections.getDomainStatus(collectionId, target)` | `collections.getDomainStatus(collectionId, { target })` |
| `collections.releaseDomain(collectionId, domain)` | `collections.releaseDomain(collectionId, { domain })` |
| `collections.getSettings(collectionId, settingGroup)` | `collections.getSettings(collectionId, { settingGroup })` |
| `collections.updateSettings(collectionId, settingGroup, settings)` | `collections.updateSettings(collectionId, { settingGroup, settings })` |
| `collections.listSerials(collectionId, startIndex, count)` | `collections.listSerials({ collectionId, startIndex, count })` |
| `collections.getBySerial(collectionId, codeId)` | `collections.getBySerial(codeId, { collectionId })` |
| `collections.assignSN(collectionId, codeId, value)` | `collections.assignSN(codeId, { collectionId, value })` |
| `collections.listUsers(collectionId, options)` | `collections.listUsers({ collectionId, … })` |
| `collections.setUserAccess(collectionId, userId, access)` | `collections.setUserAccess(userId, { collectionId, access })` |
| `collections.admin.getSettings(collectionId, settingGroup)` | `collections.admin.getSettings(collectionId, { settingGroup })` |
| `assets.getForCollection(collectionId, assetId)` | `assets.getForCollection(assetId, { collectionId })` |
| `assets.listForCollection(collectionId, options)` | `assets.listForCollection({ collectionId, … })` |
| `assets.getForProduct(collectionId, productId, assetId)` | `assets.getForProduct(assetId, { collectionId, productId })` |
| `assets.listForProduct(collectionId, productId, options)` | `assets.listForProduct({ collectionId, productId, … })` |
| `assets.getForProof(collectionId, productId, proofId, assetId)` | `assets.getForProof(assetId, { collectionId, productId, proofId })` |
| `assets.listForProof(collectionId, productId, proofId, appId, options)` | `assets.listForProof({ collectionId, productId, proofId, appId, … })` |
| `assets.ensureAssetUrl(collectionId, assetId)` | `assets.ensureAssetUrl(assetId, { collectionId })` |
| `assets.admin.get(collectionId, assetId)` | `assets.admin.get(assetId, { collectionId })` |
| `assets.admin.restore(collectionId, assetId)` | `assets.admin.restore(assetId, { collectionId })` |
| `assets.admin.link(collectionId, assetId, options)` | `assets.admin.link(assetId, { collectionId, purpose })` |
| `appConfiguration.listWidgets(collectionId, options)` | `appConfiguration.listWidgets({ collectionId, … })` |
| `appConfiguration.isFeatureEnabled(collectionId, flag, options)` | `appConfiguration.isFeatureEnabled(flag, { collectionId, … })` |
| `appConfiguration.isFeatureEnabledSync(collectionId, flag)` | `appConfiguration.isFeatureEnabledSync(flag, { collectionId })` |
| `appConfiguration.isEnabled(collectionId, key, options)` | `appConfiguration.isEnabled(key, { collectionId, … })` |
| `appConfiguration.isEnabledSync(collectionId, key)` | `appConfiguration.isEnabledSync(key, { collectionId })` |
| `app.options.list(collectionId, appId, source, opts)` | `app.options.list({ collectionId, appId, source, … })` |
| `app.options.setList(collectionId, appId, listId, values)` | `app.options.setList(listId, { collectionId, appId, values })` |
| `app.options.admin.list(collectionId, appId, source, opts)` | `app.options.admin.list({ collectionId, appId, source, … })` |
| `app.cases.create(collectionId, appId, input)` | `app.cases.create({ collectionId, appId, … })` |
| `app.cases.list(collectionId, appId, params)` | `app.cases.list({ collectionId, appId, … })` |
| `app.cases.get(collectionId, appId, caseId)` | `app.cases.get(caseId, { collectionId, appId })` |
| `app.cases.update(collectionId, appId, caseId, input)` | `app.cases.update(caseId, { collectionId, appId, … })` |
| `app.cases.remove(collectionId, appId, caseId)` | `app.cases.remove(caseId, { collectionId, appId })` |
| `app.cases.aggregate(collectionId, appId, request)` | `app.cases.aggregate({ collectionId, appId, … })` |
| `app.cases.summary(collectionId, appId, request)` | `app.cases.summary({ collectionId, appId, … })` |
| `app.cases.appendHistory(collectionId, appId, caseId, input)` | `app.cases.appendHistory(caseId, { collectionId, appId, … })` |
| `app.cases.related(collectionId, appId, caseId)` | `app.cases.related(caseId, { collectionId, appId })` |
| `app.cases.admin.create(collectionId, appId, input)` | `app.cases.admin.create({ collectionId, appId, … })` |
| `app.cases.admin.list(collectionId, appId, params)` | `app.cases.admin.list({ collectionId, appId, … })` |
| `app.cases.admin.get(collectionId, appId, caseId)` | `app.cases.admin.get(caseId, { collectionId, appId })` |
| `app.cases.admin.update(collectionId, appId, caseId, input)` | `app.cases.admin.update(caseId, { collectionId, appId, … })` |
| `app.threads.create(collectionId, appId, input)` | `app.threads.create({ collectionId, appId, … })` |
| `app.threads.list(collectionId, appId, params)` | `app.threads.list({ collectionId, appId, … })` |
| `app.threads.get(collectionId, appId, threadId)` | `app.threads.get(threadId, { collectionId, appId })` |
| `app.threads.update(collectionId, appId, threadId, input)` | `app.threads.update(threadId, { collectionId, appId, … })` |
| `app.threads.remove(collectionId, appId, threadId)` | `app.threads.remove(threadId, { collectionId, appId })` |
| `app.threads.reply(collectionId, appId, threadId, input)` | `app.threads.reply(threadId, { collectionId, appId, … })` |
| `app.threads.removeReply(collectionId, appId, threadId, replyId)` | `app.threads.removeReply(replyId, { collectionId, appId, threadId })` |
| `app.threads.aggregate(collectionId, appId, request)` | `app.threads.aggregate({ collectionId, appId, … })` |
| `app.threads.admin.create(collectionId, appId, input)` | `app.threads.admin.create({ collectionId, appId, … })` |
| `app.threads.admin.list(collectionId, appId, params)` | `app.threads.admin.list({ collectionId, appId, … })` |
| `app.threads.admin.get(collectionId, appId, threadId)` | `app.threads.admin.get(threadId, { collectionId, appId })` |
| `app.threads.admin.update(collectionId, appId, threadId, input)` | `app.threads.admin.update(threadId, { collectionId, appId, … })` |
| `app.threads.admin.reply(collectionId, appId, threadId, input)` | `app.threads.admin.reply(threadId, { collectionId, appId, … })` |
| `facets.list(collectionId, params)` | `facets.list({ collectionId, … })` |
| `facets.create(collectionId, data)` | `facets.create({ collectionId, … })` |
| `facets.get(collectionId, facetKey, params)` | `facets.get(facetKey, { collectionId, … })` |
| `facets.update(collectionId, facetKey, data)` | `facets.update(facetKey, { collectionId, … })` |
| `facets.remove(collectionId, facetKey)` | `facets.remove(facetKey, { collectionId })` |
| `facets.listValues(collectionId, facetKey, params)` | `facets.listValues({ collectionId, facetKey, … })` |
| `facets.createValue(collectionId, facetKey, data)` | `facets.createValue({ collectionId, facetKey, … })` |
| `facets.getValue(collectionId, facetKey, valueKey, params)` | `facets.getValue(valueKey, { collectionId, facetKey, … })` |
| `facets.updateValue(collectionId, facetKey, valueKey, data)` | `facets.updateValue(valueKey, { collectionId, facetKey, … })` |
| `facets.removeValue(collectionId, facetKey, valueKey)` | `facets.removeValue(valueKey, { collectionId, facetKey })` |
| `facets.counts(collectionId, body)` | `facets.counts({ collectionId, … })` |
| `facets.publicList(collectionId, params)` | `facets.publicList({ collectionId, … })` |
| `facets.publicGet(collectionId, facetKey, params)` | `facets.publicGet(facetKey, { collectionId, … })` |
| `facets.publicListValues(collectionId, facetKey, options)` | `facets.publicListValues({ collectionId, facetKey, … })` |
| `facets.publicGetValue(collectionId, facetKey, valueKey)` | `facets.publicGetValue(valueKey, { collectionId, facetKey })` |
| `facets.publicCounts(collectionId, body)` | `facets.publicCounts({ collectionId, … })` |
| `batches.get(collectionId, productId, batchId)` | `batches.get(batchId, { collectionId, productId })` |
| `batches.list(collectionId, productId, options)` | `batches.list({ collectionId, productId, … })` |
| `batches.create(collectionId, productId, data)` | `batches.create({ collectionId, productId, … })` |
| `batches.update(collectionId, productId, batchId, data)` | `batches.update(batchId, { collectionId, productId, … })` |
| `batches.remove(collectionId, productId, batchId)` | `batches.remove(batchId, { collectionId, productId })` |
| `batches.publicGet(collectionId, productId, batchId)` | `batches.publicGet(batchId, { collectionId, productId })` |
| `batches.listSerials(collectionId, productId, batchId, startIndex, count)` | `batches.listSerials({ collectionId, productId, batchId, startIndex, count })` |
| `batches.getBySerial(collectionId, productId, batchId, codeId)` | `batches.getBySerial(codeId, { collectionId, productId, batchId })` |
| `batches.searchInCollection(collectionId, params)` | `batches.searchInCollection({ collectionId, … })` |
| `batches.resolve(collectionId, batchId)` | `batches.resolve({ collectionId, batchId })` |
| `batches.listTags(collectionId, batchId, claimSetId, options)` | `batches.listTags({ collectionId, batchId, claimSetId, … })` |
| `variants.get(collectionId, productId, variantId)` | `variants.get(variantId, { collectionId, productId })` |
| `variants.list(collectionId, productId, options)` | `variants.list({ collectionId, productId, … })` |
| `variants.create(collectionId, productId, data)` | `variants.create({ collectionId, productId, … })` |
| `variants.update(collectionId, productId, variantId, data)` | `variants.update(variantId, { collectionId, productId, … })` |
| `variants.remove(collectionId, productId, variantId)` | `variants.remove(variantId, { collectionId, productId })` |
| `variants.publicGet(collectionId, productId, variantId)` | `variants.publicGet(variantId, { collectionId, productId })` |
| `variants.listSerials(collectionId, productId, variantId, startIndex, count)` | `variants.listSerials({ collectionId, productId, variantId, startIndex, count })` |
| `variants.getBySerial(collectionId, productId, variantId, codeId)` | `variants.getBySerial(codeId, { collectionId, productId, variantId })` |
| `conditions.list(collectionId, options)` | `conditions.list({ collectionId, … })` |
| `conditions.get(collectionId, conditionId)` | `conditions.get(conditionId, { collectionId })` |
| `conditions.create(collectionId, data)` | `conditions.create({ collectionId, … })` |
| `conditions.update(collectionId, conditionId, data)` | `conditions.update(conditionId, { collectionId, … })` |
| `conditions.remove(collectionId, conditionId)` | `conditions.remove(conditionId, { collectionId })` |
| `conditions.admin.list(collectionId, options)` | `conditions.admin.list({ collectionId, … })` |
| `conditions.admin.get(collectionId, conditionId)` | `conditions.admin.get(conditionId, { collectionId })` |
| `walletPasses.addLinks(collectionId, ref, opts)` | `walletPasses.addLinks({ collectionId, ref, … })` |
| `walletPasses.mine(collectionId, options)` | `walletPasses.mine({ collectionId, … })` |
| `walletPasses.list(collectionId, query)` | `walletPasses.list({ collectionId, … })` |
| `walletPasses.get(collectionId, passId)` | `walletPasses.get(passId, { collectionId })` |
| `walletPasses.byCode(collectionId, code)` | `walletPasses.byCode(code, { collectionId })` |
| `walletPasses.issue(collectionId, input)` | `walletPasses.issue({ collectionId, … })` |
| `walletPasses.update(collectionId, passId, fields)` | `walletPasses.update(passId, { collectionId, … })` |
| `walletPasses.voidPass(collectionId, passId, reason)` | `walletPasses.voidPass(passId, { collectionId, reason })` |
| `walletPasses.messageAll(collectionId, ref, msg)` | `walletPasses.messageAll({ collectionId, ref, … })` |
| `walletPasses.message(collectionId, passId, msg)` | `walletPasses.message(passId, { collectionId, … })` |
| `bookings.create(collectionId, appId, input)` | `bookings.create({ collectionId, appId, … })` |
| `bookings.list(collectionId, appId, params)` | `bookings.list({ collectionId, appId, … })` |
| `bookings.mine(collectionId, appId, params)` | `bookings.mine({ collectionId, appId, … })` |
| `bookings.get(collectionId, appId, bookingId, opts)` | `bookings.get(bookingId, { collectionId, appId, … })` |
| `bookings.update(collectionId, appId, bookingId, input)` | `bookings.update(bookingId, { collectionId, appId, … })` |
| `bookings.confirm(collectionId, appId, bookingId, opts)` | `bookings.confirm(bookingId, { collectionId, appId, … })` |
| `bookings.cancel(collectionId, appId, bookingId, opts)` | `bookings.cancel(bookingId, { collectionId, appId, … })` |
| `bookings.checkout(collectionId, appId, input)` | `bookings.checkout({ collectionId, appId, … })` |
| `bookings.bySession(collectionId, appId, sessionId)` | `bookings.bySession(sessionId, { collectionId, appId })` |
| `bookings.pay(collectionId, appId, bookingId, token)` | `bookings.pay(bookingId, { collectionId, appId, token })` |
| `bookings.refund(collectionId, appId, bookingId, opts)` | `bookings.refund(bookingId, { collectionId, appId, … })` |
| `bookings.extendHold(collectionId, appId, bookingId, holdMinutes)` | `bookings.extendHold(bookingId, { collectionId, appId, holdMinutes })` |
| `bookings.complete(collectionId, appId, bookingId)` | `bookings.complete(bookingId, { collectionId, appId })` |
| `bookings.noShow(collectionId, appId, bookingId)` | `bookings.noShow(bookingId, { collectionId, appId })` |
| `bookings.freebusy(collectionId, appId, q)` | `bookings.freebusy({ collectionId, appId, … })` |
| `bookings.message(collectionId, appId, input)` | `bookings.message({ collectionId, appId, … })` |
| `bookings.slots.create(collectionId, appId, input)` | `bookings.slots.create({ collectionId, appId, … })` |
| `bookings.slots.createMany(collectionId, appId, slots, opts)` | `bookings.slots.createMany({ collectionId, appId, slots, … })` |
| `bookings.slots.list(collectionId, appId, params)` | `bookings.slots.list({ collectionId, appId, … })` |
| `bookings.slots.get(collectionId, appId, slotId)` | `bookings.slots.get(slotId, { collectionId, appId })` |
| `bookings.slots.update(collectionId, appId, slotId, input)` | `bookings.slots.update(slotId, { collectionId, appId, … })` |
| `bookings.slots.cancel(collectionId, appId, slotId, input)` | `bookings.slots.cancel(slotId, { collectionId, appId, … })` |
| `bookings.slots.remove(collectionId, appId, slotId)` | `bookings.slots.remove(slotId, { collectionId, appId })` |
| `bookings.slots.admin.list(collectionId, appId, params)` | `bookings.slots.admin.list({ collectionId, appId, … })` |
| `bookings.slots.admin.get(collectionId, appId, slotId)` | `bookings.slots.admin.get(slotId, { collectionId, appId })` |
| `bookings.blocks.create(collectionId, appId, input)` | `bookings.blocks.create({ collectionId, appId, … })` |
| `bookings.blocks.list(collectionId, appId, params)` | `bookings.blocks.list({ collectionId, appId, … })` |
| `bookings.blocks.remove(collectionId, appId, blockId)` | `bookings.blocks.remove(blockId, { collectionId, appId })` |
| `bookings.admin.create(collectionId, appId, input)` | `bookings.admin.create({ collectionId, appId, … })` |
| `bookings.admin.get(collectionId, appId, bookingId, opts)` | `bookings.admin.get(bookingId, { collectionId, appId, … })` |
| `bookings.admin.confirm(collectionId, appId, bookingId, opts)` | `bookings.admin.confirm(bookingId, { collectionId, appId, … })` |
| `bookings.admin.cancel(collectionId, appId, bookingId, opts)` | `bookings.admin.cancel(bookingId, { collectionId, appId, … })` |
| `bookings.admin.freebusy(collectionId, appId, q)` | `bookings.admin.freebusy({ collectionId, appId, … })` |
| `memberships.plans(collectionId, options)` | `memberships.plans({ collectionId, … })` |
| `memberships.start(collectionId, input)` | `memberships.start({ collectionId, … })` |
| `memberships.mine(collectionId, options)` | `memberships.mine({ collectionId, … })` |
| `memberships.cancel(collectionId, subscriptionId)` | `memberships.cancel(subscriptionId, { collectionId })` |
| `memberships.resume(collectionId, subscriptionId)` | `memberships.resume(subscriptionId, { collectionId })` |
| `memberships.change(collectionId, subscriptionId, priceId)` | `memberships.change(subscriptionId, { collectionId, priceId })` |
| `memberships.renewal(collectionId, subscriptionId)` | `memberships.renewal(subscriptionId, { collectionId })` |
| `memberships.renew(collectionId, subscriptionId, input)` | `memberships.renew(subscriptionId, { collectionId, … })` |
| `memberships.billingLink(collectionId, subscriptionId, returnUrl)` | `memberships.billingLink(subscriptionId, { collectionId, returnUrl })` |
| `memberships.admin.listPlans(collectionId, params)` | `memberships.admin.listPlans({ collectionId, … })` |
| `memberships.admin.getPlan(collectionId, planId)` | `memberships.admin.getPlan(planId, { collectionId })` |
| `memberships.admin.createPlan(collectionId, input)` | `memberships.admin.createPlan({ collectionId, … })` |
| `memberships.admin.updatePlan(collectionId, planId, changes)` | `memberships.admin.updatePlan(planId, { collectionId, … })` |
| `memberships.admin.removePlan(collectionId, planId)` | `memberships.admin.removePlan(planId, { collectionId })` |
| `memberships.admin.setPrice(collectionId, planId, input)` | `memberships.admin.setPrice(planId, { collectionId, … })` |
| `memberships.admin.updatePrice(collectionId, priceId, changes)` | `memberships.admin.updatePrice(priceId, { collectionId, … })` |
| `memberships.admin.removePrice(collectionId, priceId)` | `memberships.admin.removePrice(priceId, { collectionId })` |
| `memberships.admin.list(collectionId, params)` | `memberships.admin.list({ collectionId, … })` |
| `memberships.admin.get(collectionId, subscriptionId)` | `memberships.admin.get(subscriptionId, { collectionId })` |
| `memberships.admin.grant(collectionId, input)` | `memberships.admin.grant({ collectionId, … })` |
| `memberships.admin.cancel(collectionId, subscriptionId, opts)` | `memberships.admin.cancel(subscriptionId, { collectionId, … })` |
| `memberships.admin.resume(collectionId, subscriptionId)` | `memberships.admin.resume(subscriptionId, { collectionId })` |
| `memberships.admin.change(collectionId, subscriptionId, priceId)` | `memberships.admin.change(subscriptionId, { collectionId, priceId })` |
| `memberships.admin.end(collectionId, subscriptionId)` | `memberships.admin.end(subscriptionId, { collectionId })` |
| `memberships.admin.extend(collectionId, subscriptionId, input)` | `memberships.admin.extend(subscriptionId, { collectionId, … })` |
| `memberships.admin.reapply(collectionId, subscriptionId)` | `memberships.admin.reapply(subscriptionId, { collectionId })` |
| `bookings.move(collectionId, appId, bookingId, input, opts)` | `bookings.move(bookingId, { collectionId, appId, editToken?, … })` |
| `bookings.admin.move(collectionId, appId, bookingId, input, opts)` | `bookings.admin.move(bookingId, { collectionId, appId, editToken?, … })` |
| `authKit.login(clientId, email, password, trustedDeviceToken)` | `authKit.login(clientId, { email, password, trustedDeviceToken })` |
| `authKit.googleLogin(clientId, idToken, trustedDeviceToken)` | `authKit.googleLogin(clientId, { idToken, trustedDeviceToken })` |
| `authKit.googleCodeLogin(clientId, code, redirectUri)` | `authKit.googleCodeLogin(clientId, { code, redirectUri })` |
| `authKit.linkedInLogin(clientId, code, redirectUri, trustedDeviceToken)` | `authKit.linkedInLogin(clientId, { code, redirectUri, trustedDeviceToken })` |
| `authKit.appleLogin(clientId, identityToken, opts)` | `authKit.appleLogin(clientId, { identityToken, … })` |
| `authKit.microsoftLogin(clientId, idToken, opts)` | `authKit.microsoftLogin(clientId, { idToken, … })` |
| `authKit.refreshToken(clientId, refreshToken)` | `authKit.refreshToken(clientId, { refreshToken })` |
| `authKit.logout(clientId, refreshToken)` | `authKit.logout(clientId, { refreshToken })` |
| `authKit.verifyMagicLink(clientId, token, trustedDeviceToken)` | `authKit.verifyMagicLink(clientId, { token, trustedDeviceToken })` |
| `authKit.sendPhoneCode(clientId, phoneNumber)` | `authKit.sendPhoneCode(clientId, { phoneNumber })` |
| `authKit.verifyPhoneCode(clientId, phoneNumber, code, trustedDeviceToken)` | `authKit.verifyPhoneCode(clientId, { phoneNumber, code, trustedDeviceToken })` |
| `authKit.verifyWhatsApp(clientId, token, phoneNumber)` | `authKit.verifyWhatsApp(clientId, { token, phoneNumber })` |
| `authKit.getWhatsAppStatus(clientId, token)` | `authKit.getWhatsAppStatus(clientId, { token })` |
| `authKit.exchangeWhatsAppSession(clientId, token, sessionKey, trustedDeviceToken)` | `authKit.exchangeWhatsAppSession(clientId, { token, sessionKey, trustedDeviceToken })` |
| `authKit.verifySms(clientId, token, phoneNumber)` | `authKit.verifySms(clientId, { token, phoneNumber })` |
| `authKit.upsertContact(clientId, body)` | `authKit.upsertContact({ clientId, … })` |
| `authKit.verifyResetToken(clientId, token)` | `authKit.verifyResetToken(clientId, { token })` |
| `authKit.completePasswordReset(clientId, token, newPassword)` | `authKit.completePasswordReset(clientId, { token, newPassword })` |
| `authKit.verifyEmail(clientId, token)` | `authKit.verifyEmail(clientId, { token })` |
| `authKit.changePassword(clientId, currentPassword, newPassword)` | `authKit.changePassword(clientId, { currentPassword, newPassword })` |
| `authKit.changeEmail(clientId, newEmail, password, redirectUrl)` | `authKit.changeEmail(clientId, { newEmail, password, redirectUrl })` |
| `authKit.verifyEmailChange(clientId, token)` | `authKit.verifyEmailChange(clientId, { token })` |
| `authKit.updatePhone(clientId, phoneNumber, verificationCode)` | `authKit.updatePhone(clientId, { phoneNumber, verificationCode })` |
| `authKit.removeAccount(clientId, password, confirmText)` | `authKit.removeAccount(clientId, { password, confirmText })` |
| `authKit.mfaChallengeSend(clientId, mfaSessionToken, factor)` | `authKit.mfaChallengeSend(clientId, { mfaSessionToken, factor })` |
| `authKit.mfaChallengeVerify(clientId, mfaSessionToken, code, trustDevice, deviceLabel)` | `authKit.mfaChallengeVerify(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })` |
| `authKit.mfaRecoveryCode(clientId, mfaSessionToken, code, trustDevice, deviceLabel)` | `authKit.mfaRecoveryCode(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })` |
| `authKit.confirmEmailMfa(clientId, mfaSessionToken, code)` | `authKit.confirmEmailMfa(clientId, { mfaSessionToken, code })` |
| `authKit.enrollSmsMfa(clientId, phoneNumber)` | `authKit.enrollSmsMfa(clientId, { phoneNumber })` |
| `authKit.confirmSmsMfa(clientId, mfaSessionToken, code)` | `authKit.confirmSmsMfa(clientId, { mfaSessionToken, code })` |
| `authKit.confirmTotpMfa(clientId, mfaSessionToken, code)` | `authKit.confirmTotpMfa(clientId, { mfaSessionToken, code })` |
| `authKit.generateMfaRecoveryCodes(clientId, password)` | `authKit.generateMfaRecoveryCodes(clientId, { password })` |
| `authKit.removeMfaFactor(clientId, factor, password)` | `authKit.removeMfaFactor(clientId, { factor, password })` |
| `authKit.listTrustedDevices(clientId, options)` | `authKit.listTrustedDevices({ clientId, … })` |
| `authKit.revokeTrustedDevice(clientId, id)` | `authKit.revokeTrustedDevice(id, { clientId })` |
| `authKit.get(collectionId, authKitId)` | `authKit.get(authKitId, { collectionId })` |
| `authKit.list(collectionId, options)` | `authKit.list({ collectionId, … })` |
| `authKit.create(collectionId, data)` | `authKit.create({ collectionId, … })` |
| `authKit.update(collectionId, authKitId, data)` | `authKit.update(authKitId, { collectionId, … })` |
| `authKit.setIdentity(collectionId, authKitId, body)` | `authKit.setIdentity(authKitId, { collectionId, … })` |
| `authKit.invite(collectionId, authKitId, body)` | `authKit.invite(authKitId, { collectionId, … })` |
| `authKit.settings(collectionId, authKitId)` | `authKit.settings(authKitId, { collectionId })` |
| `authKit.redirectDomains(collectionId, authKitId)` | `authKit.redirectDomains(authKitId, { collectionId })` |
| `authKit.secretEntryLink(collectionId, authKitId, name, opts)` | `authKit.secretEntryLink(authKitId, { collectionId, name, … })` |
| `authKit.setSecret(collectionId, authKitId, name, value)` | `authKit.setSecret(authKitId, { collectionId, name, value })` |
| `authKit.removeSecret(collectionId, authKitId, name)` | `authKit.removeSecret(authKitId, { collectionId, name })` |
| `authKit.previewEmail(collectionId, authKitId, kind, draft)` | `authKit.previewEmail(authKitId, { collectionId, kind, draft })` |
| `authKit.remove(collectionId, authKitId)` | `authKit.remove(authKitId, { collectionId })` |
| `claimSets.list(collectionId, options)` | `claimSets.list({ collectionId, … })` |
| `claimSets.get(claimSetId, collectionId)` | `claimSets.get(claimSetId, { collectionId })` |
| `claimSets.create(params, collectionId)` | `claimSets.create({ collectionId, … })` |
| `claimSets.update(claimSetId, params, collectionId)` | `claimSets.update(claimSetId, { collectionId, … })` |
| `claimSets.remove(claimSetId, collectionId)` | `claimSets.remove(claimSetId, { collectionId })` |
| `claimSets.listTags(claimSetId, collectionId, options)` | `claimSets.listTags({ claimSetId, collectionId, … })` |
| `claimSets.listAssignedTags(claimSetId, collectionId, options)` | `claimSets.listAssignedTags({ claimSetId, collectionId, … })` |
| `claimSets.createTag(claimSetId, data, collectionId)` | `claimSets.createTag({ claimSetId, collectionId, … })` |
| `claimSets.importTags(claimSetId, data, collectionId)` | `claimSets.importTags(claimSetId, { collectionId, … })` |
| `claimSets.getReport(collectionId, claimSetId)` | `claimSets.getReport(claimSetId, { collectionId })` |
| `contacts.query(collectionId, body)` | `contacts.query({ collectionId, … })` |
| `contacts.queryFields(collectionId)` | `contacts.queryFields({ collectionId })` |
| `contacts.create(collectionId, data)` | `contacts.create({ collectionId, … })` |
| `contacts.list(collectionId, params)` | `contacts.list({ collectionId, … })` |
| `contacts.get(collectionId, contactId, params)` | `contacts.get(contactId, { collectionId, … })` |
| `contacts.update(collectionId, contactId, data)` | `contacts.update(contactId, { collectionId, … })` |
| `contacts.remove(collectionId, contactId)` | `contacts.remove(contactId, { collectionId })` |
| `contacts.resolve(collectionId, params)` | `contacts.resolve({ collectionId, … })` |
| `contacts.upsert(collectionId, data)` | `contacts.upsert({ collectionId, … })` |
| `contacts.publicUpsert(collectionId, data)` | `contacts.publicUpsert({ collectionId, … })` |
| `contacts.listDuplicates(collectionId, params)` | `contacts.listDuplicates({ collectionId, … })` |
| `contacts.merge(collectionId, keepContactId, fromContactId)` | `contacts.merge(keepContactId, { collectionId, fromContactId })` |
| `contacts.linkLogin(collectionId, userId)` | `contacts.linkLogin(userId, { collectionId })` |
| `contacts.getUser(collectionId, userId)` | `contacts.getUser(userId, { collectionId })` |
| `knowledge.listSets(collectionId, options)` | `knowledge.listSets({ collectionId, … })` |
| `knowledge.upsertSet(collectionId, body)` | `knowledge.upsertSet({ collectionId, … })` |
| `knowledge.getSet(collectionId, set)` | `knowledge.getSet(set, { collectionId })` |
| `knowledge.updateSet(collectionId, set, body)` | `knowledge.updateSet(set, { collectionId, … })` |
| `knowledge.removeSet(collectionId, set)` | `knowledge.removeSet(set, { collectionId })` |
| `knowledge.listSources(collectionId, set, options)` | `knowledge.listSources({ collectionId, set, … })` |
| `knowledge.addSource(collectionId, set, body)` | `knowledge.addSource(set, { collectionId, … })` |
| `knowledge.updateSource(collectionId, sourceId, body)` | `knowledge.updateSource(sourceId, { collectionId, … })` |
| `knowledge.removeSource(collectionId, sourceId)` | `knowledge.removeSource(sourceId, { collectionId })` |
| `knowledge.reindex(collectionId, sourceId, opts)` | `knowledge.reindex(sourceId, { collectionId, … })` |
| `knowledge.upsertDocuments(collectionId, sourceId, documents)` | `knowledge.upsertDocuments({ collectionId, sourceId, documents })` |
| `knowledge.removeDocuments(collectionId, sourceId, refs)` | `knowledge.removeDocuments(sourceId, { collectionId, refs })` |
| `knowledge.search(collectionId, body)` | `knowledge.search({ collectionId, … })` |
| `knowledge.publicSearch(collectionId, body)` | `knowledge.publicSearch({ collectionId, … })` |
| `orders.create(collectionId, data)` | `orders.create({ collectionId, … })` |
| `orders.get(collectionId, orderId, params)` | `orders.get(orderId, { collectionId, … })` |
| `orders.update(collectionId, orderId, data)` | `orders.update(orderId, { collectionId, … })` |
| `orders.remove(collectionId, orderId)` | `orders.remove(orderId, { collectionId })` |
| `orders.list(collectionId, params)` | `orders.list({ collectionId, … })` |
| `orders.listItems(collectionId, orderId, params)` | `orders.listItems({ collectionId, orderId, … })` |
| `orders.addItems(collectionId, orderId, data)` | `orders.addItems(orderId, { collectionId, … })` |
| `orders.lineDone(collectionId, orderId, itemId, by)` | `orders.lineDone(itemId, { collectionId, orderId, by })` |
| `orders.removeItems(collectionId, orderId, data)` | `orders.removeItems(orderId, { collectionId, … })` |
| `orders.search(collectionId, data)` | `orders.search({ collectionId, … })` |
| `orders.getAnalytics(collectionId, orderId)` | `orders.getAnalytics(orderId, { collectionId })` |
| `orders.listTimeline(collectionId, orderId, params)` | `orders.listTimeline({ collectionId, orderId, … })` |
| `orders.listLocationHistory(collectionId, orderId, params)` | `orders.listLocationHistory({ collectionId, orderId, … })` |
| `attestations.create(collectionId, data)` | `attestations.create({ collectionId, … })` |
| `attestations.createBatch(collectionId, items)` | `attestations.createBatch({ collectionId, items })` |
| `attestations.list(collectionId, params)` | `attestations.list({ collectionId, … })` |
| `attestations.publicList(collectionId, params)` | `attestations.publicList({ collectionId, … })` |
| `attestations.publicCreate(collectionId, data)` | `attestations.publicCreate({ collectionId, … })` |
| `attestations.moderate(collectionId, attestationId, input)` | `attestations.moderate(attestationId, { collectionId, … })` |
| `attestations.publicContainerList(collectionId, containerId, params)` | `attestations.publicContainerList({ collectionId, containerId, … })` |
| `attestations.publicContainerSummary(collectionId, containerId, params)` | `attestations.publicContainerSummary(containerId, { collectionId, … })` |
| `attestations.publicContainerLatest(collectionId, containerId)` | `attestations.publicContainerLatest(containerId, { collectionId })` |
| `attestations.publicContainerTreeSummary(collectionId, containerId, params)` | `attestations.publicContainerTreeSummary(containerId, { collectionId, … })` |
| `attestations.publicContainerTreeLatest(collectionId, containerId, params)` | `attestations.publicContainerTreeLatest(containerId, { collectionId, … })` |
| `containers.create(collectionId, data)` | `containers.create({ collectionId, … })` |
| `containers.list(collectionId, params)` | `containers.list({ collectionId, … })` |
| `containers.listForItem(collectionId, params)` | `containers.listForItem({ collectionId, … })` |
| `containers.get(collectionId, containerId, params)` | `containers.get(containerId, { collectionId, … })` |
| `containers.update(collectionId, containerId, data)` | `containers.update(containerId, { collectionId, … })` |
| `containers.remove(collectionId, containerId)` | `containers.remove(containerId, { collectionId })` |
| `containers.listItems(collectionId, containerId, params)` | `containers.listItems({ collectionId, containerId, … })` |
| `containers.addItems(collectionId, containerId, data)` | `containers.addItems(containerId, { collectionId, … })` |
| `containers.removeItems(collectionId, containerId, data)` | `containers.removeItems(containerId, { collectionId, … })` |
| `containers.publicList(collectionId, params)` | `containers.publicList({ collectionId, … })` |
| `containers.publicGet(collectionId, containerId, params)` | `containers.publicGet(containerId, { collectionId, … })` |
| `containers.publicListItems(collectionId, containerId, options)` | `containers.publicListItems({ collectionId, containerId, … })` |
| `lots.create(collectionId, lot)` | `lots.create({ collectionId, … })` |
| `lots.list(collectionId, params)` | `lots.list({ collectionId, … })` |
| `lots.get(collectionId, lotId, opts)` | `lots.get(lotId, { collectionId, … })` |
| `lots.getByNumber(collectionId, lotNumber, opts)` | `lots.getByNumber(lotNumber, { collectionId, … })` |
| `lots.update(collectionId, lotId, lot)` | `lots.update(lotId, { collectionId, … })` |
| `lots.remove(collectionId, lotId)` | `lots.remove(lotId, { collectionId })` |
| `lots.archive(collectionId, lotId)` | `lots.archive(lotId, { collectionId })` |
| `lots.restore(collectionId, lotId)` | `lots.restore(lotId, { collectionId })` |
| `lots.resolve(collectionId, lotId)` | `lots.resolve({ collectionId, lotId })` |
| `lots.listProducts(collectionId, lotId, opts)` | `lots.listProducts({ collectionId, lotId, … })` |
| `lots.publicList(collectionId, params)` | `lots.publicList({ collectionId, … })` |
| `lots.publicGet(collectionId, lotId)` | `lots.publicGet(lotId, { collectionId })` |
| `lots.publicGetByNumber(collectionId, lotNumber)` | `lots.publicGetByNumber(lotNumber, { collectionId })` |
| `lots.publicListProducts(collectionId, lotId, opts)` | `lots.publicListProducts({ collectionId, lotId, … })` |
| `loyalty.list(collectionId, params)` | `loyalty.list({ collectionId, … })` |
| `loyalty.get(collectionId, schemeId)` | `loyalty.get(schemeId, { collectionId })` |
| `loyalty.create(collectionId, body)` | `loyalty.create({ collectionId, … })` |
| `loyalty.update(collectionId, schemeId, body)` | `loyalty.update(schemeId, { collectionId, … })` |
| `loyalty.remove(collectionId, schemeId)` | `loyalty.remove(schemeId, { collectionId })` |
| `loyalty.listEarningRules(collectionId, schemeId, options)` | `loyalty.listEarningRules({ collectionId, schemeId, … })` |
| `loyalty.getEarningRule(collectionId, schemeId, ruleId)` | `loyalty.getEarningRule(ruleId, { collectionId, schemeId })` |
| `loyalty.createEarningRule(collectionId, schemeId, body)` | `loyalty.createEarningRule({ collectionId, schemeId, … })` |
| `loyalty.updateEarningRule(collectionId, schemeId, ruleId, body)` | `loyalty.updateEarningRule(ruleId, { collectionId, schemeId, … })` |
| `loyalty.removeEarningRule(collectionId, schemeId, ruleId)` | `loyalty.removeEarningRule(ruleId, { collectionId, schemeId })` |
| `loyalty.listMembers(collectionId, schemeId, params)` | `loyalty.listMembers({ collectionId, schemeId, … })` |
| `loyalty.getMember(collectionId, schemeId, contactId)` | `loyalty.getMember(contactId, { collectionId, schemeId })` |
| `loyalty.recordTransaction(collectionId, schemeId, contactId, body)` | `loyalty.recordTransaction(contactId, { collectionId, schemeId, … })` |
| `loyalty.listMemberHistory(collectionId, schemeId, contactId, params)` | `loyalty.listMemberHistory({ collectionId, schemeId, contactId, … })` |
| `loyalty.publicList(collectionId, options)` | `loyalty.publicList({ collectionId, … })` |
| `loyalty.publicGet(collectionId, schemeId)` | `loyalty.publicGet(schemeId, { collectionId })` |
| `loyalty.publicListEarningRules(collectionId, schemeId, options)` | `loyalty.publicListEarningRules({ collectionId, schemeId, … })` |
| `loyalty.publicListMine(collectionId, options)` | `loyalty.publicListMine({ collectionId, … })` |
| `loyalty.publicGetMine(collectionId, schemeId)` | `loyalty.publicGetMine(schemeId, { collectionId })` |
| `loyalty.publicListMineHistory(collectionId, schemeId, params)` | `loyalty.publicListMineHistory({ collectionId, schemeId, … })` |
| `integrations.listFlows(collectionId, query)` | `integrations.listFlows({ collectionId, … })` |
| `integrations.listRecordTypes(collectionId)` | `integrations.listRecordTypes({ collectionId })` |
| `integrations.createFlow(collectionId, input)` | `integrations.createFlow({ collectionId, … })` |
| `integrations.getFlow(collectionId, id)` | `integrations.getFlow(id, { collectionId })` |
| `integrations.updateFlow(collectionId, id, input)` | `integrations.updateFlow(id, { collectionId, … })` |
| `integrations.removeFlow(collectionId, id)` | `integrations.removeFlow(id, { collectionId })` |
| `integrations.runFlow(collectionId, id, options)` | `integrations.runFlow(id, { collectionId, … })` |
| `integrations.listRuns(collectionId, flowId, query)` | `integrations.listRuns({ collectionId, flowId, … })` |
| `integrations.getRun(collectionId, flowId, runId)` | `integrations.getRun(runId, { collectionId, flowId })` |
| `integrations.listRunItems(collectionId, flowId, runId, query)` | `integrations.listRunItems({ collectionId, flowId, runId, … })` |
| `integrations.listEntityRuns(collectionId, entityId, query)` | `integrations.listEntityRuns({ collectionId, entityId, … })` |
| `integrations.getLogging(collectionId, connectionId)` | `integrations.getLogging(connectionId, { collectionId })` |
| `integrations.setLogging(collectionId, connectionId, input)` | `integrations.setLogging(connectionId, { collectionId, … })` |
| `integrations.listFailed(collectionId, flowId, query)` | `integrations.listFailed({ collectionId, flowId, … })` |
| `integrations.retryFailed(collectionId, flowId, ids)` | `integrations.retryFailed(flowId, { collectionId, ids })` |
| `integrations.getFlowHealth(collectionId, flowId)` | `integrations.getFlowHealth(flowId, { collectionId })` |
| `integrations.getProductLineage(collectionId, productId, opts)` | `integrations.getProductLineage(productId, { collectionId, … })` |
| `integrations.resumeFlow(collectionId, flowId)` | `integrations.resumeFlow(flowId, { collectionId })` |
| `integrations.cancelLogging(collectionId, connectionId)` | `integrations.cancelLogging(connectionId, { collectionId })` |
| `integrations.listConnectors(collectionId)` | `integrations.listConnectors({ collectionId })` |
| `integrations.setConnectorInstallation(collectionId, appId, input)` | `integrations.setConnectorInstallation(appId, { collectionId, … })` |
| `integrations.startConnectorConnect(collectionId, appId, opts)` | `integrations.startConnectorConnect(appId, { collectionId, … })` |
| `integrations.completeConnectorConnect(collectionId, appId, connectionId)` | `integrations.completeConnectorConnect(appId, { collectionId, connectionId })` |
| `integrations.disconnectConnector(collectionId, appId)` | `integrations.disconnectConnector(appId, { collectionId })` |
| `integrations.setConnectorOAuthApp(collectionId, appId, input)` | `integrations.setConnectorOAuthApp(appId, { collectionId, … })` |
| `integrations.removeConnectorOAuthApp(collectionId, appId)` | `integrations.removeConnectorOAuthApp(appId, { collectionId })` |
| `integrations.runConnectorStep(collectionId, appId, step, input)` | `integrations.runConnectorStep(appId, { collectionId, step, … })` |
| `integrations.runConnectorAction(collectionId, appId, action, input)` | `integrations.runConnectorAction(appId, { collectionId, action, … })` |
| `integrations.listConnectorActions(collectionId, appId)` | `integrations.listConnectorActions({ collectionId, appId })` |
| `integrations.callConnectorAction(collectionId, appId, action, input)` | `integrations.callConnectorAction(appId, { collectionId, action, … })` |
| `contacts.erase(collectionId, contactId)` | `contacts.erase(contactId, { collectionId })` |
| `userAppData.setConfig(appId, config)` | `userAppData.setConfig(appId, { config })` |
| `userAppData.list(appId, options)` | `userAppData.list({ appId, … })` |
| `userAppData.get(appId, itemId)` | `userAppData.get(itemId, { appId })` |
| `userAppData.set(appId, item)` | `userAppData.set({ appId, item })` |
| `userAppData.remove(appId, itemId)` | `userAppData.remove(itemId, { appId })` |
| `auth.login(email, password)` | `auth.login({ email, password })` |
| `auth.requestPublicJWT(collectionId, productId, proofId)` | `auth.requestPublicJWT(proofId, { collectionId, productId })` |
| `forms.get(collectionId, formId)` | `forms.get(formId, { collectionId })` |
| `forms.list(collectionId, options)` | `forms.list({ collectionId, … })` |
| `forms.create(collectionId, data)` | `forms.create({ collectionId, … })` |
| `forms.update(collectionId, formId, data)` | `forms.update(formId, { collectionId, … })` |
| `forms.remove(collectionId, formId)` | `forms.remove(formId, { collectionId })` |
| `forms.admin.get(collectionId, formId)` | `forms.admin.get(formId, { collectionId })` |
| `forms.admin.list(collectionId, options)` | `forms.admin.list({ collectionId, … })` |
| `partners.getClaimSet(partnerId, claimSetId)` | `partners.getClaimSet(claimSetId, { partnerId })` |
| `partners.createClaimSet(partnerId, params)` | `partners.createClaimSet({ partnerId, … })` |
| `partners.resolveTags(partnerId, query)` | `partners.resolveTags({ partnerId, … })` |
| `partners.tagAttempts(partnerId, uid, options)` | `partners.tagAttempts({ partnerId, uid, … })` |
| `tagCodes.resolve(collectionId, tag)` | `tagCodes.resolve({ collectionId, … })` |
| `crates.list(collectionId, params)` | `crates.list({ collectionId, … })` |
| `crates.get(collectionId, crateId)` | `crates.get(crateId, { collectionId })` |
| `crates.create(collectionId, data)` | `crates.create({ collectionId, … })` |
| `crates.update(collectionId, crateId, data)` | `crates.update(crateId, { collectionId, … })` |
| `crates.remove(collectionId, crateId)` | `crates.remove(crateId, { collectionId })` |
| `comms.upsertConsent(collectionId, body)` | `comms.upsertConsent({ collectionId, … })` |
| `comms.upsertPreferences(collectionId, body)` | `comms.upsertPreferences({ collectionId, … })` |
| `comms.listMethods(collectionId, query)` | `comms.listMethods({ collectionId, … })` |
| `comms.resolveSubscriptions(collectionId, body)` | `comms.resolveSubscriptions({ collectionId, … })` |
| `comms.listByUser(collectionId, body)` | `comms.listByUser({ collectionId, … })` |
| `comms.listRecipientIds(collectionId, body)` | `comms.listRecipientIds({ collectionId, … })` |
| `comms.listRecipientsWithoutInteraction(collectionId, body)` | `comms.listRecipientsWithoutInteraction({ collectionId, … })` |
| `comms.listRecipientsWithInteraction(collectionId, body)` | `comms.listRecipientsWithInteraction({ collectionId, … })` |
| `comms.logBulkCommunicationEvents(collectionId, body)` | `comms.logBulkCommunicationEvents({ collectionId, … })` |
| `nfc.resolveTag(tagId)` | `nfc.resolveTag({ tagId })` |
| `broadcasts.create(collectionId, body)` | `broadcasts.create({ collectionId, … })` |
| `broadcasts.list(collectionId, query)` | `broadcasts.list({ collectionId, … })` |
| `broadcasts.get(collectionId, id)` | `broadcasts.get(id, { collectionId })` |
| `broadcasts.update(collectionId, id, body)` | `broadcasts.update(id, { collectionId, … })` |
| `broadcasts.remove(collectionId, id)` | `broadcasts.remove(id, { collectionId })` |
| `broadcasts.recipients(collectionId, id, query)` | `broadcasts.recipients({ collectionId, id, … })` |
| `broadcasts.preview(collectionId, id, body)` | `broadcasts.preview(id, { collectionId, … })` |
| `broadcasts.send(collectionId, id, body)` | `broadcasts.send(id, { collectionId, … })` |
| `broadcasts.sendTest(collectionId, id, body)` | `broadcasts.sendTest(id, { collectionId, … })` |
| `broadcasts.sendManual(collectionId, id, body)` | `broadcasts.sendManual(id, { collectionId, … })` |
| `jobs.list(collectionId, query)` | `jobs.list({ collectionId, … })` |
| `jobs.get(collectionId, jobId)` | `jobs.get(jobId, { collectionId })` |
| `jobs.status(collectionId, jobId)` | `jobs.status(jobId, { collectionId })` |
| `segments.create(collectionId, body)` | `segments.create({ collectionId, … })` |
| `segments.list(collectionId, query)` | `segments.list({ collectionId, … })` |
| `segments.get(collectionId, id)` | `segments.get(id, { collectionId })` |
| `segments.update(collectionId, id, body)` | `segments.update(id, { collectionId, … })` |
| `segments.remove(collectionId, id)` | `segments.remove(id, { collectionId })` |
| `segments.calculate(collectionId, id)` | `segments.calculate(id, { collectionId })` |
| `segments.recipients(collectionId, id, query)` | `segments.recipients({ collectionId, id, … })` |
| `userGroups.list(collectionId, options)` | `userGroups.list({ collectionId, … })` |
| `userGroups.get(collectionId, userGroupId)` | `userGroups.get(userGroupId, { collectionId })` |
| `userGroups.create(collectionId, data)` | `userGroups.create({ collectionId, … })` |
| `userGroups.update(collectionId, userGroupId, data)` | `userGroups.update(userGroupId, { collectionId, … })` |
| `userGroups.remove(collectionId, userGroupId)` | `userGroups.remove(userGroupId, { collectionId })` |
| `userGroups.members(collectionId, userGroupId, options)` | `userGroups.members({ collectionId, userGroupId, … })` |
| `userGroups.addMember(collectionId, userGroupId, who)` | `userGroups.addMember(userGroupId, { collectionId, … })` |
| `userGroups.removeMember(collectionId, userGroupId, userId)` | `userGroups.removeMember(userGroupId, { collectionId, userId })` |
| `userGroups.ofUser(collectionId, userId, options)` | `userGroups.ofUser({ collectionId, userId, … })` |
| `files.list(collectionId, query)` | `files.list({ collectionId, … })` |
| `files.create(collectionId, body)` | `files.create({ collectionId, … })` |
| `files.get(collectionId, fileId)` | `files.get(fileId, { collectionId })` |
| `files.read(collectionId, fileId, as)` | `files.read(fileId, { collectionId, as })` |
| `files.link(collectionId, fileId, minutes)` | `files.link(fileId, { collectionId, minutes })` |
| `files.extract(collectionId, fileId, body)` | `files.extract(fileId, { collectionId, … })` |
| `files.keep(collectionId, fileId)` | `files.keep(fileId, { collectionId })` |
| `files.remove(collectionId, fileId)` | `files.remove(fileId, { collectionId })` |
| `journeys.create(collectionId, body)` | `journeys.create({ collectionId, … })` |
| `journeys.list(collectionId, query)` | `journeys.list({ collectionId, … })` |
| `journeys.get(collectionId, id)` | `journeys.get(id, { collectionId })` |
| `journeys.update(collectionId, id, body)` | `journeys.update(id, { collectionId, … })` |
| `journeys.remove(collectionId, id)` | `journeys.remove(id, { collectionId })` |
| `journeysAnalytics.stats(collectionId, journeyId, body)` | `journeysAnalytics.stats(journeyId, { collectionId, … })` |
| `journeysAnalytics.recipients(collectionId, journeyId, stepId, body)` | `journeysAnalytics.recipients({ collectionId, journeyId, stepId, … })` |
| `journeysAnalytics.funnelReport(collectionId, journeyId, body)` | `journeysAnalytics.funnelReport(journeyId, { collectionId, … })` |
| `qr.resolveShortCode(shortId, code)` | `qr.resolveShortCode({ shortId, code })` |
| `templates.list(collectionId, options)` | `templates.list({ collectionId, … })` |
| `templates.get(collectionId, templateId)` | `templates.get(templateId, { collectionId })` |
| `templates.create(collectionId, data)` | `templates.create({ collectionId, … })` |
| `templates.update(collectionId, templateId, data)` | `templates.update(templateId, { collectionId, … })` |
| `templates.remove(collectionId, templateId)` | `templates.remove(templateId, { collectionId })` |
| `templates.uploadAsset(collectionId, templateId, file)` | `templates.uploadAsset(templateId, { collectionId, file })` |
| `templates.listAllowed(collectionId, options)` | `templates.listAllowed({ collectionId, … })` |
| `templates.publicGet(collectionId, templateId)` | `templates.publicGet(templateId, { collectionId })` |
| `templates.listAllowedGlobal(collectionId, options)` | `templates.listAllowedGlobal({ collectionId, … })` |
| `templates.render(collectionId, templateId, body)` | `templates.render(templateId, { collectionId, … })` |
| `interactions.listEvents(collectionId, body)` | `interactions.listEvents({ collectionId, … })` |
| `interactions.create(collectionId, body)` | `interactions.create({ collectionId, … })` |
| `interactions.list(collectionId, query)` | `interactions.list({ collectionId, … })` |
| `interactions.get(collectionId, id)` | `interactions.get(id, { collectionId })` |
| `interactions.update(collectionId, id, patchBody)` | `interactions.update(id, { collectionId, … })` |
| `interactions.remove(collectionId, id)` | `interactions.remove(id, { collectionId })` |
| `interactions.publicCountsByOutcome(collectionId, body, authToken)` | `interactions.publicCountsByOutcome({ collectionId, body, authToken })` |
| `interactions.publicMyInteractions(collectionId, body, authToken)` | `interactions.publicMyInteractions({ collectionId, body, authToken })` |
| `interactions.publicList(collectionId, query)` | `interactions.publicList({ collectionId, … })` |
| `interactions.publicGet(collectionId, id)` | `interactions.publicGet(id, { collectionId })` |
| `locations.create(collectionId, params)` | `locations.create({ collectionId, … })` |
| `locations.search(collectionId, query)` | `locations.search({ collectionId, … })` |
| `locations.getPublicForCollection(collectionId, locationId)` | `locations.getPublicForCollection(locationId, { collectionId })` |
| `adminCards.list(collectionId)` | `adminCards.list({ collectionId })` |
| `adminCards.refresh(collectionId, appId, cardId)` | `adminCards.refresh(cardId, { collectionId, appId })` |
| `tags.create(collectionId, data)` | `tags.create({ collectionId, … })` |
| `tags.createBatch(collectionId, data)` | `tags.createBatch({ collectionId, … })` |
| `tags.get(collectionId, tagId)` | `tags.get(tagId, { collectionId })` |
| `tags.update(collectionId, tagId, data)` | `tags.update(tagId, { collectionId, … })` |
| `tags.remove(collectionId, tagId)` | `tags.remove(tagId, { collectionId })` |
| `tags.list(collectionId, params)` | `tags.list({ collectionId, … })` |
| `tags.resolveTag(tagId)` | `tags.resolveTag({ tagId })` |
| `tags.publicGetByCollection(collectionId, tagId, embed)` | `tags.publicGetByCollection(tagId, { collectionId, embed })` |
| `tags.resolve(collectionId, data)` | `tags.resolve({ collectionId, … })` |
| `shop.orderBySession(collectionId, sessionId)` | `shop.orderBySession(sessionId, { collectionId })` |
| `shop.admin.listPrices(collectionId, params)` | `shop.admin.listPrices({ collectionId, … })` |
| `shop.admin.updatePrice(collectionId, priceId, changes)` | `shop.admin.updatePrice(priceId, { collectionId, … })` |
| `shop.admin.removePrice(collectionId, priceId)` | `shop.admin.removePrice(priceId, { collectionId })` |
| `shop.admin.listOrders(collectionId, params)` | `shop.admin.listOrders({ collectionId, … })` |
| `shop.admin.getOrder(collectionId, orderId)` | `shop.admin.getOrder(orderId, { collectionId })` |
| `shop.admin.ship(collectionId, orderId, input)` | `shop.admin.ship(orderId, { collectionId, … })` |
| `shop.admin.refund(collectionId, orderId, input)` | `shop.admin.refund(orderId, { collectionId, … })` |
| `shop.admin.markDelivered(collectionId, orderId, itemId, input)` | `shop.admin.markDelivered(itemId, { collectionId, orderId, … })` |
| `shop.admin.cancelCheckout(collectionId, orderId)` | `shop.admin.cancelCheckout(orderId, { collectionId })` |
| `translations.lookup(collectionId, body)` | `translations.lookup({ collectionId, … })` |
| `translations.list(collectionId, params)` | `translations.list({ collectionId, … })` |
| `translations.get(collectionId, translationId)` | `translations.get(translationId, { collectionId })` |
| `translations.update(collectionId, translationId, body)` | `translations.update(translationId, { collectionId, … })` |
| `translations.places(collectionId, targetLanguage, options)` | `translations.places({ collectionId, targetLanguage, … })` |
| `translations.reset(collectionId, translationId)` | `translations.reset(translationId, { collectionId })` |
| `secrets.setValue(collectionId, name, value, opts)` | `secrets.setValue(name, { collectionId, value, … })` |
| `secrets.listOwn(collectionId, opts)` | `secrets.listOwn({ collectionId, … })` |
| `secrets.removeOwn(collectionId, name, opts)` | `secrets.removeOwn(name, { collectionId, … })` |
| `secrets.list(collectionId, query)` | `secrets.list({ collectionId, … })` |
| `secrets.create(collectionId, input)` | `secrets.create({ collectionId, … })` |
| `secrets.get(collectionId, ref)` | `secrets.get(ref, { collectionId })` |
| `secrets.rotate(collectionId, ref, input)` | `secrets.rotate(ref, { collectionId, … })` |
| `secrets.remove(collectionId, ref)` | `secrets.remove(ref, { collectionId })` |
| `serviceAccounts.list(collectionId, options)` | `serviceAccounts.list({ collectionId, … })` |
| `serviceAccounts.create(collectionId, input)` | `serviceAccounts.create({ collectionId, … })` |
| `serviceAccounts.update(collectionId, id, input)` | `serviceAccounts.update(id, { collectionId, … })` |
| `serviceAccounts.newKey(collectionId, id)` | `serviceAccounts.newKey(id, { collectionId })` |
| `serviceAccounts.remove(collectionId, id)` | `serviceAccounts.remove(id, { collectionId })` |
| `address.page(collectionId, appId)` | `address.page(appId, { collectionId })` |
| `address.checkName(collectionId, name)` | `address.checkName({ collectionId, name })` |
| `address.setName(collectionId, name)` | `address.setName({ collectionId, name })` |
| `address.setFront(collectionId, front)` | `address.setFront({ collectionId, … })` |
| `address.setPage(collectionId, appId, change)` | `address.setPage(appId, { collectionId, … })` |
| `payments.createIntent(collectionId, input)` | `payments.createIntent({ collectionId, … })` |
| `payments.admin.setMethods(collectionId, choices)` | `payments.admin.setMethods({ collectionId, … })` |
| `payments.admin.registerDomain(collectionId, domain)` | `payments.admin.registerDomain({ collectionId, domain })` |
| `serviceAccounts.removeFrom(collectionId, id, otherCollectionId)` | `serviceAccounts.removeFrom(id, { collectionId, otherCollectionId })` |
| `serviceAccounts.addTo(collectionId, id, input)` | `serviceAccounts.addTo(id, { collectionId, otherCollectionId, access })` |
| `facets.namespaces(collectionId)` | `facets.namespaces({ collectionId })` |
| `facets.publicNamespaces(collectionId)` | `facets.publicNamespaces({ collectionId })` |
| `appConfiguration.getAppConfig(collectionId, options)` | `appConfiguration.getAppConfig({ collectionId, … })` |
| `auth.requestAdminJWT(collectionId)` | `auth.requestAdminJWT({ collectionId })` |
| `authKit.schema(collectionId)` | `authKit.schema({ collectionId })` |
| `authKit.setup(collectionId, body)` | `authKit.setup({ collectionId, … })` |
| `claimSets.getTagSummary(collectionId)` | `claimSets.getTagSummary({ collectionId })` |
| `claimSets.getTagSummaryForProduct(collectionId, data)` | `claimSets.getTagSummaryForProduct({ collectionId, … })` |
| `claimSets.assignClaims(collectionId, data)` | `claimSets.assignClaims({ collectionId, … })` |
| `claimSets.updateClaimData(collectionId, data)` | `claimSets.updateClaimData({ collectionId, … })` |
| `tagCodes.attach(collectionId, params)` | `tagCodes.attach({ collectionId, … })` |
| `tagCodes.detach(collectionId, tag)` | `tagCodes.detach({ collectionId, … })` |
| `places.move(collectionId, params)` | `places.move({ collectionId, … })` |
| `comms.getPushVapidPublicKey(collectionId)` | `comms.getPushVapidPublicKey({ collectionId })` |
| `comms.registerPush(collectionId, body)` | `comms.registerPush({ collectionId, … })` |
| `comms.getSettings(collectionId, opts)` | `comms.getSettings({ collectionId, … })` |
| `comms.updateSettings(collectionId, body)` | `comms.updateSettings({ collectionId, … })` |
| `comms.getPublicTopics(collectionId)` | `comms.getPublicTopics({ collectionId })` |
| `comms.unsubscribe(collectionId, query)` | `comms.unsubscribe({ collectionId, … })` |
| `comms.signup(collectionId, body)` | `comms.signup({ collectionId, … })` |
| `comms.subscribe(collectionId, body)` | `comms.subscribe({ collectionId, … })` |
| `comms.checkSubscription(collectionId, query)` | `comms.checkSubscription({ collectionId, … })` |
| `comms.registerEmail(collectionId, body)` | `comms.registerEmail({ collectionId, … })` |
| `comms.registerSms(collectionId, body)` | `comms.registerSms({ collectionId, … })` |
| `comms.sendTransactional(collectionId, body)` | `comms.sendTransactional({ collectionId, … })` |
| `comms.logCommunicationEvent(collectionId, body)` | `comms.logCommunicationEvent({ collectionId, … })` |
| `contacts.publicGetMine(collectionId)` | `contacts.publicGetMine({ collectionId })` |
| `contacts.publicUpdateMine(collectionId, data)` | `contacts.publicUpdateMine({ collectionId, … })` |
| `contacts.publicGetSchema(collectionId)` | `contacts.publicGetSchema({ collectionId })` |
| `broadcasts.append(collectionId, body)` | `broadcasts.append({ collectionId, … })` |
| `broadcasts.appendBulk(collectionId, body)` | `broadcasts.appendBulk({ collectionId, … })` |
| `jobs.enqueue(collectionId, params)` | `jobs.enqueue({ collectionId, … })` |
| `userGroups.mine(collectionId)` | `userGroups.mine({ collectionId })` |
| `userGroups.history(collectionId, params)` | `userGroups.history({ collectionId, … })` |
| `walletPasses.status(collectionId)` | `walletPasses.status({ collectionId })` |
| `files.fetch(collectionId, body)` | `files.fetch({ collectionId, … })` |
| `operations.admin(collectionId, opts)` | `operations.admin({ collectionId, … })` |
| `operations.describe(collectionId)` | `operations.describe({ collectionId })` |
| `templates.renderSource(collectionId, body)` | `templates.renderSource({ collectionId, … })` |
| `interactions.countsByOutcome(collectionId, query)` | `interactions.countsByOutcome({ collectionId, … })` |
| `interactions.aggregate(collectionId, body)` | `interactions.aggregate({ collectionId, … })` |
| `interactions.aggregateByOutcome(collectionId, body)` | `interactions.aggregateByOutcome({ collectionId, … })` |
| `interactions.appendEvent(collectionId, body)` | `interactions.appendEvent({ collectionId, … })` |
| `interactions.updateEvent(collectionId, body)` | `interactions.updateEvent({ collectionId, … })` |
| `interactions.submitPublicEvent(collectionId, body)` | `interactions.submitPublicEvent({ collectionId, … })` |
| `interactions.ensureType(collectionId, input)` | `interactions.ensureType({ collectionId, … })` |
| `analytics.admin.summary(collectionId, body)` | `analytics.admin.summary({ collectionId, … })` |
| `analytics.admin.timeseries(collectionId, body)` | `analytics.admin.timeseries({ collectionId, … })` |
| `analytics.admin.breakdown(collectionId, body)` | `analytics.admin.breakdown({ collectionId, … })` |
| `analytics.admin.events(collectionId, body)` | `analytics.admin.events({ collectionId, … })` |
| `analytics.admin.web(collectionId, body)` | `analytics.admin.web({ collectionId, … })` |
| `analytics.admin.clicks(collectionId, body)` | `analytics.admin.clicks({ collectionId, … })` |
| `analytics.admin.tagScans(collectionId, body)` | `analytics.admin.tagScans({ collectionId, … })` |
| `analytics.admin.products(collectionId, body)` | `analytics.admin.products({ collectionId, … })` |
| `analytics.admin.qrCodes(collectionId, body)` | `analytics.admin.qrCodes({ collectionId, … })` |
| `analytics.admin.tags(collectionId, body)` | `analytics.admin.tags({ collectionId, … })` |
| `analytics.admin.weekly(collectionId, body)` | `analytics.admin.weekly({ collectionId, … })` |
| `analytics.admin.country(collectionId, body)` | `analytics.admin.country({ collectionId, … })` |
| `analytics.admin.topPages(collectionId, body)` | `analytics.admin.topPages({ collectionId, … })` |
| `analytics.admin.topReferrers(collectionId, body)` | `analytics.admin.topReferrers({ collectionId, … })` |
| `analytics.admin.topCampaigns(collectionId, body)` | `analytics.admin.topCampaigns({ collectionId, … })` |
| `analytics.admin.topSources(collectionId, body)` | `analytics.admin.topSources({ collectionId, … })` |
| `analytics.admin.topDestinations(collectionId, body)` | `analytics.admin.topDestinations({ collectionId, … })` |
| `adminCards.setLayout(collectionId, layout)` | `adminCards.setLayout({ collectionId, … })` |
| `address.get(collectionId)` | `address.get({ collectionId })` |
| `tags.byRef(collectionId, params)` | `tags.byRef({ collectionId, … })` |
| `tags.publicByRef(collectionId, params)` | `tags.publicByRef({ collectionId, … })` |
| `tags.publicByRefPost(collectionId, data)` | `tags.publicByRefPost({ collectionId, … })` |
| `orders.reports(collectionId, params)` | `orders.reports({ collectionId, … })` |
| `orders.getBulkAnalytics(collectionId, data)` | `orders.getBulkAnalytics({ collectionId, … })` |
| `orders.getCollectionSummary(collectionId, params)` | `orders.getCollectionSummary({ collectionId, … })` |
| `shop.config(collectionId)` | `shop.config({ collectionId })` |
| `shop.products(collectionId, params)` | `shop.products({ collectionId, … })` |
| `shop.checkout(collectionId, input)` | `shop.checkout({ collectionId, … })` |
| `shop.myOrders(collectionId, params)` | `shop.myOrders({ collectionId, … })` |
| `shop.admin.settings(collectionId)` | `shop.admin.settings({ collectionId })` |
| `shop.admin.updateSettings(collectionId, patch)` | `shop.admin.updateSettings({ collectionId, … })` |
| `shop.admin.connect(collectionId, input)` | `shop.admin.connect({ collectionId, … })` |
| `shop.admin.connectStatus(collectionId)` | `shop.admin.connectStatus({ collectionId })` |
| `shop.admin.setPrice(collectionId, input)` | `shop.admin.setPrice({ collectionId, … })` |
| `payments.config(collectionId)` | `payments.config({ collectionId })` |
| `payments.admin.status(collectionId, params)` | `payments.admin.status({ collectionId, … })` |
| `payments.admin.connect(collectionId, input)` | `payments.admin.connect({ collectionId, … })` |
| `payments.admin.disconnect(collectionId)` | `payments.admin.disconnect({ collectionId })` |
| `payments.admin.requestSetup(collectionId, input)` | `payments.admin.requestSetup({ collectionId, … })` |
| `payments.admin.cancelSetupRequest(collectionId)` | `payments.admin.cancelSetupRequest({ collectionId })` |
| `payments.admin.intents(collectionId, params)` | `payments.admin.intents({ collectionId, … })` |
| `payments.admin.sync(collectionId, input)` | `payments.admin.sync({ collectionId, … })` |
| `payments.admin.methods(collectionId)` | `payments.admin.methods({ collectionId })` |
| `attestations.summary(collectionId, params)` | `attestations.summary({ collectionId, … })` |
| `attestations.latest(collectionId, params)` | `attestations.latest({ collectionId, … })` |
| `attestations.verify(collectionId, params)` | `attestations.verify({ collectionId, … })` |
| `attestations.treeSummary(collectionId, params)` | `attestations.treeSummary({ collectionId, … })` |
| `attestations.treeLatest(collectionId, params)` | `attestations.treeLatest({ collectionId, … })` |
| `attestations.publicSummary(collectionId, params)` | `attestations.publicSummary({ collectionId, … })` |
| `attestations.publicLatest(collectionId, params)` | `attestations.publicLatest({ collectionId, … })` |
| `attestations.publicTreeSummary(collectionId, params)` | `attestations.publicTreeSummary({ collectionId, … })` |
| `attestations.publicTreeLatest(collectionId, params)` | `attestations.publicTreeLatest({ collectionId, … })` |
| `translations.summary(collectionId)` | `translations.summary({ collectionId })` |
| `translations.rules(collectionId)` | `translations.rules({ collectionId })` |
| `translations.setRules(collectionId, body)` | `translations.setRules({ collectionId, … })` |
| `integrations.getHealth(collectionId)` | `integrations.getHealth({ collectionId })` |
| `dpp.groups(collectionId)` | `dpp.groups({ collectionId })` |
| `dpp.registry.enrolPractice(collectionId)` | `dpp.registry.enrolPractice({ collectionId })` |
| `research.fetch(collectionId, body)` | `research.fetch({ collectionId, … })` |
| `shop.product(collectionId, productId)` | `shop.product(productId, { collectionId })` |
| `shop.notifyWhenBack(collectionId, productId, input)` | `shop.notifyWhenBack(productId, { collectionId, … })` |
| `shop.checkDiscount(collectionId, input)` | `shop.checkDiscount({ collectionId, … })` |
| `shop.resolveOrder(collectionId, input)` | `shop.resolveOrder({ collectionId, reference, email })` |
| `shop.restoreBasket(collectionId, orderId, key)` | `shop.restoreBasket(orderId, { collectionId, key })` |
| `shop.getOrder(collectionId, orderId, key)` | `shop.getOrder(orderId, { collectionId, key })` |
| `shop.requestChange(collectionId, orderId, input)` | `shop.requestChange(orderId, { collectionId, … })` |
| `shop.getReceipt(collectionId, orderId, key)` | `shop.getReceipt(orderId, { collectionId, key })` |
| `shop.setReceiptDetails(collectionId, orderId, input)` | `shop.setReceiptDetails(orderId, { collectionId, … })` |
| `shop.admin.listDiscounts(collectionId, params)` | `shop.admin.listDiscounts({ collectionId, … })` |
| `shop.admin.getDiscount(collectionId, discountId)` | `shop.admin.getDiscount(discountId, { collectionId })` |
| `shop.admin.createDiscount(collectionId, input)` | `shop.admin.createDiscount({ collectionId, … })` |
| `shop.admin.updateDiscount(collectionId, discountId, changes)` | `shop.admin.updateDiscount(discountId, { collectionId, … })` |
| `shop.admin.removeDiscount(collectionId, discountId)` | `shop.admin.removeDiscount(discountId, { collectionId })` |
| `shop.admin.exportOrders(collectionId, params)` | `shop.admin.exportOrders({ collectionId, … })` |
| `shop.admin.summary(collectionId, params)` | `shop.admin.summary({ collectionId, from, to })` |
| `shop.admin.listStockLevels(collectionId)` | `shop.admin.listStockLevels({ collectionId })` |
| `shop.admin.clearAttention(collectionId, orderId, index)` | `shop.admin.clearAttention(orderId, { collectionId, index })` |
| `shop.admin.getReceipt(collectionId, orderId)` | `shop.admin.getReceipt(orderId, { collectionId })` |
| `signInHistory.mine(clientId, params)` | `signInHistory.mine({ clientId, … })` |
| `signInHistory.listForContact(collectionId, contactId, params)` | `signInHistory.listForContact({ collectionId, contactId, … })` |
| `signInHistory.listStaff(collectionId, params)` | `signInHistory.listStaff({ collectionId, … })` |
| `signInHistory.listForUser(userId, params)` | `signInHistory.listForUser({ userId, … })` |
| `integrations.listLibrary(collectionId)` | `integrations.listLibrary({ collectionId })` |
| `integrations.addLibraryConnector(collectionId, slug)` | `integrations.addLibraryConnector({ collectionId, slug })` |
| `integrations.removeLibraryConnector(collectionId, appId)` | `integrations.removeLibraryConnector(appId, { collectionId })` |
| `integrations.getConnector(collectionId, appId)` | `integrations.getConnector(appId, { collectionId })` |
| `integrations.getConnectorActionOptions(collectionId, appId, action, prop, values)` | `integrations.getConnectorActionOptions(appId, { collectionId, action, prop, values })` |
| `integrations.setConnectorAgentActions(collectionId, appId, actions)` | `integrations.setConnectorAgentActions(appId, { collectionId, actions })` |
| `ai.guide.teamChat(collectionId, sessionId, options)` | `ai.guide.teamChat(sessionId, { collectionId, onMessages })` |
| `shop.feedUrl(collectionId)` | `shop.feedUrl({ collectionId })` |
| `shop.admin.importSale(collectionId, input)` | `shop.admin.importSale({ collectionId, items, … })` |
| `dpp.read(collectionId, passportId, opts)` | `dpp.read(passportId, { collectionId, … })` |
| `dpp.register(collectionId, env, passportIds, opts)` | `dpp.register({ collectionId, env, passportIds, … })` |
| `dpp.registry.list(collectionId)` | `dpp.registry.list({ collectionId })` |
| `dpp.registry.get(collectionId, env)` | `dpp.registry.get(env, { collectionId })` |
| `dpp.registry.makeKey(collectionId, env, opts)` | `dpp.registry.makeKey(env, { collectionId, … })` |
| `dpp.registry.set(collectionId, env, input)` | `dpp.registry.set(env, { collectionId, … })` |
| `dpp.registry.check(collectionId, env)` | `dpp.registry.check(env, { collectionId })` |
| `dpp.passports.list(collectionId, q)` | `dpp.passports.list({ collectionId, … })` |
| `dpp.passports.get(collectionId, passportId)` | `dpp.passports.get(passportId, { collectionId })` |
| `dpp.passports.create(collectionId, input)` | `dpp.passports.create({ collectionId, … })` |
| `dpp.passports.upsertMany(collectionId, items, opts)` | `dpp.passports.upsertMany({ collectionId, items, … })` |
| `dpp.passports.versions(collectionId, passportId, options)` | `dpp.passports.versions({ collectionId, passportId, … })` |
| `dpp.passports.withdraw(collectionId, passportId)` | `dpp.passports.withdraw(passportId, { collectionId })` |
| `dpp.passports.restore(collectionId, passportId)` | `dpp.passports.restore(passportId, { collectionId })` |
| `dpp.tasks.list(collectionId, env, options)` | `dpp.tasks.list({ collectionId, env, … })` |
| `dpp.tasks.refresh(collectionId, env, taskId)` | `dpp.tasks.refresh(taskId, { collectionId, env })` |
| `dpp.passports.update(collectionId, passportId, input, opts)` | `dpp.passports.update(passportId, { collectionId, replace?, … })` |
| `dpp.passports.upsert(collectionId, input, opts)` | `dpp.passports.upsert({ collectionId, merge?, … })` |
| `claimSets.ranges.list(scope, claimSetId, options)` | `claimSets.ranges.list({ collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.create(scope, claimSetId, params)` | `claimSets.ranges.create({ collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.get(scope, claimSetId, rangeId)` | `claimSets.ranges.get(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.resume(scope, claimSetId, rangeId)` | `claimSets.ranges.resume(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.close(scope, claimSetId, rangeId)` | `claimSets.ranges.close(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.next(scope, claimSetId, rangeId)` | `claimSets.ranges.next(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.update(scope, claimSetId, rangeId, params)` | `claimSets.ranges.update(rangeId, { collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.importUids(scope, claimSetId, rangeId, params)` | `claimSets.ranges.importUids(rangeId, { collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.tags(scope, claimSetId, rangeId, options)` | `claimSets.ranges.tags({ collectionId | partnerId, claimSetId, rangeId, … })` |
| `claimSets.ranges.removeMember(scope, claimSetId, groupId, code)` | `claimSets.ranges.removeMember(code, { collectionId | partnerId, claimSetId, groupId })` |
| `claimSets.ranges.recordTag(scope, claimSetId, rangeId, code, params)` | `claimSets.ranges.recordTag(code, { collectionId | partnerId, claimSetId, rangeId, uid, … })` |
| `claimSets.ranges.exportFile(scope, claimSetId, rangeId, part)` | `claimSets.ranges.exportFile(rangeId, { collectionId | partnerId, claimSetId, from?, to? })` |
| `claimSets.ranges.instructions(scope, claimSetId, rangeId, format)` | `claimSets.ranges.instructions(rangeId, { collectionId | partnerId, claimSetId, format? })` |
| `claimSets.ranges.assign(scope, claimSetId, rangeId, params)` | `claimSets.ranges.assign(rangeId, { collectionId | partnerId, claimSetId, toCollectionId?, … })` |
| `claimSets.ranges.addMember(scope, claimSetId, groupId, params)` | `claimSets.ranges.addMember({ collectionId | partnerId, claimSetId, groupId, toCollectionId?, … })` |
| `functions.call(collectionId, name, body, opts)` | `functions.call(name, { collectionId, body, … })` |
| `functions.list(collectionId, opts)` | `functions.list({ collectionId, … })` |
| `functions.admin.call(collectionId, name, body, opts)` | `functions.admin.call(name, { collectionId, body, … })` |
| `functions.siteUrl(collection, name, opts)` | `functions.siteUrl(name, { siteHost, appId?, channel?, path?, query? })` |
| `translations.resolve(collectionId, body, options)` | `translations.resolve({ collectionId, targetLanguage, text | texts, … })` |
| `analytics.collection.track(event, options)` | `analytics.collection.track({ collectionId, eventType, …, preferBeacon? })` |
| `analytics.tag.track(event, options)` | `analytics.tag.track({ collectionId, eventType, …, preferBeacon? })` |
| `analytics.browser.trackCollection(event, options)` | `analytics.browser.trackCollection({ eventType, …, preferBeacon? })` |
| `analytics.browser.trackTag(event, options)` | `analytics.browser.trackTag({ eventType, …, preferBeacon? })` |
| `analytics.browser.trackPageView(event, options)` | `analytics.browser.trackPageView({ …, preferBeacon? })` |
| `analytics.browser.trackLinkClick(event, options)` | `analytics.browser.trackLinkClick({ href, …, preferBeacon? })` |
| `analytics.browser.trackTagScan(event, options)` | `analytics.browser.trackTagScan({ …, preferBeacon? })` |
| `realtime.channel(scope, name)` | `realtime.channel(name, { collectionId, appId })` |
| `realtime.onChange(scope, filter, onChangeFn)` | `realtime.onChange({ collectionId, where? }, onChange)` |
| `realtime.onStaffChange(scope, filter, onChangeFn)` | `realtime.onStaffChange({ collectionId, appId, where? }, onChange)` |
<!-- upgrade-table:arguments:end -->

## Options that went

These options were accepted by SDK 2 and did nothing, or only worked for an admin. SDK 3's types no
longer have them.

<!-- upgrade-table:options:start -->
| Function | Option | Why, and what to do |
|---|---|---|
| `assets.list` | `mimeTypePrefix` | No asset list ever read it, so it never filtered anything. Filter the items you get back (`a.mimeType?.startsWith('image/')`), or as an admin use `assets.admin.list` with `assetType`. |
| `authKit.list` | `admin (the argument)` | There is no public list of AuthKit configs, so the call without `true` always failed. Call `authKit.list(collectionId)`. |
| `bookings.mine` | `contactId` | `mine` is always the caller's own bookings. To list a contact's bookings as an admin use `bookings.list`. |
| `collections.list` | `admin (the argument)` | There is no public list of collections, so `collections.list(false)` always failed. Call `collections.list()`: it lists the collections the signed-in user can work on. |
| `app.cases.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.cases.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.removeReply` | `admin (the argument)` | There is no admin route for this, so the call with `true` always failed. It always uses the public route now: drop the `true`. |
| `app.records.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.records.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `bookings.list` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `bookings.update` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `comms.listRecipientIds` | `journeyStepId` | The server never read it. For one journey step's recipients use `journeysAnalytics.recipients`. |
| `containers.publicList` | `status` | The public list is always the active containers. |
| `containers.publicList` | `ref` | The public list never filtered by ref. |
| `facets.list` | `includeValues` | The list never read it, and never needed it: every facet in the list already comes with its `values`. Remove the option. |
| `facets.publicList` | `includeValues` | The list never read it, and never needed it: every facet in the list already comes with its `values`. Remove the option. |
| `interactions.publicMyInteractions` | `scope` | The server never read it. |
| `lots.publicList` | `includeDeleted` | Admin only: use `lots.list`. |
| `attestations.summary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.summary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.publicSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.publicSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.treeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.treeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.publicTreeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.publicTreeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.publicContainerSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.publicContainerSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.publicContainerTreeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.publicContainerTreeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `assets.requestUploadToken` | `contactId` | The server no longer takes a contact named in the request: for an app that needs a contact, the token goes to the signed-in person's own contact. Remove the option, and make sure the person is signed in before asking for a token. |
| `shop.products` | `sort` | Sort with the standard `orderBy`: `'price-low'` is `[{ amount: 'asc' }]`, `'price-high'` `[{ amount: 'desc' }]`, `'newest'` `[{ createdAt: 'desc' }]`, `'name'` `[{ name: 'asc' }]`; `'featured'` (the seller's order) is leaving `orderBy` out. |
<!-- upgrade-table:options:end -->

## Deletes

Every function that deletes a thing returns the same answer:

```ts
const { id, deleted } = await form.remove(collectionId, formId)   // { id: 'f1', deleted: true }
```

In SDK 2 a delete answered whatever its route did: the record as it was, `{ success: true }`,
`{ ok: true }`, `{ deleted: true }`, or nothing. Most code never read it, and needs no change. Code that
did (`if (res.success)`, `const group = await userGroups.remove(…)`) reads something that is gone: a
delete that comes back has worked, and one that fails throws. `smartlinks-upgrade` lists each place
that reads a delete's answer (pass 6, `deletes`).

- A few say more beside it: `files.remove` says `softDeleted: true` for a kept file (it can be
  restored), `facets.removeValue` says which facet (`facetKey`).
- Deleting what is not there rejects with a 404 where the API can tell. `files.remove`,
  `knowledge.removeSet` and `knowledge.removeSource` used to answer `{ removed: false }` or
  `{ deleted: false }`; they reject now. App data, app config, an auth kit's secret and an MFA factor
  still answer `{ id, deleted: true }` whether or not there was anything there.
- Functions that take one thing out of another still answer the other: `userGroups.removeMember` and
  `claimSet.ranges.removeMember` the group, `order.removeItems` the order, `app.threads.removeReply`
  the thread. Releases, cancels and revokes (`collection.releaseDomain`,
  `integrations.cancelLogging`, `payments.admin.cancelSetupRequest`, `proof.revokeGrant`,
  `serviceAccounts.removeFrom`, `containers.removeItems`) keep their own answers too.
- `authKit.removeAccount` works now: SDK 2 sent it as a POST, which the API has no route for.

The functions that changed are in [Every delete that changed](#every-delete-that-changed).

## Errors

Every error from the API is now `{ error: { code, message, details, requestId } }`. The SDK still throws
`SmartlinksApiError`, so `try`/`catch` code keeps its structure. What changes is what's inside:

```typescript
try {
  await products.get(collectionId, productId)
} catch (e) {
  if (e instanceof SmartlinksApiError) {
    e.statusCode   // 404
    e.errorCode    // 'NOT_FOUND'  ← check this in code
    e.message      // for people; may change
    e.details      // extra facts, e.g. { unknown: ['serach'], allowed: [...] }
    e.requestId    // quote this when reporting a problem
  }
}
```

- **Codes are all `UPPER_SNAKE`.** A code that was dotted or camel-case in SDK 2 changes spelling:
  `segments.list.failed` is `SEGMENTS_LIST_FAILED`. Search your app for string comparisons against
  `errorCode`, `details.errorCode` and `details.error`.
- **Two statuses are corrected.** "Not signed in" used to arrive from some routes as `400`; it is `401`.
  "Signed in but not allowed" used to arrive from some routes as `401`; it is `403`. `isAuthError()`
  covers both.
- **Don't match on message text.** Messages are for people and are being rewritten. Use `errorCode`.
- **An address that doesn't exist** answers `404 ROUTE_NOT_FOUND` with what was wrong and the nearest
  real addresses.
- **A `429`** carries `Retry-After` when the server knows when to try again.

Not changed: answers from an app's own server functions, and the OpenAI-compatible AI routes, which keep
their own error shapes.

## A list refuses options it doesn't read

In SDK 2 a mistyped or unsupported query option was silently ignored. Now a list answers
`400 UNKNOWN_PARAMETER`, naming the options it does read. Two things this catches in existing apps:

- one options object shared between an admin call and a public call, carrying an admin-only option
  (`includeDeleted`, `status` on public app records, `contactId`, `assignedTo`);
- an option that never existed on that list.

Pass each list only the options its type has. The types now say which are admin-only.

## API version

`initializeApi({ apiVersion })` can ask for a **newer** version than the SDK was built for. An older one
is ignored: SDK 3's functions return `2027-01` shapes. To stay on `2026-11`, stay on SDK 2.

## Apps that run inside the Portal or Hub

A component doesn't bundle the SDK: it uses the host's copy. So that SDK 2 apps and SDK 3 apps can run
side by side, the shared-dependency contract goes to **v8** with SDK 3
([host-dependency-contract.md](host-dependency-contract.md)):

- Build with `SHARED_DEPENDENCY_SPECIFIERS` from SDK 3 as your externals, as before. Your manifest then
  says `sharedDependencies: "v8"` and the host gives you SDK 3.
- An older build of your app, and other apps still on SDK 2, keep getting SDK 2. Nothing changes for them.
- The `SL` prop the host hands your component is SDK 3 too. If you read the SDK from the window
  global rather than an import, it is `window.SL3` (`window.SL` stays SDK 2).
- Keep building both formats (`moduleFormat: "dual"`). For now the host loads the UMD build of an app
  on SDK 3.
- The sign-in UI (`@proveanything/smartlinks-auth-ui`) is the host's one copy, as before.
- `@proveanything/smartlinks-utils-ui` is bundled into your app and calls the SDK itself, so it must be
  a version that works on SDK 3.

## What the compiler won't catch

Search for these by hand (or let the Forge step do it):

- `errorCode` compared with a dotted or camel-case string, and any test on error message text.
- A list result typed `any` (JavaScript files, `as any`, untyped hooks): `.length`, `.map`, `.filter`
  on the result itself instead of on `.items`.
- React Query (or other) caches keyed on `offset` or `page`: key on the cursor.
- A list that used to return everything, read as if it still does (`const { items } = await x.list(…)`
  with no `limit`, `cursor` or `all`). It compiles. The upgrade report marks each one.
- An options object passed to both the admin and the public form of a list.
- `attestations.latest`, `publicLatest` and `publicContainerLatest` read as a map. The type has always
  said `latest` is a list, `[{ attestationType, latest }]`, but before SDK 3 the server sent a map
  keyed by type, so working code reads it through `any`: `latest.temperature`, `Object.values(latest)`.
  With SDK 3 the answer is the list: `latest.find(e => e.attestationType === 'temperature')?.latest`.
  The tree forms (`treeLatest`, `publicTreeLatest`, `publicContainerTreeLatest`) answer the same list.
- A delete's answer read in JavaScript, or through `any`: `res.success`, `res.ok`, or the record that
  was deleted. The upgrade report lists each place that reads one.
- `window.SL` used directly in a v8 build.
- An admin flag left on a call in JavaScript, or through `any`: `app.records.update(…, true)` runs as
  the public call. Use `app.records.admin.update(…)`.

## What hasn't changed

- **The old `attestation` namespace** (singular) is still there, still deprecated. Its data hasn't been
  moved to the new `attestations` yet, so apps that write with it can't move yet. It goes in a later
  release, once the data has moved.
- **Server functions.** `ctx.sl.*` inside an app's server function runs on the server, not through the
  SDK, and keeps the shapes it has.
- **The standard query** (`proof.query`, `contact.query`, `products.standardQuery`, `app.records.query`)
  already returned `{ items, nextCursor, count? }`.
- **Everything that isn't a list or a delete**: get, create, update, actions.

## Every list that changed

<!-- upgrade-table:lists:start -->
169 functions. `ListResult<T>` is `{ items: T[], nextCursor, count? }`.

| Function | SDK 2 returned | SDK 3 returns | Options |
|---|---|---|---|
| `adminCards.list` | `{ cards, hidden, layout }` | `ListResult<AdminCard> & { hidden, layout }` | always whole |
| `ai.agent.listTools` | `AgentToolsResponse { tools }` | `ListResult<AgentToolDefinition>` | always whole |
| `ai.skills.list` | `SkillsListResponse { skills }` | `ListResult<SkillDescriptor>` | always whole |
| `analytics.admin.events` | `{ source, limit, offset, sort, count, rows }` | `ListResult<Record<string, any>> & { source, sort }` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.cases.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppCase>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.cases.admin.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppCase>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.options.list` | `{ items, version, mode, total? } | { unchanged: true, version }` | `(ListResult<AppOption> & { version, mode }) | { unchanged: true, version }` | now `limit`, `cursor`; **one page now** |
| `app.records.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppRecord>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.records.admin.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppRecord>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.records.match` | `{ data, total, strategy }` | `ListResult<MatchEntry> & { strategy }` | now `cursor`, `limit` |
| `app.records.admin.match` | `{ data, total, strategy }` | `ListResult<MatchEntry> & { strategy }` | now `cursor`, `limit` |
| `app.records.resolveAll` | `{ records, total, context, truncated }` | `ListResult<ResolveAllEntry> & { context, truncated }` | now `cursor`, `limit` |
| `app.records.admin.resolveAll` | `{ records, total, context, truncated }` | `ListResult<ResolveAllEntry> & { context, truncated }` | now `cursor`, `limit` |
| `app.threads.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppThread>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `app.threads.admin.list` | `{ data, pagination: { total, limit, offset, hasMore } }` | `ListResult<AppThread>` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `appConfiguration.listData` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `appConfiguration.listWidgets` | `{ apps }` | `ListResult<CollectionAppWidget>` | always whole |
| `assets.list` | `Asset[]` | `ListResult<Asset>` | no `offset`; now `cursor`, `limit`; **one page now** |
| `assets.admin.list` | `AdminListAssetsResponse { data, total, limit, offset }` | `ListResult<Asset>` | no `offset`, `sort`, `order`; now `cursor`, `orderBy` |
| `assets.listForCollection` | `Asset[]` | `ListResult<Asset>` | now `limit`, `cursor`; **one page now** |
| `assets.listForProduct` | `Asset[]` | `ListResult<Asset>` | now `limit`, `cursor`; **one page now** |
| `assets.listForProof` | `Asset[]` | `ListResult<Asset>` | now `limit`, `cursor`; **one page now** |
| `attestation.list` | `AttestationResponse[]` | `ListResult<AttestationResponse>` | now `limit`, `cursor`; **one page now** |
| `attestations.list` | `{ attestations }` | `ListResult<Attestation>` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `attestations.publicContainerList` | `{ attestations, audience }` | `ListResult<Attestation> & { audience }` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `attestations.publicList` | `{ attestations, audience }` | `ListResult<Attestation> & { audience }` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `authKit.list` | `AuthKitConfig[]` | `ListResult<AuthKitConfig>` | now `limit`, `cursor`; **one page now** |
| `authKit.listTrustedDevices` | `{ devices: TrustedDevice[] }` | `ListResult<TrustedDevice>` | now `limit`, `cursor`; **one page now** |
| `batches.list` | `BatchResponse[]` | `ListResult<BatchResponse>` | now `limit`, `cursor`; **one page now** |
| `batches.listTags` | `BatchTag[]` | `ListResult<BatchTag>` | now `limit`, `cursor`; **one page now** |
| `batches.searchInCollection` | `BatchResponse[]` | `ListResult<BatchResponse>` | no `search`; now `q`, `cursor`, `limit` |
| `bookings.blocks.list` | `PaginatedResponse<BookingAllocation>` | `ListResult<BookingAllocation> (with count)` | no `offset`; now `cursor` |
| `bookings.list` | `PaginatedResponse<Booking> = { data, pagination: { total, limit, offset, hasMore } }` | `ListResult<Booking> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.mine` | `PaginatedResponse<Booking>` | `ListResult<Booking> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.slots.list` | `PaginatedResponse<BookingSlot>` | `ListResult<BookingSlot> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.slots.admin.list` | `PaginatedResponse<BookingSlot>` | `ListResult<BookingSlot> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `broadcasts.list` | `BroadcastList = { items, limit, offset }` | `ListResult<BroadcastRecord>` | no `offset`; now `cursor` |
| `broadcasts.recipients` | `{ items, total, limit, offset, note? }` | `ListResult<Recipient> & { note?: string } (with count)` | no `offset`; now `cursor` |
| `claimSets.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `claimSets.listAssignedTags` | `any (the claim set with its tags in tags)` | `ListResult<any> & Record<string, any>` | now `limit`, `cursor`; **one page now** |
| `claimSets.listTags` | `{ ...claimSet, tags } (your own set) | { ...claimSet, codes } | { ...claimSet, codeMap } (a collection's set)` | `ListResult<any> & { ...claimSet }` | now `limit`, `cursor`; **one page now** |
| `claimSets.ranges.list` | `ClaimSetRange[]` | `ListResult<ClaimSetRange>` | now `limit`, `cursor`; **one page now** |
| `claimSets.ranges.tags` | `ClaimSetRangeTagsPage { tags, next }` | `ListResult<ClaimSetRangeTag>` | no `from`; now `cursor` |
| `collections.list` | `CollectionResponse[]` | `ListResult<CollectionResponse>` | now `limit`, `cursor`; **one page now** |
| `collections.listUsers` | `CollectionUser[]` | `ListResult<CollectionUser>` | now `limit`, `cursor`; **one page now** |
| `comms.listMethods` | `{ ok: true, methods: CommMethod[] }` | `ListResult<CommMethod>` | always whole |
| `comms.listByUser` | `CommunicationEvent[]` | `ListResult<CommunicationEvent>` | now `cursor`, `limit` |
| `comms.listRecipientIds` | `RecipientId[]` | `ListResult<RecipientId>` | now `cursor`, `limit` |
| `conditions.list` | `SavedCondition[]` | `ListResult<SavedCondition>` | now `limit`, `cursor`; **one page now** |
| `conditions.admin.list` | `SavedCondition[]` | `ListResult<SavedCondition>` | now `limit`, `cursor`; **one page now** |
| `config.listFields` | `FieldDefinition[]` | `ListResult<FieldDefinition>` | always whole |
| `config.listProofTypes` | `ProofTypeDefinition[]` | `ListResult<ProofTypeDefinition>` | always whole |
| `contacts.listDuplicates` | `{ pairs, scanned, more }` | `ListResult<ContactDuplicatePair> & { scanned: number }` | no `offset`; now `cursor` |
| `contacts.list` | `ContactListResponse = { items, limit, offset }` | `ListResult<Contact>` | no `offset`; now `cursor` |
| `contacts.search` | `ContactSearchResponse = { items, limit, offset }` | `ListResult<Contact>` | no `offset`, `createdFrom`, `createdTo`; now `cursor`, `createdAt` |
| `containers.listForItem` | `{ items: ContainerItem[], containers: Container[] }` | `ListResult<ContainerItem> & { containers: Container[] }` | now `limit`, `cursor`; **one page now** |
| `containers.list` | `ListContainersResponse = { containers, limit, offset }` | `ListResult<Container>` | no `offset`; now `cursor` |
| `containers.listItems` | `ContainerItemsResponse = { items, limit, offset }` | `ListResult<ContainerItem>` | no `offset`; now `cursor` |
| `containers.publicList` | `PublicListContainersResponse = { containers }` | `ListResult<Container>` | no `offset`; now `cursor` |
| `containers.publicListItems` | `ContainerItemsResponse = { items, limit, offset }` | `ListResult<ContainerItem>` | no `limit`, `offset`; now `limit`, `cursor`; **one page now** |
| `crates.list` | `ListCratesResponse = { items, hasMore, lastId }` | `ListResult<Crate>` | no `startAfter`; now `cursor` |
| `dpp.groups` | `DppGroup[] (the function unwrapped { groups })` | `ListResult<DppGroup>` | always whole |
| `dpp.passports.list` | `DppPassport[] (unwrapped { passports })` | `ListResult<DppPassport>` | no `offset`; now `cursor` |
| `dpp.passports.versions` | `DppPassportVersion[] (unwrapped { versions })` | `ListResult<DppPassportVersion>` | now `limit`, `cursor`; **one page now** |
| `dpp.registry.list` | `DppRegistry[] (unwrapped { registries })` | `ListResult<DppRegistry>` | always whole |
| `dpp.tasks.list` | `DppTask[] (unwrapped { tasks })` | `ListResult<DppTask>` | now `limit`, `cursor`; **one page now** |
| `facets.list` | `FacetListResponse = { items }` | `ListResult<FacetDefinition>` | always whole |
| `facets.listValues` | `FacetValueListResponse = { facet, items }` | `ListResult<FacetValue> & { facet: FacetDefinition }` | now `limit`, `cursor`; **one page now** |
| `facets.namespaces` | `FacetNamespaceListResponse = { namespaces: string[] }` | `ListResult<string>` | always whole |
| `facets.publicList` | `FacetListResponse = { items }` | `ListResult<FacetDefinition>` | always whole |
| `facets.publicListValues` | `FacetValueListResponse = { facet, items }` | `ListResult<FacetValue> & { facet: FacetDefinition }` | now `limit`, `cursor`; **one page now** |
| `facets.publicNamespaces` | `FacetNamespaceListResponse = { namespaces: string[] }` | `ListResult<string>` | always whole |
| `facets.publicCounts` | `FacetCountsResponse = { items, buckets, meta? }` | `ListResult<{ facet, values }> & { buckets: FacetBucket[], meta? }` | no `query.search`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `q`, `createdAt`, `updatedAt`; always whole |
| `facets.counts` | `FacetCountsResponse = { items, buckets, meta? }` | `ListResult<{ facet, values }> & { buckets: FacetBucket[], meta? }` | no `query.search`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `q`, `createdAt`, `updatedAt`; always whole |
| `files.list` | `{ ok: true, files: FileRecord[] }` | `ListResult<FileRecord>` | now `cursor`, `limit` |
| `forms.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `forms.admin.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `functions.list` | `FunctionListResponse { functions }` | `ListResult<FunctionListEntry>` | always whole |
| `integrations.getHealth` | `IntegrationHealth { flows, summary }` | `ListResult<FlowHealth> & { summary }` | always whole |
| `integrations.listConnectorActions` | `{ actions }` | `ListResult<{ name, title, description?, visibility, input?, output? }>` | always whole |
| `integrations.listConnectors` | `{ connectors }` | `ListResult<InstalledConnector>` | always whole |
| `integrations.listEntityRuns` | `{ runs, nextCursor? }` | `ListResult<FlowRun>` | now `cursor`, `limit` |
| `integrations.listFailed` | `{ direction, items, nextCursor }` | `ListResult<FailedRecord> & { direction: FlowDirection }` |  |
| `integrations.listFlows` | `{ flows }` | `ListResult<IntegrationFlow>` | now `limit`, `cursor`; **one page now** |
| `integrations.listRecordTypes` | `{ recordTypes }` | `ListResult<RecordTypeInfo>` | always whole |
| `integrations.listRunItems` | `{ items, nextCursor? }` | `ListResult<FlowRunItem>` |  |
| `integrations.listRuns` | `{ runs, nextCursor? }` | `ListResult<FlowRun>` |  |
| `interactions.list` | `{ items, limit, offset }` | `ListResult<InteractionTypeRecord>` | no `offset`; now `cursor` |
| `interactions.publicList` | `{ items, limit, offset }` | `ListResult<InteractionTypeRecord>` | no `offset`; now `cursor` |
| `interactions.publicMyInteractions` | `InteractionEventRow[]` | `ListResult<InteractionEventRow>` | now `cursor`, `limit` |
| `interactions.listEvents` | `InteractionEventRow[]` | `ListResult<InteractionEventRow>` | no `order`, `include`; now `cursor`, `orderBy`, `expand`, `limit` |
| `jobs.list` | `{ items, limit, offset }` | `ListResult<Job>` | no `offset`; now `cursor` |
| `journeys.list` | `{ items, limit, offset }` | `ListResult<JourneyRecord>` | no `offset`; now `cursor` |
| `journeysAnalytics.recipients` | `string[]` | `ListResult<string>` | now `cursor`, `limit` |
| `knowledge.listSets` | `KnowledgeSet[]` | `ListResult<KnowledgeSet>` | now `limit`, `cursor`; **one page now** |
| `knowledge.listSources` | `KnowledgeSource[]` | `ListResult<KnowledgeSource>` | now `limit`, `cursor`; **one page now** |
| `knowledge.publicSearch` | `KnowledgeSearchResponse { query, results, mode }` | `ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>` | no `query`, `k`; now `q`, `limit`, `cursor` |
| `knowledge.search` | `{ query, results, mode }` | `ListResult<KnowledgeSearchResult> & { query, mode }` | no `query`, `k`; now `q`, `limit`, `cursor` |
| `locations.search` | `{ items, count }` | `ListResult<Location>` | no `sort`; now `cursor`, `orderBy`, `limit` |
| `lots.list` | `Lot[] (the SDK unwrapped { lots })` | `ListResult<Lot>` | no `search`; now `limit`, `cursor`, `q`; **one page now** |
| `lots.listProducts` | `{ products, total, page, limit }` | `ListResult<LotProductSummary>` | no `page`; now `cursor` |
| `lots.publicList` | `Lot[] (the SDK unwrapped { lots })` | `ListResult<Lot>` | no `search`; now `limit`, `cursor`, `q`; **one page now** |
| `lots.publicListProducts` | `{ products, total, page, limit }` | `ListResult<LotProductSummary>` | no `page`; now `cursor` |
| `loyalty.list` | `LoyaltyScheme[]` | `ListResult<LoyaltyScheme>` | now `limit`, `cursor`; **one page now** |
| `loyalty.listEarningRules` | `LoyaltyEarningRule[]` | `ListResult<LoyaltyEarningRule>` | now `limit`, `cursor`; **one page now** |
| `loyalty.listMemberHistory` | `{ items, limit, offset }` | `ListResult<LoyaltyTransaction>` | no `offset`; now `cursor` |
| `loyalty.listMembers` | `{ items, limit, offset }` | `ListResult<LoyaltyMember>` | no `offset`; now `cursor` |
| `loyalty.publicList` | `LoyaltyScheme[]` | `ListResult<LoyaltyScheme>` | now `limit`, `cursor`; **one page now** |
| `loyalty.publicListEarningRules` | `LoyaltyEarningRule[]` | `ListResult<LoyaltyEarningRule>` | now `limit`, `cursor`; **one page now** |
| `loyalty.publicListMine` | `LoyaltySchemeWithMembership[]` | `ListResult<LoyaltySchemeWithMembership>` | now `limit`, `cursor`; **one page now** |
| `loyalty.publicListMineHistory` | `{ items, limit, offset }` | `ListResult<LoyaltyTransaction>` | no `offset`; now `cursor` |
| `nfc.resolveTag` | `NfcTagInfo[]` | `ListResult<NfcTagInfo>` | always whole |
| `orders.list` | `{ orders, limit, offset }` | `ListResult<Order>` | no `offset`, `includeItems`; now `cursor`, `expand` |
| `orders.listItems` | `{ items, limit, offset }` | `ListResult<OrderItem>` | no `offset`; now `cursor` |
| `orders.listLocationHistory` | `{ orderRef, orderId, locations, count }` | `ListResult<LocationScan> & { orderRef: string; orderId: string }` | now `cursor`, `limit` |
| `orders.listTimeline` | `{ orderRef, orderId, timeline, count }` | `ListResult<TagScanEvent> & { orderRef: string; orderId: string }` | now `cursor`, `limit` |
| `orders.search` | `{ orders, limit, offset }` | `ListResult<Order>` | no `offset`, `query.sortBy`, `query.sortOrder`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`, `includeItems`; now `cursor`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `partners.claimSets` | `PartnerClaimSet[]` | `ListResult<PartnerClaimSet>` | now `limit`, `cursor`; **one page now** |
| `partners.list` | `Partner[]` | `ListResult<Partner>` | now `limit`, `cursor`; **one page now** |
| `partners.resolveTags` | `PartnerTagHit[]` | `ListResult<PartnerTagHit>` | always whole |
| `partners.tagAttempts` | `ClientErrorEvent[]` | `ListResult<ClientErrorEvent>` | now `limit`, `cursor` |
| `payments.admin.intents` | `PaymentList { data, hasMore, next }` | `ListResult<PaymentRecord>` | no `since`, `after`; now `from`, `cursor` |
| `products.list` | `ProductResponse[]` | `ListResult<ProductResponse>` | now `limit`, `cursor`, `expand`; **one page now** |
| `products.admin.list` | `ProductResponse[]` | `ListResult<ProductResponse>` | now `limit`, `cursor`, `expand`; **one page now** |
| `products.listAssets` | `unknown` | `ListResult<AssetResponse>` | now `limit`, `cursor`; **one page now** |
| `products.admin.listAssets` | `unknown` | `ListResult<AssetResponse>` | now `limit`, `cursor`; **one page now** |
| `products.search` | `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }` | `ListResult<ProductResponse> & { meta?: ProductSearchMeta }` | no `page.limit`, `page.offset`, `page.cursor`, `query.search`, `sort`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `limit`, `cursor`, `q`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `products.admin.search` | `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }` | `ListResult<ProductResponse> & { meta?: ProductSearchMeta }` | no `page.limit`, `page.offset`, `page.cursor`, `query.search`, `sort`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `limit`, `cursor`, `q`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `proofs.listForProduct` | `ProofResponse[]` | `ListResult<ProofResponse>` | no `lastCursor`, `page`, `perPage`, `includes`; now `limit`, `cursor`, `expand` |
| `proofs.list` | `ProofResponse[]` | `ListResult<ProofResponse>` | no `include`; now `limit`, `cursor`, `expand`; **one page now** |
| `proofs.listByBatch` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.listByProduct` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.listByUser` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.listGrants` | `ProofGrant[]` | `ListResult<ProofGrant>` | now `limit`, `cursor`; **one page now** |
| `secrets.list` | `SecretList { secrets }` | `ListResult<SecretMeta>` | always whole |
| `secrets.listOwn` | `SecretList { secrets }` | `ListResult<SecretMeta>` | always whole |
| `segments.list` | `{ items, limit, offset }` | `ListResult<SegmentRecord>` | no `offset`; now `cursor` |
| `segments.recipients` | `{ items, limit, offset, total, note? }` | `ListResult<Recipient> & { note?: string }` | no `offset`; now `cursor` |
| `serviceAccounts.list` | `{ serviceAccounts, access }` | `ListResult<ServiceAccount> & { access: ServiceAccountAccess[] }` | now `limit`, `cursor`; **one page now** |
| `shop.admin.listOrders` | `{ items, total, limit, offset }` | `ListResult<ShopAdminOrder>` | no `offset`; now `cursor` |
| `shop.admin.listPrices` | `{ items, total, limit, offset }` | `ListResult<ShopPrice>` | no `offset`; now `cursor` |
| `shop.myOrders` | `{ items, total, limit, offset }` | `ListResult<ShopBuyerOrder>` | no `offset`; now `cursor` |
| `shop.products` | `{ currency, items }` | `ShopProductList (ListResult<ShopProduct> & { currency, categories })` | now `limit`, `cursor`; **one page now** |
| `memberships.admin.list` | `{ items, total, limit, offset }` | `ListResult<PlanSubscription>` | no `offset`; now `cursor` |
| `memberships.admin.listPlans` | `{ items, total, limit, offset }` | `ListResult<PlanWithPrices>` | no `offset`; now `cursor` |
| `memberships.mine` | `MySubscription[]` | `ListResult<MySubscription>` | now `limit`, `cursor`; **one page now** |
| `memberships.plans` | `PublicPlan[]` | `ListResult<PublicPlan>` | now `limit`, `cursor`; **one page now** |
| `tags.byRef` | `{ tags }` | `ListResult<Tag>` | now `limit`, `cursor`; **one page now** |
| `tags.list` | `{ tags, limit, offset }` | `ListResult<Tag>` | no `offset`; now `cursor` |
| `tags.resolve` | `{ count, tags, embedded }` | `ListResult<Tag> & { count: number; embedded: TagEmbedded }` | always whole |
| `tags.publicByRef` | `{ tags, embedded }` | `ListResult<Tag> & { embedded: TagEmbedded }` | now `limit`, `cursor`; **one page now** |
| `tags.publicByRefPost` | `{ tags, embedded }` | `ListResult<Tag> & { embedded: TagEmbedded }` | now `limit`, `cursor`; **one page now** |
| `templates.list` | `Template[]` | `ListResult<Template>` | now `limit`, `cursor`; **one page now** |
| `templates.listAllowed` | `TemplatePublic[]` | `ListResult<TemplatePublic>` | now `limit`, `cursor`; **one page now** |
| `templates.listAllowedGlobal` | `TemplatePublic[]` | `ListResult<TemplatePublic>` | now `limit`, `cursor`; **one page now** |
| `translations.list` | `{ items, total?, limit?, offset? }` | `ListResult<TranslationRecord>` | no `offset`; now `cursor` |
| `translations.lookup` | `TranslationLookupResponse { targetLanguage, sourceLanguage?, mode?, items }` | `ListResult<TranslationLookupItem> & { targetLanguage, sourceLanguage?, mode? }` | always whole |
| `translations.places` | `{ places }` | `ListResult<{ contextKey, total, edited }>` | now `limit`, `cursor`; **one page now** |
| `userAppData.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `userGroups.history` | `UserGroupChange[]` | `ListResult<UserGroupChange>` | now `cursor`, `limit` |
| `userGroups.list` | `UserGroup[]` | `ListResult<UserGroup>` | now `limit`, `cursor`; **one page now** |
| `userGroups.members` | `UserGroupMember[]` | `ListResult<UserGroupMember>` | now `limit`, `cursor`; **one page now** |
| `userGroups.ofUser` | `UserGroupRef[]` | `ListResult<UserGroupRef>` | now `limit`, `cursor`; **one page now** |
| `variants.list` | `VariantResponse[]` | `ListResult<VariantResponse>` | now `limit`, `cursor`; **one page now** |
| `walletPasses.list` | `{ ok: true, passes }` | `ListResult<WalletPass>` | now `limit`, `cursor`; **one page now** |
| `walletPasses.mine` | `{ ok: true, passes }` | `ListResult<WalletPassSummary>` | now `limit`, `cursor`; **one page now** |
| `shop.admin.listDiscounts` | `{ items, total, limit, offset }` | `ListResult<ShopDiscountCode>` | no `offset`, `search`; now `cursor`, `q` |
| `shop.admin.listStockLevels` | `{ items }` | `ListResult<ShopStockLevel>` | now `limit`, `cursor`; **one page now** |
| `integrations.listLibrary` | `{ pieces }` | `ListResult<LibraryPiece>` | always whole |
<!-- upgrade-table:lists:end -->

## Every delete that changed

Generated from `upgrade/3.json` (`node scripts/upgrade-table.mjs`).

<!-- upgrade-table:deletes:start -->
53 functions. `Deleted` is `{ id: string, deleted: true }`.

| Function | SDK 2 returned | SDK 3 returns | Note |
|---|---|---|---|
| `ai.public.clearSession` | `{ success: boolean }` | `Deleted` |  |
| `app.cases.remove` | `{ success: boolean }` | `Deleted` |  |
| `app.records.remove` | `{ success: boolean }` | `Deleted` |  |
| `app.threads.remove` | `{ success: boolean }` | `Deleted` |  |
| `appConfiguration.removeConfig` | `void` | `Deleted` |  |
| `appConfiguration.removeDataItem` | `void` | `Deleted` |  |
| `assets.remove` | `void` | `Deleted` |  |
| `assets.admin.remove` | `{ deleted: true }` | `Deleted` |  |
| `attestation.remove` | `void` | `Deleted` | The types said nothing came back; the record did. Now `{ id, deleted: true }`. |
| `authKit.remove` | `void` | `Deleted` |  |
| `authKit.removeAccount` | `SuccessResponse` | `Deleted` | SDK 2 sent this as a POST, which the API has no route for, so the call could not succeed. It is a DELETE now and works. `id` is the account's user id. |
| `authKit.removeMfaFactor` | `SuccessResponse` | `Deleted` | `id` is the factor (it was `factor`). |
| `authKit.removeSecret` | `{ name: string; removed: true }` | `Deleted` | `id` is the secret's name (it was `name`). |
| `authKit.revokeTrustedDevice` | `SuccessResponse` | `Deleted` |  |
| `batches.remove` | `void` | `Deleted` |  |
| `bookings.blocks.remove` | `{ success: boolean }` | `Deleted` |  |
| `bookings.slots.remove` | `{ success: boolean }` | `Deleted` |  |
| `broadcasts.remove` | `void` | `Deleted` |  |
| `claimSets.remove` | `any (the claim set)` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `collections.remove` | `void` | `Deleted` |  |
| `conditions.remove` | `SavedCondition` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `contacts.remove` | `void` | `Deleted` |  |
| `containers.remove` | `{ success: true }` | `Deleted` |  |
| `crates.remove` | `{ success: boolean }` | `Deleted` |  |
| `facets.remove` | `void` | `Deleted` |  |
| `facets.removeValue` | `void` | `Deleted & { facetKey }` | `id` is the value's key; its facet is beside it as `facetKey`. |
| `files.remove` | `{ ok: true; removed: boolean; softDeleted?: boolean }` | `Deleted & { softDeleted? }` | A file that is not there rejects with a 404 (it was `{ removed: false }`). `softDeleted` is still beside the answer for a kept file. |
| `forms.remove` | `void` | `Deleted` |  |
| `integrations.removeFlow` | `{ deleted: boolean }` | `Deleted` |  |
| `interactions.remove` | `void` | `Deleted` |  |
| `journeys.remove` | `void` | `Deleted` |  |
| `knowledge.removeSet` | `{ deleted: boolean }` | `Deleted` | A set that is not there rejects with a 404 (it was `{ deleted: false }`). |
| `knowledge.removeSource` | `{ deleted: boolean }` | `Deleted` | A source that is not there rejects with a 404 (it was `{ deleted: false }`). |
| `lots.remove` | `{ success: boolean }` | `Deleted` |  |
| `loyalty.remove` | `LoyaltyScheme` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `loyalty.removeEarningRule` | `LoyaltyEarningRule` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `orders.remove` | `{ success: boolean }` | `Deleted` |  |
| `products.remove` | `void` | `Deleted` |  |
| `proofs.remove` | `void` | `Deleted` |  |
| `secrets.remove` | `{ deleted: boolean }` | `Deleted` |  |
| `secrets.removeOwn` | `{ deleted: boolean }` | `Deleted` |  |
| `segments.remove` | `void` | `Deleted` |  |
| `serviceAccounts.remove` | `{ ok: true }` | `Deleted` |  |
| `shop.admin.removePrice` | `{ deleted: true }` | `Deleted` |  |
| `memberships.admin.removePlan` | `{ ok: true }` | `Deleted` |  |
| `memberships.admin.removePrice` | `{ ok: true }` | `Deleted` |  |
| `tags.remove` | `{ success: boolean }` | `Deleted` |  |
| `templates.remove` | `Template` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `userAppData.remove` | `void` | `Deleted` |  |
| `userAppData.removeConfig` | `void` | `Deleted` | Before API 2027-01 this failed on every call (a server fault, mended 9 Dec 2026). It deletes the signed-in person's config for the app. |
| `userGroups.remove` | `UserGroup` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `variants.remove` | `void` | `Deleted` |  |
| `shop.admin.removeDiscount` | `{ deleted: true }` | `Deleted` |  |
<!-- upgrade-table:deletes:end -->
