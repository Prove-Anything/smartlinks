# Notes, group B (tasks 06 to 10, and 22)

Nothing was compiled or run. Everything below is from the docs alone.

Pages read for every task: `llms.txt`, `docs/conventions.md`, `docs/reference/index.md`, `docs/guides.md`,
`docs/lists.md`, `docs/reference/shared-types.md`, `agent-trial/tasks.md`.

General points that apply to several tasks:

- **Which names the package exports is never stated in one place.** I import the namespaces (`app`, `orders`,
  `appConfiguration`, `ai`) because guide examples do (`import { app } from '@proveanything/smartlinks'` in
  `app-objects.md`, `import { userAppData, appConfiguration }` in `app-data-storage.md`). No page shows
  `import { orders }` or `import { ai }`; I assumed every namespace on `reference/index.md` is a named export.
  To lower the risk I import no types at all and let everything be inferred.
- **The app id.** `tasks.md` says "The app in these tasks has the id `repairs`", so `appId: 'repairs'` is a
  constant in each file.

## task06: openRepair / closeRepair / deleteRepair

Pages: `reference/app.md` (app.records, app.records.admin, `CreateRecordInput`, `UpdateRecordInput`, `AppObject`,
`AdminAppRecord`), `app-objects.md`, `shared-types.md#deleted`, `app-data-storage.md` (comparison table).

Calls:
- `app.records.admin.create({ collectionId, appId, recordType: 'repair', productId, data: { fault, status: 'open' } })`, return `.id`.
- `app.records.admin.get(recordId, { collectionId, appId })` then
  `app.records.admin.update(recordId, { collectionId, appId, data: { ...record.data, status: 'closed' } })`.
- `app.records.admin.remove(recordId, { collectionId, appId })`, return `result.deleted === true`.

