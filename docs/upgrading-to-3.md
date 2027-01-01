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
`npx smartlinks-upgrade`: it shows the move as seven passes, with every place left in each.

**Trying SDK 3 before it is released.** The alphas are published under the `next` tag, and `^3` never
matches a pre-release. Set the exact version `next` points at, for this package and for each of the two
above the app uses (their `latest` is still the SDK 2 version):

```
npm view @proveanything/smartlinks dist-tags.next
npm install --save-exact @proveanything/smartlinks@next @proveanything/smartlinks-auth-ui@next
```

Keep such a move on a branch of its own, and never release from it.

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
| 6 | `deletes` | A delete whose answer is read: it is `{ id, deleted: true }` now | `--check deletes` finds nothing |
| 7 | `untyped` | Calls the type-check can't see: reached through `any`, their arguments cast away (`{ … } as never`), or written as text | `--check untyped` finds nothing |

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

The same note settles a place in passes 5, 6 and 7 that is right as it is. It never excuses a call that no
longer exists.

**Pass 7 also reads calls written as text**: a data type's `read` recipe in `app.manifest.json`, a note in
`app.admin.json`, an example in the app's AI guide. Each is listed until it is written the SDK 3 way, and
not after: JSON can't hold a note, and needs none.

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
| `sharedDependencies` in the manifest, to `v9` | Error codes compared with a dotted or camel-case string |
| A list answer read the old way: `page.data` → `page.items`, and `rows.map(…)` → the list's `.items` (type-led, below) | Old `attestation` writes, to leave alone |
| A field that only changed name: `contact.contactId` → `contact.id` (type-led) | Every delete whose answer is read where it is made |
| An option the API never read, taken out: `userId`, `source` and the like on `contacts.upsert`, `status` on the public `app.records.list` | Paging by `offset` or `pagination.hasMore`, and sorting: the type-check names each |
| A removed type that was only a list of something: `ContactListResponse` → `ListResult<Contact>`, with its imports | A call through a variable that holds one of two functions: `const call = isAdmin ? functions.admin.call : functions.call` |
| The import of a removed name the file never uses | An SDK function handed on without being called, when its arguments changed: `{ load: products.get }` |
| `saveWith.method` in `app.admin.json`: `SL.appConfiguration.setConfig` → `SL.appConfiguration.admin.setConfig` | A call written as text in the manifest or the AI guide |

Where the new name is already a variable in a file (`const products = await product.list(…)` is
common), it imports the SDK's under another name: `products as productsApi`. Running it twice changes
nothing the second time. It never installs, builds, commits or releases.

**A group you hold under a name of your own** (`const contactApi = SL.contact` or `const { contact } = SL`,
often one per group at the top of a hooks file) is renamed where you take it from the SDK: `SL.contacts`,
`{ contacts: contact }`, and `export { contacts as contact } from …` where a file of yours hands it on. Your own name for it stays, in that file and in any that import it, and the calls
made through it are moved where they are made. Where that name was set with a cast
(`(SL as any).contact`), every call through it is hidden from the type-check: pass 7 lists them under the
name, and taking the cast away there is the one change that lets the type-check see them all.

**The automatic changes come in two steps.** The first reads your code on its own: it knows which calls
are the SDK's, not what they answer. The second type-checks the app against SDK 3 with the first step's
changes in place (using `tsconfig.app.json`, else `tsconfig.json`; `--project` names another) and mends
what the compiler reports as old-shaped code reading a new-shaped answer, on a type the SDK declares:

```typescript
const page = await app.records.admin.list({ collectionId, appId })
page.data.map(show)                          // → page.items.map(show)

const all = await templates.admin.list({ collectionId })   // → (await templates.admin.list({ collectionId })).items
return all.filter((t) => !t.deleted)                       //   `all` is the array it was, everywhere it is used

if (existing?.contactId) save(existing.contactId)          // → existing?.id, existing.id
```

It acts only on an error the type-check reports, so code that is already right is never touched. It needs
the app's packages installed with SDK 3 among them, which is why the dependency is set first; where it
can't run, the report says so and why. `--no-types` leaves it out. The report lists each place it mended
and how many type errors are left.

It shortens pass 3; it doesn't replace it. A call reached through `any` is still invisible to it, and
paging and sorting are still yours to rewrite. Pass 4 matters more for it, not less: a list the script now
reads from `.items` compiles, and is still one page.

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
| `ContactSchema` | `ContactSchemaResult` |  |
| `MobileAdminBundleManifest` | `AdminMobileBundleManifest` |  |
| `CompanyPage` | `ListResult` | The same shape: `{ items, nextCursor, count? }`. |
| `CompanyPageOptions` | `ListOptions` | The same `limit` and `cursor`. |
| `MobileAdminComponentManifest` | `AdminMobileComponentManifest` |  |
| `product.clone` | `products.admin.clone` |  |
| `product.create` | `products.admin.create` |  |
| `product.get` | `products.get` | The whole `product` namespace (singular) is gone: use `products`. |
| `product.getSN` | `products.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `product.list` | `products.list` | Then treat it as a list: `products.list` returns ListResult<ProductResponse>. |
| `product.listAssets` | `products.listAssets` | Then treat it as a list: `products.listAssets` returns ListResult<AssetResponse>. |
| `product.lookupSN` | `products.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `product.refresh` | `products.admin.refresh` |  |
| `product.remove` | `products.admin.remove` |  |
| `product.update` | `products.admin.update` |  |
| `ScannerEventSubscriber` | `AdminMobileEventCallback` |  |
| `async.enqueueAsyncJob` | `jobs.admin.enqueue` | The `async` namespace is gone: starting and following a job live in `jobs` with listing them. |
| `async.getAsyncJobStatus` | `jobs.admin.status` |  |
| `jobs.listJobs` | `jobs.admin.list` | Then treat it as a list: `jobs.admin.list` returns ListResult<Job>. |
| `jobs.getJob` | `jobs.admin.get` |  |
| `collection.getUsers` | `collections.admin.listUsers` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByUser` | `proofs.admin.listByUser` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByProduct` | `proofs.admin.listByProduct` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `proof.getByBatch` | `proofs.admin.listByBatch` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `appConfiguration.deleteConfig` | `appConfiguration.admin.removeConfig` | Deleting is `remove` in every namespace. |
| `appConfiguration.getData` | `appConfiguration.listData` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `appConfiguration.deleteDataItem` | `appConfiguration.admin.removeDataItem` | Deleting is `remove` in every namespace. |
| `appConfiguration.getWidgets` | `appConfiguration.listWidgets` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `userAppData.deleteConfig` | `userAppData.removeConfig` | Deleting is `remove` in every namespace. |
| `asset.deleteAdmin` | `assets.admin.remove` | Deleting is `remove` in every namespace, and the business's asset calls are in `assets.admin`. |
| `asset.listAdmin` | `assets.admin.list` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.getAdmin` | `assets.admin.get` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.updateAdmin` | `assets.admin.update` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.restoreAdmin` | `assets.admin.restore` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `asset.linkAdmin` | `assets.admin.link` | The business's asset calls are in `assets.admin`, like `memberships.admin` and `payments.admin`. |
| `authKit.deleteAccount` | `authKit.removeAccount` | Deleting is `remove` in every namespace. |
| `claimSet.getAll` | `claimSets.admin.list` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `claimSet.getAllTags` | `claimSets.admin.listTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `claimSet.getAssignedTags` | `claimSets.admin.listAssignedTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `batch.getPublic` | `batches.get` | A public call starts with `public`, as the other 45 do. |
| `batch.getBatchTags` | `batches.admin.listTags` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `variant.getPublic` | `variants.get` | A public call starts with `public`, as the other 45 do. |
| `knowledge.deleteSet` | `knowledge.admin.removeSet` | Deleting is `remove` in every namespace. |
| `knowledge.deleteSource` | `knowledge.admin.removeSource` | Deleting is `remove` in every namespace. |
| `template.getAll` | `templates.admin.list` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `template.del` | `templates.admin.remove` | Deleting is `remove` in every namespace. |
| `template.getAllowed` | `templates.listAllowed` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `template.getPublic` | `templates.get` | A public call starts with `public`, as the other 45 do. |
| `template.getAllowedGlobal` | `templates.listAllowedGlobal` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `location.getPublic` | `locations.get` | A public call starts with `public`, as the other 45 do. |
| `order.getItems` | `orders.admin.listItems` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `order.getTimeline` | `orders.admin.listTimeline` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `order.getLocationHistory` | `orders.admin.listLocationHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `app.threads.deleteReply` | `app.threads.removeReply` | Deleting is `remove` in every namespace. |
| `loyalty.getMemberHistory` | `loyalty.admin.listMemberHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `loyalty.publicGetMe` | `loyalty.listMine` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `loyalty.publicGetMineHistory` | `loyalty.listMineHistory` | It returns a list, so it is named `list…`; `get…` is for one thing. |
| `integrations.deleteFlow` | `integrations.admin.removeFlow` | Deleting is `remove` in every namespace. |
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
| `asset.bulkDelete` | `assets.admin.bulkDelete` |  |
| `asset.createResumableUpload` | `assets.createResumableUpload` |  |
| `asset.ensureAssetUrl` | `assets.admin.ensureAssetUrl` |  |
| `asset.suggest` | `assets.admin.suggest` | The business's asset calls are in `assets.admin`. |
| `asset.decideSuggestions` | `assets.admin.decideSuggestions` | The business's asset calls are in `assets.admin`. |
| `asset.library.getSettings` | `assets.library.admin.getSettings` | The Media library's calls need an admin sign-in, so they are in `assets.library.admin`. |
| `asset.library.updateSettings` | `assets.library.admin.updateSettings` | The Media library's calls need an admin sign-in, so they are in `assets.library.admin`. |
| `asset.library.suggest` | `assets.library.admin.suggest` | The Media library's calls need an admin sign-in, so they are in `assets.library.admin`. |
| `asset.library.stop` | `assets.library.admin.stop` | The Media library's calls need an admin sign-in, so they are in `assets.library.admin`. |
| `asset.sizedUrl` | `assets.sizedUrl` |  |
| `asset.srcSet` | `assets.srcSet` |  |
| `asset.SIZED_WIDTHS` | `assets.SIZED_WIDTHS` |  |
| `asset.list` | `assets.list` |  |
| `asset.listForCollection` | `assets.listForCollection` |  |
| `asset.listForProduct` | `assets.listForProduct` |  |
| `asset.listForProof` | `assets.listForProof` |  |
| `asset.publicUploadWithToken` | `assets.uploadWithToken` |  |
| `asset.remove` | `assets.admin.removeScoped` |  |
| `asset.replaceFile` | `assets.admin.replaceFile` |  |
| `asset.requestUploadToken` | `assets.requestUploadToken` |  |
| `asset.resumeUpload` | `assets.resumeUpload` |  |
| `asset.upload` | `assets.upload` |  |
| `asset.uploadFromUrl` | `assets.uploadFromUrl` |  |
| `batch.create` | `batches.admin.create` | The `batch` namespace is `batches` in SDK 3: stored things are plural (docs/conventions.md). |
| `batch.findInCollection` | `batches.admin.resolve` | Turning a code into what it names is `resolve`. |
| `batch.get` | `batches.admin.get` |  |
| `batch.getSN` | `batches.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `batch.list` | `batches.admin.list` |  |
| `batch.listTags` | `batches.admin.listTags` |  |
| `batch.lookupSN` | `batches.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `batch.publicGet` | `batches.get` |  |
| `batch.remove` | `batches.admin.remove` |  |
| `batch.searchInCollection` | `batches.admin.searchInCollection` |  |
| `batch.update` | `batches.admin.update` |  |
| `claimSet.assignClaims` | `claimSets.admin.assignClaims` | The `claimSet` namespace is `claimSets` in SDK 3: stored things are plural (docs/conventions.md). |
| `claimSet.create` | `claimSets.admin.create` |  |
| `claimSet.createTag` | `claimSets.admin.createTag` |  |
| `claimSet.get` | `claimSets.admin.get` |  |
| `claimSet.getReport` | `claimSets.admin.getReport` |  |
| `claimSet.getTagSummary` | `claimSets.admin.getTagSummary` |  |
| `claimSet.importTags` | `claimSets.admin.importTags` |  |
| `claimSet.list` | `claimSets.admin.list` |  |
| `claimSet.listAssignedTags` | `claimSets.admin.listAssignedTags` |  |
| `claimSet.listTags` | `claimSets.admin.listTags` |  |
| `claimSet.ranges.addMember` | `claimSets.ranges.admin.addMember` |  |
| `claimSet.ranges.assign` | `claimSets.ranges.admin.assign` |  |
| `claimSet.ranges.close` | `claimSets.ranges.admin.close` |  |
| `claimSet.ranges.create` | `claimSets.ranges.admin.create` |  |
| `claimSet.ranges.exportFile` | `claimSets.ranges.admin.exportFile` |  |
| `claimSet.ranges.get` | `claimSets.ranges.admin.get` |  |
| `claimSet.ranges.importUids` | `claimSets.ranges.admin.importUids` |  |
| `claimSet.ranges.instructions` | `claimSets.ranges.admin.instructions` |  |
| `claimSet.ranges.list` | `claimSets.ranges.admin.list` |  |
| `claimSet.ranges.next` | `claimSets.ranges.admin.next` |  |
| `claimSet.ranges.recordTag` | `claimSets.ranges.admin.recordTag` |  |
| `claimSet.ranges.removeMember` | `claimSets.ranges.admin.removeMember` |  |
| `claimSet.ranges.resume` | `claimSets.ranges.admin.resume` |  |
| `claimSet.ranges.tags` | `claimSets.ranges.admin.tags` |  |
| `claimSet.ranges.update` | `claimSets.ranges.admin.update` |  |
| `claimSet.remove` | `claimSets.admin.remove` |  |
| `claimSet.tagQuery` | `claimSets.admin.getTagSummaryForProduct` |  |
| `claimSet.update` | `claimSets.admin.update` |  |
| `claimSet.updateClaimData` | `claimSets.admin.updateClaimData` |  |
| `collection.admin.get` | `collections.admin.get` | The `collection` namespace is `collections` in SDK 3: stored things are plural (docs/conventions.md). |
| `collection.admin.getSettings` | `collections.admin.getSettings` |  |
| `collection.assignSN` | `collections.admin.assignSN` |  |
| `collection.checkHubAvailability` | `collections.admin.checkHubAvailability` |  |
| `collection.claimHub` | `collections.admin.claimHub` |  |
| `collection.create` | `collections.admin.create` |  |
| `collection.get` | `collections.get` |  |
| `collection.getAppsConfig` | `collections.getAppsConfig` |  |
| `collection.getByDomain` | `collections.getByDomain` |  |
| `collection.getByHub` | `collections.getByHub` |  |
| `collection.getDomainStatus` | `collections.admin.getDomainStatus` |  |
| `collection.getSN` | `collections.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `collection.getSettings` | `collections.getSettings` |  |
| `collection.getShortId` | `collections.getShortId` |  |
| `collection.inviteUser` | `collections.inviteUser` |  |
| `collection.list` | `collections.admin.list` |  |
| `collection.listUsers` | `collections.admin.listUsers` |  |
| `collection.lookupSN` | `collections.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `collection.readiness` | `collections.admin.readiness` |  |
| `collection.registerDomain` | `collections.admin.registerDomain` |  |
| `collection.releaseDomain` | `collections.admin.releaseDomain` |  |
| `collection.remove` | `collections.admin.remove` |  |
| `collection.setUserAccess` | `collections.admin.setUserAccess` |  |
| `collection.update` | `collections.admin.update` |  |
| `collection.updateSettings` | `collections.admin.updateSettings` |  |
| `contact.bulk` | `contacts.admin.bulk` |  |
| `contact.create` | `contacts.admin.create` | The `contact` namespace is `contacts` in SDK 3: stored things are plural (docs/conventions.md). |
| `contact.erase` | `contacts.admin.erase` |  |
| `contact.exportCsv` | `contacts.admin.exportCsv` |  |
| `contact.findDuplicates` | `contacts.admin.listDuplicates` | Reads many: `list…`. |
| `contact.get` | `contacts.admin.get` |  |
| `contact.getUser` | `contacts.admin.getUser` |  |
| `contact.listCompanies` | `contacts.admin.listCompanies` |  |
| `contact.linkLogin` | `contacts.admin.linkLogin` |  |
| `contact.list` | `contacts.admin.list` |  |
| `contact.lookup` | `contacts.admin.resolve` | Turning a code into what it names is `resolve`. |
| `contact.merge` | `contacts.admin.merge` |  |
| `contact.publicGetMine` | `contacts.getMine` |  |
| `contact.publicGetSchema` | `contacts.getSchema` |  |
| `contact.publicUpdateMine` | `contacts.updateMine` |  |
| `contact.publicUpsert` | `contacts.upsert` |  |
| `contact.query` | `contacts.admin.query` |  |
| `contact.queryFields` | `contacts.admin.queryFields` |  |
| `contact.remove` | `contacts.admin.remove` |  |
| `contact.search` | `contacts.admin.search` |  |
| `contact.update` | `contacts.admin.update` |  |
| `contact.upsert` | `contacts.admin.upsert` |  |
| `crate.create` | `crates.admin.create` | The `crate` namespace is `crates` in SDK 3: stored things are plural (docs/conventions.md). |
| `crate.get` | `crates.admin.get` |  |
| `crate.list` | `crates.admin.list` |  |
| `crate.remove` | `crates.admin.remove` |  |
| `crate.update` | `crates.admin.update` |  |
| `form.admin.get` | `forms.admin.get` | The `form` namespace is `forms` in SDK 3: stored things are plural (docs/conventions.md). |
| `form.admin.list` | `forms.admin.list` |  |
| `form.create` | `forms.admin.create` |  |
| `form.get` | `forms.get` |  |
| `form.list` | `forms.list` |  |
| `form.remove` | `forms.admin.remove` |  |
| `form.update` | `forms.admin.update` |  |
| `location.create` | `locations.admin.create` | The `location` namespace is `locations` in SDK 3: stored things are plural (docs/conventions.md). |
| `location.createGlobal` | `locations.admin.createGlobal` |  |
| `location.getPublicForCollection` | `locations.getPublicForCollection` |  |
| `location.publicGet` | `locations.get` |  |
| `location.search` | `locations.admin.search` |  |
| `order.addItems` | `orders.admin.addItems` | The `order` namespace is `orders` in SDK 3: stored things are plural (docs/conventions.md). |
| `order.create` | `orders.admin.create` |  |
| `order.get` | `orders.admin.get` |  |
| `order.getAnalytics` | `orders.admin.getAnalytics` |  |
| `order.getBulkAnalytics` | `orders.admin.getBulkAnalytics` |  |
| `order.getCollectionSummary` | `orders.admin.getCollectionSummary` |  |
| `order.lineDone` | `orders.admin.lineDone` |  |
| `order.list` | `orders.admin.list` |  |
| `order.listItems` | `orders.admin.listItems` |  |
| `order.listLocationHistory` | `orders.admin.listLocationHistory` |  |
| `order.listTimeline` | `orders.admin.listTimeline` |  |
| `order.query` | `orders.admin.search` |  |
| `order.remove` | `orders.admin.remove` |  |
| `order.removeItems` | `orders.admin.removeItems` |  |
| `order.reports` | `orders.admin.reports` |  |
| `order.update` | `orders.admin.update` |  |
| `partner.claimSets` | `partners.admin.claimSets` | The `partner` namespace is `partners` in SDK 3: stored things are plural (docs/conventions.md). |
| `partner.createClaimSet` | `partners.admin.createClaimSet` |  |
| `partner.get` | `partners.admin.get` |  |
| `partner.getClaimSet` | `partners.admin.getClaimSet` |  |
| `partner.list` | `partners.admin.list` |  |
| `partner.lookupTags` | `partners.admin.resolveTags` | Turning a code into what it names is `resolve`. |
| `partner.tagAttempts` | `partners.admin.tagAttempts` |  |
| `proof.acceptTransfer` | `proofs.acceptTransfer` | The `proof` namespace is `proofs` in SDK 3: stored things are plural (docs/conventions.md). |
| `proof.admin.get` | `proofs.admin.get` |  |
| `proof.cancelTransfer` | `proofs.cancelTransfer` |  |
| `proof.declineTransfer` | `proofs.declineTransfer` |  |
| `proof.claim` | `proofs.claim` |  |
| `proof.claimProduct` | `proofs.claimProduct` |  |
| `proof.create` | `proofs.admin.create` |  |
| `proof.createGrant` | `proofs.createGrant` |  |
| `proof.findByProduct` | `proofs.admin.listForProduct` | Reads many: `list…`. |
| `proof.get` | `proofs.get` |  |
| `proof.getTransfer` | `proofs.getTransfer` |  |
| `proof.listWaiting` | `proofs.listWaiting` |  |
| `proof.listSent` | `proofs.listSent` |  |
| `proof.list` | `proofs.list` |  |
| `proof.listByBatch` | `proofs.admin.listByBatch` |  |
| `proof.listByProduct` | `proofs.admin.listByProduct` |  |
| `proof.listByUser` | `proofs.admin.listByUser` |  |
| `proof.listGrants` | `proofs.listGrants` |  |
| `proof.migrate` | `proofs.admin.migrate` |  |
| `proof.query` | `proofs.admin.query` |  |
| `proof.queryFields` | `proofs.admin.queryFields` |  |
| `proof.redeemGrant` | `proofs.redeemGrant` |  |
| `proof.remove` | `proofs.admin.remove` |  |
| `proof.revokeGrant` | `proofs.revokeGrant` |  |
| `proof.transfer` | `proofs.transfer` |  |
| `proof.update` | `proofs.admin.update` |  |
| `proof.updateValues` | `proofs.updateValues` |  |
| `template.create` | `templates.admin.create` | The `template` namespace is `templates` in SDK 3: stored things are plural (docs/conventions.md). |
| `template.get` | `templates.admin.get` |  |
| `template.getGlobal` | `templates.getGlobal` |  |
| `template.list` | `templates.admin.list` |  |
| `template.listAllowed` | `templates.listAllowed` |  |
| `template.listAllowedGlobal` | `templates.listAllowedGlobal` |  |
| `template.publicGet` | `templates.get` |  |
| `template.remove` | `templates.admin.remove` |  |
| `template.render` | `templates.admin.render` |  |
| `template.renderSource` | `templates.admin.renderSource` |  |
| `template.update` | `templates.admin.update` |  |
| `template.uploadAsset` | `templates.admin.uploadAsset` |  |
| `variant.create` | `variants.admin.create` | The `variant` namespace is `variants` in SDK 3: stored things are plural (docs/conventions.md). |
| `variant.get` | `variants.admin.get` |  |
| `variant.getSN` | `variants.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `variant.list` | `variants.admin.list` |  |
| `variant.lookupSN` | `variants.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `variant.publicGet` | `variants.get` |  |
| `variant.remove` | `variants.admin.remove` |  |
| `variant.update` | `variants.admin.update` |  |
| `wallet.addLinks` | `walletPasses.addLinks` | `wallet` is `walletPasses` in SDK 3: it holds Apple and Google Wallet passes, not a payment wallet. |
| `wallet.byCode` | `walletPasses.admin.byCode` |  |
| `wallet.get` | `walletPasses.admin.get` |  |
| `wallet.issue` | `walletPasses.admin.issue` |  |
| `wallet.list` | `walletPasses.admin.list` |  |
| `wallet.message` | `walletPasses.admin.message` |  |
| `wallet.messageAll` | `walletPasses.admin.messageAll` |  |
| `wallet.mine` | `walletPasses.mine` |  |
| `wallet.status` | `walletPasses.admin.status` |  |
| `wallet.update` | `walletPasses.admin.update` |  |
| `wallet.voidPass` | `walletPasses.admin.voidPass` |  |
| `functions.callAdmin` | `functions.admin.call` | The business's server functions are in `functions.admin`, like every other admin call. |
| `adminCards.saveLayout` | `adminCards.admin.setLayout` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `app.options.saveList` | `app.options.admin.setList` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `authKit.load` | `authKit.get` | The public read of a sign-in kit: `publicGet` (`get` is the admin read). |
| `batches.findInCollection` | `batches.admin.resolve` | Turning a code into what it names is `resolve`. |
| `batches.lookupSN` | `batches.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `batches.getSN` | `batches.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `collections.lookupSN` | `collections.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `collections.getSN` | `collections.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `comms.patchSettings` | `comms.admin.updateSettings` | Changes the fields given: `updateSettings`. |
| `contacts.findDuplicates` | `contacts.admin.listDuplicates` | Reads many: `list…`. |
| `contacts.lookup` | `contacts.admin.resolve` | Turning a code into what it names is `resolve`. |
| `containers.findForItem` | `containers.admin.listForItem` | Reads many: `list…`. |
| `files.put` | `files.admin.create` | Makes a new file: `create`. |
| `integrations.saveConnectorInstallation` | `integrations.admin.setConnectorInstallation` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `knowledge.saveSet` | `knowledge.admin.upsertSet` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `nfc.lookupTag` | `nfc.resolveTag` | Turning a code into what it names is `resolve`. |
| `partners.lookupTags` | `partners.admin.resolveTags` | Turning a code into what it names is `resolve`. |
| `products.lookupSN` | `products.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `products.getSN` | `products.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `proofs.findByProduct` | `proofs.admin.listForProduct` | Reads many: `list…`. |
| `qr.lookupShortCode` | `qr.resolveShortCode` | Turning a code into what it names is `resolve`. |
| `secrets.set` | `secrets.admin.create` | Makes a secret with a generated ref: `create`. Saving a named secret is `setValue` (was `put`). |
| `secrets.put` | `secrets.admin.setValue` | Saves the named secret your server functions read: `setValue`. (`secrets.set` is now `create`.) |
| `tagCodes.lookup` | `tagCodes.admin.resolve` | Turning a code into what it names is `resolve`. |
| `tags.lookupTags` | `tags.resolve` | Turning a code into what it names is `resolve`. |
| `translations.saveRules` | `translations.admin.setRules` | Replacing a whole setting is `set`; making-or-changing is `upsert`. |
| `variants.lookupSN` | `variants.admin.getBySerial` | A serial number reads one record: `getBySerial`. |
| `variants.getSN` | `variants.admin.listSerials` | It lists serial numbers: `listSerials` (`get` never returns a list). |
| `app.options.get` | `app.options.list` | It returns a list: `list` (`get` never returns a list). |
| `app.options.admin.get` | `app.options.admin.list` | It returns a list: `list` (`get` never returns a list). |
| `ProductResponse` | `Product` | One name per thing. A public product no longer declares the business-only `admin` block: `products.admin.*` answers `AdminProduct`. |
| `PublicProduct` | `Product` | `Product` is now the public product; the business view is `AdminProduct`. |
| `CollectionResponse` | `Collection` | One name per thing. `Collection` is the public collection (`roles` only when the signed-in person has a role); `collections.admin.*` answers `AdminCollection`. |
| `ProofResponse` | `Proof` | One name per thing. `proofs.admin.*` answers `AdminProof`, with the business-only `admin` block. |
| `AssetResponse` | `Asset` | One name per thing. A public asset no longer carries who uploaded it; `assets.admin.*` answers `AdminAsset`. |
| `FileRecord` | `AdminAsset` | Files are the business's own, so a file is an `AdminAsset`. |
| `integrations.saveConnectorOAuthApp` | `integrations.admin.setConnectorOAuthApp` | Verbs: `set` replaces one whole setting. |
| `shop.findOrder` | `shop.resolveOrder` | Turning codes people hold (an order number and an email) into the thing they name is `resolve`; `find` isn't used (docs/conventions.md). |
| `shop.order` | `shop.getOrder` | Reading one thing by its id is `get`. The seller's view stays `shop.admin.getOrder`; `shop.adminIf(isAdmin).getOrder` chooses. |
| `shop.receipt` | `shop.getReceipt` | Reading one thing by its id is `get`. |
| `shop.admin.stockLevels` | `shop.admin.listStockLevels` | It reads many, so it is a `list`. |
| `shop.admin.resolveAttention` | `shop.admin.clearAttention` | `resolve` is for turning codes into things; a note dealt with is cleared. |
| `shop.admin.receipt` | `shop.admin.getReceipt` | Reading one thing by its id is `get`. |
| `signInHistory.contact` | `signInHistory.admin.listForContact` | It reads many, so it is a `list`; a contact's, like `proofs.admin.listForProduct`. |
| `signInHistory.staff` | `signInHistory.admin.listStaff` | It reads many, so it is a `list`. |
| `signInHistory.platform` | `signInHistory.admin.listForUser` | It reads many, so it is a `list`; one person's. |
| `integrations.connectorActionOptions` | `integrations.admin.getConnectorActionOptions` | Every call starts with its verb. |
| `products.query` | `products.search` | `query` is the standard query now (below). The product search keeps its arguments and its answer under `search`. |
| `products.standardQuery` | `products.admin.query` | The standard query has the name `query` on every resource. |
| `products.standardQueryFields` | `products.admin.queryFields` |  |
| `interactions.query` | `interactions.admin.listEvents` | A filtered list of events. |
| `facets.query` | `facets.admin.counts` | It returns counts per facet value, not rows. |
| `facets.publicQuery` | `facets.counts` | It returns counts per facet value, not rows. |
| `comms.queryByUser` | `comms.admin.listByUser` | A filtered list. |
| `comms.queryRecipientIds` | `comms.admin.listRecipientIds` | A filtered list. |
| `ProductQueryRequest` | `ProductSearchOptions` |  |
| `QueryOrdersRequest` | `OrderSearchOptions` |  |
| `AdminInteractionsQueryRequest` | `InteractionEventListOptions` |  |
| `FacetQueryRequest` | `FacetCountsInput` |  |
| `FacetQueryResponse` | `FacetCountsResult` |  |
| `bookings.reopen` | `bookings.admin.reopen` | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.door` | `bookings.admin.door` | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.arrivals` | `bookings.admin.arrivals` | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.sendBroadcast` | `broadcasts.admin.send` | A second name for `send`. |
| `ProductCreateRequest` | `ProductInput` |  |
| `FacetValueDefinition` | `FacetValue` |  |
| `MagicLinkVerifyResponse` | `AuthLoginResult` |  |
| `ContactResponse` | `Contact` |  |
| `TemplatePublic` | `TemplateBase` |  |
| `AppendInteractionBody` | `InteractionEventBase` |  |
| `AnalyticsCountryRequest` | `LegacyAnalyticsInput` |  |
| `UpdateTagResponse` | `Tag` |  |
| `GetTagResponse` | `Tag` |  |
| `CreateOrderResponse` | `Order` |  |
| `GetOrderResponse` | `Order` |  |
| `UpdateOrderResponse` | `Order` |  |
| `AddItemsResponse` | `Order` |  |
| `RemoveItemsResponse` | `Order` |  |
| `GetOrderItemsParams` | `ListOptions` |  |
| `LocationScan` | `TagScanEvent` |  |
| `LocationRequest` | `ListOptions` |  |
| `GetCrateResponse` | `Crate` |  |
| `CreateCrateResponse` | `Crate` |  |
| `UpdateCrateResponse` | `Crate` |  |
| `AnalyticsLocation` | `GeoLocation` |  |
| `AuthLocation` | `GeoLocation` |  |
| `BatchUpdateRequest` | `BatchInput` | What you write is `BatchInput`, for a create and for an update. |
| `BatchCreateRequest` | `BatchInput` | What you write is `BatchInput`, for a create and for an update. |
| `ReverseTagLookupParams` | `ByRefOptions` |  |
| `UserProfile` | `AuthKitUser` |  |
| `PasswordResetRequestResponse` | `AuthKitActionResult` |  |
| `EmailVerificationActionResponse` | `AuthKitActionResult` |  |
| `MagicLinkSendResponse` | `AuthKitActionResult` |  |
| `ScopedFieldOption` | `FieldOption` |  |
| `CancelTransferOptions` | `TransferOptions` |  |
| `DeclineTransferOptions` | `TransferOptions` |  |
| `AcceptTransferOptions` | `TransferOptions` |  |
| `ContactUpdateRequest` | `ContactInput` | What you write is `ContactInput`, for a create and for an update. |
| `ContactBulkRequest` | `ContactBulkInput` |  |
| `ContactBulkResponse` | `ContactBulkResult` |  |
| `ContactCreateRequest` | `ContactInput` | What you write is `ContactInput`, for a create and for an update. |
| `BroadcastRecipientsResponse` | `RecipientsResult` |  |
| `SegmentRecipientsResponse` | `RecipientsResult` |  |
| `BroadcastSendTestRequest` | `BroadcastPreviewInput` |  |
| `TemplateRenderSourceResponse` | `TemplateRenderResult` |  |
| `ResolveAllContext` | `RecordTarget` |  |
| `DestinationAbout` | `AboutTarget` |  |
| `MessageAbout` | `AboutTarget` |  |
| `CollectionApp` | `AppConfig` |  |
| `Recipient` | `Contact` | A recipient is a contact. |
| `BatchResponse` | `Batch` | What a visitor gets. `batches.admin` calls answer `AdminBatch`, which adds the `admin` zone. |
| `VariantResponse` | `Variant` | What a visitor gets. `variants.admin` calls answer `AdminVariant`, which adds the `admin` zone. |
| `InteractionTypeRecord` | `AdminInteractionType` | What `interactions.admin` calls answer. The public `interactions.list` and `get` answer `InteractionType`: how it is shown and the flags a visitor may see, with no effects. |
| `adminViews.DestinationAbout` | `adminViews.AboutTarget` | One type for what a message or a destination is about: `AboutTarget`. |
| `PortalPathParams` | `PortalPathOptions` |  |
| `Gs1DigitalLinkParams` | `Gs1DigitalLinkOptions` |  |
| `ConditionParams` | `ConditionOptions` |  |
| `LoginResponse` | `LoginResult` |  |
| `VerifyTokenResponse` | `VerifyTokenResult` |  |
| `AccountInfoResponse` | `AccountInfoResult` |  |
| `UserAccountRegistrationRequest` | `UserAccountRegistrationInput` |  |
| `CommsRecipientIdsQuery` | `CommsRecipientIdsOptions` |  |
| `CommsRecipientsWithoutInteractionQuery` | `CommsRecipientsWithoutInteractionOptions` |  |
| `CommsRecipientsWithInteractionQuery` | `CommsRecipientsWithInteractionOptions` |  |
| `CommsSettingsGetResponse` | `CommsSettingsGetResult` |  |
| `CommsPublicTopicsResponse` | `CommsPublicTopicsResult` |  |
| `UnsubscribeQuery` | `UnsubscribeOptions` |  |
| `UnsubscribeResponse` | `UnsubscribeResult` |  |
| `CommsConsentUpsertRequest` | `CommsConsentUpsertInput` |  |
| `CommsPreferencesUpsertRequest` | `CommsPreferencesUpsertInput` |  |
| `CommsSubscribeRequest` | `CommsSubscribeInput` |  |
| `CommsSubscribeResponse` | `CommsSubscribeResult` |  |
| `CommsSubscriptionCheckQuery` | `CommsSubscriptionCheckOptions` |  |
| `CommsSubscriptionCheckResponse` | `CommsSubscriptionCheckResult` |  |
| `CommsListMethodsQuery` | `CommsListMethodsOptions` |  |
| `CommsListMethodsResponse` | `CommsListMethodsResult` |  |
| `RegisterEmailMethodRequest` | `RegisterEmailMethodInput` |  |
| `RegisterSmsMethodRequest` | `RegisterSmsMethodInput` |  |
| `RegisterMethodResponse` | `RegisterMethodResult` |  |
| `SubscriptionsResolveRequest` | `SubscriptionsResolveInput` |  |
| `SubscriptionsResolveResponse` | `SubscriptionsResolveResult` |  |
| `LotPayload` | `LotData` |  |
| `LotCreateInput` | `LotInput` |  |
| `ListLotsParams` | `LotListOptions` |  |
| `ResolveLotResponse` | `ResolveLotResult` |  |
| `VariantCreateRequest` | `VariantInput` |  |
| `VariantUpdateRequest` | `VariantUpdateInput` |  |
| `BroadcastSendRequest` | `BroadcastSendInput` |  |
| `ProductSearchRequest` | `ProductSearchOptions` |  |
| `ProductUpdateRequest` | `ProductUpdateInput` |  |
| `TranslationLookupSingleRequest` | `TranslationLookupSingleInput` |  |
| `TranslationLookupBatchRequest` | `TranslationLookupBatchInput` |  |
| `TranslationLookupRequest` | `TranslationLookupInput` |  |
| `TranslationLookupResponse` | `TranslationLookupResult` |  |
| `ResolvedTranslationResponse` | `ResolvedTranslationResult` |  |
| `TranslationListParams` | `TranslationListOptions` |  |
| `TranslationUpdateRequest` | `TranslationUpdateInput` |  |
| `FacetGetParams` | `FacetGetOptions` |  |
| `FacetListParams` | `FacetListOptions` |  |
| `FacetListResponse` | `FacetListResult` |  |
| `FacetNamespaceListResponse` | `FacetNamespaceListResult` |  |
| `FacetCountsRequest` | `FacetCountsInput` |  |
| `FacetCountsResponse` | `FacetCountsResult` |  |
| `FacetValueGetParams` | `FacetValueGetOptions` |  |
| `FacetValueListParams` | `FacetValueListOptions` |  |
| `FacetValueListResponse` | `FacetValueListResult` |  |
| `FacetValueResponse` | `FacetValueResult` |  |
| `PublicFacetListParams` | `PublicFacetListOptions` |  |
| `CollectionCreateRequest` | `CollectionInput` |  |
| `CollectionUpdateRequest` | `CollectionUpdateInput` |  |
| `HubAvailabilityResponse` | `HubAvailabilityResult` |  |
| `ProofCreateRequest` | `ProofInput` |  |
| `ProofUpdateRequest` | `ProofUpdateInput` |  |
| `ProofClaimRequest` | `ProofClaimInput` |  |
| `CreateGrantOptions` | `GrantCreateOptions` |  |
| `QrShortCodeLookupResponse` | `QrShortCodeLookupResult` |  |
| `ByRefRequest` | `ByRefOptions` |  |
| `UpdateProfileResponse` | `ProfileUpdateResult` |  |
| `SuccessResponse` | `SuccessResult` |  |
| `AuthLoginResponse` | `AuthLoginResult` |  |
| `RefreshResponse` | `RefreshResult` |  |
| `LogoutResponse` | `LogoutResult` |  |
| `PhoneSendCodeResponse` | `PhoneSendCodeResult` |  |
| `PhoneVerifyResponse` | `PhoneVerifyResult` |  |
| `VerifyResetTokenResponse` | `VerifyResetTokenResult` |  |
| `PasswordResetCompleteResponse` | `PasswordResetCompleteResult` |  |
| `EmailVerifyTokenResponse` | `EmailVerifyTokenResult` |  |
| `SendWhatsAppRequest` | `SendWhatsAppInput` |  |
| `SendWhatsAppResponse` | `SendWhatsAppResult` |  |
| `ExchangeWhatsAppSessionResponse` | `ExchangeWhatsAppSessionResult` |  |
| `VerifyWhatsAppResponse` | `VerifyWhatsAppResult` |  |
| `WhatsAppStatusResponse` | `WhatsAppStatusResult` |  |
| `SendSmsVerifyRequest` | `SendSmsVerifyInput` |  |
| `SendSmsVerifyResponse` | `SendSmsVerifyResult` |  |
| `VerifySmsResponse` | `VerifySmsResult` |  |
| `UpsertContactRequest` | `ContactUpsertInput` |  |
| `UpsertContactResponse` | `ContactUpsertResult` |  |
| `AuthKitSetIdentityResponse` | `AuthKitSetIdentityResult` |  |
| `AuthKitSettingsResponse` | `AuthKitSettingsResult` |  |
| `AuthKitSetupRequest` | `AuthKitSetupInput` |  |
| `AuthKitSetupResponse` | `AuthKitSetupResult` |  |
| `FunctionListResponse` | `FunctionListResult` |  |
| `SaveConditionRequest` | `SaveConditionInput` |  |
| `AppsConfigResponse` | `AppsConfigResult` |  |
| `RegisterDomainResponse` | `RegisterDomainResult` |  |
| `ProofFindQuery` | `ProofFindOptions` |  |
| `ProofValuesUpdateRequest` | `ProofValuesUpdateInput` |  |
| `GetWidgetInstanceOptions` | `WidgetInstanceGetOptions` |  |
| `ListAssetsOptions` | `AssetListOptions` |  |
| `UpdateAssetOptions` | `AssetUpdateOptions` |  |
| `DeleteAssetOptions` | `AssetDeleteOptions` |  |
| `UploadTokenResponse` | `UploadTokenResult` |  |
| `CreateResumableUploadOptions` | `ResumableUploadCreateOptions` |  |
| `SearchBatchesRequest` | `BatchesSearchOptions` |  |
| `UpdateClaimDataRequest` | `ClaimDataUpdateInput` |  |
| `AssignClaimsRequest` | `AssignClaimsInput` |  |
| `CreateClaimSetTagRequest` | `ClaimSetTagInput` |  |
| `CreateClaimSetRequest` | `ClaimSetInput` |  |
| `UpdateClaimSetRequest` | `ClaimSetUpdateInput` |  |
| `AssignClaimsResponse` | `AssignClaimsResult` |  |
| `UpdateClaimDataResponse` | `ClaimDataUpdateResult` |  |
| `ImportClaimSetTagsRequest` | `ImportClaimSetTagsInput` |  |
| `ImportClaimSetTagsResponse` | `ImportClaimSetTagsResult` |  |
| `CreateClaimSetTagResponse` | `ClaimSetTagCreateResult` |  |
| `CreateClaimSetRangeRequest` | `ClaimSetRangeInput` |  |
| `UpdateClaimSetRangeRequest` | `ClaimSetRangeUpdateInput` |  |
| `AddClaimSetRangeMemberRequest` | `AddClaimSetRangeMemberInput` |  |
| `AddClaimSetRangeMemberResponse` | `AddClaimSetRangeMemberResult` |  |
| `CloseClaimSetRangeResponse` | `CloseClaimSetRangeResult` |  |
| `ImportClaimSetRangeUidsRequest` | `ImportClaimSetRangeUidsInput` |  |
| `ImportClaimSetRangeUidsResponse` | `ImportClaimSetRangeUidsResult` |  |
| `AssignClaimSetRangeRequest` | `AssignClaimSetRangeInput` |  |
| `AssignClaimSetRangeResponse` | `AssignClaimSetRangeResult` |  |
| `CreatePartnerClaimSetRequest` | `PartnerClaimSetInput` |  |
| `TagCodeAttachRequest` | `TagCodeAttachInput` |  |
| `PushVapidResponse` | `PushVapidResult` |  |
| `PushSubscribeResponse` | `PushSubscribeResult` |  |
| `RegisterPushMethodRequest` | `RegisterPushMethodInput` |  |
| `CommsSignupRequest` | `CommsSignupInput` |  |
| `CommsSignupResponse` | `CommsSignupResult` |  |
| `TransactionalSendRequest` | `TransactionalSendInput` |  |
| `TransactionalSendResponse` | `TransactionalSendSuccess` |  |
| `NfcValidateRequest` | `NfcValidateInput` |  |
| `NfcValidateResponse` | `NfcValidateResult` |  |
| `NfcClaimTagRequest` | `NfcClaimTagInput` |  |
| `ContactDuplicatesResponse` | `ContactDuplicatesResult` |  |
| `ContactMergeResponse` | `ContactMergeResult` |  |
| `ContactLinkLoginResponse` | `ContactLinkLoginResult` |  |
| `ContactExportRequest` | `ContactExportOptions` |  |
| `ContactExportResponse` | `ContactExportResult` |  |
| `ContactSearchParams` | `ContactSearchOptions` |  |
| `PublicContactUpsertRequest` | `PublicContactUpsertInput` |  |
| `PublicContactUpsertResponse` | `PublicContactUpsertResult` |  |
| `UserSearchResponse` | `UserSearchResult` |  |
| `PublicGetMyContactResponse` | `PublicGetMyContactResult` |  |
| `PublicUpdateMyContactResponse` | `PublicUpdateMyContactResult` |  |
| `ContactSchemaResponse` | `ContactSchemaResult` |  |
| `ListBroadcastsQuery` | `BroadcastListOptions` |  |
| `BroadcastPreviewRequest` | `BroadcastPreviewInput` |  |
| `BroadcastPreviewResponse` | `BroadcastPreviewResult` |  |
| `BroadcastSendTestResponse` | `BroadcastSendTestResult` |  |
| `BroadcastSendManualRequest` | `BroadcastSendManualInput` |  |
| `BroadcastSendManualResponse` | `BroadcastSendManualResult` |  |
| `BroadcastAppendEventBody` | `BroadcastAppendEventInput` |  |
| `BroadcastAppendBulkBody` | `BroadcastAppendBulkInput` |  |
| `ListSegmentsQuery` | `SegmentListOptions` |  |
| `CreateUserGroupRequest` | `UserGroupInput` |  |
| `UpdateUserGroupRequest` | `UserGroupUpdateInput` |  |
| `AddUserGroupMemberRequest` | `AddUserGroupMemberInput` |  |
| `UserGroupHistoryParams` | `UserGroupHistoryOptions` |  |
| `OperativeCreateInput` | `OperativeInput` |  |
| `DeviceCreateInput` | `DeviceInput` |  |
| `ShortLinkCreateInput` | `ShortLinkInput` |  |
| `CreateServiceAccountInput` | `ServiceAccountInput` |  |
| `UpdateServiceAccountInput` | `ServiceAccountUpdateInput` |  |
| `CreateServiceAccountResult` | `ServiceAccountCreateResult` |  |
| `SignInHistoryParams` | `SignInHistoryOptions` |  |
| `StaffSignInHistoryParams` | `StaffSignInHistoryOptions` |  |
| `DppPassportListQuery` | `DppPassportListOptions` |  |
| `CreateWorkOrderInput` | `WorkOrderInput` |  |
| `UpdateWorkOrderInput` | `WorkOrderUpdateInput` |  |
| `WorkOrderListParams` | `WorkOrderListOptions` |  |
| `ListJourneysQuery` | `JourneyListOptions` |  |
| `CreateJourneyBody` | `JourneyInput` |  |
| `UpdateJourneyBody` | `JourneyUpdateInput` |  |
| `JourneyStatsRequest` | `JourneyStatsInput` |  |
| `JourneyStatsResponse` | `JourneyStatsResult` |  |
| `JourneyStepRecipientsRequest` | `JourneyStepRecipientsInput` |  |
| `JourneyFunnelReportRequest` | `JourneyFunnelReportInput` |  |
| `JourneyFunnelReportResponse` | `JourneyFunnelReportResult` |  |
| `TemplateRenderRequest` | `TemplateRenderInput` |  |
| `TemplateRenderResponse` | `TemplateRenderResult` |  |
| `TemplateRenderSourceRequest` | `TemplateRenderSourceInput` |  |
| `ListInteractionEventsRequest` | `InteractionEventListOptions` |  |
| `AdminInteractionsCountsByOutcomeRequest` | `AdminInteractionsCountsByOutcomeInput` |  |
| `AdminInteractionsAggregateRequest` | `AdminInteractionsAggregateInput` |  |
| `AdminInteractionsAggregateResponse` | `AdminInteractionsAggregateResult` |  |
| `PublicInteractionsCountsByOutcomeRequest` | `PublicInteractionsCountsByOutcomeInput` |  |
| `PublicInteractionsByUserRequest` | `PublicInteractionsByUserInput` |  |
| `UpdateInteractionBody` | `InteractionUpdateInput` |  |
| `CreateInteractionTypeBody` | `InteractionTypeInput` |  |
| `UpdateInteractionTypeBody` | `InteractionTypeUpdateInput` |  |
| `ListInteractionTypesQuery` | `InteractionTypeListOptions` |  |
| `SubmitInteractionResponse` | `SubmitInteractionResult` |  |
| `AnalyticsClassicReportRequest` | `AnalyticsClassicReportInput` |  |
| `AnalyticsFilterRequest` | `AnalyticsFilterOptions` |  |
| `AnalyticsSummaryRequest` | `AnalyticsSummaryInput` |  |
| `AnalyticsSummaryResponse` | `AnalyticsSummaryResult` |  |
| `AnalyticsTimeseriesRequest` | `AnalyticsTimeseriesInput` |  |
| `AnalyticsTimeseriesResponse` | `AnalyticsTimeseriesResult` |  |
| `AnalyticsBreakdownRequest` | `AnalyticsBreakdownInput` |  |
| `AnalyticsBreakdownResponse` | `AnalyticsBreakdownResult` |  |
| `AnalyticsEventsRequest` | `AnalyticsEventsInput` |  |
| `AnalyticsEventsResponse` | `AnalyticsEventsResult` |  |
| `LegacyAnalyticsRequest` | `LegacyAnalyticsInput` |  |
| `AnalyticsDashboardResponse` | `AnalyticsDashboardResult` |  |
| `AnalyticsProductsResponse` | `AnalyticsProductsResult` |  |
| `AnalyticsQrCodesResponse` | `AnalyticsQrCodesResult` |  |
| `AnalyticsTagsResponse` | `AnalyticsTagsResult` |  |
| `AnalyticsWeeklyRequest` | `AnalyticsWeeklyInput` |  |
| `LocationPayload` | `LocationInput` |  |
| `LocationSearchQuery` | `LocationSearchOptions` |  |
| `ListJobsQuery` | `JobListOptions` |  |
| `EnqueueAsyncJobRequest` | `EnqueueAsyncJobInput` |  |
| `EnqueueAsyncJobResponse` | `EnqueueAsyncJobResult` |  |
| `AdminCardsResponse` | `AdminCardsResult` |  |
| `ConversationActionParams` | `ConversationActionOptions` |  |
| `ConversationPanelRequest` | `ConversationPanelInput` |  |
| `ConversationSuggestRequest` | `ConversationSuggestInput` |  |
| `AddressResponse` | `AddressResult` |  |
| `CreateTagRequest` | `TagInput` |  |
| `BatchCreateTagRequest` | `BatchCreateTagInput` |  |
| `UpdateTagRequest` | `TagUpdateInput` |  |
| `CreateTagResponse` | `TagCreateResult` |  |
| `ListTagsRequest` | `TagListOptions` |  |
| `LookupTagsRequest` | `LookupTagsInput` |  |
| `PublicGetTagResponse` | `PublicGetTagResult` |  |
| `TagLookupResponse` | `TagLookupResult` |  |
| `ByRefResponse` | `ByRefResult` |  |
| `CreateOrderRequest` | `OrderInput` |  |
| `GetOrderParams` | `OrderGetOptions` |  |
| `UpdateOrderRequest` | `OrderUpdateInput` |  |
| `ListOrdersRequest` | `OrderListOptions` |  |
| `AddItemsRequest` | `AddItemsInput` |  |
| `RemoveItemsRequest` | `RemoveItemsInput` |  |
| `OrderSearchRequest` | `OrderSearchOptions` |  |
| `ReportsParams` | `ReportsOptions` |  |
| `ReportsResponse` | `ReportsResult` |  |
| `OrderAnalyticsResponse` | `OrderAnalyticsResult` |  |
| `TimelineRequest` | `TimelineInput` |  |
| `BulkAnalyticsRequest` | `BulkAnalyticsInput` |  |
| `BulkAnalyticsResponse` | `BulkAnalyticsResult` |  |
| `SummaryRequest` | `SummaryInput` |  |
| `CollectionSummaryResponse` | `CollectionSummaryResult` |  |
| `ListCratesRequest` | `CrateListOptions` |  |
| `CreateCrateRequest` | `CrateInput` |  |
| `UpdateCrateRequest` | `CrateUpdateInput` |  |
| `CreateAttestationInput` | `AttestationInput` |  |
| `ModerateAttestationResponse` | `ModerateAttestationResult` |  |
| `ListAttestationsResponse` | `AttestationListResult` |  |
| `CreateOwnerAttestationResponse` | `OwnerAttestationCreateResult` |  |
| `PublicListAttestationsResponse` | `PublicListAttestationsResult` |  |
| `AttestationSummaryResponse` | `AttestationSummaryResult` |  |
| `PublicAttestationSummaryResponse` | `PublicAttestationSummaryResult` |  |
| `AttestationLatestResponse` | `AttestationLatestResult` |  |
| `PublicAttestationLatestResponse` | `PublicAttestationLatestResult` |  |
| `AttestationTreeSummaryResponse` | `AttestationTreeSummaryResult` |  |
| `PublicAttestationTreeSummaryResponse` | `PublicAttestationTreeSummaryResult` |  |
| `AttestationTreeLatestResponse` | `AttestationTreeLatestResult` |  |
| `PublicAttestationTreeLatestResponse` | `PublicAttestationTreeLatestResult` |  |
| `ListAttestationsParams` | `AttestationListOptions` |  |
| `AttestationSummaryParams` | `AttestationSummaryOptions` |  |
| `AttestationLatestParams` | `AttestationLatestOptions` |  |
| `AttestationVerifyParams` | `AttestationVerifyOptions` |  |
| `AttestationTreeSummaryParams` | `AttestationTreeSummaryOptions` |  |
| `AttestationTreeLatestParams` | `AttestationTreeLatestOptions` |  |
| `CreateContainerInput` | `ContainerInput` |  |
| `UpdateContainerInput` | `ContainerUpdateInput` |  |
| `FindContainersForItemResponse` | `FindContainersForItemResult` |  |
| `AddContainerItemsResponse` | `AddContainerItemsResult` |  |
| `RemoveContainerItemsResponse` | `RemoveContainerItemsResult` |  |
| `ListContainersParams` | `ContainerListOptions` |  |
| `PublicListContainersParams` | `PublicListContainersOptions` |  |
| `GetContainerParams` | `ContainerGetOptions` |  |
| `ListContainerItemsParams` | `ContainerItemListOptions` |  |
| `FindContainersForItemParams` | `FindContainersForItemOptions` |  |
| `MfaChallengeSendResponse` | `MfaChallengeSendResult` |  |
| `MfaFinalizeResponse` | `MfaFinalizeResult` |  |
| `MfaEnrollSendResponse` | `MfaEnrollSendResult` |  |
| `MfaTotpEnrollResponse` | `MfaTotpEnrollResult` |  |
| `MfaEnrolledResponse` | `MfaEnrolledResult` |  |
| `MfaFactorsResponse` | `MfaFactorsResult` |  |
| `AuthKitInviteRequest` | `AuthKitInviteInput` |  |
| `AuthKitInviteResponse` | `AuthKitInviteResult` |  |
| `AuthKitRedirectDomainsResponse` | `AuthKitRedirectDomainsResult` |  |
| `AIModel` | `AiModel` |  |
| `AIModelListParams` | `AiModelListOptions` |  |
| `AIModelListResponse` | `AiModelListResult` |  |
| `AIGenerateImageRequest` | `AiGenerateImageInput` |  |
| `AISearchPhotosRequest` | `AiSearchPhotosInput` |  |
| `AISearchPhotosPhoto` | `AiSearchPhotosPhoto` |  |
| `AISearchPhotosResponse` | `AiSearchPhotosResult` |  |
| `AIGeneratedImage` | `AiGeneratedImage` |  |
| `AIGenerateImageResponse` | `AiGenerateImageResult` |  |
| `AIUploadedFile` | `AiUploadedFile` |  |
| `AICacheRef` | `AiCacheRef` |  |
| `AgentRunRequest` | `AgentRunInput` |  |
| `PublicAgentRunRequest` | `PublicAgentRunInput` |  |
| `AgentToolsQuery` | `AgentToolsOptions` |  |
| `CatalogResponse` | `CatalogResult` |  |
| `AppHistoryQuery` | `AppHistoryOptions` |  |
| `ServerFunctionAiRequest` | `ServerFunctionAiInput` |  |
| `PublicViewParams` | `PublicViewOptions` |  |
| `CollectionWidgetsResponse` | `CollectionWidgetsResult` |  |
| `GetCollectionWidgetsOptions` | `CollectionWidgetsGetOptions` |  |
| `AggregateRequest` | `AggregateInput` |  |
| `AggregateResponse` | `AggregateResult` |  |
| `ListQueryParams` | `AppObjectListOptions` |  |
| `CreateCaseInput` | `CaseInput` |  |
| `UpdateCaseInput` | `CaseUpdateInput` |  |
| `CaseSummaryRequest` | `CaseSummaryInput` |  |
| `CaseSummaryResponse` | `CaseSummaryResult` |  |
| `CaseListQueryParams` | `CaseListOptions` |  |
| `CreateThreadInput` | `ThreadInput` |  |
| `UpdateThreadInput` | `ThreadUpdateInput` |  |
| `ThreadListQueryParams` | `ThreadListOptions` |  |
| `UpsertRecordInput` | `RecordUpsertInput` |  |
| `UpsertRecordResponse` | `RecordUpsertResult` |  |
| `CreateRecordInput` | `RecordInput` |  |
| `UpdateRecordInput` | `RecordUpdateInput` |  |
| `RecordListQueryParams` | `RecordListOptions` |  |
| `ResolveAllParams` | `ResolveAllOptions` |  |
| `PreviewRuleParams` | `PreviewRuleOptions` |  |
| `RelatedResponse` | `RelatedResult` |  |
| `CreateRecordResponse` | `RecordCreateResult` |  |
| `CreateBookingInput` | `BookingInput` |  |
| `UpdateBookingInput` | `BookingUpdateInput` |  |
| `BookingListQueryParams` | `BookingListFilters` |  |
| `CreateSlotInput` | `SlotInput` |  |
| `UpdateSlotInput` | `SlotUpdateInput` |  |
| `SlotListQueryParams` | `SlotListFilters` |  |
| `CreateBlockInput` | `BlockInput` |  |
| `BlockListQueryParams` | `BlockListFilters` |  |
| `FreeBusyQuery` | `FreeBusyOptions` |  |
| `FreeBusyResponse` | `FreeBusyResult` |  |
| `ShopPriceListParams` | `ShopPriceListOptions` |  |
| `ShopProductsParams` | `ShopProductsOptions` |  |
| `ShopDiscountListParams` | `ShopDiscountListOptions` |  |
| `ShopOrderListParams` | `ShopOrderListOptions` |  |
| `ShopOrderExportParams` | `ShopOrderExportOptions` |  |
| `PaymentSetupRequest` | `PaymentSetupInput` |  |
| `PaymentListParams` | `PaymentListOptions` |  |
| `CreateLoyaltySchemeBody` | `LoyaltySchemeInput` |  |
| `UpdateLoyaltySchemeBody` | `LoyaltySchemeUpdateInput` |  |
| `CreateLoyaltyEarningRuleBody` | `LoyaltyEarningRuleInput` |  |
| `UpdateLoyaltyEarningRuleBody` | `LoyaltyEarningRuleUpdateInput` |  |
| `RecordLoyaltyTransactionBody` | `RecordLoyaltyTransactionInput` |  |
| `CreateFlowInput` | `FlowInput` |  |
| `UpdateFlowInput` | `FlowUpdateInput` |  |
| `ListFlowsQuery` | `FlowListOptions` |  |
| `ListRunsQuery` | `RunListOptions` |  |
| `ListRunItemsQuery` | `RunItemListOptions` |  |
| `ListSecretsQuery` | `SecretListOptions` |  |
| `ResearchFetchRequest` | `ResearchFetchInput` |  |
| `AppOptionsResponse` | `AppOptionsResult` |  |
| `IssueWalletPassRequest` | `IssueWalletPassInput` |  |
| `PutFileRequest` | `PutFileInput` |  |
| `FetchFileRequest` | `FetchFileInput` |  |
| `ListFilesQuery` | `FileListOptions` |  |
| `ExtractFileRequest` | `ExtractFileInput` |  |
| `ExtractFileResponse` | `ExtractFileResult` |  |
| `ReadFileResponse` | `ReadFileResult` |  |
| `FileLinkResponse` | `FileLinkResult` |  |
| `SaveKnowledgeSetRequest` | `SaveKnowledgeSetInput` |  |
| `UpdateKnowledgeSetRequest` | `KnowledgeSetUpdateInput` |  |
| `AddKnowledgeSourceRequest` | `AddKnowledgeSourceInput` |  |
| `UpdateKnowledgeSourceRequest` | `KnowledgeSourceUpdateInput` |  |
| `KnowledgeSearchRequest` | `KnowledgeSearchOptions` |  |
| `PaginatedResponse` | `PaginatedResult` |  |
| `SubscriptionListParams` | `SubscriptionListFilters` |  |
| `ProductWriteInput` | `ProductInput` |  |
| `utils.ConditionParams` | `utils.ConditionOptions` | Also exported at the top level, where the upgrade tool renames it. |
| `utils.Gs1DigitalLinkParams` | `utils.Gs1DigitalLinkOptions` | Also exported at the top level, where the upgrade tool renames it. |
| `utils.PortalPathParams` | `utils.PortalPathOptions` | Also exported at the top level, where the upgrade tool renames it. |
| `PersonPanelRequest` | `PersonPanelInput` | The same type under SDK 3's naming rule. |