Guesses and ambiguities:
- **Where `status` lives.** A record has a top-level `status` column (`CreateRecordInput.status`) and the task
  says the record is "holding `{ fault, status: 'open' }`". I read "holding" as the `data` document, so both keys
  go in `data` and the top-level `status` is left to its default. `query-fields.md` supports this ("The record's
  own status (usually "active"). An app's workflow status is normally inside data."), but the task text alone
  does not settle it, and a reader could equally set top-level `status: 'open'`.
- **Read before write in closeRepair.** `reference/app.md`, `app.records.update`: "giving `data` REPLACES the
  whole document: to change one key, read the record and send all of `data` back." I followed that (two calls).
  But `app-objects.md`, "Owner Edit Policy", says "Accepted keys are **merged** onto the existing zone blob — you
  do not need to re-send unchanged values." That is about the owner's public PATCH, yet it reads as the opposite
  rule for the same route family. The `app-data-storage.md` comparison table agrees with the reference
  ("`update` replaces each zone it is given"). I trusted the reference. The read-then-write is not atomic; the
  docs offer nothing atomic for one key from a browser (only `ctx.sl` in server functions).
- **"attached to the product"** = the `productId` anchor field (`app-objects.md`, "Targeted Records"). Not
  `parentType`/`parentId`, which the same guide also calls "Parent linking — attach to products, proofs,
  contacts". Two mechanisms described with the same word "attach".
- **`visibility` default for a record is not documented.** `CreateCaseInput.visibility` says "default 'owner'";
  `CreateRecordInput.visibility` says nothing. I left it out.
- **Create's return type.** Admin create answers `AdminAppRecord`; public create answers `CreateRecordResponse`.
  Both have `id`, so no problem, just two shapes.
- **deleteRepair's boolean.** `Deleted.deleted` is the literal type `true`, so "whether the API says it was
  deleted" can only ever be `true` by the types; a failure is a throw, not `false`. I return
  `result.deleted === true` and let errors (for example 404) through. Whether the task wanted a 404 turned into
  `false` is not stated; I did not catch it.
- `app-objects.md` calls the function "`delete`" in prose ("`delete` and `bulkDelete` soft-delete records") while
  the function is `remove`. Also: the delete is a soft delete (`app.records.admin.restore` undoes it).

## task07: openRepairs

Pages: `reference/app.md` (`RecordListQueryParams`, `ListQueryParams`), `app-objects.md` ("Filtering on data
fields (admin)", "Fetching all pages"), `lists.md`, `standard-query.md`, `query-fields.md`.

Call: `app.records.admin.list({ collectionId, appId, recordType: 'repair', dataFilter: { status: 'open' },
orderBy: [{ createdAt: 'desc' }], limit: 100, cursor })`, looped on `nextCursor` by hand.

Guesses and ambiguities:
- **Two ways to do it, and no page says which is preferred.** `app.records.admin.list` with `dataFilter`
  ("Admin only: filter on top-level `data` keys") and `app.records.admin.query` with
  `where: { recordType: 'repair', 'data.status': 'open' }` both filter on the server. I chose `list` because it
  answers typed `AdminAppRecord`s. `query` answers `Record<string, unknown>` rows, returns `data` "only when
  selected", and no page shows what a row looks like when `select` names a path such as `data.fault` (nested
  under `data`, or a flat `'data.fault'` key?). With "no casts" that makes `query` the harder one to write safely.
- **`dataFilter` vs top-level `status`.** As in task06, I filter `data.status`, not the record's own `status`
  (`RecordListQueryParams.status`). If the record's status were meant, the filter would be `status: 'open'`.
- **Page size limits disagree.** `conventions.md`: "`limit` (50 unless you say, at most 200)".
  `app-objects.md` "Filtering on data fields": "`limit` is capped at **100** per page". `app-objects.md`
  "Indexing and Performance": "max 500 per page". `lists.md`: "each list has its own maximum" and asking for more
  just gives the maximum. I used 100, which is safe under all of them.
- **Newest first.** I pass `orderBy: [{ createdAt: 'desc' }]` explicitly. `conventions.md` says a list is
  "newest first unless asked", so it may be redundant.
- **Paging helper.** `lists.md` offers `all` and `each`. `all` stops silently at 10,000 ("returns the first
  10,000 and throws nothing"), which is not "every"; `each` needs `for await`. I wrote the plain `do … while`
  loop from `lists.md` instead. The type of the `cursor` parameter that `all`/`each` hand to the callback is not
  in the reference (neither function has a reference entry I could find; they appear only in `lists.md`).
- **Scheduled/expired records.** `app-objects.md` says list "respect[s] scheduling by default (only returning
  currently-active records)". Repairs have no `startsAt`/`expiresAt`, so I did not pass `includeScheduled` /
  `includeExpired`.
- **`fault` type.** `data` is `Record<string, unknown>`, so I narrow with `typeof fault === 'string'` and fall
  back to `''` for a record with no text fault. The fallback is my choice.

## task08: ordersByStatus

Pages: `standard-query.md` ("Totals", "Money, sales and what is waiting"), `query-fields.md`
(`orders.admin.query`), `reference/orders.md`, `shared-types.md` (`StandardQuery`, `QueryResult`, `QueryGroups`).

Call: `orders.admin.query({ collectionId, where: { source: 'shop', createdAt: { gte: since.toISOString() } },
groupBy: ['status'], aggregates: { orders: { count: true } }, limit: 500 })`, then read each group's `status`
and `orders`.

Guesses and ambiguities:
- **"shop orders".** I read it as Shop orders and filter `source: 'shop'` (`standard-query.md`: "A Shop order
  has `source: 'shop'`"). If the task just meant "orders", that filter is wrong and should go.
- **A second call does the same job:** `orders.admin.reports({ collectionId, groupByStatus: true,
  createdAfter })` answers `ordersByStatus: Record<string, number>` directly (`reference/orders.md`). I did not
  use it: `createdAfter` does not say whether it includes the moment given ("on or after" is required), it has
  no `source` filter, and its `status`/date words are not the ones `lists.md` says every list uses. No page says
  which of `reports` and `query` is current.
- **Date type.** `query-fields.md`: "the type does not take a `Date` object, so write `date.toISOString()`".
  `lists.md` says list date filters do take a `Date`. Two rules for dates depending on list vs query; I only
  found the query one because I read `query-fields.md`. `standard-query.md` itself does not say it.
- **Group row shape.** `query-fields.md`: "A group comes back with each `groupBy` field under its own name and
  each total under the name you gave it". Typed as `Record<string, unknown>`, so I narrow with `typeof`.
- **Narrowing the answer.** `QueryResult` is a union; I use `'groups' in result`, mirroring the guide's
  `'items' in page`.
- **`limit: 500`** is the documented maximum for groups; if `more` is true the count would be incomplete. There
  will not be 500 statuses, so I ignore `more`.
- A status of null would be dropped by my `typeof status === 'string'` check; `Order.status` is a required
  string so this should not happen.

## task09: bestSellers

Pages: `standard-query.md` ("Money, sales and what is waiting": the best-sellers example), `query-fields.md`
(`orders.items.admin.query`), `reference/orders.md`.

Call: `orders.items.admin.query({ collectionId, where: { orderStatus: { in: ['paid', 'fulfilled',
'partly-refunded'] }, orderDirection: 'sales', productId: { isNull: false } }, groupBy: ['productId'],
aggregates: { quantity: { sum: 'quantity' } }, limit: 5 })`.

Guesses and ambiguities:
- **What "paid orders" means: the two pages disagree.** `standard-query.md`'s example uses
  `orderStatus: { in: ['paid', 'fulfilled'] }`. `query-fields.md` says "For what sold, total quantity or
  lineTotal by productId, with orderStatus in paid, fulfilled, partly-refunded." I used the three statuses,
  because `query-fields.md` is generated from the API. A third reading is `orderPaidAt: { isNull: false }`
  (would also count fully refunded orders), and a fourth is literally `orderStatus: 'paid'`.
- **`orderDirection: 'sales'` and `productId: { isNull: false }` are my additions.** "Sold" excludes purchase
  orders; and a tag/serial line may have no product, which would give a group with a null `productId` and use
  up one of the 5 places. Neither is asked for by the task or shown in the example.
- **Order of groups.** I rely on "Groups come ordered by the first total, largest first, unless `orderBy` names
  a group field or a total" and pass no `orderBy`. Whether `orderBy: [{ quantity: 'desc' }]` (naming a total) is
  accepted is implied by that sentence but never shown, and the "Sorting and paging" section says `orderBy` is
  for fields whose `can` includes `sort`, which `quantity` does not; so I did not risk it.
- **`limit` with groups.** `StandardQuery.limit`: "Rows per page (1 to 200, default 50), or groups (1 to 500)".
  I assumed `limit: 5` cuts the groups after ordering (top 5), not before. Not stated.
- **Refunded units** are not subtracted (`quantityRefunded` exists). The task says "units sold".
- I named the total `quantity`, the same as the field it sums. Nothing says a total's name may not equal a
  field's name; if it may not, rename to `units`.

## task10: getOpeningMessage / setOpeningMessage

Pages: `app-data-storage.md` (section 2 and the API reference tables), `reference/appConfiguration.md`
(`getConfig`, `admin.setConfig`, `AppConfigOptions`, `Public`), `guides.md` line for `appConfig` (to rule it out).

Calls:
- `appConfiguration.getConfig<{ openingMessage?: string }>({ appId, collectionId })`, return the string or `''`.
- `appConfiguration.admin.setConfig({ appId, collectionId, config: { openingMessage: message } })`.

Guesses, ambiguities and contradictions:
- **Does `admin.setConfig` exist? `app-data-storage.md` contradicts itself.** Its examples call
  `appConfiguration.admin.setConfig(…)` three times, and `reference/appConfiguration.md` lists
  `appConfiguration.admin.setConfig`. But the same guide says, under "The `admin` block": "**There is no
  `appConfiguration.admin.setConfig`.** Saving and deleting are only ever the business's, so `setConfig` and
  `removeConfig` sit at the plain level." and its "API reference" table lists `setConfig`, `removeConfig`,
  `setDataItem`, `removeDataItem` under plain `appConfiguration`, with only `getConfig`, `listData`,
  `getDataItem` under `appConfiguration.admin`. Its prose also says "`appConfiguration.getConfig` / `setConfig`"
  throughout. I followed the generated reference and `conventions.md` ("No exceptions": an admin-only call is
  under `.admin`) and used `appConfiguration.admin.setConfig`.
- **Merge, so no read first.** Both pages agree `setConfig` merges ("A key you leave out stays as it was"), so
  one call keeps the other settings. Note the opposite behaviour next door: `userAppData.setConfig` "replaces
  the whole config", and `app.records.update` replaces `data`. Three saves, three behaviours; easy to get wrong.
- **Empty admin read: contradiction, not needed here but found.** `app-data-storage.md`: "When nothing was ever
  saved, the admin read has nothing to answer. The server sends an empty answer (204, no body) and the SDK …
  throws." `reference/appConfiguration.md`, `admin.getConfig`: "Where nothing has been saved yet the answer is
  `{}`, as it is for the public read." I avoided the admin read altogether.
- **Stale read after save.** `app-data-storage.md`: the SDK keeps a public read for 15 seconds "and a save does
  not clear it", so `getOpeningMessage` straight after `setOpeningMessage` may answer the old message. I did not
  add `cache.invalidate` (I did not read `caching.md`, and the task did not ask).
- **`any` in the SDK's own types.** `getConfig<T = any>` returns `Public<any>` unless a type argument is given,
  and `AppConfigOptions.config` is `any`. To keep `any` out of my code I pass a type argument; I assumed explicit
  type arguments are fine under the "no casts" rule. `config` is unchecked against `T` either way.
- **Name confusion.** `appConfig.md` ("the platform's settings for a collection") and
  `appConfiguration.getAppConfig` are a different thing from an app's own config; `guides.md` and the note at the
  top of `app-data-storage.md` say so, which is what stopped me opening the wrong guide.
- `collectionId` is optional in `AppConfigOptions` ("required for most operations"); what happens without it is
  not said.
- Public read: a top-level key is public, so `openingMessage` at the top level is readable by visitors, as the
  task needs.

## task22: mySessions / forgetSession

Pages: `reference/ai.md` (`ai.sessions`, `ai.sessions.admin`, `AiSession`), `conventions.md` ("Signed-in is not
admin"), `upgrading-to-3.md` (only the lines a search for `ai.sessions` returned). `docs/ai.md` has no mention of
sessions at all (searched for "sessions"), so the reference is the only source.

Calls:
- `ai.sessions.list({ collectionId })`, return `items.map(s => s.id)`.
- `ai.sessions.remove(sessionId, { collectionId })`.

Guesses and ambiguities:
- **Plain vs `.admin`.** The visitor's calls are the plain ones (`conventions.md`: "A call a signed-in person
  makes about their own things … is a plain call: the session says whose they are"). `ai.sessions.list` says
  "List the signed-in consumer's own ('owner') sessions … requires an authKit bearer". I assumed "the SDK is
  already initialised" covers the visitor's sign-in token.
- **`ai.sessions.remove` does not say who may call it or whose sessions it reaches.** Its line is only "Archive
  (soft-delete) a session.", word for word the same as `ai.sessions.admin.remove`. `get` and `append` say "(public)"
  and "the visitor's own"; `remove` does not. I assumed it is the owner's delete of their own session.
- **"Deletes" vs "archive".** The task says the visitor deletes a conversation; the only call is an archive
  (soft delete) that still answers `{ id, deleted: true }`. Whether an archived session still shows up in
  `ai.sessions.list` is not stated; I assumed it does not.
- **`appId`.** `list` takes an optional `appId`. The task says "their own saved assistant conversations", not
  "this app's", so I did not pass `'repairs'`. If the assistant in question is the app's own, add `appId`.
- **Scope.** `ai.sessions.create` takes `scope?: 'owner' | 'public'`; `list` returns only `'owner'` ones. So a
  session the same visitor created with `scope: 'public'` is not listed. Not relevant to the answer, but a
  surprise waiting for whoever writes the create side.
- **The reference shows internal names for `adminIf`:** `sessionsAdminIf(isAdmin: true): typeof sessionsAdmin`,
  `typeof sessionsPublic`, rather than `adminIf` / `typeof sessions` as on every other namespace page.
- **`upgrading-to-3.md` is hard to read for this namespace:** one table maps `ai.sessions.list` →
  `ai.sessions.admin.list` and a later one maps `ai.public.sessions.list` → `ai.sessions.list`, both in
  alpha.16. The same name `ai.sessions.list` is an old admin call and a new public call. Not a problem writing
  fresh, but the search hit made me double-check which one the visitor calls.
- The first page is 50 sessions (the description says "50 a page, at most 200"); the task says the first page is
  enough, so no `limit` and no paging.

## Other things noticed in passing

- `app-objects.md` ends with links to `../src/types/appObjects.ts`, `../src/api/appObjects.ts` and
  `API_SUMMARY.md`, i.e. it points readers at source the reading order says not to need.
- `app-objects.md` "Pattern: Notifications" uses `realtime.publish(collectionId, 'contact:…', {…})`: two
  positional arguments, and `publish` is not among the four `realtime` functions on `reference/index.md`
  (`channel, onChange, onStaffChange, onMine`).
- `app-objects.md` `matchedAt` example has a `case 'facet'`, but `MatchedAt` in `reference/app.md` has no
  `'facet'` member, so that snippet would not type-check.
- `app-objects.md` "Public Create Policies" gives the address `POST /api/v1/admin/collection/:collectionId/apps/:appId`
  (`apps`), while `app-data-storage.md` gives `POST /admin/collection/:collectionId/app/:appId` (`app`).
- `reference/appConfiguration.md` `adminIf` text uses `appConfiguration.adminIf(isAdmin).get(…)` and
  `appConfiguration.get(…)`, but the namespace has no `get`, only `getConfig`.