**Removed** (no like-for-like call):

| SDK 2 | Do this instead |
|---|---|
| `product.createClaimWindow` | The API has no such address, so the call always failed with a 404. Delete the call. |
| `product.publicCreateClaim` | The API has no such address, so the call always failed with a 404. Delete the call. |
| `product.publicLookupClaim` | The API has no such address, so the call always failed with a 404. Delete the call. |
| `product.updateClaimWindow` | The API has no such address, so the call always failed with a 404. Delete the call. |
| `asset.get` | Use `assets.list`. The API has no such address, so the call always failed with a 404. List the assets (`assets.list`, or `listForCollection` / `listForProduct` / `listForProof`) and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `asset.getForCollection` | Use `assets.listForCollection`. The API has no such address, so the call always failed with a 404. List with `assets.listForCollection` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `asset.getForProduct` | Use `assets.listForProduct`. The API has no such address, so the call always failed with a 404. List with `assets.listForProduct` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `asset.getForProof` | Use `assets.listForProof`. The API has no such address, so the call always failed with a 404. List with `assets.listForProof` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `tags.lookupTagsQuery` | Use `tags.resolve`. The same look-up as `tags.resolve`, sent as a GET with the ids in one comma-separated string. Use `tags.resolve({ collectionId, tagIds: [...] })`: the ids are a list. |
| `AblyTokenRequest` | Went with `realtime.getPublicToken` and `realtime.getAdminToken`: see `realtime.onMine`. |
| `AdminListAssetsResponse` | Use `ListResult<Asset>`. What `assets.admin.list` returns: the list is `items`. |
| `AgentToolsResponse` | Use `ListResult<AgentToolDefinition>`. What `ai.agent.admin.listTools` returns: the list is `items`. |
| `ai.generateContent` | Use `ai.chat.completions.admin.create`. A different call: it takes chat messages, not `contents`, and answers in the chat-completions shape (`choices[0].message.content`). `ai.chat.completions.admin.create({ collectionId, messages: [{ role: "user", content }] })`. |
| `Asset.thumbnails` | Use `Asset.thumbnail`. One thumbnail address (`string \| null`), not a map of sizes. |
| `asset.uploadAsset` | Use `assets.upload`. Takes one options object: `assets.upload({ file, scope, … })` (type UploadAssetOptions). |
| `BatchCreateRequest.id` | The server generates the batch id. Don't send one. |
| `BroadcastList` | Use `ListResult<BroadcastRecord>`. What `broadcasts.admin.list` returns: the list is `items`. |
| `ClaimSetRangeTagsPage` | Use `ListResult<ClaimSetRangeTag>`. What `claimSets.ranges.admin.tags` returns: the list is `items`. |
| `comms.queryRecipientsWithAction` | Use `comms.admin.listRecipientsWithInteraction`. It posted to an address the API never had, so it never worked. The real call takes `interactionId` (not `actionId`) and returns a list of ids, or of `{ id, outcome }` with `includeOutcome: true`. |
| `comms.queryRecipientsWithoutAction` | Use `comms.admin.listRecipientsWithoutInteraction`. It posted to an address the API never had, so it never worked. The real call takes `interactionId` (not `actionId`) and returns a list of ids. |
| `CommsRecipientsWithActionQuery` | Use `CommsRecipientsWithInteractionOptions`. `actionId` is `interactionId`. |
| `CommsRecipientsWithoutActionQuery` | Use `CommsRecipientsWithoutInteractionOptions`. `actionId` is `interactionId`. |
| `ContactListResponse` | Use `ListResult<Contact>`. What `contacts.admin.list` returns: the list is `items`. |
| `ContactSearchResponse` | Use `ListResult<Contact>`. What `contacts.admin.search` returns: the list is `items`. |
| `ContainerItemsResponse` | Use `ListResult<ContainerItem>`. What `containers.admin.listItems` and `containers.listItems` return: the list is `items`. |
| `evaluateCondition` | Use `evaluateConditions`. Takes the field's whole condition list: `evaluateConditions(property.conditions, property.showWhen, values)`. |
| `FailedRecordList` | Use `ListResult<FailedRecord> & { direction: FlowDirection; }`. What `integrations.admin.listFailed` returns: the list is `items`. |
| `FindItemsByAttributeParams` | Went with `orders.findItemsByProduct`: see `orders.admin.search`. |
| `FindItemsByAttributeResponse` | Went with `orders.findItemsByProduct`: see `orders.admin.search`. |
| `FindOrdersByAttributeParams` | Went with `orders.findOrdersByProduct`: see `orders.admin.search`. |
| `FindOrdersByAttributeResponse` | Went with `orders.findOrdersByProduct`: see `orders.admin.search`. |
| `FirebaseTimestamp` | Dates are ISO 8601 strings or a Date: `BatchCreateRequest.expiryDate` and `BatchUpdateRequest.expiryDate` are `string \| Date`. |
| `FlowList` | Use `ListResult<IntegrationFlow>`. What `integrations.admin.listFlows` returns: the list is `items`. |
| `GetOrderIdsParams` | Went with `orders.getOrderIdsByAttribute`: see `orders.admin.search`. |
| `GetOrderIdsResponse` | Went with `orders.getOrderIdsByAttribute`: see `orders.admin.search`. |
| `GetOrderItemsResponse` | Use `ListResult<OrderItem>`. What `orders.admin.listItems` returns: the list is `items`. |
| `InteractionTypeList` | Use `ListResult<AdminInteractionType>`. What `interactions.admin.list` and `interactions.list` return: the list is `items`. |
| `JobsPage` | Use `ListResult<Job>`. What `jobs.admin.list` returns: the list is `items`. |
| `JourneyList` | Use `ListResult<JourneyRecord>`. What `journeys.admin.list` returns: the list is `items`. |
| `JourneyStepRecipientsResponse` | Use `ListResult<string>`. What `journeysAnalytics.admin.recipients` returns: the list is `items`. |
| `ListContainersResponse` | Use `ListResult<Container>`. What `containers.admin.list` returns: the list is `items`. |
| `ListCratesResponse` | Use `ListResult<Crate>`. What `crates.admin.list` returns: the list is `items`. |
| `ListLotProductsResponse` | Use `ListResult<LotProductSummary>`. What `lots.admin.listProducts` and `lots.listProducts` return: the list is `items`. |
| `ListLotsResponse` | Use `ListResult<Lot>`. What `lots.admin.list` and `lots.list` return: the lots are `items`. |
| `ListOrdersResponse` | Use `ListResult<Order>`. What `orders.admin.list` returns: the list is `items`. |
| `ListTagsResponse` | Use `ListResult<Tag>`. What `tags.admin.list` returns: the list is `items`. |
| `LocationResponse` | Use `ListResult<LocationScan> & { orderRef: string; orderId: string; }`. What `orders.admin.listLocationHistory` returns: the list is `items`. |
| `LocationSearchResponse` | Use `ListResult<Location>`. What `locations.admin.search` returns: the list is `items`. |
| `LookupByProductParams` | Went with `orders.findByProduct`: see `orders.admin.search`. |
| `LookupByProductResponse` | Went with `orders.findByProduct`: see `orders.admin.search`. |
| `LookupOrdersRequest` | Went with `orders.lookup`: see `orders.admin.search`. |
| `LookupOrdersResponse` | Went with `orders.lookup`: see `orders.admin.search`. |
| `LoyaltyPaginatedResult` | Use `ListResult<T>`. `loyalty.admin.listMembers` returns `ListResult<LoyaltyMember>`; `loyalty.admin.listMemberHistory` returns `ListResult<LoyaltyTransaction>`; `loyalty.listMineHistory` returns `ListResult<LoyaltyTransaction>`. |
| `LoyaltyPaginationParams` | Use `ListOptions`. `limit` and `cursor`; there is no `offset`. |
| `order.findByProduct` | Use `orders.admin.search`. The API never had this address, so the call could only fail. Use `orders.admin.search(collectionId, { query: { productId } })`. |
| `order.findItemsByProduct` | Use `orders.admin.search`. The API never had this address, so the call could only fail. Use `orders.admin.search(collectionId, { query: { productId }, includeItems: true })` and read each order's items. |
| `order.findOrdersByProduct` | Use `orders.admin.search`. The API never had this address, so the call could only fail. Use `orders.admin.search(collectionId, { query: { productId } })`. |
| `order.getOrderIdsByAttribute` | Use `orders.admin.search`. The API never had this address, so the call could only fail. Use `orders.admin.search` with `productId`, `batchId` or `variantId` in `query`, and read the ids from `items`. |
| `order.lookup` | Use `orders.admin.search`. The API never had this address, so the call could only fail. Find the orders that hold items with `orders.admin.search(collectionId, { query: { items: [{ itemType, itemId }] } })`. |
| `PaymentList` | Use `ListResult<PaymentRecord>`. What `payments.admin.intents` returns: the list is `items`. |
| `product.find` | Use `products.search`. A different body (type ProductSearchOptions). Returns a list and pages with `limit` + `cursor`. |
| `product.publicFind` | Use `products.get` when you know the id, `products.search` to search. The server retired this route some time ago. |
| `ProductQueryResponse` | Use `ListResult<Product> & { meta?: ProductSearchMeta; }`. What `products.search` returns: the list is `items`. |
| `PublicListContainersResponse` | Use `ListResult<Container>`. What `containers.list` returns: the list is `items`. |
| `QueryOrdersResponse` | Use `ListResult<Order>`. What `orders.admin.search` returns: the list is `items`. |
| `realtime.getAdminToken` | Use `realtime.onMine`. The SDK gets its own tokens. Subscribe with `realtime.onMine({ collectionId }, onMessage)`. |
| `realtime.getPublicToken` | The SDK gets its own tokens. Subscribe with `realtime.channel(name, { collectionId, appId })` or `realtime.onChange({ collectionId, where }, onChange)`. |
| `RealtimeTokenRequest` | Went with `realtime.getPublicToken`. |
| `RecordTypesResponse` | Use `ListResult<RecordTypeInfo>`. What `integrations.admin.listRecordTypes` returns: the list is `items`. |
| `ReverseTagLookupResponse` | Use `ListResult<Tag>`. What `tags.admin.byRef` returns: the list is `items`. |
| `RunItemList` | Use `ListResult<FlowRunItem>`. What `integrations.admin.listRunItems` returns: the list is `items`. |
| `RunList` | Use `ListResult<FlowRun>`. What `integrations.admin.listRuns` and `integrations.admin.listEntityRuns` return: the list is `items`. |
| `SecretList` | Use `ListResult<SecretMeta>`. What `secrets.admin.listOwn` and `secrets.admin.list` return: the list is `items`. |
| `SegmentList` | Use `ListResult<SegmentRecord>`. What `segments.admin.list` returns: the list is `items`. |
| `ShopPage` | Use `ListResult<T>`. `shop.myOrders` returns `ListResult<ShopBuyerOrder>`; `shop.admin.listPrices` returns `ListResult<ShopPrice>`; `shop.admin.listOrders` returns `ListResult<ShopAdminOrder>`. |
| `site.ready` | Sites are server-rendered and nothing waits for the signal. Delete the call. |
| `SkillsListResponse` | Use `ListResult<SkillDescriptor>`. What `ai.skills.admin.list` returns: the list is `items`. |
| `TimelineResponse` | Use `ListResult<TagScanEvent> & { orderRef: string; orderId: string; }`. What `orders.admin.listTimeline` returns: the list is `items`. |
| `TranslationListResponse` | Use `ListResult<TranslationRecord>`. What `translations.admin.list` returns: the list is `items`. |
| `VariantCreateRequest.id` | The server generates the variant id. Don't send one. |
| `MatchedAt 'facet' and 'universal'` | The API never answers them: `matchedAt` is `rule`, `proof`, `batch`, `variant`, `product` or `collection`. `tiers` in `app.records.resolveAll` takes the same six, so `'facet'` goes from there too. |
| `ProofCreateRequest.virtual` | `proofs.create` never read it, so it did nothing. Drop it. |
| `ProofClaimRequest.[any other key]` | Use `ProofClaimInput.data`. `proofs.claim` and `proofs.claimProduct` read `data` and `comms` only: a field passed beside them was never stored. Put what the claimer fills in under `data`: `proofs.claim(proofId, { collectionId, productId, data: { purchaseDate } })`. |
| `claimSet.makeClaim` | The API has no such route (every call was a 404). Assign a tag with `claimSets.admin.assignClaims`, or attach one to a thing with `tagCodes.admin.attach`. |
| `DeleteCrateResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `DeleteOrderResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `DeleteTagResponse` | Use `Deleted`. Every delete answers `Deleted`: `{ id, deleted: true }`. |
| `AddServiceAccountToCollectionInput` | `serviceAccounts.admin.addTo(id, { collectionId, otherCollectionId, access })` names its fields directly. |
| `ShopSort` | Use `OrderBy<'amount' \| 'createdAt' \| 'name'>`. `shop.products` sorts with the standard `orderBy` (see its `sort` option). |
| `SignInHistoryPage` | Use `ListResult<SignInEntry>`. Every list answers `{ items, nextCursor }` as `ListResult`. |
| `LookupTagsQueryRequest` | Use `LookupTagsInput`. `tagIds` is a list, not a comma-separated string. |
| `ConversationPanelPayload` | Use `AdminCardPayload`. One name per thing: a panel function returns an `AdminCardPayload`. |
| `GetAssetOptions` | Use `AssetPlace`. `assets.get(assetId, place)` takes the id first; `AssetPlace` is `{ collectionId, productId?, proofId? }`. |
| `RemoveAssetOptions` | Use `AssetPlace`. `assets.admin.removeScoped(assetId, place)` takes the id first; `AssetPlace` is `{ collectionId, productId?, proofId? }`. |
| `Contact.contactId` | Use `Contact.id`. A contact's own id is `id`, as on every other record. The API sends it as `id` beside the old name, so code that reads it without types keeps working; typed code finds every read at its next type-check. Records that point at a contact still call it `contactId`. |
| `ContactPublic.contactId` | Use `ContactPublic.id`. The signed-in person's own contact (`contacts.getMine`, `contacts.updateMine`) names its id `id`. The API sends it as `id` beside the old name, so code that reads it without types keeps working; typed code finds every read at its next type-check. |
| `CallerContact.contactId` | Use `CallerContact.id`. A server function's `ctx.sl.contacts.forCaller()` answers the contact's id as `id`. The API sends it as `id` beside the old name, so code that reads it without types keeps working; typed code finds every read at its next type-check. |
| `Location.locationId` | Use `Location.id`. A location's own id is `id`. The API sends it as `id` beside the old name, so code that reads it without types keeps working; typed code finds every read at its next type-check. |
| `PublicContactUpsertRequest.userId` | A user id comes only from a sign-in, never from what a page sends (public identity). The API never read it here. |
| `PublicContactUpsertRequest.tags` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `PublicContactUpsertRequest.source` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `PublicContactUpsertRequest.notes` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `PublicContactUpsertRequest.avatarUrl` | The contact step takes only what a visitor typed. The API never read it here: a signed-in member can set it with `contacts.updateMine` where the contacts settings allow. |
| `PublicContactUpsertRequest.externalIds` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `CommsSettingsPatchBody` | Use `Partial<CommsSettings>`. Write `Partial<CommsSettings>`. |
| `RecipientsPage` | Use `RecipientsResult`. Nothing answered with it. Recipient lists answer `RecipientsResult`. |
| `LoyaltyScheme.owner` | Use `AdminLoyaltyScheme.owner`. Only `loyalty.admin` calls answer it. |
| `LoyaltyScheme.admin` | Use `AdminLoyaltyScheme.admin`. Only `loyalty.admin` calls answer it. |
| `LoyaltyEarningRule.data` | Use `AdminLoyaltyEarningRule.data`. Only `loyalty.admin` calls answer it. |
| `LogCommunicationEventBody` | No call takes it: `comms.admin.logCommunicationEvent` is gone. |
| `LogBulkCommunicationEventsBody` | No call takes it: `comms.admin.logBulkCommunicationEvents` is gone. |
| `ProductClaimCreateInput` | No call takes it: the product claim calls are gone. |
| `ProductClaimCreateRequestBody` | No call takes it: the product claim calls are gone. |
| `AppConfigurationResponse` | No call returned it. An app's config is whatever the app saved: `appConfiguration.getConfig`. |
| `VoiceSessionRequest` | No call took it. A live spoken conversation is `ai.live.start`. |
| `VoiceSessionResponse` | No call returned it. A live spoken conversation is `ai.live.start`. |
| `EphemeralTokenRequest` | No call took it. |
| `EphemeralTokenResponse` | No call returned it. |
| `TranscriptionResponse` | No call returned it. |
| `TTSRequest` | No call takes it: `ai.tts.admin.generate` is gone. |
| `GeneratePodcastRequest` | No call takes it: the podcast calls are gone. |
| `GeneratePodcastResponse` | No call answers it: the podcast calls are gone. |
| `AIGenerateContentRequest` | Went with `ai.generateContent`: use the chat types (`ChatCompletionRequest`). |
| `AIGenerateContentCandidate` | Went with `ai.generateContent`. |
| `AIGenerateContentResponse` | Went with `ai.generateContent`: use the chat types (`ChatCompletionResponse`). |
| `Lot.selector` | Use `AdminLot.selector`. Only `lots.admin` calls answer it. |
| `Lot.createdBy` | Use `AdminLot.createdBy`. Only `lots.admin` calls answer it. |
| `Lot.updatedBy` | Use `AdminLot.updatedBy`. Only `lots.admin` calls answer it. |
| `Lot.deletedAt` | Use `AdminLot.deletedAt`. Only `lots.admin` calls answer it. |
| `Container.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `Container.deletedAt` | Use `AdminContainer.deletedAt`. Only `containers.admin` calls answer it. |
| `ContainerItem.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `AiGenerateContentInput` | Went with `ai.generateContent`: use the chat types (`ChatCompletionRequest`). |
| `AiGenerateContentCandidate` | Went with `ai.generateContent`. |
| `AiGenerateContentResult` | Went with `ai.generateContent`: use the chat types (`ChatCompletionResponse`). |
| `VoiceSessionInput` | No call took it. A live spoken conversation is `ai.live.start`. |
| `VoiceSessionResult` | No call returned it. A live spoken conversation is `ai.live.start`. |
| `EphemeralTokenInput` | No call took it. |
| `EphemeralTokenResult` | No call returned it. |
| `TranscriptionResult` | No call returned it. |
| `AppConfigurationResult` | No call returned it. An app's config is whatever the app saved: `appConfiguration.getConfig`. |
| `BlockList` | Use `ListResult<BookingAllocation>`. Every list answers `ListResult`. |
| `BookingList` | Use `ListResult<Booking>`. Every list answers `ListResult`. |
| `SlotList` | Use `ListResult<BookingSlot>`. Every list answers `ListResult`. |
| `AnalyticsDeviceType` | No call used it: write `'mobile' \| 'tablet' \| 'desktop' \| 'unknown'`. |
| `AnalyticsSortOrder` | No call used it: write `'asc' \| 'desc'`. |
| `CallerRole` | No call used it: write `'admin' \| 'owner' \| 'public'`. |
| `NotificationSubjectTarget` | No call used it. A notification's subject is typed where it is sent. |
| `PushSubscriptionJSON` | No call used it: `comms.registerPush` takes `RegisterPushMethodInput`. |
| `ProductClaimLookupInput` | No call took it. |
| `ProductFacetValue` | Use `FacetValue`. The facets calls answer `FacetValue`. |
| `RealtimeChannelPattern` | Use `string`. It was only another name for `string`. |
| `auth.login` | The API has no such address, so the call always failed with a 404. A business's customers sign in with `authKit.login(clientId, { email, password })`. |
| `auth.requestPublicJWT` | The API route behind it is retired and answers `410 ENDPOINT_RETIRED`; it never answered a signed-in caller. Nothing replaces it: take the call out. `auth.admin.requestAdminJWT` is a different call and is unchanged. |
| `authKit.googleCodeLogin` | Use `authKit.googleLogin`. The API has no such address, so the call always failed with a 404. Sign in with Google with `authKit.googleLogin(clientId, { idToken })`. |
| `PodcastStatus` | No call answers it: the podcast calls are gone. |
| `PodcastScript` | No call answers it: the podcast calls are gone. |
| `GeneratePodcastInput` | No call takes it: the podcast calls are gone. |
| `GeneratePodcastResult` | No call answers it: the podcast calls are gone. |
| `TtsInput` | No call takes it: `ai.tts.admin.generate` is gone. |
| `LogCommunicationEventInput` | No call takes it: `comms.admin.logCommunicationEvent` is gone. |
| `LogBulkCommunicationEventsInput` | No call takes it: `comms.admin.logBulkCommunicationEvents` is gone. |
| `ProductClaimInput` | No call takes it: the product claim calls are gone. |
| `ProductClaimDetails` | No call takes it: the product claim calls are gone. |
| `AppCase.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `AppThread.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `AppRecord.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `Attestation.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `CommunicationEvent.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `FacetDefinition.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `FacetValue.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `IntegrationFlow.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `EventEnvelope.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `InteractionEventRow.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `LoyaltyScheme.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `LoyaltyMember.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `LoyaltyTransaction.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `LoyaltyEarningRule.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `Order.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `Product.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `Tag.orgId` | The same as `collectionId` unless a group of businesses shares its customers, and nothing to do with this thing. Use `collectionId`. Only a `Contact` has `orgId`. |
| `InteractionEventBase.orgId` | Drop it from what you send: the server never read it. |

**Changed again during the SDK 3 alphas** (only an app already on an alpha has these names; `smartlinks-upgrade` makes each change once, going by the version it recorded in `.smartlinks-upgrade.json`):

| SDK 3 alpha | SDK 3 | From | Note |
|---|---|---|---|
| `products.admin.query` | `products.admin.search` | 3.0.0-alpha.13 | The product search as the business. |
| `orders.query` | `orders.admin.search` | 3.0.0-alpha.13 | The order filters are a search; `query` is the standard query (below). |
| `comms.queryRecipientsWithInteraction` | `comms.admin.listRecipientsWithInteraction` | 3.0.0-alpha.13 | A filtered list. |
| `comms.queryRecipientsWithoutInteraction` | `comms.admin.listRecipientsWithoutInteraction` | 3.0.0-alpha.13 | A filtered list. |
| `claimSets.tagQuery` | `claimSets.admin.getTagSummaryForProduct` | 3.0.0-alpha.13 | It returns one summary: the set's codes assigned to a product. |
| `ProductQueryMeta` | `ProductSearchMeta` | 3.0.0-alpha.13 |  |
| `collections.readiness` | `collections.admin.readiness` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.list` | `collections.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.checkHubAvailability` | `collections.admin.checkHubAvailability` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.claimHub` | `collections.admin.claimHub` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.registerDomain` | `collections.admin.registerDomain` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.getDomainStatus` | `collections.admin.getDomainStatus` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.releaseDomain` | `collections.admin.releaseDomain` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.updateSettings` | `collections.admin.updateSettings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.create` | `collections.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.update` | `collections.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.remove` | `collections.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.listSerials` | `collections.admin.listSerials` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.getBySerial` | `collections.admin.getBySerial` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.assignSN` | `collections.admin.assignSN` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.listUsers` | `collections.admin.listUsers` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `collections.setUserAccess` | `collections.admin.setUserAccess` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.list` | `facets.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.create` | `facets.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.get` | `facets.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.update` | `facets.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.remove` | `facets.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.listValues` | `facets.admin.listValues` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.createValue` | `facets.admin.createValue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.getValue` | `facets.admin.getValue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.updateValue` | `facets.admin.updateValue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.removeValue` | `facets.admin.removeValue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.counts` | `facets.admin.counts` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.namespaces` | `facets.admin.namespaces` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `facets.publicList` | `facets.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `facets.publicGet` | `facets.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `facets.publicListValues` | `facets.listValues` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `facets.publicGetValue` | `facets.getValue` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `facets.publicCounts` | `facets.counts` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `facets.publicNamespaces` | `facets.namespaces` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `products.create` | `products.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.update` | `products.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.remove` | `products.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.query` | `products.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.queryFields` | `products.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.clone` | `products.admin.clone` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.refresh` | `products.admin.refresh` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.listSerials` | `products.admin.listSerials` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `products.getBySerial` | `products.admin.getBySerial` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.query` | `proofs.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.queryFields` | `proofs.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.create` | `proofs.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.update` | `proofs.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.remove` | `proofs.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.listByUser` | `proofs.admin.listByUser` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.listByProduct` | `proofs.admin.listByProduct` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.listForProduct` | `proofs.admin.listForProduct` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.listByBatch` | `proofs.admin.listByBatch` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `proofs.migrate` | `proofs.admin.migrate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `appConfiguration.setConfig` | `appConfiguration.admin.setConfig` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `appConfiguration.removeConfig` | `appConfiguration.admin.removeConfig` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `appConfiguration.setDataItem` | `appConfiguration.admin.setDataItem` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `appConfiguration.removeDataItem` | `appConfiguration.admin.removeDataItem` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.remove` | `assets.admin.removeScoped` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.replaceFile` | `assets.admin.replaceFile` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.ensureAssetUrl` | `assets.admin.ensureAssetUrl` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.bulkDelete` | `assets.admin.bulkDelete` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.publicUploadWithToken` | `assets.uploadWithToken` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `assets.management.getSettings` | `assets.management.admin.getSettings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.updateSettings` | `assets.management.admin.updateSettings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.submit` | `assets.management.admin.submit` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.decide` | `assets.management.admin.decide` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.setFields` | `assets.management.admin.setFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.setRights` | `assets.management.admin.setRights` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.withdraw` | `assets.management.admin.withdraw` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.reinstate` | `assets.management.admin.reinstate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `assets.management.history` | `assets.management.admin.history` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `auth.requestAdminJWT` | `auth.admin.requestAdminJWT` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `auth.getUserToken` | `auth.admin.getUserToken` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `forms.create` | `forms.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `forms.update` | `forms.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `forms.remove` | `forms.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.publicGet` | `authKit.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `authKit.get` | `authKit.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.list` | `authKit.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.create` | `authKit.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.update` | `authKit.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.setIdentity` | `authKit.admin.setIdentity` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.invite` | `authKit.admin.invite` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.schema` | `authKit.admin.schema` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.setup` | `authKit.admin.setup` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.settings` | `authKit.admin.settings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.redirectDomains` | `authKit.admin.redirectDomains` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.secretEntryLink` | `authKit.admin.secretEntryLink` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.setSecret` | `authKit.admin.setSecret` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.removeSecret` | `authKit.admin.removeSecret` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.previewEmail` | `authKit.admin.previewEmail` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `authKit.remove` | `authKit.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.list` | `claimSets.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.get` | `claimSets.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.create` | `claimSets.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.update` | `claimSets.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.remove` | `claimSets.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.listTags` | `claimSets.admin.listTags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.listAssignedTags` | `claimSets.admin.listAssignedTags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.createTag` | `claimSets.admin.createTag` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.importTags` | `claimSets.admin.importTags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.getReport` | `claimSets.admin.getReport` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.getTagSummary` | `claimSets.admin.getTagSummary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.getTagSummaryForProduct` | `claimSets.admin.getTagSummaryForProduct` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.assignClaims` | `claimSets.admin.assignClaims` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.updateClaimData` | `claimSets.admin.updateClaimData` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.list` | `claimSets.ranges.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.create` | `claimSets.ranges.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.get` | `claimSets.ranges.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.update` | `claimSets.ranges.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.resume` | `claimSets.ranges.admin.resume` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.close` | `claimSets.ranges.admin.close` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.addMember` | `claimSets.ranges.admin.addMember` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.removeMember` | `claimSets.ranges.admin.removeMember` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.tags` | `claimSets.ranges.admin.tags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.next` | `claimSets.ranges.admin.next` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.recordTag` | `claimSets.ranges.admin.recordTag` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.exportFile` | `claimSets.ranges.admin.exportFile` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.instructions` | `claimSets.ranges.admin.instructions` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.importUids` | `claimSets.ranges.admin.importUids` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `claimSets.ranges.assign` | `claimSets.ranges.admin.assign` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.list` | `partners.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.get` | `partners.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.claimSets` | `partners.admin.claimSets` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.getClaimSet` | `partners.admin.getClaimSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.createClaimSet` | `partners.admin.createClaimSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.resolveTags` | `partners.admin.resolveTags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `partners.tagAttempts` | `partners.admin.tagAttempts` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tagCodes.resolve` | `tagCodes.admin.resolve` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tagCodes.attach` | `tagCodes.admin.attach` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tagCodes.detach` | `tagCodes.admin.detach` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `places.move` | `places.admin.move` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `errors.report` | `errors.admin.report` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `crates.list` | `crates.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `crates.get` | `crates.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `crates.create` | `crates.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `crates.update` | `crates.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `crates.remove` | `crates.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.get` | `batches.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.list` | `batches.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.create` | `batches.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.update` | `batches.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.remove` | `batches.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.publicGet` | `batches.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `batches.listSerials` | `batches.admin.listSerials` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.getBySerial` | `batches.admin.getBySerial` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.searchInCollection` | `batches.admin.searchInCollection` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.resolve` | `batches.admin.resolve` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `batches.listTags` | `batches.admin.listTags` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.get` | `variants.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.list` | `variants.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.create` | `variants.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.update` | `variants.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.remove` | `variants.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.publicGet` | `variants.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `variants.listSerials` | `variants.admin.listSerials` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `variants.getBySerial` | `variants.admin.getBySerial` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.chat.responses.create` | `ai.chat.responses.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.chat.completions.create` | `ai.chat.completions.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.models.list` | `ai.models.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.models.get` | `ai.models.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.stats` | `ai.sessions.admin.stats` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.create` | `ai.sessions.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.list` | `ai.sessions.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.get` | `ai.sessions.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.append` | `ai.sessions.admin.append` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.sessions.remove` | `ai.sessions.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.rateLimit.reset` | `ai.rateLimit.admin.reset` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.agent.run` | `ai.agent.admin.run` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.agent.listTools` | `ai.agent.admin.listTools` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.tools.run` | `ai.tools.admin.run` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.skills.list` | `ai.skills.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.skills.run` | `ai.skills.admin.run` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.catalog` | `ai.admin.catalog` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.generateImage` | `ai.admin.generateImage` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.searchPhotos` | `ai.admin.searchPhotos` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.uploadFile` | `ai.admin.uploadFile` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.createCache` | `ai.admin.createCache` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.getSettings` | `comms.admin.getSettings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.updateSettings` | `comms.admin.updateSettings` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.listByUser` | `comms.admin.listByUser` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.listRecipientIds` | `comms.admin.listRecipientIds` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.listRecipientsWithoutInteraction` | `comms.admin.listRecipientsWithoutInteraction` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.listRecipientsWithInteraction` | `comms.admin.listRecipientsWithInteraction` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `comms.sendTransactional` | `comms.admin.sendTransactional` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.query` | `contacts.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.queryFields` | `contacts.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.create` | `contacts.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.list` | `contacts.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.search` | `contacts.admin.search` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.get` | `contacts.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.update` | `contacts.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.remove` | `contacts.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.resolve` | `contacts.admin.resolve` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.upsert` | `contacts.admin.upsert` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.publicUpsert` | `contacts.upsert` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `contacts.publicGetMine` | `contacts.getMine` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `contacts.publicUpdateMine` | `contacts.updateMine` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `contacts.publicGetSchema` | `contacts.getSchema` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `contacts.erase` | `contacts.admin.erase` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.listDuplicates` | `contacts.admin.listDuplicates` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.merge` | `contacts.admin.merge` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.linkLogin` | `contacts.admin.linkLogin` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `contacts.getUser` | `contacts.admin.getUser` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.create` | `broadcasts.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.list` | `broadcasts.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.get` | `broadcasts.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.update` | `broadcasts.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.remove` | `broadcasts.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.recipients` | `broadcasts.admin.recipients` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.preview` | `broadcasts.admin.preview` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.send` | `broadcasts.admin.send` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.sendTest` | `broadcasts.admin.sendTest` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.sendManual` | `broadcasts.admin.sendManual` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.append` | `broadcasts.admin.append` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `broadcasts.appendBulk` | `broadcasts.admin.appendBulk` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `jobs.list` | `jobs.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `jobs.get` | `jobs.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `jobs.enqueue` | `jobs.admin.enqueue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `jobs.status` | `jobs.admin.status` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.create` | `segments.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.list` | `segments.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.get` | `segments.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.update` | `segments.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.remove` | `segments.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.calculate` | `segments.admin.calculate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `segments.recipients` | `segments.admin.recipients` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.list` | `userGroups.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.get` | `userGroups.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.create` | `userGroups.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.update` | `userGroups.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.remove` | `userGroups.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.members` | `userGroups.admin.members` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.addMember` | `userGroups.admin.addMember` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.removeMember` | `userGroups.admin.removeMember` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.history` | `userGroups.admin.history` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `userGroups.ofUser` | `userGroups.admin.ofUser` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.list` | `badges.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.get` | `badges.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.issue` | `badges.admin.issue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.revoke` | `badges.admin.revoke` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.operatives.create` | `badges.operatives.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.operatives.disable` | `badges.operatives.admin.disable` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `badges.operatives.enable` | `badges.operatives.admin.enable` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `conversations.query` | `conversations.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `conversations.queryFields` | `conversations.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `devices.list` | `devices.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `devices.get` | `devices.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `devices.create` | `devices.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `devices.renewCode` | `devices.admin.renewCode` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `devices.unpair` | `devices.admin.unpair` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.list` | `shortLinks.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.get` | `shortLinks.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.create` | `shortLinks.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.update` | `shortLinks.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.remove` | `shortLinks.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.checkCode` | `shortLinks.admin.checkCode` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.opens` | `shortLinks.admin.opens` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.opensAll` | `shortLinks.admin.opensAll` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `shortLinks.domains` | `shortLinks.admin.domains` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `conditions.create` | `conditions.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `conditions.update` | `conditions.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `conditions.remove` | `conditions.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.status` | `walletPasses.admin.status` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.list` | `walletPasses.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.get` | `walletPasses.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.byCode` | `walletPasses.admin.byCode` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.issue` | `walletPasses.admin.issue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.update` | `walletPasses.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.voidPass` | `walletPasses.admin.voidPass` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.messageAll` | `walletPasses.admin.messageAll` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `walletPasses.message` | `walletPasses.admin.message` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.list` | `files.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.create` | `files.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.fetch` | `files.admin.fetch` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.get` | `files.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.read` | `files.admin.read` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.link` | `files.admin.link` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.extract` | `files.admin.extract` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.keep` | `files.admin.keep` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `files.remove` | `files.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.listSets` | `knowledge.admin.listSets` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.upsertSet` | `knowledge.admin.upsertSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.getSet` | `knowledge.admin.getSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.updateSet` | `knowledge.admin.updateSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.removeSet` | `knowledge.admin.removeSet` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.listSources` | `knowledge.admin.listSources` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.addSource` | `knowledge.admin.addSource` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.updateSource` | `knowledge.admin.updateSource` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.removeSource` | `knowledge.admin.removeSource` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.reindex` | `knowledge.admin.reindex` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.upsertDocuments` | `knowledge.admin.upsertDocuments` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.removeDocuments` | `knowledge.admin.removeDocuments` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.search` | `knowledge.admin.search` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `knowledge.publicSearch` | `knowledge.search` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `operations.admin` | `operations.admin.admin` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `operations.describe` | `operations.admin.describe` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeys.create` | `journeys.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeys.list` | `journeys.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeys.get` | `journeys.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeys.update` | `journeys.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeys.remove` | `journeys.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeysAnalytics.stats` | `journeysAnalytics.admin.stats` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeysAnalytics.recipients` | `journeysAnalytics.admin.recipients` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `journeysAnalytics.funnelReport` | `journeysAnalytics.admin.funnelReport` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.list` | `templates.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.get` | `templates.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.create` | `templates.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.update` | `templates.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.remove` | `templates.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.uploadAsset` | `templates.admin.uploadAsset` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.publicGet` | `templates.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `templates.render` | `templates.admin.render` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `templates.renderSource` | `templates.admin.renderSource` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.listEvents` | `interactions.admin.listEvents` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.countsByOutcome` | `interactions.admin.countsByOutcome` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.aggregate` | `interactions.admin.aggregate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.aggregateByOutcome` | `interactions.admin.aggregateByOutcome` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.appendEvent` | `interactions.admin.appendEvent` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.updateEvent` | `interactions.admin.updateEvent` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.create` | `interactions.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.list` | `interactions.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.ensureType` | `interactions.admin.ensureType` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.get` | `interactions.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.update` | `interactions.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.remove` | `interactions.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `interactions.publicCountsByOutcome` | `interactions.countsByOutcome` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `interactions.publicMyInteractions` | `interactions.myInteractions` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `interactions.publicList` | `interactions.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `interactions.publicGet` | `interactions.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `locations.createGlobal` | `locations.admin.createGlobal` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `locations.create` | `locations.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `locations.search` | `locations.admin.search` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `locations.publicGet` | `locations.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `adminCards.list` | `adminCards.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `adminCards.refresh` | `adminCards.admin.refresh` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `adminCards.setLayout` | `adminCards.admin.setLayout` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `address.get` | `address.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `address.checkName` | `address.admin.checkName` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `address.setName` | `address.admin.setName` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `address.setFront` | `address.admin.setFront` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `address.setPage` | `address.admin.setPage` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.create` | `tags.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.createBatch` | `tags.admin.createBatch` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.get` | `tags.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.update` | `tags.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.remove` | `tags.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.list` | `tags.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.byRef` | `tags.admin.byRef` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `tags.publicGetByCollection` | `tags.getByCollection` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `tags.publicByRef` | `tags.byRef` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `tags.publicByRefPost` | `tags.byRefPost` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `orders.create` | `orders.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.get` | `orders.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.update` | `orders.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.remove` | `orders.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.list` | `orders.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.listItems` | `orders.admin.listItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.addItems` | `orders.admin.addItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.lineDone` | `orders.admin.lineDone` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.removeItems` | `orders.admin.removeItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.search` | `orders.admin.search` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.query` | `orders.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.queryFields` | `orders.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.reports` | `orders.admin.reports` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.getAnalytics` | `orders.admin.getAnalytics` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.listTimeline` | `orders.admin.listTimeline` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.listLocationHistory` | `orders.admin.listLocationHistory` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.getBulkAnalytics` | `orders.admin.getBulkAnalytics` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.getCollectionSummary` | `orders.admin.getCollectionSummary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.items.query` | `orders.items.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `orders.items.queryFields` | `orders.items.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.options.setList` | `app.options.admin.setList` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.query` | `app.cases.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.queryFields` | `app.cases.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.remove` | `app.cases.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.aggregate` | `app.cases.admin.aggregate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.summary` | `app.cases.admin.summary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.appendHistory` | `app.cases.admin.appendHistory` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.cases.related` | `app.cases.admin.related` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.threads.query` | `app.threads.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.threads.queryFields` | `app.threads.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.threads.remove` | `app.threads.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.threads.aggregate` | `app.threads.admin.aggregate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.query` | `app.records.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.queryFields` | `app.records.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.remove` | `app.records.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.aggregate` | `app.records.admin.aggregate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.restore` | `app.records.admin.restore` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.upsert` | `app.records.admin.upsert` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.bulkUpsert` | `app.records.admin.bulkUpsert` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.bulkDelete` | `app.records.admin.bulkDelete` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `app.records.previewRule` | `app.records.admin.previewRule` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.query` | `bookings.admin.query` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.queryFields` | `bookings.admin.queryFields` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.list` | `bookings.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.update` | `bookings.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.refund` | `bookings.admin.refund` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.extendHold` | `bookings.admin.extendHold` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.complete` | `bookings.admin.complete` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.noShow` | `bookings.admin.noShow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.message` | `bookings.admin.message` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.slots.create` | `bookings.slots.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.slots.createMany` | `bookings.slots.admin.createMany` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.slots.update` | `bookings.slots.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.slots.cancel` | `bookings.slots.admin.cancel` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.slots.remove` | `bookings.slots.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.blocks.create` | `bookings.blocks.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.blocks.list` | `bookings.blocks.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `bookings.blocks.remove` | `bookings.blocks.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.create` | `attestations.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.createBatch` | `attestations.admin.createBatch` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.list` | `attestations.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.summary` | `attestations.admin.summary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.latest` | `attestations.admin.latest` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.verify` | `attestations.admin.verify` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.treeSummary` | `attestations.admin.treeSummary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.treeLatest` | `attestations.admin.treeLatest` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `attestations.publicList` | `attestations.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicCreate` | `attestations.create` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicSummary` | `attestations.summary` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicLatest` | `attestations.latest` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicTreeSummary` | `attestations.treeSummary` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicTreeLatest` | `attestations.treeLatest` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicContainerList` | `attestations.containerList` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicContainerSummary` | `attestations.containerSummary` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicContainerLatest` | `attestations.containerLatest` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicContainerTreeSummary` | `attestations.containerTreeSummary` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `attestations.publicContainerTreeLatest` | `attestations.containerTreeLatest` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `containers.create` | `containers.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.list` | `containers.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.listForItem` | `containers.admin.listForItem` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.get` | `containers.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.update` | `containers.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.remove` | `containers.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.listItems` | `containers.admin.listItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.addItems` | `containers.admin.addItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.removeItems` | `containers.admin.removeItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `containers.publicList` | `containers.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `containers.publicGet` | `containers.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `containers.publicListItems` | `containers.listItems` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `lots.create` | `lots.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.list` | `lots.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.get` | `lots.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.getByNumber` | `lots.admin.getByNumber` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.update` | `lots.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.remove` | `lots.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.archive` | `lots.admin.archive` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.restore` | `lots.admin.restore` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.resolve` | `lots.admin.resolve` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.listProducts` | `lots.admin.listProducts` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `lots.publicList` | `lots.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `lots.publicGet` | `lots.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `lots.publicGetByNumber` | `lots.getByNumber` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `lots.publicListProducts` | `lots.listProducts` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.list` | `loyalty.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.get` | `loyalty.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.create` | `loyalty.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.update` | `loyalty.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.remove` | `loyalty.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.listEarningRules` | `loyalty.admin.listEarningRules` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.getEarningRule` | `loyalty.admin.getEarningRule` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.createEarningRule` | `loyalty.admin.createEarningRule` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.updateEarningRule` | `loyalty.admin.updateEarningRule` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.removeEarningRule` | `loyalty.admin.removeEarningRule` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.listMembers` | `loyalty.admin.listMembers` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.getMember` | `loyalty.admin.getMember` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.recordTransaction` | `loyalty.admin.recordTransaction` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.listMemberHistory` | `loyalty.admin.listMemberHistory` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `loyalty.publicList` | `loyalty.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.publicGet` | `loyalty.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.publicListEarningRules` | `loyalty.listEarningRules` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.publicListMine` | `loyalty.listMine` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.publicGetMine` | `loyalty.getMine` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `loyalty.publicListMineHistory` | `loyalty.listMineHistory` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `translations.list` | `translations.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.get` | `translations.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.update` | `translations.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.summary` | `translations.admin.summary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.places` | `translations.admin.places` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.reset` | `translations.admin.reset` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.rules` | `translations.admin.rules` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `translations.setRules` | `translations.admin.setRules` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listFlows` | `integrations.admin.listFlows` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listRecordTypes` | `integrations.admin.listRecordTypes` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.createFlow` | `integrations.admin.createFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getFlow` | `integrations.admin.getFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.updateFlow` | `integrations.admin.updateFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.removeFlow` | `integrations.admin.removeFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.runFlow` | `integrations.admin.runFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listRuns` | `integrations.admin.listRuns` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getRun` | `integrations.admin.getRun` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listRunItems` | `integrations.admin.listRunItems` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listEntityRuns` | `integrations.admin.listEntityRuns` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getLogging` | `integrations.admin.getLogging` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.setLogging` | `integrations.admin.setLogging` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listFailed` | `integrations.admin.listFailed` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.retryFailed` | `integrations.admin.retryFailed` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getHealth` | `integrations.admin.getHealth` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getFlowHealth` | `integrations.admin.getFlowHealth` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getProductLineage` | `integrations.admin.getProductLineage` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.resumeFlow` | `integrations.admin.resumeFlow` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.cancelLogging` | `integrations.admin.cancelLogging` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listConnectors` | `integrations.admin.listConnectors` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.setConnectorInstallation` | `integrations.admin.setConnectorInstallation` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.startConnectorConnect` | `integrations.admin.startConnectorConnect` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.completeConnectorConnect` | `integrations.admin.completeConnectorConnect` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.disconnectConnector` | `integrations.admin.disconnectConnector` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.setConnectorOAuthApp` | `integrations.admin.setConnectorOAuthApp` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.removeConnectorOAuthApp` | `integrations.admin.removeConnectorOAuthApp` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.listLibrary` | `integrations.admin.listLibrary` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.addLibraryConnector` | `integrations.admin.addLibraryConnector` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.removeLibraryConnector` | `integrations.admin.removeLibraryConnector` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getConnector` | `integrations.admin.getConnector` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.getConnectorActionOptions` | `integrations.admin.getConnectorActionOptions` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.setConnectorAgentActions` | `integrations.admin.setConnectorAgentActions` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.runConnectorStep` | `integrations.admin.runConnectorStep` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `integrations.runConnectorAction` | `integrations.admin.runConnectorAction` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.setValue` | `secrets.admin.setValue` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.listOwn` | `secrets.admin.listOwn` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.removeOwn` | `secrets.admin.removeOwn` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.list` | `secrets.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.create` | `secrets.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.get` | `secrets.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.rotate` | `secrets.admin.rotate` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `secrets.remove` | `secrets.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.list` | `serviceAccounts.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.create` | `serviceAccounts.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.update` | `serviceAccounts.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.newKey` | `serviceAccounts.admin.newKey` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.addTo` | `serviceAccounts.admin.addTo` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.removeFrom` | `serviceAccounts.admin.removeFrom` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `serviceAccounts.remove` | `serviceAccounts.admin.remove` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `signInHistory.listForContact` | `signInHistory.admin.listForContact` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `signInHistory.listStaff` | `signInHistory.admin.listStaff` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `signInHistory.listForUser` | `signInHistory.admin.listForUser` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.groups` | `dpp.admin.groups` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.register` | `dpp.admin.register` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.list` | `dpp.registry.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.get` | `dpp.registry.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.makeKey` | `dpp.registry.admin.makeKey` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.set` | `dpp.registry.admin.set` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.enrolPractice` | `dpp.registry.admin.enrolPractice` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.registry.check` | `dpp.registry.admin.check` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.list` | `dpp.passports.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.get` | `dpp.passports.admin.get` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.create` | `dpp.passports.admin.create` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.update` | `dpp.passports.admin.update` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.upsert` | `dpp.passports.admin.upsert` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.upsertMany` | `dpp.passports.admin.upsertMany` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.versions` | `dpp.passports.admin.versions` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.withdraw` | `dpp.passports.admin.withdraw` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.passports.restore` | `dpp.passports.admin.restore` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.tasks.list` | `dpp.tasks.admin.list` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `dpp.tasks.refresh` | `dpp.tasks.admin.refresh` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `research.fetch` | `research.admin.fetch` | 3.0.0-alpha.16 | It needs an admin sign-in, so it is in `.admin`. |
| `ai.public.sessions.create` | `ai.sessions.create` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.sessions.list` | `ai.sessions.list` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.sessions.get` | `ai.sessions.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.sessions.append` | `ai.sessions.append` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.sessions.remove` | `ai.sessions.remove` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.agentRun` | `ai.agent.run` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.getSession` | `ai.getSession` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.clearSession` | `ai.clearSession` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `ai.public.getRateLimit` | `ai.rateLimit.get` | 3.0.0-alpha.16 | The plain call is the public one; the admin one is in `.admin`. |
| `tags.resolveQuery` | `tags.resolve` (by hand) | 3.0.0-alpha.13 | The same look-up as `tags.resolve`, sent as a GET with the ids in one comma-separated string. Use `tags.resolve({ collectionId, tagIds: [...] })`: the ids are a list. |
| `products.publicLookupClaim` |  (by hand) | 3.0.0-alpha.15 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.createClaimWindow` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.updateClaimWindow` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.publicGetByClaim` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.publicCreateClaim` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.podcast.generate` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.podcast.getStatus` |  (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.tts.generate` | `ai.voice.speak` (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. In a browser, `ai.voice.speak()` reads text aloud. |
| `comms.logCommunicationEvent` | `broadcasts.admin.append` (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. To record an event against a broadcast, use `broadcasts.admin.append`. |
| `comms.logBulkCommunicationEvents` | `broadcasts.admin.appendBulk` (by hand) | 3.0.0-alpha.16 | The API has no such address, so the call always failed with a 404. To record events against a broadcast, use `broadcasts.admin.appendBulk`. |
| `ai.podcast.admin.generate` |  (by hand) | 3.0.0-alpha.17 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.podcast.admin.getStatus` |  (by hand) | 3.0.0-alpha.17 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `assets.get` | `assets.list` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. List the assets (`assets.list`, or `listForCollection` / `listForProduct` / `listForProof`) and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `assets.getForCollection` | `assets.listForCollection` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. List with `assets.listForCollection` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `assets.getForProduct` | `assets.listForProduct` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. List with `assets.listForProduct` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `assets.getForProof` | `assets.listForProof` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. List with `assets.listForProof` and take the one you want from `items`; as the business, `assets.admin.get(assetId, { collectionId })` reads one. |
| `products.getByClaim` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.createClaim` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.admin.createClaimWindow` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `products.admin.updateClaimWindow` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.podcasts.admin.generate` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.podcasts.admin.getStatus` |  (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. Delete the call. |
| `ai.tts.admin.generate` | `ai.voice.speak` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. In a browser, `ai.voice.speak()` reads text aloud. |
| `comms.admin.logCommunicationEvent` | `broadcasts.admin.append` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. To record an event against a broadcast, use `broadcasts.admin.append`. |
| `comms.admin.logBulkCommunicationEvents` | `broadcasts.admin.appendBulk` (by hand) | 3.0.0-alpha.40 | The API has no such address, so the call always failed with a 404. To record events against a broadcast, use `broadcasts.admin.appendBulk`. |
| `AdminContainerItem` | `ContainerItem` (by hand) | 3.0.0-alpha.41 | It added only `orgId`, which is gone. |
| `AdminContainer.orgId` |  (by hand) | 3.0.0-alpha.41 | Use `collectionId`. |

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
| `AppCase`, `AppThread`, `AppRecord` | `AdminAppCase` and the others: `admin` (cases: `assignedTo`) |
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
48 functions. `smartlinks-upgrade --write` moves a call that passes `true`, as an argument or as `admin: true` in its options.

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
| `bookings.tickets` | `bookings.admin.tickets` |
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
| `appConfiguration.admin.setConfig({ …, admin: true })` | `appConfiguration.admin.setConfig({ … })` (always the business) |
| `appConfiguration.admin.removeConfig({ …, admin: true })` | `appConfiguration.admin.removeConfig({ … })` (always the business) |
| `appConfiguration.admin.setDataItem({ …, admin: true })` | `appConfiguration.admin.setDataItem({ … })` (always the business) |
| `appConfiguration.admin.removeDataItem({ …, admin: true })` | `appConfiguration.admin.removeDataItem({ … })` (always the business) |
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
817 functions so far. `smartlinks-upgrade --write` moves each call; a call already written the SDK 3 way is left as it is.

| SDK 2 | SDK 3 |
|---|---|
| `products.get(collectionId, productId)` | `products.get(productId, { collectionId })` |
| `products.list(collectionId, options)` | `products.list({ collectionId, … })` |
| `products.admin.create(collectionId, data)` | `products.admin.create({ collectionId, … })` |
| `products.admin.update(collectionId, productId, data)` | `products.admin.update(productId, { collectionId, … })` |
| `products.admin.remove(collectionId, productId)` | `products.admin.remove(productId, { collectionId })` |
| `products.search(collectionId, body)` | `products.search({ collectionId, … })` |
| `products.admin.query(collectionId, body)` | `products.admin.query({ collectionId, … })` |
| `products.admin.queryFields(collectionId)` | `products.admin.queryFields({ collectionId })` |
| `products.admin.clone(collectionId, productId, body)` | `products.admin.clone(productId, { collectionId, data })` |
| `products.listAssets(collectionId, productId, options)` | `products.listAssets({ collectionId, productId, … })` |
| `products.admin.refresh(collectionId, productId)` | `products.admin.refresh(productId, { collectionId })` |
| `products.admin.listSerials(collectionId, productId, startIndex, count)` | `products.admin.listSerials({ collectionId, productId, startIndex, count })` |
| `products.admin.getBySerial(collectionId, productId, codeId)` | `products.admin.getBySerial(codeId, { collectionId, productId })` |
| `products.admin.get(collectionId, productId)` | `products.admin.get(productId, { collectionId })` |
| `products.admin.list(collectionId, options)` | `products.admin.list({ collectionId, … })` |
| `products.admin.search(collectionId, body)` | `products.admin.search({ collectionId, … })` |
| `products.admin.listAssets(collectionId, productId, options)` | `products.admin.listAssets({ collectionId, productId, … })` |
| `app.records.create(collectionId, appId, input)` | `app.records.create({ collectionId, appId, … })` |
| `app.records.admin.query(collectionId, appId, body)` | `app.records.admin.query({ collectionId, appId, … })` |
| `app.records.admin.queryFields(collectionId, appId)` | `app.records.admin.queryFields({ collectionId, appId })` |
| `app.records.list(collectionId, appId, params)` | `app.records.list({ collectionId, appId, … })` |
| `app.records.get(collectionId, appId, recordId)` | `app.records.get(recordId, { collectionId, appId })` |
| `app.records.update(collectionId, appId, recordId, input)` | `app.records.update(recordId, { collectionId, appId, … })` |
| `app.records.updateWithToken(collectionId, appId, recordId, data, editToken)` | `app.records.updateWithToken(recordId, { collectionId, appId, data, editToken })` |
| `app.records.admin.remove(collectionId, appId, recordId)` | `app.records.admin.remove(recordId, { collectionId, appId })` |
| `app.records.admin.aggregate(collectionId, appId, request)` | `app.records.admin.aggregate({ collectionId, appId, … })` |
| `app.records.admin.restore(collectionId, appId, recordId)` | `app.records.admin.restore(recordId, { collectionId, appId })` |
| `app.records.admin.upsert(collectionId, appId, input)` | `app.records.admin.upsert({ collectionId, appId, … })` |
| `app.records.match(collectionId, appId, input)` | `app.records.match({ collectionId, appId, … })` |
| `app.records.admin.bulkUpsert(collectionId, appId, records)` | `app.records.admin.bulkUpsert({ collectionId, appId, records })` |
| `app.records.admin.bulkDelete(collectionId, appId, input)` | `app.records.admin.bulkDelete({ collectionId, appId, … })` |
| `app.records.resolveAll(collectionId, appId, input)` | `app.records.resolveAll({ collectionId, appId, … })` |
| `app.records.admin.previewRule(collectionId, appId, input)` | `app.records.admin.previewRule({ collectionId, appId, … })` |
| `app.records.admin.create(collectionId, appId, input)` | `app.records.admin.create({ collectionId, appId, … })` |
| `app.records.admin.list(collectionId, appId, params)` | `app.records.admin.list({ collectionId, appId, … })` |
| `app.records.admin.get(collectionId, appId, recordId)` | `app.records.admin.get(recordId, { collectionId, appId })` |
| `app.records.admin.update(collectionId, appId, recordId, input)` | `app.records.admin.update(recordId, { collectionId, appId, … })` |
| `app.records.admin.match(collectionId, appId, input)` | `app.records.admin.match({ collectionId, appId, … })` |
| `app.records.admin.resolveAll(collectionId, appId, input)` | `app.records.admin.resolveAll({ collectionId, appId, … })` |
| `proofs.admin.query(collectionId, body)` | `proofs.admin.query({ collectionId, … })` |
| `proofs.admin.queryFields(collectionId)` | `proofs.admin.queryFields({ collectionId })` |
| `proofs.get(collectionId, productId, proofId, include)` | `proofs.get(proofId, { collectionId, productId, include })` |
| `proofs.list(collectionId, options)` | `proofs.list({ collectionId, … })` |
| `proofs.admin.create(collectionId, productId, request)` | `proofs.admin.create({ collectionId, productId, … })` |
| `proofs.admin.update(collectionId, productId, proofId, values)` | `proofs.admin.update(proofId, { collectionId, productId, … })` |
| `proofs.updateValues(collectionId, productId, proofId, values)` | `proofs.updateValues(proofId, { collectionId, productId, values })` |
| `proofs.claim(collectionId, productId, proofId, values)` | `proofs.claim(proofId, { collectionId, productId, … })` |
| `proofs.claimProduct(collectionId, productId, values)` | `proofs.claimProduct({ collectionId, productId, … })` |
| `proofs.admin.remove(collectionId, productId, proofId)` | `proofs.admin.remove(proofId, { collectionId, productId })` |
| `proofs.admin.listByUser(collectionId, userId, options)` | `proofs.admin.listByUser({ collectionId, userId, … })` |
| `proofs.admin.listByProduct(collectionId, productId, options)` | `proofs.admin.listByProduct({ collectionId, productId, … })` |
| `proofs.admin.listForProduct(collectionId, productId, query)` | `proofs.admin.listForProduct({ collectionId, productId, … })` |
| `proofs.admin.listByBatch(collectionId, productId, batchId, options)` | `proofs.admin.listByBatch({ collectionId, productId, batchId, … })` |
| `proofs.admin.migrate(collectionId, productId, proofId, data)` | `proofs.admin.migrate(proofId, { collectionId, productId, … })` |
| `proofs.createGrant(collectionId, productId, proofId, options)` | `proofs.createGrant({ collectionId, productId, proofId, … })` |
| `proofs.listGrants(collectionId, productId, proofId, options)` | `proofs.listGrants({ collectionId, productId, proofId, … })` |
| `proofs.revokeGrant(collectionId, productId, proofId, grantId)` | `proofs.revokeGrant(grantId, { collectionId, productId, proofId })` |
| `proofs.redeemGrant(collectionId, productId, proofId, token, options)` | `proofs.redeemGrant(proofId, { collectionId, productId, token, … })` |
| `proofs.transfer(collectionId, productId, proofId, options)` | `proofs.transfer(proofId, { collectionId, productId, … })` |
| `proofs.acceptTransfer(collectionId, productId, proofId, options)` | `proofs.acceptTransfer(proofId, { collectionId, productId, … })` |
| `proofs.cancelTransfer(collectionId, productId, proofId, options)` | `proofs.cancelTransfer(proofId, { collectionId, productId, … })` |
| `proofs.declineTransfer(collectionId, productId, proofId, options)` | `proofs.declineTransfer(proofId, { collectionId, productId, … })` |
| `proofs.getTransfer(collectionId, productId, proofId)` | `proofs.getTransfer(proofId, { collectionId, productId })` |
| `proofs.listWaiting(collectionId, options)` | `proofs.listWaiting({ collectionId, … })` |
| `proofs.listSent(collectionId, options)` | `proofs.listSent({ collectionId, … })` |
| `proofs.admin.get(collectionId, productId, proofId, include)` | `proofs.admin.get(proofId, { collectionId, productId, include })` |
| `collections.admin.checkHubAvailability(collectionId, name)` | `collections.admin.checkHubAvailability(collectionId, { name })` |
| `collections.admin.claimHub(collectionId, hubName)` | `collections.admin.claimHub(collectionId, { hubName })` |
| `collections.admin.registerDomain(collectionId, domain, target)` | `collections.admin.registerDomain(collectionId, { domain, target })` |
| `collections.admin.getDomainStatus(collectionId, target)` | `collections.admin.getDomainStatus(collectionId, { target })` |
| `collections.admin.releaseDomain(collectionId, domain)` | `collections.admin.releaseDomain(collectionId, { domain })` |
| `collections.getSettings(collectionId, settingGroup)` | `collections.getSettings(collectionId, { settingGroup })` |
| `collections.admin.updateSettings(collectionId, settingGroup, settings)` | `collections.admin.updateSettings(collectionId, { settingGroup, settings })` |
| `collections.admin.listSerials(collectionId, startIndex, count)` | `collections.admin.listSerials({ collectionId, startIndex, count })` |
| `collections.admin.getBySerial(collectionId, codeId)` | `collections.admin.getBySerial(codeId, { collectionId })` |
| `collections.admin.assignSN(collectionId, codeId, value)` | `collections.admin.assignSN(codeId, { collectionId, value })` |
| `collections.admin.listUsers(collectionId, options)` | `collections.admin.listUsers({ collectionId, … })` |
| `collections.admin.setUserAccess(collectionId, userId, access)` | `collections.admin.setUserAccess(userId, { collectionId, access })` |
| `collections.admin.getSettings(collectionId, settingGroup)` | `collections.admin.getSettings(collectionId, { settingGroup })` |
| `assets.listForCollection(collectionId, options)` | `assets.listForCollection({ collectionId, … })` |
| `assets.listForProduct(collectionId, productId, options)` | `assets.listForProduct({ collectionId, productId, … })` |
| `assets.listForProof(collectionId, productId, proofId, appId, options)` | `assets.listForProof({ collectionId, productId, proofId, appId, … })` |
| `assets.admin.ensureAssetUrl(collectionId, assetId)` | `assets.admin.ensureAssetUrl(assetId, { collectionId })` |
| `assets.admin.suggest(collectionId, assetId)` | `assets.admin.suggest(assetId, { collectionId })` |
| `assets.admin.decideSuggestions(collectionId, assetId, decision)` | `assets.admin.decideSuggestions(assetId, { collectionId, … })` |
| `assets.library.admin.getSettings(collectionId)` | `assets.library.admin.getSettings({ collectionId })` |
| `assets.library.admin.updateSettings(collectionId, settings)` | `assets.library.admin.updateSettings({ collectionId, … })` |
| `assets.library.admin.suggest(collectionId, options)` | `assets.library.admin.suggest({ collectionId, … })` |
| `assets.library.admin.stop(collectionId)` | `assets.library.admin.stop({ collectionId })` |
| `assets.admin.get(collectionId, assetId)` | `assets.admin.get(assetId, { collectionId })` |
| `assets.admin.restore(collectionId, assetId)` | `assets.admin.restore(assetId, { collectionId })` |
| `assets.admin.link(collectionId, assetId, options)` | `assets.admin.link(assetId, { collectionId, purpose })` |
| `appConfiguration.listWidgets(collectionId, options)` | `appConfiguration.listWidgets({ collectionId, … })` |
| `appConfiguration.isFeatureEnabled(collectionId, flag, options)` | `appConfiguration.isFeatureEnabled(flag, { collectionId, … })` |
| `appConfiguration.isFeatureEnabledSync(collectionId, flag)` | `appConfiguration.isFeatureEnabledSync(flag, { collectionId })` |
| `appConfiguration.isEnabled(collectionId, key, options)` | `appConfiguration.isEnabled(key, { collectionId, … })` |
| `appConfiguration.isEnabledSync(collectionId, key)` | `appConfiguration.isEnabledSync(key, { collectionId })` |
| `app.options.list(collectionId, appId, source, opts)` | `app.options.list({ collectionId, appId, source, … })` |
| `app.options.admin.setList(collectionId, appId, listId, values)` | `app.options.admin.setList(listId, { collectionId, appId, values })` |
| `app.options.admin.list(collectionId, appId, source, opts)` | `app.options.admin.list({ collectionId, appId, source, … })` |
| `app.cases.create(collectionId, appId, input)` | `app.cases.create({ collectionId, appId, … })` |
| `app.cases.list(collectionId, appId, params)` | `app.cases.list({ collectionId, appId, … })` |
| `app.cases.get(collectionId, appId, caseId)` | `app.cases.get(caseId, { collectionId, appId })` |
| `app.cases.update(collectionId, appId, caseId, input)` | `app.cases.update(caseId, { collectionId, appId, … })` |
| `app.cases.admin.remove(collectionId, appId, caseId)` | `app.cases.admin.remove(caseId, { collectionId, appId })` |
| `app.cases.admin.aggregate(collectionId, appId, request)` | `app.cases.admin.aggregate({ collectionId, appId, … })` |
| `app.cases.admin.summary(collectionId, appId, request)` | `app.cases.admin.summary({ collectionId, appId, … })` |
| `app.cases.admin.appendHistory(collectionId, appId, caseId, input)` | `app.cases.admin.appendHistory(caseId, { collectionId, appId, … })` |
| `app.cases.admin.related(collectionId, appId, caseId)` | `app.cases.admin.related(caseId, { collectionId, appId })` |
| `app.cases.admin.create(collectionId, appId, input)` | `app.cases.admin.create({ collectionId, appId, … })` |
| `app.cases.admin.list(collectionId, appId, params)` | `app.cases.admin.list({ collectionId, appId, … })` |
| `app.cases.admin.get(collectionId, appId, caseId)` | `app.cases.admin.get(caseId, { collectionId, appId })` |
| `app.cases.admin.update(collectionId, appId, caseId, input)` | `app.cases.admin.update(caseId, { collectionId, appId, … })` |
| `app.threads.create(collectionId, appId, input)` | `app.threads.create({ collectionId, appId, … })` |
| `app.threads.list(collectionId, appId, params)` | `app.threads.list({ collectionId, appId, … })` |
| `app.threads.get(collectionId, appId, threadId)` | `app.threads.get(threadId, { collectionId, appId })` |
| `app.threads.update(collectionId, appId, threadId, input)` | `app.threads.update(threadId, { collectionId, appId, … })` |
| `app.threads.admin.remove(collectionId, appId, threadId)` | `app.threads.admin.remove(threadId, { collectionId, appId })` |
| `app.threads.reply(collectionId, appId, threadId, input)` | `app.threads.reply(threadId, { collectionId, appId, … })` |
| `app.threads.removeReply(collectionId, appId, threadId, replyId)` | `app.threads.removeReply(replyId, { collectionId, appId, threadId })` |
| `app.threads.admin.aggregate(collectionId, appId, request)` | `app.threads.admin.aggregate({ collectionId, appId, … })` |
| `app.threads.admin.create(collectionId, appId, input)` | `app.threads.admin.create({ collectionId, appId, … })` |
| `app.threads.admin.list(collectionId, appId, params)` | `app.threads.admin.list({ collectionId, appId, … })` |
| `app.threads.admin.get(collectionId, appId, threadId)` | `app.threads.admin.get(threadId, { collectionId, appId })` |
| `app.threads.admin.update(collectionId, appId, threadId, input)` | `app.threads.admin.update(threadId, { collectionId, appId, … })` |
| `app.threads.admin.reply(collectionId, appId, threadId, input)` | `app.threads.admin.reply(threadId, { collectionId, appId, … })` |
| `facets.admin.list(collectionId, params)` | `facets.admin.list({ collectionId, … })` |
| `facets.admin.create(collectionId, data)` | `facets.admin.create({ collectionId, … })` |
| `facets.admin.get(collectionId, facetKey, params)` | `facets.admin.get(facetKey, { collectionId, … })` |
| `facets.admin.update(collectionId, facetKey, data)` | `facets.admin.update(facetKey, { collectionId, … })` |
| `facets.admin.remove(collectionId, facetKey)` | `facets.admin.remove(facetKey, { collectionId })` |
| `facets.admin.listValues(collectionId, facetKey, params)` | `facets.admin.listValues({ collectionId, facetKey, … })` |
| `facets.admin.createValue(collectionId, facetKey, data)` | `facets.admin.createValue({ collectionId, facetKey, … })` |
| `facets.admin.getValue(collectionId, facetKey, valueKey, params)` | `facets.admin.getValue(valueKey, { collectionId, facetKey, … })` |
| `facets.admin.updateValue(collectionId, facetKey, valueKey, data)` | `facets.admin.updateValue(valueKey, { collectionId, facetKey, … })` |
| `facets.admin.removeValue(collectionId, facetKey, valueKey)` | `facets.admin.removeValue(valueKey, { collectionId, facetKey })` |
| `facets.admin.counts(collectionId, body)` | `facets.admin.counts({ collectionId, … })` |
| `facets.list(collectionId, params)` | `facets.list({ collectionId, … })` |
| `facets.get(collectionId, facetKey, params)` | `facets.get(facetKey, { collectionId, … })` |
| `facets.listValues(collectionId, facetKey, options)` | `facets.listValues({ collectionId, facetKey, … })` |
| `facets.getValue(collectionId, facetKey, valueKey)` | `facets.getValue(valueKey, { collectionId, facetKey })` |
| `facets.counts(collectionId, body)` | `facets.counts({ collectionId, … })` |
| `batches.admin.get(collectionId, productId, batchId)` | `batches.admin.get(batchId, { collectionId, productId })` |
| `batches.admin.list(collectionId, productId, options)` | `batches.admin.list({ collectionId, productId, … })` |
| `batches.admin.create(collectionId, productId, data)` | `batches.admin.create({ collectionId, productId, … })` |
| `batches.admin.update(collectionId, productId, batchId, data)` | `batches.admin.update(batchId, { collectionId, productId, … })` |
| `batches.admin.remove(collectionId, productId, batchId)` | `batches.admin.remove(batchId, { collectionId, productId })` |
| `batches.get(collectionId, productId, batchId)` | `batches.get(batchId, { collectionId, productId })` |
| `batches.admin.listSerials(collectionId, productId, batchId, startIndex, count)` | `batches.admin.listSerials({ collectionId, productId, batchId, startIndex, count })` |
| `batches.admin.getBySerial(collectionId, productId, batchId, codeId)` | `batches.admin.getBySerial(codeId, { collectionId, productId, batchId })` |
| `batches.admin.searchInCollection(collectionId, params)` | `batches.admin.searchInCollection({ collectionId, … })` |
| `batches.admin.resolve(collectionId, batchId)` | `batches.admin.resolve({ collectionId, batchId })` |
| `batches.admin.listTags(collectionId, batchId, claimSetId, options)` | `batches.admin.listTags({ collectionId, batchId, claimSetId, … })` |
| `variants.admin.get(collectionId, productId, variantId)` | `variants.admin.get(variantId, { collectionId, productId })` |
| `variants.admin.list(collectionId, productId, options)` | `variants.admin.list({ collectionId, productId, … })` |
| `variants.admin.create(collectionId, productId, data)` | `variants.admin.create({ collectionId, productId, … })` |
| `variants.admin.update(collectionId, productId, variantId, data)` | `variants.admin.update(variantId, { collectionId, productId, … })` |
| `variants.admin.remove(collectionId, productId, variantId)` | `variants.admin.remove(variantId, { collectionId, productId })` |
| `variants.get(collectionId, productId, variantId)` | `variants.get(variantId, { collectionId, productId })` |
| `variants.admin.listSerials(collectionId, productId, variantId, startIndex, count)` | `variants.admin.listSerials({ collectionId, productId, variantId, startIndex, count })` |
| `variants.admin.getBySerial(collectionId, productId, variantId, codeId)` | `variants.admin.getBySerial(codeId, { collectionId, productId, variantId })` |
| `conditions.list(collectionId, options)` | `conditions.list({ collectionId, … })` |
| `conditions.get(collectionId, conditionId)` | `conditions.get(conditionId, { collectionId })` |
| `conditions.admin.create(collectionId, data)` | `conditions.admin.create({ collectionId, … })` |
| `conditions.admin.update(collectionId, conditionId, data)` | `conditions.admin.update(conditionId, { collectionId, … })` |
| `conditions.admin.remove(collectionId, conditionId)` | `conditions.admin.remove(conditionId, { collectionId })` |
| `conditions.admin.list(collectionId, options)` | `conditions.admin.list({ collectionId, … })` |
| `conditions.admin.get(collectionId, conditionId)` | `conditions.admin.get(conditionId, { collectionId })` |
| `walletPasses.addLinks(collectionId, ref, opts)` | `walletPasses.addLinks({ collectionId, ref, … })` |
| `walletPasses.mine(collectionId, options)` | `walletPasses.mine({ collectionId, … })` |
| `walletPasses.admin.list(collectionId, query)` | `walletPasses.admin.list({ collectionId, … })` |
| `walletPasses.admin.get(collectionId, passId)` | `walletPasses.admin.get(passId, { collectionId })` |
| `walletPasses.admin.byCode(collectionId, code)` | `walletPasses.admin.byCode(code, { collectionId })` |
| `walletPasses.admin.issue(collectionId, input)` | `walletPasses.admin.issue({ collectionId, … })` |
| `walletPasses.admin.update(collectionId, passId, fields)` | `walletPasses.admin.update(passId, { collectionId, … })` |
| `walletPasses.admin.voidPass(collectionId, passId, reason)` | `walletPasses.admin.voidPass(passId, { collectionId, reason })` |
| `walletPasses.admin.messageAll(collectionId, ref, msg)` | `walletPasses.admin.messageAll({ collectionId, ref, … })` |
| `walletPasses.admin.message(collectionId, passId, msg)` | `walletPasses.admin.message(passId, { collectionId, … })` |
| `bookings.create(collectionId, appId, input)` | `bookings.create({ collectionId, appId, … })` |
| `bookings.admin.list(collectionId, appId, params)` | `bookings.admin.list({ collectionId, appId, … })` |
| `bookings.mine(collectionId, appId, params)` | `bookings.mine({ collectionId, appId, … })` |
| `bookings.get(collectionId, appId, bookingId, opts)` | `bookings.get(bookingId, { collectionId, appId, … })` |
| `bookings.admin.update(collectionId, appId, bookingId, input)` | `bookings.admin.update(bookingId, { collectionId, appId, … })` |
| `bookings.confirm(collectionId, appId, bookingId, opts)` | `bookings.confirm(bookingId, { collectionId, appId, … })` |
| `bookings.cancel(collectionId, appId, bookingId, opts)` | `bookings.cancel(bookingId, { collectionId, appId, … })` |
| `bookings.checkout(collectionId, appId, input)` | `bookings.checkout({ collectionId, appId, … })` |
| `bookings.bySession(collectionId, appId, sessionId)` | `bookings.bySession(sessionId, { collectionId, appId })` |
| `bookings.pay(collectionId, appId, bookingId, token)` | `bookings.pay(bookingId, { collectionId, appId, token })` |
| `bookings.admin.refund(collectionId, appId, bookingId, opts)` | `bookings.admin.refund(bookingId, { collectionId, appId, … })` |
| `bookings.admin.extendHold(collectionId, appId, bookingId, holdMinutes)` | `bookings.admin.extendHold(bookingId, { collectionId, appId, holdMinutes })` |
| `bookings.admin.complete(collectionId, appId, bookingId)` | `bookings.admin.complete(bookingId, { collectionId, appId })` |
| `bookings.admin.noShow(collectionId, appId, bookingId)` | `bookings.admin.noShow(bookingId, { collectionId, appId })` |
| `bookings.freebusy(collectionId, appId, q)` | `bookings.freebusy({ collectionId, appId, … })` |
| `bookings.admin.message(collectionId, appId, input)` | `bookings.admin.message({ collectionId, appId, … })` |
| `bookings.slots.admin.create(collectionId, appId, input)` | `bookings.slots.admin.create({ collectionId, appId, … })` |
| `bookings.slots.admin.createMany(collectionId, appId, slots, opts)` | `bookings.slots.admin.createMany({ collectionId, appId, slots, … })` |
| `bookings.slots.list(collectionId, appId, params)` | `bookings.slots.list({ collectionId, appId, … })` |
| `bookings.slots.get(collectionId, appId, slotId)` | `bookings.slots.get(slotId, { collectionId, appId })` |
| `bookings.slots.admin.update(collectionId, appId, slotId, input)` | `bookings.slots.admin.update(slotId, { collectionId, appId, … })` |
| `bookings.slots.admin.cancel(collectionId, appId, slotId, input)` | `bookings.slots.admin.cancel(slotId, { collectionId, appId, … })` |
| `bookings.slots.admin.remove(collectionId, appId, slotId)` | `bookings.slots.admin.remove(slotId, { collectionId, appId })` |
| `bookings.slots.admin.list(collectionId, appId, params)` | `bookings.slots.admin.list({ collectionId, appId, … })` |
| `bookings.slots.admin.get(collectionId, appId, slotId)` | `bookings.slots.admin.get(slotId, { collectionId, appId })` |
| `bookings.blocks.admin.create(collectionId, appId, input)` | `bookings.blocks.admin.create({ collectionId, appId, … })` |
| `bookings.blocks.admin.list(collectionId, appId, params)` | `bookings.blocks.admin.list({ collectionId, appId, … })` |
| `bookings.blocks.admin.remove(collectionId, appId, blockId)` | `bookings.blocks.admin.remove(blockId, { collectionId, appId })` |
| `bookings.admin.create(collectionId, appId, input)` | `bookings.admin.create({ collectionId, appId, … })` |
| `bookings.admin.get(collectionId, appId, bookingId, opts)` | `bookings.admin.get(bookingId, { collectionId, appId, … })` |
| `bookings.admin.confirm(collectionId, appId, bookingId, opts)` | `bookings.admin.confirm(bookingId, { collectionId, appId, … })` |
| `bookings.admin.cancel(collectionId, appId, bookingId, opts)` | `bookings.admin.cancel(bookingId, { collectionId, appId, … })` |
| `bookings.admin.freebusy(collectionId, appId, q)` | `bookings.admin.freebusy({ collectionId, appId, … })` |
| `bookings.tickets(collectionId, appId, bookingId, opts)` | `bookings.tickets(bookingId, { collectionId, appId, … })` |
| `bookings.admin.tickets(collectionId, appId, bookingId)` | `bookings.admin.tickets(bookingId, { collectionId, appId })` |
| `bookings.admin.reopen(collectionId, appId, bookingId)` | `bookings.admin.reopen(bookingId, { collectionId, appId })` |
| `bookings.admin.door(collectionId, appId, params)` | `bookings.admin.door({ collectionId, appId, … })` |
| `bookings.admin.arrivals(collectionId, appId, input)` | `bookings.admin.arrivals({ collectionId, appId, … })` |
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
| `authKit.admin.get(collectionId, authKitId)` | `authKit.admin.get(authKitId, { collectionId })` |
| `authKit.admin.list(collectionId, options)` | `authKit.admin.list({ collectionId, … })` |
| `authKit.admin.create(collectionId, data)` | `authKit.admin.create({ collectionId, … })` |
| `authKit.admin.update(collectionId, authKitId, data)` | `authKit.admin.update(authKitId, { collectionId, … })` |
| `authKit.admin.setIdentity(collectionId, authKitId, body)` | `authKit.admin.setIdentity(authKitId, { collectionId, … })` |
| `authKit.admin.invite(collectionId, authKitId, body)` | `authKit.admin.invite(authKitId, { collectionId, … })` |
| `authKit.admin.settings(collectionId, authKitId)` | `authKit.admin.settings(authKitId, { collectionId })` |
| `authKit.admin.redirectDomains(collectionId, authKitId)` | `authKit.admin.redirectDomains(authKitId, { collectionId })` |
| `authKit.admin.secretEntryLink(collectionId, authKitId, name, opts)` | `authKit.admin.secretEntryLink(authKitId, { collectionId, name, … })` |
| `authKit.admin.setSecret(collectionId, authKitId, name, value)` | `authKit.admin.setSecret(authKitId, { collectionId, name, value })` |
| `authKit.admin.removeSecret(collectionId, authKitId, name)` | `authKit.admin.removeSecret(authKitId, { collectionId, name })` |
| `authKit.admin.previewEmail(collectionId, authKitId, kind, draft)` | `authKit.admin.previewEmail(authKitId, { collectionId, kind, draft })` |
| `authKit.admin.remove(collectionId, authKitId)` | `authKit.admin.remove(authKitId, { collectionId })` |
| `claimSets.admin.list(collectionId, options)` | `claimSets.admin.list({ collectionId, … })` |
| `claimSets.admin.get(claimSetId, collectionId)` | `claimSets.admin.get(claimSetId, { collectionId })` |
| `claimSets.admin.create(params, collectionId)` | `claimSets.admin.create({ collectionId, … })` |
| `claimSets.admin.update(claimSetId, params, collectionId)` | `claimSets.admin.update(claimSetId, { collectionId, … })` |
| `claimSets.admin.remove(claimSetId, collectionId)` | `claimSets.admin.remove(claimSetId, { collectionId })` |
| `claimSets.admin.listTags(claimSetId, collectionId, options)` | `claimSets.admin.listTags({ claimSetId, collectionId, … })` |
| `claimSets.admin.listAssignedTags(claimSetId, collectionId, options)` | `claimSets.admin.listAssignedTags({ claimSetId, collectionId, … })` |
| `claimSets.admin.createTag(claimSetId, data, collectionId)` | `claimSets.admin.createTag({ claimSetId, collectionId, … })` |
| `claimSets.admin.importTags(claimSetId, data, collectionId)` | `claimSets.admin.importTags(claimSetId, { collectionId, … })` |
| `claimSets.admin.getReport(collectionId, claimSetId)` | `claimSets.admin.getReport(claimSetId, { collectionId })` |
| `contacts.admin.query(collectionId, body)` | `contacts.admin.query({ collectionId, … })` |
| `contacts.admin.queryFields(collectionId)` | `contacts.admin.queryFields({ collectionId })` |
| `contacts.admin.exportCsv(collectionId, body)` | `contacts.admin.exportCsv({ collectionId, … })` |
| `contacts.admin.bulk(collectionId, body)` | `contacts.admin.bulk({ collectionId, … })` |
| `contacts.admin.create(collectionId, data)` | `contacts.admin.create({ collectionId, … })` |
| `contacts.admin.list(collectionId, params)` | `contacts.admin.list({ collectionId, … })` |
| `contacts.admin.get(collectionId, contactId, params)` | `contacts.admin.get(contactId, { collectionId, … })` |
| `contacts.admin.update(collectionId, contactId, data)` | `contacts.admin.update(contactId, { collectionId, … })` |
| `contacts.admin.remove(collectionId, contactId)` | `contacts.admin.remove(contactId, { collectionId })` |
| `contacts.admin.resolve(collectionId, params)` | `contacts.admin.resolve({ collectionId, … })` |
| `contacts.admin.upsert(collectionId, data)` | `contacts.admin.upsert({ collectionId, … })` |
| `contacts.upsert(collectionId, data)` | `contacts.upsert({ collectionId, … })` |
| `contacts.admin.listDuplicates(collectionId, params)` | `contacts.admin.listDuplicates({ collectionId, … })` |
| `contacts.admin.merge(collectionId, keepContactId, fromContactId)` | `contacts.admin.merge(keepContactId, { collectionId, fromContactId })` |
| `contacts.admin.linkLogin(collectionId, userId)` | `contacts.admin.linkLogin(userId, { collectionId })` |
| `contacts.admin.getUser(collectionId, userId)` | `contacts.admin.getUser(userId, { collectionId })` |
| `knowledge.admin.listSets(collectionId, options)` | `knowledge.admin.listSets({ collectionId, … })` |
| `knowledge.admin.upsertSet(collectionId, body)` | `knowledge.admin.upsertSet({ collectionId, … })` |
| `knowledge.admin.getSet(collectionId, set)` | `knowledge.admin.getSet(set, { collectionId })` |
| `knowledge.admin.updateSet(collectionId, set, body)` | `knowledge.admin.updateSet(set, { collectionId, … })` |
| `knowledge.admin.removeSet(collectionId, set)` | `knowledge.admin.removeSet(set, { collectionId })` |
| `knowledge.admin.listSources(collectionId, set, options)` | `knowledge.admin.listSources({ collectionId, set, … })` |
| `knowledge.admin.addSource(collectionId, set, body)` | `knowledge.admin.addSource(set, { collectionId, … })` |
| `knowledge.admin.updateSource(collectionId, sourceId, body)` | `knowledge.admin.updateSource(sourceId, { collectionId, … })` |
| `knowledge.admin.removeSource(collectionId, sourceId)` | `knowledge.admin.removeSource(sourceId, { collectionId })` |
| `knowledge.admin.reindex(collectionId, sourceId, opts)` | `knowledge.admin.reindex(sourceId, { collectionId, … })` |
| `knowledge.admin.upsertDocuments(collectionId, sourceId, documents)` | `knowledge.admin.upsertDocuments({ collectionId, sourceId, documents })` |
| `knowledge.admin.removeDocuments(collectionId, sourceId, refs)` | `knowledge.admin.removeDocuments(sourceId, { collectionId, refs })` |
| `knowledge.admin.search(collectionId, body)` | `knowledge.admin.search({ collectionId, … })` |
| `knowledge.search(collectionId, body)` | `knowledge.search({ collectionId, … })` |
| `orders.admin.create(collectionId, data)` | `orders.admin.create({ collectionId, … })` |
| `orders.admin.get(collectionId, orderId, params)` | `orders.admin.get(orderId, { collectionId, … })` |
| `orders.admin.update(collectionId, orderId, data)` | `orders.admin.update(orderId, { collectionId, … })` |
| `orders.admin.remove(collectionId, orderId)` | `orders.admin.remove(orderId, { collectionId })` |
| `orders.admin.list(collectionId, params)` | `orders.admin.list({ collectionId, … })` |
| `orders.admin.listItems(collectionId, orderId, params)` | `orders.admin.listItems({ collectionId, orderId, … })` |
| `orders.admin.addItems(collectionId, orderId, data)` | `orders.admin.addItems(orderId, { collectionId, … })` |
| `orders.admin.lineDone(collectionId, orderId, itemId, by)` | `orders.admin.lineDone(itemId, { collectionId, orderId, by })` |
| `orders.admin.removeItems(collectionId, orderId, data)` | `orders.admin.removeItems(orderId, { collectionId, … })` |
| `orders.admin.search(collectionId, data)` | `orders.admin.search({ collectionId, … })` |
| `orders.admin.getAnalytics(collectionId, orderId)` | `orders.admin.getAnalytics(orderId, { collectionId })` |
| `orders.admin.listTimeline(collectionId, orderId, params)` | `orders.admin.listTimeline({ collectionId, orderId, … })` |
| `orders.admin.listLocationHistory(collectionId, orderId, params)` | `orders.admin.listLocationHistory({ collectionId, orderId, … })` |
| `attestations.admin.create(collectionId, data)` | `attestations.admin.create({ collectionId, … })` |
| `attestations.admin.createBatch(collectionId, items)` | `attestations.admin.createBatch({ collectionId, items })` |
| `attestations.admin.list(collectionId, params)` | `attestations.admin.list({ collectionId, … })` |
| `attestations.list(collectionId, params)` | `attestations.list({ collectionId, … })` |
| `attestations.create(collectionId, data)` | `attestations.create({ collectionId, … })` |
| `attestations.moderate(collectionId, attestationId, input)` | `attestations.moderate(attestationId, { collectionId, … })` |
| `attestations.containerList(collectionId, containerId, params)` | `attestations.containerList({ collectionId, containerId, … })` |
| `attestations.containerSummary(collectionId, containerId, params)` | `attestations.containerSummary(containerId, { collectionId, … })` |
| `attestations.containerLatest(collectionId, containerId)` | `attestations.containerLatest(containerId, { collectionId })` |
| `attestations.containerTreeSummary(collectionId, containerId, params)` | `attestations.containerTreeSummary(containerId, { collectionId, … })` |
| `attestations.containerTreeLatest(collectionId, containerId, params)` | `attestations.containerTreeLatest(containerId, { collectionId, … })` |
| `containers.admin.create(collectionId, data)` | `containers.admin.create({ collectionId, … })` |
| `containers.admin.list(collectionId, params)` | `containers.admin.list({ collectionId, … })` |
| `containers.admin.listForItem(collectionId, params)` | `containers.admin.listForItem({ collectionId, … })` |
| `containers.admin.get(collectionId, containerId, params)` | `containers.admin.get(containerId, { collectionId, … })` |
| `containers.admin.update(collectionId, containerId, data)` | `containers.admin.update(containerId, { collectionId, … })` |
| `containers.admin.remove(collectionId, containerId)` | `containers.admin.remove(containerId, { collectionId })` |
| `containers.admin.listItems(collectionId, containerId, params)` | `containers.admin.listItems({ collectionId, containerId, … })` |
| `containers.admin.addItems(collectionId, containerId, data)` | `containers.admin.addItems(containerId, { collectionId, … })` |
| `containers.admin.removeItems(collectionId, containerId, data)` | `containers.admin.removeItems(containerId, { collectionId, … })` |
| `containers.list(collectionId, params)` | `containers.list({ collectionId, … })` |
| `containers.get(collectionId, containerId, params)` | `containers.get(containerId, { collectionId, … })` |
| `containers.listItems(collectionId, containerId, options)` | `containers.listItems({ collectionId, containerId, … })` |
| `lots.admin.create(collectionId, lot)` | `lots.admin.create({ collectionId, … })` |
| `lots.admin.list(collectionId, params)` | `lots.admin.list({ collectionId, … })` |
| `lots.admin.get(collectionId, lotId, opts)` | `lots.admin.get(lotId, { collectionId, … })` |
| `lots.admin.getByNumber(collectionId, lotNumber, opts)` | `lots.admin.getByNumber(lotNumber, { collectionId, … })` |
| `lots.admin.update(collectionId, lotId, lot)` | `lots.admin.update(lotId, { collectionId, … })` |
| `lots.admin.remove(collectionId, lotId)` | `lots.admin.remove(lotId, { collectionId })` |
| `lots.admin.archive(collectionId, lotId)` | `lots.admin.archive(lotId, { collectionId })` |
| `lots.admin.restore(collectionId, lotId)` | `lots.admin.restore(lotId, { collectionId })` |
| `lots.admin.resolve(collectionId, lotId)` | `lots.admin.resolve({ collectionId, lotId })` |
| `lots.admin.listProducts(collectionId, lotId, opts)` | `lots.admin.listProducts({ collectionId, lotId, … })` |
| `lots.list(collectionId, params)` | `lots.list({ collectionId, … })` |
| `lots.get(collectionId, lotId)` | `lots.get(lotId, { collectionId })` |
| `lots.getByNumber(collectionId, lotNumber)` | `lots.getByNumber(lotNumber, { collectionId })` |
| `lots.listProducts(collectionId, lotId, opts)` | `lots.listProducts({ collectionId, lotId, … })` |
| `loyalty.admin.list(collectionId, params)` | `loyalty.admin.list({ collectionId, … })` |
| `loyalty.admin.get(collectionId, schemeId)` | `loyalty.admin.get(schemeId, { collectionId })` |
| `loyalty.admin.create(collectionId, body)` | `loyalty.admin.create({ collectionId, … })` |
| `loyalty.admin.update(collectionId, schemeId, body)` | `loyalty.admin.update(schemeId, { collectionId, … })` |
| `loyalty.admin.remove(collectionId, schemeId)` | `loyalty.admin.remove(schemeId, { collectionId })` |
| `loyalty.admin.listEarningRules(collectionId, schemeId, options)` | `loyalty.admin.listEarningRules({ collectionId, schemeId, … })` |
| `loyalty.admin.getEarningRule(collectionId, schemeId, ruleId)` | `loyalty.admin.getEarningRule(ruleId, { collectionId, schemeId })` |
| `loyalty.admin.createEarningRule(collectionId, schemeId, body)` | `loyalty.admin.createEarningRule({ collectionId, schemeId, … })` |
| `loyalty.admin.updateEarningRule(collectionId, schemeId, ruleId, body)` | `loyalty.admin.updateEarningRule(ruleId, { collectionId, schemeId, … })` |
| `loyalty.admin.removeEarningRule(collectionId, schemeId, ruleId)` | `loyalty.admin.removeEarningRule(ruleId, { collectionId, schemeId })` |
| `loyalty.admin.listMembers(collectionId, schemeId, params)` | `loyalty.admin.listMembers({ collectionId, schemeId, … })` |
| `loyalty.admin.getMember(collectionId, schemeId, contactId)` | `loyalty.admin.getMember(contactId, { collectionId, schemeId })` |
| `loyalty.admin.recordTransaction(collectionId, schemeId, contactId, body)` | `loyalty.admin.recordTransaction(contactId, { collectionId, schemeId, … })` |
| `loyalty.admin.listMemberHistory(collectionId, schemeId, contactId, params)` | `loyalty.admin.listMemberHistory({ collectionId, schemeId, contactId, … })` |
| `loyalty.list(collectionId, options)` | `loyalty.list({ collectionId, … })` |
| `loyalty.get(collectionId, schemeId)` | `loyalty.get(schemeId, { collectionId })` |
| `loyalty.listEarningRules(collectionId, schemeId, options)` | `loyalty.listEarningRules({ collectionId, schemeId, … })` |
| `loyalty.listMine(collectionId, options)` | `loyalty.listMine({ collectionId, … })` |
| `loyalty.getMine(collectionId, schemeId)` | `loyalty.getMine(schemeId, { collectionId })` |
| `loyalty.listMineHistory(collectionId, schemeId, params)` | `loyalty.listMineHistory({ collectionId, schemeId, … })` |
| `integrations.admin.listFlows(collectionId, query)` | `integrations.admin.listFlows({ collectionId, … })` |
| `integrations.admin.listRecordTypes(collectionId)` | `integrations.admin.listRecordTypes({ collectionId })` |
| `integrations.admin.createFlow(collectionId, input)` | `integrations.admin.createFlow({ collectionId, … })` |
| `integrations.admin.getFlow(collectionId, id)` | `integrations.admin.getFlow(id, { collectionId })` |
| `integrations.admin.updateFlow(collectionId, id, input)` | `integrations.admin.updateFlow(id, { collectionId, … })` |
| `integrations.admin.removeFlow(collectionId, id)` | `integrations.admin.removeFlow(id, { collectionId })` |
| `integrations.admin.runFlow(collectionId, id, options)` | `integrations.admin.runFlow(id, { collectionId, … })` |
| `integrations.admin.listRuns(collectionId, flowId, query)` | `integrations.admin.listRuns({ collectionId, flowId, … })` |
| `integrations.admin.getRun(collectionId, flowId, runId)` | `integrations.admin.getRun(runId, { collectionId, flowId })` |
| `integrations.admin.listRunItems(collectionId, flowId, runId, query)` | `integrations.admin.listRunItems({ collectionId, flowId, runId, … })` |
| `integrations.admin.listEntityRuns(collectionId, entityId, query)` | `integrations.admin.listEntityRuns({ collectionId, entityId, … })` |
| `integrations.admin.getLogging(collectionId, connectionId)` | `integrations.admin.getLogging(connectionId, { collectionId })` |
| `integrations.admin.setLogging(collectionId, connectionId, input)` | `integrations.admin.setLogging(connectionId, { collectionId, … })` |
| `integrations.admin.listFailed(collectionId, flowId, query)` | `integrations.admin.listFailed({ collectionId, flowId, … })` |
| `integrations.admin.retryFailed(collectionId, flowId, ids)` | `integrations.admin.retryFailed(flowId, { collectionId, ids })` |
| `integrations.admin.getFlowHealth(collectionId, flowId)` | `integrations.admin.getFlowHealth(flowId, { collectionId })` |
| `integrations.admin.getProductLineage(collectionId, productId, opts)` | `integrations.admin.getProductLineage(productId, { collectionId, … })` |
| `integrations.admin.resumeFlow(collectionId, flowId)` | `integrations.admin.resumeFlow(flowId, { collectionId })` |
| `integrations.admin.cancelLogging(collectionId, connectionId)` | `integrations.admin.cancelLogging(connectionId, { collectionId })` |
| `integrations.admin.listConnectors(collectionId)` | `integrations.admin.listConnectors({ collectionId })` |
| `integrations.admin.setConnectorInstallation(collectionId, appId, input)` | `integrations.admin.setConnectorInstallation(appId, { collectionId, … })` |
| `integrations.admin.startConnectorConnect(collectionId, appId, opts)` | `integrations.admin.startConnectorConnect(appId, { collectionId, … })` |
| `integrations.admin.completeConnectorConnect(collectionId, appId, connectionId)` | `integrations.admin.completeConnectorConnect(appId, { collectionId, connectionId })` |
| `integrations.admin.disconnectConnector(collectionId, appId)` | `integrations.admin.disconnectConnector(appId, { collectionId })` |
| `integrations.admin.setConnectorOAuthApp(collectionId, appId, input)` | `integrations.admin.setConnectorOAuthApp(appId, { collectionId, … })` |
| `integrations.admin.removeConnectorOAuthApp(collectionId, appId)` | `integrations.admin.removeConnectorOAuthApp(appId, { collectionId })` |
| `integrations.admin.runConnectorStep(collectionId, appId, step, input)` | `integrations.admin.runConnectorStep(appId, { collectionId, step, … })` |
| `integrations.admin.runConnectorAction(collectionId, appId, action, input)` | `integrations.admin.runConnectorAction(appId, { collectionId, action, … })` |
| `integrations.listConnectorActions(collectionId, appId)` | `integrations.listConnectorActions({ collectionId, appId })` |
| `integrations.callConnectorAction(collectionId, appId, action, input)` | `integrations.callConnectorAction(appId, { collectionId, action, … })` |
| `contacts.admin.erase(collectionId, contactId)` | `contacts.admin.erase(contactId, { collectionId })` |
| `userAppData.setConfig(appId, config)` | `userAppData.setConfig(appId, { config })` |
| `userAppData.list(appId, options)` | `userAppData.list({ appId, … })` |
| `userAppData.get(appId, itemId)` | `userAppData.get(itemId, { appId })` |
| `userAppData.set(appId, item)` | `userAppData.set({ appId, item })` |
| `userAppData.remove(appId, itemId)` | `userAppData.remove(itemId, { appId })` |
| `forms.get(collectionId, formId)` | `forms.get(formId, { collectionId })` |
| `forms.list(collectionId, options)` | `forms.list({ collectionId, … })` |
| `forms.admin.create(collectionId, data)` | `forms.admin.create({ collectionId, … })` |
| `forms.admin.update(collectionId, formId, data)` | `forms.admin.update(formId, { collectionId, … })` |
| `forms.admin.remove(collectionId, formId)` | `forms.admin.remove(formId, { collectionId })` |
| `forms.admin.get(collectionId, formId)` | `forms.admin.get(formId, { collectionId })` |
| `forms.admin.list(collectionId, options)` | `forms.admin.list({ collectionId, … })` |
| `partners.admin.getClaimSet(partnerId, claimSetId)` | `partners.admin.getClaimSet(claimSetId, { partnerId })` |
| `partners.admin.createClaimSet(partnerId, params)` | `partners.admin.createClaimSet({ partnerId, … })` |
| `partners.admin.resolveTags(partnerId, query)` | `partners.admin.resolveTags({ partnerId, … })` |
| `partners.admin.tagAttempts(partnerId, uid, options)` | `partners.admin.tagAttempts({ partnerId, uid, … })` |
| `tagCodes.admin.resolve(collectionId, tag)` | `tagCodes.admin.resolve({ collectionId, … })` |
| `crates.admin.list(collectionId, params)` | `crates.admin.list({ collectionId, … })` |
| `crates.admin.get(collectionId, crateId)` | `crates.admin.get(crateId, { collectionId })` |
| `crates.admin.create(collectionId, data)` | `crates.admin.create({ collectionId, … })` |
| `crates.admin.update(collectionId, crateId, data)` | `crates.admin.update(crateId, { collectionId, … })` |
| `crates.admin.remove(collectionId, crateId)` | `crates.admin.remove(crateId, { collectionId })` |
| `comms.upsertConsent(collectionId, body)` | `comms.upsertConsent({ collectionId, … })` |
| `comms.upsertPreferences(collectionId, body)` | `comms.upsertPreferences({ collectionId, … })` |
| `comms.listMethods(collectionId, query)` | `comms.listMethods({ collectionId, … })` |
| `comms.resolveSubscriptions(collectionId, body)` | `comms.resolveSubscriptions({ collectionId, … })` |
| `comms.admin.listByUser(collectionId, body)` | `comms.admin.listByUser({ collectionId, … })` |
| `comms.admin.listRecipientIds(collectionId, body)` | `comms.admin.listRecipientIds({ collectionId, … })` |
| `comms.admin.listRecipientsWithoutInteraction(collectionId, body)` | `comms.admin.listRecipientsWithoutInteraction({ collectionId, … })` |
| `comms.admin.listRecipientsWithInteraction(collectionId, body)` | `comms.admin.listRecipientsWithInteraction({ collectionId, … })` |
| `nfc.resolveTag(tagId)` | `nfc.resolveTag({ tagId })` |
| `broadcasts.admin.create(collectionId, body)` | `broadcasts.admin.create({ collectionId, … })` |
| `broadcasts.admin.list(collectionId, query)` | `broadcasts.admin.list({ collectionId, … })` |
| `broadcasts.admin.get(collectionId, id)` | `broadcasts.admin.get(id, { collectionId })` |
| `broadcasts.admin.update(collectionId, id, body)` | `broadcasts.admin.update(id, { collectionId, … })` |
| `broadcasts.admin.remove(collectionId, id)` | `broadcasts.admin.remove(id, { collectionId })` |
| `broadcasts.admin.recipients(collectionId, id, query)` | `broadcasts.admin.recipients({ collectionId, id, … })` |
| `broadcasts.admin.preview(collectionId, id, body)` | `broadcasts.admin.preview(id, { collectionId, … })` |
| `broadcasts.admin.send(collectionId, id, body)` | `broadcasts.admin.send(id, { collectionId, … })` |
| `broadcasts.admin.sendTest(collectionId, id, body)` | `broadcasts.admin.sendTest(id, { collectionId, … })` |
| `broadcasts.admin.sendManual(collectionId, id, body)` | `broadcasts.admin.sendManual(id, { collectionId, … })` |
| `jobs.admin.list(collectionId, query)` | `jobs.admin.list({ collectionId, … })` |
| `jobs.admin.get(collectionId, jobId)` | `jobs.admin.get(jobId, { collectionId })` |
| `jobs.admin.status(collectionId, jobId)` | `jobs.admin.status(jobId, { collectionId })` |
| `segments.admin.create(collectionId, body)` | `segments.admin.create({ collectionId, … })` |
| `segments.admin.list(collectionId, query)` | `segments.admin.list({ collectionId, … })` |
| `segments.admin.get(collectionId, id)` | `segments.admin.get(id, { collectionId })` |
| `segments.admin.update(collectionId, id, body)` | `segments.admin.update(id, { collectionId, … })` |
| `segments.admin.remove(collectionId, id)` | `segments.admin.remove(id, { collectionId })` |
| `segments.admin.calculate(collectionId, id)` | `segments.admin.calculate(id, { collectionId })` |
| `segments.admin.recipients(collectionId, id, query)` | `segments.admin.recipients({ collectionId, id, … })` |
| `userGroups.admin.list(collectionId, options)` | `userGroups.admin.list({ collectionId, … })` |
| `userGroups.admin.get(collectionId, userGroupId)` | `userGroups.admin.get(userGroupId, { collectionId })` |
| `userGroups.admin.create(collectionId, data)` | `userGroups.admin.create({ collectionId, … })` |
| `userGroups.admin.update(collectionId, userGroupId, data)` | `userGroups.admin.update(userGroupId, { collectionId, … })` |
| `userGroups.admin.remove(collectionId, userGroupId)` | `userGroups.admin.remove(userGroupId, { collectionId })` |
| `userGroups.admin.members(collectionId, userGroupId, options)` | `userGroups.admin.members({ collectionId, userGroupId, … })` |
| `userGroups.admin.addMember(collectionId, userGroupId, who)` | `userGroups.admin.addMember(userGroupId, { collectionId, … })` |
| `userGroups.admin.removeMember(collectionId, userGroupId, userId)` | `userGroups.admin.removeMember(userGroupId, { collectionId, userId })` |
| `userGroups.admin.ofUser(collectionId, userId, options)` | `userGroups.admin.ofUser({ collectionId, userId, … })` |
| `files.admin.list(collectionId, query)` | `files.admin.list({ collectionId, … })` |
| `files.admin.create(collectionId, body)` | `files.admin.create({ collectionId, … })` |
| `files.admin.get(collectionId, fileId)` | `files.admin.get(fileId, { collectionId })` |
| `files.admin.read(collectionId, fileId, as)` | `files.admin.read(fileId, { collectionId, as })` |
| `files.admin.link(collectionId, fileId, minutes)` | `files.admin.link(fileId, { collectionId, minutes })` |
| `files.admin.extract(collectionId, fileId, body)` | `files.admin.extract(fileId, { collectionId, … })` |
| `files.admin.keep(collectionId, fileId)` | `files.admin.keep(fileId, { collectionId })` |
| `files.admin.remove(collectionId, fileId)` | `files.admin.remove(fileId, { collectionId })` |
| `journeys.admin.create(collectionId, body)` | `journeys.admin.create({ collectionId, … })` |
| `journeys.admin.list(collectionId, query)` | `journeys.admin.list({ collectionId, … })` |
| `journeys.admin.get(collectionId, id)` | `journeys.admin.get(id, { collectionId })` |
| `journeys.admin.update(collectionId, id, body)` | `journeys.admin.update(id, { collectionId, … })` |
| `journeys.admin.remove(collectionId, id)` | `journeys.admin.remove(id, { collectionId })` |
| `journeysAnalytics.admin.stats(collectionId, journeyId, body)` | `journeysAnalytics.admin.stats(journeyId, { collectionId, … })` |
| `journeysAnalytics.admin.recipients(collectionId, journeyId, stepId, body)` | `journeysAnalytics.admin.recipients({ collectionId, journeyId, stepId, … })` |
| `journeysAnalytics.admin.funnelReport(collectionId, journeyId, body)` | `journeysAnalytics.admin.funnelReport(journeyId, { collectionId, … })` |
| `qr.resolveShortCode(shortId, code)` | `qr.resolveShortCode({ shortId, code })` |
| `templates.admin.list(collectionId, options)` | `templates.admin.list({ collectionId, … })` |
| `templates.admin.get(collectionId, templateId)` | `templates.admin.get(templateId, { collectionId })` |
| `templates.admin.create(collectionId, data)` | `templates.admin.create({ collectionId, … })` |
| `templates.admin.update(collectionId, templateId, data)` | `templates.admin.update(templateId, { collectionId, … })` |
| `templates.admin.remove(collectionId, templateId)` | `templates.admin.remove(templateId, { collectionId })` |
| `templates.admin.uploadAsset(collectionId, templateId, file)` | `templates.admin.uploadAsset(templateId, { collectionId, file })` |
| `templates.listAllowed(collectionId, options)` | `templates.listAllowed({ collectionId, … })` |
| `templates.get(collectionId, templateId)` | `templates.get(templateId, { collectionId })` |
| `templates.listAllowedGlobal(collectionId, options)` | `templates.listAllowedGlobal({ collectionId, … })` |
| `templates.admin.render(collectionId, templateId, body)` | `templates.admin.render(templateId, { collectionId, … })` |
| `interactions.admin.listEvents(collectionId, body)` | `interactions.admin.listEvents({ collectionId, … })` |
| `interactions.admin.create(collectionId, body)` | `interactions.admin.create({ collectionId, … })` |
| `interactions.admin.list(collectionId, query)` | `interactions.admin.list({ collectionId, … })` |
| `interactions.admin.get(collectionId, id)` | `interactions.admin.get(id, { collectionId })` |
| `interactions.admin.update(collectionId, id, patchBody)` | `interactions.admin.update(id, { collectionId, … })` |
| `interactions.admin.remove(collectionId, id)` | `interactions.admin.remove(id, { collectionId })` |
| `interactions.countsByOutcome(collectionId, body, authToken)` | `interactions.countsByOutcome({ collectionId, body, authToken })` |
| `interactions.myInteractions(collectionId, body, authToken)` | `interactions.myInteractions({ collectionId, body, authToken })` |
| `interactions.list(collectionId, query)` | `interactions.list({ collectionId, … })` |
| `interactions.get(collectionId, id)` | `interactions.get(id, { collectionId })` |
| `locations.admin.create(collectionId, params)` | `locations.admin.create({ collectionId, … })` |
| `locations.admin.search(collectionId, query)` | `locations.admin.search({ collectionId, … })` |
| `locations.getPublicForCollection(collectionId, locationId)` | `locations.getPublicForCollection(locationId, { collectionId })` |
| `adminCards.admin.list(collectionId)` | `adminCards.admin.list({ collectionId })` |
| `adminCards.admin.refresh(collectionId, appId, cardId)` | `adminCards.admin.refresh(cardId, { collectionId, appId })` |
| `tags.admin.create(collectionId, data)` | `tags.admin.create({ collectionId, … })` |
| `tags.admin.createBatch(collectionId, data)` | `tags.admin.createBatch({ collectionId, … })` |
| `tags.admin.get(collectionId, tagId)` | `tags.admin.get(tagId, { collectionId })` |
| `tags.admin.update(collectionId, tagId, data)` | `tags.admin.update(tagId, { collectionId, … })` |
| `tags.admin.remove(collectionId, tagId)` | `tags.admin.remove(tagId, { collectionId })` |
| `tags.admin.list(collectionId, params)` | `tags.admin.list({ collectionId, … })` |
| `tags.resolveTag(tagId)` | `tags.resolveTag({ tagId })` |
| `tags.getByCollection(collectionId, tagId, embed)` | `tags.getByCollection(tagId, { collectionId, expand })` |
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
| `translations.admin.list(collectionId, params)` | `translations.admin.list({ collectionId, … })` |
| `translations.admin.get(collectionId, translationId)` | `translations.admin.get(translationId, { collectionId })` |
| `translations.admin.update(collectionId, translationId, body)` | `translations.admin.update(translationId, { collectionId, … })` |
| `translations.admin.places(collectionId, targetLanguage, options)` | `translations.admin.places({ collectionId, targetLanguage, … })` |
| `translations.admin.reset(collectionId, translationId)` | `translations.admin.reset(translationId, { collectionId })` |
| `secrets.admin.setValue(collectionId, name, value, opts)` | `secrets.admin.setValue(name, { collectionId, value, … })` |
| `secrets.admin.listOwn(collectionId, opts)` | `secrets.admin.listOwn({ collectionId, … })` |
| `secrets.admin.removeOwn(collectionId, name, opts)` | `secrets.admin.removeOwn(name, { collectionId, … })` |
| `secrets.admin.list(collectionId, query)` | `secrets.admin.list({ collectionId, … })` |
| `secrets.admin.create(collectionId, input)` | `secrets.admin.create({ collectionId, … })` |
| `secrets.admin.get(collectionId, ref)` | `secrets.admin.get(ref, { collectionId })` |
| `secrets.admin.rotate(collectionId, ref, input)` | `secrets.admin.rotate(ref, { collectionId, … })` |
| `secrets.admin.remove(collectionId, ref)` | `secrets.admin.remove(ref, { collectionId })` |
| `serviceAccounts.admin.list(collectionId, options)` | `serviceAccounts.admin.list({ collectionId, … })` |
| `serviceAccounts.admin.create(collectionId, input)` | `serviceAccounts.admin.create({ collectionId, … })` |
| `serviceAccounts.admin.update(collectionId, id, input)` | `serviceAccounts.admin.update(id, { collectionId, … })` |
| `serviceAccounts.admin.newKey(collectionId, id)` | `serviceAccounts.admin.newKey(id, { collectionId })` |
| `serviceAccounts.admin.remove(collectionId, id)` | `serviceAccounts.admin.remove(id, { collectionId })` |
| `address.page(collectionId, appId)` | `address.page(appId, { collectionId })` |
| `address.admin.checkName(collectionId, name)` | `address.admin.checkName({ collectionId, name })` |
| `address.admin.setName(collectionId, name)` | `address.admin.setName({ collectionId, name })` |
| `address.admin.setFront(collectionId, front)` | `address.admin.setFront({ collectionId, … })` |
| `address.admin.setPage(collectionId, appId, change)` | `address.admin.setPage(appId, { collectionId, … })` |
| `payments.createIntent(collectionId, input)` | `payments.createIntent({ collectionId, … })` |
| `payments.admin.setMethods(collectionId, choices)` | `payments.admin.setMethods({ collectionId, methods })` |
| `payments.admin.registerDomain(collectionId, domain)` | `payments.admin.registerDomain({ collectionId, domain })` |
| `serviceAccounts.admin.removeFrom(collectionId, id, otherCollectionId)` | `serviceAccounts.admin.removeFrom(id, { collectionId, otherCollectionId })` |
| `serviceAccounts.admin.addTo(collectionId, id, input)` | `serviceAccounts.admin.addTo(id, { collectionId, otherCollectionId, access })` |
| `facets.admin.namespaces(collectionId)` | `facets.admin.namespaces({ collectionId })` |
| `facets.namespaces(collectionId)` | `facets.namespaces({ collectionId })` |
| `appConfiguration.getAppConfig(collectionId, options)` | `appConfiguration.getAppConfig({ collectionId, … })` |
| `auth.admin.requestAdminJWT(collectionId)` | `auth.admin.requestAdminJWT({ collectionId })` |
| `authKit.admin.schema(collectionId)` | `authKit.admin.schema({ collectionId })` |
| `authKit.admin.setup(collectionId, body)` | `authKit.admin.setup({ collectionId, … })` |
| `claimSets.admin.getTagSummary(collectionId)` | `claimSets.admin.getTagSummary({ collectionId })` |
| `claimSets.admin.getTagSummaryForProduct(collectionId, data)` | `claimSets.admin.getTagSummaryForProduct({ collectionId, … })` |
| `claimSets.admin.assignClaims(collectionId, data)` | `claimSets.admin.assignClaims({ collectionId, … })` |
| `claimSets.admin.updateClaimData(collectionId, data)` | `claimSets.admin.updateClaimData({ collectionId, … })` |
| `tagCodes.admin.attach(collectionId, params)` | `tagCodes.admin.attach({ collectionId, … })` |
| `tagCodes.admin.detach(collectionId, tag)` | `tagCodes.admin.detach({ collectionId, … })` |
| `places.admin.move(collectionId, params)` | `places.admin.move({ collectionId, … })` |
| `comms.getPushVapidPublicKey(collectionId)` | `comms.getPushVapidPublicKey({ collectionId })` |
| `comms.registerPush(collectionId, body)` | `comms.registerPush({ collectionId, … })` |
| `comms.admin.getSettings(collectionId, opts)` | `comms.admin.getSettings({ collectionId, … })` |
| `comms.admin.updateSettings(collectionId, body)` | `comms.admin.updateSettings({ collectionId, … })` |
| `comms.getPublicTopics(collectionId)` | `comms.getPublicTopics({ collectionId })` |
| `comms.unsubscribe(collectionId, query)` | `comms.unsubscribe({ collectionId, … })` |
| `comms.signup(collectionId, body)` | `comms.signup({ collectionId, … })` |
| `comms.subscribe(collectionId, body)` | `comms.subscribe({ collectionId, … })` |
| `comms.checkSubscription(collectionId, query)` | `comms.checkSubscription({ collectionId, … })` |
| `comms.registerEmail(collectionId, body)` | `comms.registerEmail({ collectionId, … })` |
| `comms.registerSms(collectionId, body)` | `comms.registerSms({ collectionId, … })` |
| `comms.admin.sendTransactional(collectionId, body)` | `comms.admin.sendTransactional({ collectionId, … })` |
| `contacts.getMine(collectionId)` | `contacts.getMine({ collectionId })` |
| `contacts.updateMine(collectionId, data)` | `contacts.updateMine({ collectionId, … })` |
| `contacts.getSchema(collectionId)` | `contacts.getSchema({ collectionId })` |
| `broadcasts.admin.append(collectionId, body)` | `broadcasts.admin.append({ collectionId, … })` |
| `broadcasts.admin.appendBulk(collectionId, body)` | `broadcasts.admin.appendBulk({ collectionId, … })` |
| `jobs.admin.enqueue(collectionId, params)` | `jobs.admin.enqueue({ collectionId, … })` |
| `userGroups.mine(collectionId)` | `userGroups.mine({ collectionId })` |
| `userGroups.admin.history(collectionId, params)` | `userGroups.admin.history({ collectionId, … })` |
| `walletPasses.admin.status(collectionId)` | `walletPasses.admin.status({ collectionId })` |
| `files.admin.fetch(collectionId, body)` | `files.admin.fetch({ collectionId, … })` |
| `operations.admin.admin(collectionId, opts)` | `operations.admin.admin({ collectionId, … })` |
| `operations.admin.describe(collectionId)` | `operations.admin.describe({ collectionId })` |
| `templates.admin.renderSource(collectionId, body)` | `templates.admin.renderSource({ collectionId, … })` |
| `interactions.admin.countsByOutcome(collectionId, query)` | `interactions.admin.countsByOutcome({ collectionId, … })` |
| `interactions.admin.aggregate(collectionId, body)` | `interactions.admin.aggregate({ collectionId, … })` |
| `interactions.admin.aggregateByOutcome(collectionId, body)` | `interactions.admin.aggregateByOutcome({ collectionId, … })` |
| `interactions.admin.appendEvent(collectionId, body)` | `interactions.admin.appendEvent({ collectionId, … })` |
| `interactions.admin.updateEvent(collectionId, body)` | `interactions.admin.updateEvent({ collectionId, … })` |
| `interactions.submitPublicEvent(collectionId, body)` | `interactions.submitPublicEvent({ collectionId, … })` |
| `interactions.admin.ensureType(collectionId, input)` | `interactions.admin.ensureType({ collectionId, … })` |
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
| `adminCards.admin.setLayout(collectionId, layout)` | `adminCards.admin.setLayout({ collectionId, … })` |
| `address.admin.get(collectionId)` | `address.admin.get({ collectionId })` |
| `tags.admin.byRef(collectionId, params)` | `tags.admin.byRef({ collectionId, … })` |
| `tags.byRef(collectionId, params)` | `tags.byRef({ collectionId, … })` |
| `tags.byRefPost(collectionId, data)` | `tags.byRefPost({ collectionId, … })` |
| `orders.admin.reports(collectionId, params)` | `orders.admin.reports({ collectionId, … })` |
| `orders.admin.getBulkAnalytics(collectionId, data)` | `orders.admin.getBulkAnalytics({ collectionId, … })` |
| `orders.admin.getCollectionSummary(collectionId, params)` | `orders.admin.getCollectionSummary({ collectionId, … })` |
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
| `attestations.admin.summary(collectionId, params)` | `attestations.admin.summary({ collectionId, … })` |
| `attestations.admin.latest(collectionId, params)` | `attestations.admin.latest({ collectionId, … })` |
| `attestations.admin.verify(collectionId, params)` | `attestations.admin.verify({ collectionId, … })` |
| `attestations.admin.treeSummary(collectionId, params)` | `attestations.admin.treeSummary({ collectionId, … })` |
| `attestations.admin.treeLatest(collectionId, params)` | `attestations.admin.treeLatest({ collectionId, … })` |
| `attestations.summary(collectionId, params)` | `attestations.summary({ collectionId, … })` |
| `attestations.latest(collectionId, params)` | `attestations.latest({ collectionId, … })` |
| `attestations.treeSummary(collectionId, params)` | `attestations.treeSummary({ collectionId, … })` |
| `attestations.treeLatest(collectionId, params)` | `attestations.treeLatest({ collectionId, … })` |
| `translations.admin.summary(collectionId)` | `translations.admin.summary({ collectionId })` |
| `translations.admin.rules(collectionId)` | `translations.admin.rules({ collectionId })` |
| `translations.admin.setRules(collectionId, body)` | `translations.admin.setRules({ collectionId, … })` |
| `integrations.admin.getHealth(collectionId)` | `integrations.admin.getHealth({ collectionId })` |
| `dpp.admin.groups(collectionId)` | `dpp.admin.groups({ collectionId })` |
| `dpp.registry.admin.enrolPractice(collectionId)` | `dpp.registry.admin.enrolPractice({ collectionId })` |
| `research.admin.fetch(collectionId, body)` | `research.admin.fetch({ collectionId, … })` |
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
| `signInHistory.admin.listForContact(collectionId, contactId, params)` | `signInHistory.admin.listForContact({ collectionId, contactId, … })` |
| `signInHistory.admin.listStaff(collectionId, params)` | `signInHistory.admin.listStaff({ collectionId, … })` |
| `signInHistory.admin.listForUser(userId, params)` | `signInHistory.admin.listForUser({ userId, … })` |
| `integrations.admin.listLibrary(collectionId)` | `integrations.admin.listLibrary({ collectionId })` |
| `integrations.admin.addLibraryConnector(collectionId, slug)` | `integrations.admin.addLibraryConnector({ collectionId, slug })` |
| `integrations.admin.removeLibraryConnector(collectionId, appId)` | `integrations.admin.removeLibraryConnector(appId, { collectionId })` |
| `integrations.admin.getConnector(collectionId, appId)` | `integrations.admin.getConnector(appId, { collectionId })` |
| `integrations.admin.getConnectorActionOptions(collectionId, appId, action, prop, values)` | `integrations.admin.getConnectorActionOptions(appId, { collectionId, action, prop, values })` |
| `integrations.admin.setConnectorAgentActions(collectionId, appId, actions)` | `integrations.admin.setConnectorAgentActions(appId, { collectionId, actions })` |
| `ai.guide.teamChat(collectionId, sessionId, options)` | `ai.guide.teamChat(sessionId, { collectionId, onMessages })` |
| `shop.feedUrl(collectionId)` | `shop.feedUrl({ collectionId })` |
| `shop.admin.importSale(collectionId, input)` | `shop.admin.importSale({ collectionId, items, … })` |
| `dpp.read(collectionId, passportId, opts)` | `dpp.read(passportId, { collectionId, … })` |
| `dpp.admin.register(collectionId, env, passportIds, opts)` | `dpp.admin.register({ collectionId, env, passportIds, … })` |
| `dpp.registry.admin.list(collectionId)` | `dpp.registry.admin.list({ collectionId })` |
| `dpp.registry.admin.get(collectionId, env)` | `dpp.registry.admin.get(env, { collectionId })` |
| `dpp.registry.admin.makeKey(collectionId, env, opts)` | `dpp.registry.admin.makeKey(env, { collectionId, … })` |
| `dpp.registry.admin.set(collectionId, env, input)` | `dpp.registry.admin.set(env, { collectionId, … })` |
| `dpp.registry.admin.check(collectionId, env)` | `dpp.registry.admin.check(env, { collectionId })` |
| `dpp.passports.admin.list(collectionId, q)` | `dpp.passports.admin.list({ collectionId, … })` |
| `dpp.passports.admin.get(collectionId, passportId)` | `dpp.passports.admin.get(passportId, { collectionId })` |
| `dpp.passports.admin.create(collectionId, input)` | `dpp.passports.admin.create({ collectionId, … })` |
| `dpp.passports.admin.upsertMany(collectionId, items, opts)` | `dpp.passports.admin.upsertMany({ collectionId, items, … })` |
| `dpp.passports.admin.versions(collectionId, passportId, options)` | `dpp.passports.admin.versions({ collectionId, passportId, … })` |
| `dpp.passports.admin.withdraw(collectionId, passportId)` | `dpp.passports.admin.withdraw(passportId, { collectionId })` |
| `dpp.passports.admin.restore(collectionId, passportId)` | `dpp.passports.admin.restore(passportId, { collectionId })` |
| `dpp.tasks.admin.list(collectionId, env, options)` | `dpp.tasks.admin.list({ collectionId, env, … })` |
| `dpp.tasks.admin.refresh(collectionId, env, taskId)` | `dpp.tasks.admin.refresh(taskId, { collectionId, env })` |
| `dpp.passports.admin.update(collectionId, passportId, input, opts)` | `dpp.passports.admin.update(passportId, { collectionId, replace?, … })` |
| `dpp.passports.admin.upsert(collectionId, input, opts)` | `dpp.passports.admin.upsert({ collectionId, merge?, … })` |
| `claimSets.ranges.admin.list(scope, claimSetId, options)` | `claimSets.ranges.admin.list({ collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.admin.create(scope, claimSetId, params)` | `claimSets.ranges.admin.create({ collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.admin.get(scope, claimSetId, rangeId)` | `claimSets.ranges.admin.get(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.admin.resume(scope, claimSetId, rangeId)` | `claimSets.ranges.admin.resume(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.admin.close(scope, claimSetId, rangeId)` | `claimSets.ranges.admin.close(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.admin.next(scope, claimSetId, rangeId)` | `claimSets.ranges.admin.next(rangeId, { collectionId | partnerId, claimSetId })` |
| `claimSets.ranges.admin.update(scope, claimSetId, rangeId, params)` | `claimSets.ranges.admin.update(rangeId, { collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.admin.importUids(scope, claimSetId, rangeId, params)` | `claimSets.ranges.admin.importUids(rangeId, { collectionId | partnerId, claimSetId, … })` |
| `claimSets.ranges.admin.tags(scope, claimSetId, rangeId, options)` | `claimSets.ranges.admin.tags({ collectionId | partnerId, claimSetId, rangeId, … })` |
| `claimSets.ranges.admin.removeMember(scope, claimSetId, groupId, code)` | `claimSets.ranges.admin.removeMember(code, { collectionId | partnerId, claimSetId, groupId })` |
| `claimSets.ranges.admin.recordTag(scope, claimSetId, rangeId, code, params)` | `claimSets.ranges.admin.recordTag(code, { collectionId | partnerId, claimSetId, rangeId, uid, … })` |
| `claimSets.ranges.admin.exportFile(scope, claimSetId, rangeId, part)` | `claimSets.ranges.admin.exportFile(rangeId, { collectionId | partnerId, claimSetId, from?, to? })` |
| `claimSets.ranges.admin.instructions(scope, claimSetId, rangeId, format)` | `claimSets.ranges.admin.instructions(rangeId, { collectionId | partnerId, claimSetId, format? })` |
| `claimSets.ranges.admin.assign(scope, claimSetId, rangeId, params)` | `claimSets.ranges.admin.assign(rangeId, { collectionId | partnerId, claimSetId, toCollectionId?, … })` |
| `claimSets.ranges.admin.addMember(scope, claimSetId, groupId, params)` | `claimSets.ranges.admin.addMember({ collectionId | partnerId, claimSetId, groupId, toCollectionId?, … })` |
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
| `ai.chat.responses.admin.create(collectionId, request)` | `ai.chat.responses.admin.create({ collectionId, … })` |
| `ai.chat.completions.admin.create(collectionId, request)` | `ai.chat.completions.admin.create({ collectionId, … })` |
| `ai.agent.admin.run(collectionId, body)` | `ai.agent.admin.run({ collectionId, … })` |
| `ai.agent.admin.listTools(collectionId, query)` | `ai.agent.admin.listTools({ collectionId, … })` |
| `ai.skills.admin.list(collectionId)` | `ai.skills.admin.list({ collectionId })` |
| `ai.skills.admin.run(collectionId, name, input)` | `ai.skills.admin.run(name, { collectionId, input })` |
| `ai.admin.catalog(collectionId)` | `ai.admin.catalog({ collectionId })` |
| `ai.models.admin.list(collectionId, params)` | `ai.models.admin.list({ collectionId, … })` |
| `ai.models.admin.get(collectionId, modelId)` | `ai.models.admin.get(modelId, { collectionId })` |
| `ai.sessions.admin.stats(collectionId)` | `ai.sessions.admin.stats({ collectionId })` |
| `ai.sessions.admin.create(collectionId, body)` | `ai.sessions.admin.create({ collectionId, … })` |
| `ai.sessions.admin.list(collectionId, params)` | `ai.sessions.admin.list({ collectionId, … })` |
| `ai.sessions.admin.get(collectionId, id)` | `ai.sessions.admin.get(id, { collectionId })` |
| `ai.sessions.admin.append(collectionId, id, items, opts)` | `ai.sessions.admin.append(id, { collectionId, items, … })` |
| `ai.sessions.admin.remove(collectionId, id)` | `ai.sessions.admin.remove(id, { collectionId })` |
| `ai.rateLimit.admin.reset(collectionId, userId)` | `ai.rateLimit.admin.reset({ collectionId, userId })` |
| `ai.agent.run(collectionId, body)` | `ai.agent.run({ collectionId, … })` |
| `ai.getSession(collectionId, sessionId)` | `ai.getSession(sessionId, { collectionId })` |
| `ai.clearSession(collectionId, sessionId)` | `ai.clearSession(sessionId, { collectionId })` |
| `ai.sessions.create(collectionId, body)` | `ai.sessions.create({ collectionId, … })` |
| `ai.sessions.list(collectionId, params)` | `ai.sessions.list({ collectionId, … })` |
| `ai.sessions.get(collectionId, id)` | `ai.sessions.get(id, { collectionId })` |
| `ai.sessions.append(collectionId, id, items, opts)` | `ai.sessions.append(id, { collectionId, items, … })` |
| `ai.sessions.remove(collectionId, id)` | `ai.sessions.remove(id, { collectionId })` |
| `ai.rateLimit.get(collectionId, userId)` | `ai.rateLimit.get({ collectionId, userId })` |
| `ai.admin.generateImage(collectionId, params)` | `ai.admin.generateImage({ collectionId, … })` |
| `ai.admin.searchPhotos(collectionId, params)` | `ai.admin.searchPhotos({ collectionId, … })` |
| `ai.admin.uploadFile(collectionId, params)` | `ai.admin.uploadFile({ collectionId, … })` |
| `ai.admin.createCache(collectionId, params)` | `ai.admin.createCache({ collectionId, … })` |
| `ai.runWithClientTools(collectionId, opts)` | `ai.runWithClientTools({ collectionId, … })` |
| `ai.guide.get(collectionId, surface)` | `ai.guide.get({ collectionId, surface })` |
| `ai.guide.start(collectionId, options)` | `ai.guide.start({ collectionId, … })` |
| `ai.tools.admin.run(collectionId, name, args)` | `ai.tools.admin.run(name, { collectionId, args })` |
| `companies.admin.query(collectionId, body)` | `companies.admin.query({ collectionId, … })` |
| `companies.admin.queryFields(collectionId)` | `companies.admin.queryFields({ collectionId })` |
| `companies.admin.list(collectionId, params)` | `companies.admin.list({ collectionId, … })` |
| `companies.admin.get(collectionId, companyId, params)` | `companies.admin.get(companyId, { collectionId, … })` |
| `companies.admin.create(collectionId, data)` | `companies.admin.create({ collectionId, … })` |
| `companies.admin.update(collectionId, companyId, data)` | `companies.admin.update(companyId, { collectionId, … })` |
| `companies.admin.remove(collectionId, companyId)` | `companies.admin.remove(companyId, { collectionId })` |
| `companies.admin.merge(collectionId, keepCompanyId, fromCompanyId)` | `companies.admin.merge(keepCompanyId, { collectionId, fromCompanyId })` |
| `companies.contacts.admin.list(collectionId, companyId, params)` | `companies.contacts.admin.list({ collectionId, companyId, … })` |
| `companies.contacts.admin.add(collectionId, companyId, data)` | `companies.contacts.admin.add(contactId, { collectionId, companyId, … })` |
| `companies.contacts.admin.update(collectionId, companyId, contactId, data)` | `companies.contacts.admin.update(contactId, { collectionId, companyId, … })` |
| `companies.contacts.admin.remove(collectionId, companyId, contactId)` | `companies.contacts.admin.remove(contactId, { collectionId, companyId })` |
| `companies.suggestions.admin.list(collectionId, params)` | `companies.suggestions.admin.list({ collectionId, … })` |
| `companies.suggestions.admin.accept(collectionId, items)` | `companies.suggestions.admin.accept({ collectionId, items })` |
| `contacts.admin.listCompanies(collectionId, contactId, params)` | `contacts.admin.listCompanies({ collectionId, contactId, … })` |
| `memberships.admin.query(collectionId, body)` | `memberships.admin.query({ collectionId, … })` |
| `memberships.admin.queryFields(collectionId)` | `memberships.admin.queryFields({ collectionId })` |
| `memberships.admin.update(collectionId, subscriptionId, body)` | `memberships.admin.update(subscriptionId, { collectionId, … })` |
<!-- upgrade-table:arguments:end -->

## Calls whose one object changed

These calls took one object in SDK 2 and still do, but what goes in it changed: a key has a new name, the
thing's own id now comes first, or a nested `scope` is written flat.

- **What moves:** `smartlinks-upgrade --write` rewrites each call whose object is written out at the call.
- **What a person checks:** a call whose object is built somewhere else. The script lists each one.
- **What can't slip through:** SDK 3 refuses the old shape when the call runs, before anything is sent, so a
  filter is never silently dropped and an upload never lands in the wrong place.

<!-- upgrade-table:objects:start -->
| Function | Change | SDK 3 | Since |
|---|---|---|---|
| `products.search` | `query` is `filter` | `products.search({ collectionId, q?, filter?, … })` | 3.0.0-alpha.18 |
| `products.admin.search` | `query` is `filter` | `products.admin.search({ collectionId, q?, filter?, … })` | 3.0.0-alpha.18 |
| `orders.admin.search` | `query` is `filter` | `orders.admin.search({ collectionId, filter?, … })` | 3.0.0-alpha.18 |
| `facets.counts` | `query` is `filter` | `facets.counts({ collectionId, facetKeys?, q?, filter?, … })` | 3.0.0-alpha.18 |
| `facets.admin.counts` | `query` is `filter` | `facets.admin.counts({ collectionId, facetKeys?, q?, filter?, … })` | 3.0.0-alpha.18 |
| `assets.upload` | `scope` is written flat (no `type`) | `assets.upload({ collectionId, productId?, proofId?, file, … })` | 3.0.0-alpha.18 |
| `assets.admin.upload` | `scope` is written flat (no `type`) | `assets.admin.upload({ collectionId, productId?, proofId?, file, … })` | 3.0.0-alpha.18 |
| `assets.uploadFromUrl` | `scope` is written flat (no `type`) | `assets.uploadFromUrl({ collectionId, productId?, proofId?, url, … })` | 3.0.0-alpha.18 |
| `assets.admin.uploadFromUrl` | `scope` is written flat (no `type`) | `assets.admin.uploadFromUrl({ collectionId, productId?, proofId?, url, … })` | 3.0.0-alpha.18 |
| `assets.createResumableUpload` | `scope` is written flat (no `type`) | `assets.createResumableUpload({ collectionId, productId?, proofId?, file, … })` | 3.0.0-alpha.18 |
| `assets.admin.createResumableUpload` | `scope` is written flat (no `type`) | `assets.admin.createResumableUpload({ collectionId, productId?, proofId?, file, … })` | 3.0.0-alpha.18 |
| `assets.list` | `scope` is written flat (no `type`) | `assets.list({ collectionId, productId?, proofId?, … })` | 3.0.0-alpha.18 |
| `assets.admin.removeScoped` | `assetId` comes first; `scope` is written flat (no `type`) | `assets.admin.removeScoped(assetId, { collectionId, productId?, proofId? })` | 3.0.0-alpha.18 |
| `assets.admin.update` | `assetId` comes first | `assets.admin.update(assetId, { collectionId, … })` | 3.0.0-alpha.18 |
| `assets.admin.remove` | `assetId` comes first | `assets.admin.remove(assetId, { collectionId, graceDays? })` | 3.0.0-alpha.18 |
| `assets.admin.replaceFile` | `assetId` comes first | `assets.admin.replaceFile(assetId, { collectionId, file, onProgress? })` | 3.0.0-alpha.18 |
<!-- upgrade-table:objects:end -->

## Options that went

These options were accepted by SDK 2 and did nothing, or only worked for an admin. SDK 3's types no
longer have them.

<!-- upgrade-table:options:start -->
| Function | Option | Why, and what to do |
|---|---|---|
| `assets.list` | `mimeTypePrefix` | No asset list ever read it, so it never filtered anything. Filter the items you get back (`a.mimeType?.startsWith('image/')`), or as an admin use `assets.admin.list` with `assetType`. |
| `authKit.admin.list` | `admin (the argument)` | There is no public list of AuthKit configs, so the call without `true` always failed. Call `authKit.admin.list(collectionId)`. |
| `bookings.mine` | `contactId` | `mine` is always the caller's own bookings. To list a contact's bookings as an admin use `bookings.admin.list`. |
| `collections.admin.list` | `admin (the argument)` | There is no public list of collections, so `collections.admin.list(false)` always failed. Call `collections.admin.list()`: it lists the collections the signed-in user can work on. |
| `app.cases.admin.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.cases.admin.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.admin.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.admin.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.threads.removeReply` | `admin (the argument)` | There is no admin route for this, so the call with `true` always failed. It always uses the public route now: drop the `true`. |
| `app.records.admin.remove` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `app.records.admin.aggregate` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `bookings.admin.list` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `bookings.admin.update` | `admin (the argument)` | There is no public route for this, so the call without `true` always failed. It always uses the admin route now: drop the `true`. |
| `comms.admin.listRecipientIds` | `journeyStepId` | The server never read it. For one journey step's recipients use `journeysAnalytics.admin.recipients`. |
| `containers.list` | `status` | The public list is always the active containers. |
| `containers.list` | `ref` | The public list never filtered by ref. |
| `facets.admin.list` | `includeValues` | The list never read it, and never needed it: every facet in the list already comes with its `values`. Remove the option. |
| `facets.list` | `includeValues` | The list never read it, and never needed it: every facet in the list already comes with its `values`. Remove the option. |
| `interactions.myInteractions` | `scope` | The server never read it. |
| `lots.list` | `includeDeleted` | Admin only: use `lots.admin.list`. |
| `attestations.admin.summary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.admin.summary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.summary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.summary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.admin.treeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.admin.treeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.treeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.treeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.containerSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.containerSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `attestations.containerTreeSummary` | `recordedAfter` | Now `recordedAt: { gte: … }`, the same range the attestation lists take. |
| `attestations.containerTreeSummary` | `recordedBefore` | Now `recordedAt: { lte: … }`, the same range the attestation lists take. |
| `assets.requestUploadToken` | `contactId` | The server no longer takes a contact named in the request: for an app that needs a contact, the token goes to the signed-in person's own contact. Remove the option, and make sure the person is signed in before asking for a token. |
| `memberships.admin.cancel` | `atPeriodEnd` | `cancel` always ends at the end of the paid period. `atPeriodEnd: true` was the default: drop it. For `atPeriodEnd: false` call `memberships.admin.end(subscriptionId, { collectionId })`, which ends it now. A call that still passes `atPeriodEnd` is refused. |
| `shop.products` | `sort` | Sort with the standard `orderBy`: `'price-low'` is `[{ amount: 'asc' }]`, `'price-high'` `[{ amount: 'desc' }]`, `'newest'` `[{ createdAt: 'desc' }]`, `'name'` `[{ name: 'asc' }]`; `'featured'` (the seller's order) is leaving `orderBy` out. |
| `app.records.list` | `status` | The public list always returns active records, and refuses `status` (400 UNKNOWN_PARAMETER). SDK 2 sent it and the API never read it, so the answer is the same without it. To list records by status, as the business, use `app.records.admin.list`. |
| `products.search` | `includeDeleted` | Admin only: the public search never read it, and refuses it now (400 UNKNOWN_PARAMETER). As the business, use `products.admin.search`. |
| `facets.counts` | `includeDeleted` | Admin only: the public counts never read it, and refuses it now (400 UNKNOWN_PARAMETER). As the business, use `facets.admin.counts`. |
| `app.records.list` | `includeScheduled` | Admin only: the public list never read it, and refuses it now (400 UNKNOWN_PARAMETER). As the business, use `app.records.admin.list`. |
| `app.records.list` | `includeExpired` | Admin only: the public list never read it, and refuses it now (400 UNKNOWN_PARAMETER). As the business, use `app.records.admin.list`. |
| `contacts.upsert` | `userId` | A user id comes only from a sign-in, never from what a page sends (public identity). The API never read it here. |
| `contacts.upsert` | `tags` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `contacts.upsert` | `source` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `contacts.upsert` | `notes` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `contacts.upsert` | `avatarUrl` | The contact step takes only what a visitor typed. The API never read it here: a signed-in member can set it with `contacts.updateMine` where the contacts settings allow. |
| `contacts.upsert` | `externalIds` | The contact step takes only what a visitor typed. The API never read it here: set it as the business with `contacts.admin.update`. |
| `tags.resolve` | `embed` | Now `expand`, a list of names like every other `expand`: `embed: 'product,proof'` is `expand: ['product', 'proof']`. A call that still sends `embed` is refused (400 UNKNOWN_PARAMETER). |
| `tags.byRef` | `embed` | Now `expand`, a list of names like every other `expand`: `embed: 'product,proof'` is `expand: ['product', 'proof']`. A call that still sends `embed` is refused (400 UNKNOWN_PARAMETER). |
| `tags.byRefPost` | `embed` | Now `expand`, a list of names like every other `expand`: `embed: 'product,proof'` is `expand: ['product', 'proof']`. A call that still sends `embed` is refused (400 UNKNOWN_PARAMETER). |
| `tags.getByCollection` | `embed` | Now `expand`, a list of names like every other `expand`: `embed: 'product,proof'` is `expand: ['product', 'proof']`. |
| `memberships.admin.list` | `endsAfter` | Now `endsAt: { gte: … }`, a date range like every other. A call that still sends `endsAfter` is refused (400 UNKNOWN_PARAMETER). |
| `memberships.admin.list` | `endsBefore` | Now `endsAt: { lte: … }`, a date range like every other. A call that still sends `endsBefore` is refused (400 UNKNOWN_PARAMETER). |
| `shortLinks.admin.list` | `sort` | Now `orderBy`, like every other list: `sort: 'opens'` is `orderBy: [{ opens: 'desc' }]`. `sort: 'newest'` is the order you get anyway: drop it. A call that still sends `sort` is refused (400 UNKNOWN_PARAMETER). |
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
  await products.get(productId, { collectionId })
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
- **One code for each plain failure.** The same failure had many names. Look for the old ones in your app:

  | Was | Now |
  |---|---|
  | `UNAUTHORIZED`, `NOT_AUTHENTICATED`, `AUTH_REQUIRED` | `NOT_SIGNED_IN` (401) |
  | `NOT_AUTHORIZED`, when nobody was signed in | `NOT_SIGNED_IN` (401) |
  | `NOT_AUTHORIZED`, for someone signed in but not allowed; `UNAUTHORIZED_ACCESS` | `FORBIDDEN` (403) |
  | `BAD_REQUEST` | `INVALID_REQUEST` (400) |
  | `BAD_CURSOR` | `INVALID_CURSOR` (400) |

  A code that says more (`SIGN_IN_REQUIRED`, `INVALID_TOKEN`, `MFA_REQUIRED`, `SLOT_FULL`) is unchanged. Errors
  from `ctx.sl` inside an app's server function keep their old names.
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
  (`includeDeleted`, `contactId`, `assignedTo`; `status`, `includeScheduled` and `includeExpired` on
  public app records, which always answer the active ones);
- an option that never existed on that list.

Pass each list only the options its type has. The types now say which are admin-only.

## API version

`initializeApi({ apiVersion })` can ask for a **newer** version than the SDK was built for. An older one
is ignored: SDK 3's functions return `2027-01` shapes. To stay on `2026-11`, stay on SDK 2.

## Apps that run inside the Portal or Hub

A component doesn't bundle the SDK: it uses the host's copy. So that SDK 2 apps and SDK 3 apps can run
side by side, the shared-dependency contract goes to **v8** with SDK 3, and to **v9** with the customer toolset on it
([host-dependency-contract.md](host-dependency-contract.md)):

- Build with `SHARED_DEPENDENCY_SPECIFIERS` from SDK 3 as your externals, as before. Your manifest then
  says `sharedDependencies: "v9"` and the host gives you SDK 3 (`v8` or later means SDK 3).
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
- A call hidden from the type-check without the word `any` on the SDK: arguments cast away
  (`getConfig({ …, admin: true } as never)`), an answer cast through `unknown`
  (`(await x.list(…)) as unknown as Row[]`) or read through a cast (`(res as any).data`), and options
  built in a `Record<string, any>`. The report lists these (pass 3 for a list, pass 7 for any other call)
  and neither pass is finished while one is left: take the cast away and the type-check does the work.
- The app's own stand-ins: a mock API, fixtures or a test double that answers with SDK 2 shapes or on
  SDK 2 routes. The app's code is moved; what it is tried against is not.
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
- **The standard query** (`proofs.admin.query`, `contacts.admin.query`, `products.admin.query`,
  `app.records.query`; in SDK 2 `proof.query`, `contact.query` and `products.standardQuery`) already
  returned `{ items, nextCursor, count? }`. Its names moved; its answer did not.
- **Everything that isn't a list or a delete**: get, create, update, actions.

## Every list that changed

<!-- upgrade-table:lists:start -->
170 functions. `ListResult<T>` is `{ items: T[], nextCursor, count? }`.

| Function | SDK 2 returned | SDK 3 returns | Options |
|---|---|---|---|
| `adminCards.admin.list` | `{ cards, hidden, layout }` | `ListResult<AdminCard> & { hidden, layout }` | always whole |
| `ai.agent.admin.listTools` | `AgentToolsResponse { tools }` | `ListResult<AgentToolDefinition>` | always whole |
| `ai.skills.admin.list` | `SkillsListResponse { skills }` | `ListResult<SkillDescriptor>` | always whole |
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
| `attestations.admin.list` | `{ attestations }` | `ListResult<Attestation>` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `attestations.containerList` | `{ attestations, audience }` | `ListResult<Attestation> & { audience }` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `attestations.list` | `{ attestations, audience }` | `ListResult<Attestation> & { audience }` | no `offset`, `recordedAfter`, `recordedBefore`; now `cursor`, `recordedAt` |
| `authKit.admin.list` | `AuthKitConfig[]` | `ListResult<AuthKitConfig>` | now `limit`, `cursor`; **one page now** |
| `authKit.listTrustedDevices` | `{ devices: TrustedDevice[] }` | `ListResult<TrustedDevice>` | now `limit`, `cursor`; **one page now** |
| `batches.admin.list` | `BatchResponse[]` | `ListResult<BatchResponse>` | now `limit`, `cursor`; **one page now** |
| `batches.admin.listTags` | `BatchTag[]` | `ListResult<BatchTag>` | now `limit`, `cursor`; **one page now** |
| `batches.admin.searchInCollection` | `BatchResponse[]` | `ListResult<BatchResponse>` | no `search`; now `q`, `cursor`, `limit` |
| `bookings.blocks.admin.list` | `PaginatedResponse<BookingAllocation>` | `ListResult<BookingAllocation> (with count)` | no `offset`; now `cursor` |
| `bookings.admin.list` | `PaginatedResponse<Booking> = { data, pagination: { total, limit, offset, hasMore } }` | `ListResult<Booking> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.mine` | `PaginatedResponse<Booking>` | `ListResult<Booking> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.slots.list` | `PaginatedResponse<BookingSlot>` | `ListResult<BookingSlot> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `bookings.slots.admin.list` | `PaginatedResponse<BookingSlot>` | `ListResult<BookingSlot> (with count)` | no `offset`, `sort`; now `cursor`, `orderBy` |
| `broadcasts.admin.list` | `BroadcastList = { items, limit, offset }` | `ListResult<BroadcastRecord>` | no `offset`; now `cursor` |
| `broadcasts.admin.recipients` | `{ items, total, limit, offset, note? }` | `ListResult<Recipient> & { note?: string } (with count)` | no `offset`; now `cursor` |
| `claimSets.admin.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `claimSets.admin.listAssignedTags` | `any (the claim set with its tags in tags)` | `ListResult<any> & Record<string, any>` | now `limit`, `cursor`; **one page now** |
| `claimSets.admin.listTags` | `{ ...claimSet, tags } (your own set) | { ...claimSet, codes } | { ...claimSet, codeMap } (a collection's set)` | `ListResult<any> & { ...claimSet }` | now `limit`, `cursor`; **one page now** |
| `claimSets.ranges.admin.list` | `ClaimSetRange[]` | `ListResult<ClaimSetRange>` | now `limit`, `cursor`; **one page now** |
| `claimSets.ranges.admin.tags` | `ClaimSetRangeTagsPage { tags, next }` | `ListResult<ClaimSetRangeTag>` | no `from`; now `cursor` |
| `collections.admin.list` | `CollectionResponse[]` | `ListResult<CollectionResponse>` | now `limit`, `cursor`; **one page now** |
| `collections.admin.listUsers` | `CollectionUser[]` | `ListResult<CollectionUser>` | now `limit`, `cursor`; **one page now** |
| `comms.listMethods` | `{ ok: true, methods: CommMethod[] }` | `ListResult<CommMethod>` | always whole |
| `comms.admin.listByUser` | `CommunicationEvent[]` | `ListResult<CommunicationEvent>` | now `cursor`, `limit` |
| `comms.admin.listRecipientIds` | `RecipientId[]` | `ListResult<RecipientId>` | now `cursor`, `limit` |
| `conditions.list` | `SavedCondition[]` | `ListResult<SavedCondition>` | now `limit`, `cursor`; **one page now** |
| `conditions.admin.list` | `SavedCondition[]` | `ListResult<SavedCondition>` | now `limit`, `cursor`; **one page now** |
| `config.listFields` | `FieldDefinition[]` | `ListResult<FieldDefinition>` | always whole |
| `config.listProofTypes` | `ProofTypeDefinition[]` | `ListResult<ProofTypeDefinition>` | always whole |
| `contacts.admin.listDuplicates` | `{ pairs, scanned, more }` | `ListResult<ContactDuplicatePair> & { scanned: number }` | no `offset`; now `cursor` |
| `contacts.admin.list` | `ContactListResponse = { items, limit, offset }` | `ListResult<Contact>` | no `offset`; now `cursor` |
| `contacts.admin.search` | `ContactSearchResponse = { items, limit, offset }` | `ListResult<Contact>` | no `offset`, `createdFrom`, `createdTo`; now `cursor`, `createdAt` |
| `containers.admin.listForItem` | `{ items: ContainerItem[], containers: Container[] }` | `ListResult<ContainerItem> & { containers: Container[] }` | now `limit`, `cursor`; **one page now** |
| `containers.admin.list` | `ListContainersResponse = { containers, limit, offset }` | `ListResult<Container>` | no `offset`; now `cursor` |
| `containers.admin.listItems` | `ContainerItemsResponse = { items, limit, offset }` | `ListResult<ContainerItem>` | no `offset`; now `cursor` |
| `containers.list` | `PublicListContainersResponse = { containers }` | `ListResult<Container>` | no `offset`; now `cursor` |
| `containers.listItems` | `ContainerItemsResponse = { items, limit, offset }` | `ListResult<ContainerItem>` | no `offset`; now `cursor`; **one page now** |
| `crates.admin.list` | `ListCratesResponse = { items, hasMore, lastId }` | `ListResult<Crate>` | no `startAfter`; now `cursor` |
| `dpp.admin.groups` | `DppGroup[] (the function unwrapped { groups })` | `ListResult<DppGroup>` | always whole |
| `dpp.passports.admin.list` | `DppPassport[] (unwrapped { passports })` | `ListResult<DppPassport>` | no `offset`; now `cursor` |
| `dpp.passports.admin.versions` | `DppPassportVersion[] (unwrapped { versions })` | `ListResult<DppPassportVersion>` | now `limit`, `cursor`; **one page now** |
| `dpp.registry.admin.list` | `DppRegistry[] (unwrapped { registries })` | `ListResult<DppRegistry>` | always whole |
| `dpp.tasks.admin.list` | `DppTask[] (unwrapped { tasks })` | `ListResult<DppTask>` | now `limit`, `cursor`; **one page now** |
| `facets.admin.list` | `FacetListResponse = { items }` | `ListResult<FacetDefinition>` | always whole |
| `facets.admin.listValues` | `FacetValueListResponse = { facet, items }` | `ListResult<FacetValue> & { facet: FacetDefinition }` | now `limit`, `cursor`; **one page now** |
| `facets.admin.namespaces` | `FacetNamespaceListResponse = { namespaces: string[] }` | `ListResult<string>` | always whole |
| `facets.list` | `FacetListResponse = { items }` | `ListResult<FacetDefinition>` | always whole |
| `facets.listValues` | `FacetValueListResponse = { facet, items }` | `ListResult<FacetValue> & { facet: FacetDefinition }` | now `limit`, `cursor`; **one page now** |
| `facets.namespaces` | `FacetNamespaceListResponse = { namespaces: string[] }` | `ListResult<string>` | always whole |
| `facets.counts` | `FacetCountsResponse = { items, buckets, meta? }` | `ListResult<{ facet, values }> & { buckets: FacetBucket[], meta? }` | no `query.search`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `q`, `createdAt`, `updatedAt`; always whole |
| `facets.admin.counts` | `FacetCountsResponse = { items, buckets, meta? }` | `ListResult<{ facet, values }> & { buckets: FacetBucket[], meta? }` | no `query.search`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `q`, `createdAt`, `updatedAt`; always whole |
| `files.admin.list` | `{ ok: true, files: FileRecord[] }` | `ListResult<FileRecord>` | now `cursor`, `limit` |
| `forms.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `forms.admin.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `functions.list` | `FunctionListResponse { functions }` | `ListResult<FunctionListEntry>` | always whole |
| `integrations.admin.getHealth` | `IntegrationHealth { flows, summary }` | `ListResult<FlowHealth> & { summary }` | always whole |
| `integrations.listConnectorActions` | `{ actions }` | `ListResult<{ name, title, description?, visibility, input?, output? }>` | always whole |
| `integrations.admin.listConnectors` | `{ connectors }` | `ListResult<InstalledConnector>` | always whole |
| `integrations.admin.listEntityRuns` | `{ runs, nextCursor? }` | `ListResult<FlowRun>` | now `cursor`, `limit` |
| `integrations.admin.listFailed` | `{ direction, items, nextCursor }` | `ListResult<FailedRecord> & { direction: FlowDirection }` |  |
| `integrations.admin.listFlows` | `{ flows }` | `ListResult<IntegrationFlow>` | now `limit`, `cursor`; **one page now** |
| `integrations.admin.listRecordTypes` | `{ recordTypes }` | `ListResult<RecordTypeInfo>` | always whole |
| `integrations.admin.listRunItems` | `{ items, nextCursor? }` | `ListResult<FlowRunItem>` |  |
| `integrations.admin.listRuns` | `{ runs, nextCursor? }` | `ListResult<FlowRun>` |  |
| `interactions.admin.list` | `{ items, limit, offset }` | `ListResult<InteractionTypeRecord>` | no `offset`; now `cursor` |
| `interactions.list` | `{ items, limit, offset }` | `ListResult<InteractionTypeRecord>` | no `offset`; now `cursor` |
| `interactions.myInteractions` | `InteractionEventRow[]` | `ListResult<InteractionEventRow>` | now `cursor`, `limit` |
| `interactions.admin.listEvents` | `InteractionEventRow[]` | `ListResult<InteractionEventRow>` | no `order`, `include`; now `cursor`, `orderBy`, `expand`, `limit` |
| `jobs.admin.list` | `{ items, limit, offset }` | `ListResult<Job>` | no `offset`; now `cursor` |
| `journeys.admin.list` | `{ items, limit, offset }` | `ListResult<JourneyRecord>` | no `offset`; now `cursor` |
| `journeysAnalytics.admin.recipients` | `string[]` | `ListResult<string>` | now `cursor`, `limit` |
| `knowledge.admin.listSets` | `KnowledgeSet[]` | `ListResult<KnowledgeSet>` | now `limit`, `cursor`; **one page now** |
| `knowledge.admin.listSources` | `KnowledgeSource[]` | `ListResult<KnowledgeSource>` | now `limit`, `cursor`; **one page now** |
| `knowledge.search` | `KnowledgeSearchResponse { query, results, mode }` | `ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>` | no `query`, `k`; now `q`, `limit`, `cursor` |
| `knowledge.admin.search` | `{ query, results, mode }` | `ListResult<KnowledgeSearchResult> & { query, mode }` | no `query`, `k`; now `q`, `limit`, `cursor` |
| `locations.admin.search` | `{ items, count }` | `ListResult<Location>` | no `sort`; now `cursor`, `orderBy`, `limit` |
| `lots.admin.list` | `Lot[] (the SDK unwrapped { lots })` | `ListResult<Lot>` | no `search`; now `limit`, `cursor`, `q`; **one page now** |
| `lots.admin.listProducts` | `{ products, total, page, limit }` | `ListResult<LotProductSummary>` | no `page`; now `cursor` |
| `lots.list` | `Lot[] (the SDK unwrapped { lots })` | `ListResult<Lot>` | no `search`; now `limit`, `cursor`, `q`; **one page now** |
| `lots.listProducts` | `{ products, total, page, limit }` | `ListResult<LotProductSummary>` | no `page`; now `cursor` |
| `loyalty.admin.list` | `LoyaltyScheme[]` | `ListResult<LoyaltyScheme>` | now `limit`, `cursor`; **one page now** |
| `loyalty.admin.listEarningRules` | `LoyaltyEarningRule[]` | `ListResult<LoyaltyEarningRule>` | now `limit`, `cursor`; **one page now** |
| `loyalty.admin.listMemberHistory` | `{ items, limit, offset }` | `ListResult<LoyaltyTransaction>` | no `offset`; now `cursor` |
| `loyalty.admin.listMembers` | `{ items, limit, offset }` | `ListResult<LoyaltyMember>` | no `offset`; now `cursor` |
| `loyalty.list` | `LoyaltyScheme[]` | `ListResult<LoyaltyScheme>` | now `limit`, `cursor`; **one page now** |
| `loyalty.listEarningRules` | `LoyaltyEarningRule[]` | `ListResult<LoyaltyEarningRule>` | now `limit`, `cursor`; **one page now** |
| `loyalty.listMine` | `LoyaltySchemeWithMembership[]` | `ListResult<LoyaltySchemeWithMembership>` | now `limit`, `cursor`; **one page now** |
| `loyalty.listMineHistory` | `{ items, limit, offset }` | `ListResult<LoyaltyTransaction>` | no `offset`; now `cursor` |
| `nfc.resolveTag` | `NfcTagInfo[]` | `ListResult<NfcTagInfo>` | always whole |
| `orders.admin.list` | `{ orders, limit, offset }` | `ListResult<Order>` | no `offset`, `includeItems`; now `cursor`, `expand` |
| `orders.admin.listItems` | `{ items, limit, offset }` | `ListResult<OrderItem>` | no `offset`; now `cursor` |
| `orders.admin.listLocationHistory` | `{ orderRef, orderId, locations, count }` | `ListResult<LocationScan> & { orderRef: string; orderId: string }` | now `cursor`, `limit` |
| `orders.admin.listTimeline` | `{ orderRef, orderId, timeline, count }` | `ListResult<TagScanEvent> & { orderRef: string; orderId: string }` | now `cursor`, `limit` |
| `orders.admin.search` | `{ orders, limit, offset }` | `ListResult<Order>` | no `offset`, `query.sortBy`, `query.sortOrder`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`, `includeItems`; now `cursor`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `partners.admin.claimSets` | `PartnerClaimSet[]` | `ListResult<PartnerClaimSet>` | now `limit`, `cursor`; **one page now** |
| `partners.admin.list` | `Partner[]` | `ListResult<Partner>` | now `limit`, `cursor`; **one page now** |
| `partners.admin.resolveTags` | `PartnerTagHit[]` | `ListResult<PartnerTagHit>` | always whole |
| `partners.admin.tagAttempts` | `ClientErrorEvent[]` | `ListResult<ClientErrorEvent>` | now `limit`, `cursor` |
| `payments.admin.intents` | `PaymentList { data, hasMore, next }` | `ListResult<PaymentRecord>` | no `since`, `after`; now `from`, `cursor` |
| `products.list` | `ProductResponse[]` | `ListResult<ProductResponse>` | now `limit`, `cursor`, `expand`; **one page now** |
| `products.admin.list` | `ProductResponse[]` | `ListResult<ProductResponse>` | now `limit`, `cursor`, `expand`; **one page now** |
| `products.listAssets` | `unknown` | `ListResult<AssetResponse>` | now `limit`, `cursor`; **one page now** |
| `products.admin.listAssets` | `unknown` | `ListResult<AssetResponse>` | now `limit`, `cursor`; **one page now** |
| `products.search` | `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }` | `ListResult<ProductResponse> & { meta?: ProductSearchMeta }` | no `page.limit`, `page.offset`, `page.cursor`, `query.search`, `sort`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `limit`, `cursor`, `q`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `products.admin.search` | `{ items, page: { limit, offset, returned, total, hasMore, nextCursor }, meta }` | `ListResult<ProductResponse> & { meta?: ProductSearchMeta }` | no `page.limit`, `page.offset`, `page.cursor`, `query.search`, `sort`, `query.createdAfter`, `query.createdBefore`, `query.updatedAfter`, `query.updatedBefore`; now `limit`, `cursor`, `q`, `orderBy`, `createdAt`, `updatedAt`, `expand` |
| `proofs.admin.listForProduct` | `ProofResponse[]` | `ListResult<ProofResponse>` | no `lastCursor`, `page`, `perPage`, `includes`; now `limit`, `cursor`, `expand` |
| `proofs.list` | `ProofResponse[]` | `ListResult<ProofResponse>` | no `include`; now `limit`, `cursor`, `expand`; **one page now** |
| `proofs.admin.listByBatch` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.admin.listByProduct` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.admin.listByUser` | `ProofResponse[]` | `ListResult<ProofResponse>` | now `limit`, `cursor`; **one page now** |
| `proofs.listGrants` | `ProofGrant[]` | `ListResult<ProofGrant>` | now `limit`, `cursor`; **one page now** |
| `secrets.admin.list` | `SecretList { secrets }` | `ListResult<SecretMeta>` | always whole |
| `secrets.admin.listOwn` | `SecretList { secrets }` | `ListResult<SecretMeta>` | always whole |
| `segments.admin.list` | `{ items, limit, offset }` | `ListResult<SegmentRecord>` | no `offset`; now `cursor` |
| `segments.admin.recipients` | `{ items, limit, offset, total, note? }` | `ListResult<Recipient> & { note?: string }` | no `offset`; now `cursor` |
| `serviceAccounts.admin.list` | `{ serviceAccounts, access }` | `ListResult<ServiceAccount> & { access: ServiceAccountAccess[] }` | now `limit`, `cursor`; **one page now** |
| `shop.admin.listOrders` | `{ items, total, limit, offset }` | `ListResult<ShopAdminOrder>` | no `offset`; now `cursor` |
| `shop.admin.listPrices` | `{ items, total, limit, offset }` | `ListResult<ShopPrice>` | no `offset`; now `cursor` |
| `shop.myOrders` | `{ items, total, limit, offset }` | `ListResult<ShopBuyerOrder>` | no `offset`; now `cursor` |
| `shop.products` | `{ currency, items }` | `ShopProductList (ListResult<ShopProduct> & { currency, categories })` | now `limit`, `cursor`; **one page now** |
| `memberships.admin.list` | `{ items, total, limit, offset }` | `ListResult<PlanSubscription>` | no `offset`; now `cursor` |
| `memberships.admin.listPlans` | `{ items, total, limit, offset }` | `ListResult<PlanWithPrices>` | no `offset`; now `cursor` |
| `memberships.mine` | `MySubscription[]` | `ListResult<MySubscription>` | now `limit`, `cursor`; **one page now** |
| `memberships.plans` | `PublicPlan[]` | `ListResult<PublicPlan>` | now `limit`, `cursor`; **one page now** |
| `tags.admin.byRef` | `{ tags }` | `ListResult<Tag>` | now `limit`, `cursor`; **one page now** |
| `tags.admin.list` | `{ tags, limit, offset }` | `ListResult<Tag>` | no `offset`; now `cursor` |
| `tags.resolve` | `{ count, tags, embedded }` | `ListResult<Tag> & { count: number; embedded: TagEmbedded }` | always whole |
| `tags.byRef` | `{ tags, embedded }` | `ListResult<Tag> & { embedded: TagEmbedded }` | now `limit`, `cursor`; **one page now** |
| `tags.byRefPost` | `{ tags, embedded }` | `ListResult<Tag> & { embedded: TagEmbedded }` | now `limit`, `cursor`; **one page now** |
| `templates.admin.list` | `Template[]` | `ListResult<Template>` | now `limit`, `cursor`; **one page now** |
| `templates.listAllowed` | `TemplatePublic[]` | `ListResult<TemplatePublic>` | now `limit`, `cursor`; **one page now** |
| `templates.listAllowedGlobal` | `TemplatePublic[]` | `ListResult<TemplatePublic>` | now `limit`, `cursor`; **one page now** |
| `translations.admin.list` | `{ items, total?, limit?, offset? }` | `ListResult<TranslationRecord>` | no `offset`; now `cursor` |
| `translations.lookup` | `TranslationLookupResponse { targetLanguage, sourceLanguage?, mode?, items }` | `ListResult<TranslationLookupItem> & { targetLanguage, sourceLanguage?, mode? }` | always whole |
| `translations.admin.places` | `{ places }` | `ListResult<{ contextKey, total, edited }>` | now `limit`, `cursor`; **one page now** |
| `userAppData.list` | `any[]` | `ListResult<any>` | now `limit`, `cursor`; **one page now** |
| `userGroups.admin.history` | `UserGroupChange[]` | `ListResult<UserGroupChange>` | now `cursor`, `limit` |
| `userGroups.admin.list` | `UserGroup[]` | `ListResult<UserGroup>` | now `limit`, `cursor`; **one page now** |
| `userGroups.admin.members` | `UserGroupMember[]` | `ListResult<UserGroupMember>` | now `limit`, `cursor`; **one page now** |
| `userGroups.admin.ofUser` | `UserGroupRef[]` | `ListResult<UserGroupRef>` | now `limit`, `cursor`; **one page now** |
| `variants.admin.list` | `VariantResponse[]` | `ListResult<VariantResponse>` | now `limit`, `cursor`; **one page now** |
| `walletPasses.admin.list` | `{ ok: true, passes }` | `ListResult<WalletPass>` | now `limit`, `cursor`; **one page now** |
| `walletPasses.mine` | `{ ok: true, passes }` | `ListResult<WalletPassSummary>` | now `limit`, `cursor`; **one page now** |
| `shop.admin.listDiscounts` | `{ items, total, limit, offset }` | `ListResult<ShopDiscountCode>` | no `offset`, `search`; now `cursor`, `q` |
| `shop.admin.listStockLevels` | `{ items }` | `ListResult<ShopStockLevel>` | now `limit`, `cursor`; **one page now** |
| `integrations.admin.listLibrary` | `{ pieces }` | `ListResult<LibraryPiece>` | always whole |
| `shortLinks.admin.domains` | `ShortDomain[]` | `ListResult<ShortDomain>` | always whole |
<!-- upgrade-table:lists:end -->

## Every delete that changed

Generated from `upgrade/3.json` (`node scripts/upgrade-table.mjs`).

<!-- upgrade-table:deletes:start -->
53 functions. `Deleted` is `{ id: string, deleted: true }`.

| Function | SDK 2 returned | SDK 3 returns | Note |
|---|---|---|---|
| `ai.clearSession` | `{ success: boolean }` | `Deleted` |  |
| `app.cases.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `app.records.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `app.threads.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `appConfiguration.admin.removeConfig` | `void` | `Deleted` |  |
| `appConfiguration.admin.removeDataItem` | `void` | `Deleted` |  |
| `assets.admin.removeScoped` | `void` | `Deleted` |  |
| `assets.admin.remove` | `{ deleted: true }` | `Deleted` |  |
| `attestation.remove` | `void` | `Deleted` | The types said nothing came back; the record did. Now `{ id, deleted: true }`. |
| `authKit.admin.remove` | `void` | `Deleted` |  |
| `authKit.removeAccount` | `SuccessResponse` | `Deleted` | SDK 2 sent this as a POST, which the API has no route for, so the call could not succeed. It is a DELETE now and works. `id` is the account's user id. |
| `authKit.removeMfaFactor` | `SuccessResponse` | `Deleted` | `id` is the factor (it was `factor`). |
| `authKit.admin.removeSecret` | `{ name: string; removed: true }` | `Deleted` | `id` is the secret's name (it was `name`). |
| `authKit.revokeTrustedDevice` | `SuccessResponse` | `Deleted` |  |
| `batches.admin.remove` | `void` | `Deleted` |  |
| `bookings.blocks.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `bookings.slots.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `broadcasts.admin.remove` | `void` | `Deleted` |  |
| `claimSets.admin.remove` | `any (the claim set)` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `collections.admin.remove` | `void` | `Deleted` |  |
| `conditions.admin.remove` | `SavedCondition` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `contacts.admin.remove` | `void` | `Deleted` |  |
| `containers.admin.remove` | `{ success: true }` | `Deleted` |  |
| `crates.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `facets.admin.remove` | `void` | `Deleted` |  |
| `facets.admin.removeValue` | `void` | `Deleted & { facetKey }` | `id` is the value's key; its facet is beside it as `facetKey`. |
| `files.admin.remove` | `{ ok: true; removed: boolean; softDeleted?: boolean }` | `Deleted & { softDeleted? }` | A file that is not there rejects with a 404 (it was `{ removed: false }`). `softDeleted` is still beside the answer for a kept file. |
| `forms.admin.remove` | `void` | `Deleted` |  |
| `integrations.admin.removeFlow` | `{ deleted: boolean }` | `Deleted` |  |
| `interactions.admin.remove` | `void` | `Deleted` |  |
| `journeys.admin.remove` | `void` | `Deleted` |  |
| `knowledge.admin.removeSet` | `{ deleted: boolean }` | `Deleted` | A set that is not there rejects with a 404 (it was `{ deleted: false }`). |
| `knowledge.admin.removeSource` | `{ deleted: boolean }` | `Deleted` | A source that is not there rejects with a 404 (it was `{ deleted: false }`). |
| `lots.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `loyalty.admin.remove` | `LoyaltyScheme` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `loyalty.admin.removeEarningRule` | `LoyaltyEarningRule` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `orders.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `products.admin.remove` | `void` | `Deleted` |  |
| `proofs.admin.remove` | `void` | `Deleted` |  |
| `secrets.admin.remove` | `{ deleted: boolean }` | `Deleted` |  |
| `secrets.admin.removeOwn` | `{ deleted: boolean }` | `Deleted` |  |
| `segments.admin.remove` | `void` | `Deleted` |  |
| `serviceAccounts.admin.remove` | `{ ok: true }` | `Deleted` |  |
| `shop.admin.removePrice` | `{ deleted: true }` | `Deleted` |  |
| `memberships.admin.removePlan` | `{ ok: true }` | `Deleted` |  |
| `memberships.admin.removePrice` | `{ ok: true }` | `Deleted` |  |
| `tags.admin.remove` | `{ success: boolean }` | `Deleted` |  |
| `templates.admin.remove` | `Template` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `userAppData.remove` | `void` | `Deleted` |  |
| `userAppData.removeConfig` | `void` | `Deleted` | Before API 2027-01 this failed on every call (a server fault, mended 9 Dec 2026). It deletes the signed-in person's config for the app. |
| `userGroups.admin.remove` | `UserGroup` | `Deleted` | It no longer answers the record: read it before deleting if you need it. |
| `variants.admin.remove` | `void` | `Deleted` |  |
| `shop.admin.removeDiscount` | `{ deleted: true }` | `Deleted` |  |
<!-- upgrade-table:deletes:end -->
