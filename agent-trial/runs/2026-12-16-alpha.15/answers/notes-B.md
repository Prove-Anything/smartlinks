# Notes: Group B (task06 to task10)

Nothing was run. No compiler, no node, no shell. Only the docs were read (`llms.txt`, and files under `docs\`).
I did not read `README.md`, `dist`, `src`, `upgrade`, `scripts` or `openapi.yaml`.

## Reading done, in order (shared by all five tasks)

1. `llms.txt`
2. `docs/conventions.md` (whole)
3. `docs/reference/index.md` (whole)
4. `docs/reference/app.md` (whole)
5. `docs/standard-query.md` (whole)
6. `docs/lists.md` (whole)
7. `docs/reference/shared-types.md` (whole)
8. `docs/reference/orders.md` (whole)
9. `docs/reference/appConfiguration.md` (whole)
10. `docs/app-records-pattern.md` (whole)
11. `docs/app-data-storage.md` (whole)
12. `docs/appConfig.md` (whole; turned out not to be about an app's own config, see task10)
13. `docs/overview.md` lines 190 to 310 (config storage, error handling)
14. `docs/app-objects.md`: zones and lists (lines 47 to 216), Records (446 to 535), soft delete / search / `dataFilter` / totals (765 to 895)
15. `docs/reference/_setup.md` (whole; for the `all` / `each` signatures)
16. `docs/shop.md` lines 335 to 465 (order statuses, "Sales figures")
17. `docs/upgrading-to-3.md` lines 1705 to 1755 (error shape)
18. `docs/reference/errors.md` (whole; it is the `errors.report` namespace, not the error class)
19. Searches across `docs\` for `SmartlinksApiError`, `setConfig`, `dataFilter`. These turned up `docs/API_SUMMARY.md`, which `llms.txt` does not link; I read only the matched lines for `getConfig` / `setConfig` / `removeConfig` (about line 14690 to 14760).

How much reading before I felt sure: conventions + reference index + `reference/app.md` + `standard-query.md` (about 4 pages) was enough to draft tasks 06 to 09. Getting from "drafted" to "fairly sure" took about 10 more pages, almost all of it hunting for behaviour the reference signatures don't state (does `data` merge on update, what does `getConfig` answer when nothing is saved, which statuses count as paid, what fields an orders query has). Some of those I never found.

---

## task06: openRepair / closeRepair / deleteRepair

**Pages that mattered:** conventions, `reference/app.md`, `app-objects.md` (Records, zones), `app-records-pattern.md`, `shared-types.md` (`Deleted`).

**Calls chosen**
- `app.records.admin.create({ collectionId, appId: 'repairs', recordType: 'repair', productId, data: { fault, status: 'open' } })`, return `.id`.
- `app.records.admin.get(recordId, { collectionId, appId })` then `app.records.admin.update(recordId, { collectionId, appId, data: { ...record.data, status: 'closed' } })`.
- `app.records.remove(recordId, { collectionId, appId })`, return `result.deleted === true`.

**Guesses, ambiguities, contradictions**
- **Does `update` merge `data` or replace it? Not stated anywhere I read.** Conventions say `update` "changes the fields given, and only those", but `data` is itself one field, so `data: { status: 'closed' }` could either merge into the document or replace it (losing `fault`). The conventions example `app.records.update(recordId, { …, data: { stage: 'packed' } })` reads as if it merges, but nothing says so. I read the record first and wrote the whole `data` back, which is right either way but costs a second call. One sentence in `reference/app.md` or `app-objects.md` would remove this.
- **Two things called "status".** A record has a top-level `status` (default `'active'`; `draft` / `archived` are hidden from visitors) and the task asks for a record "holding `{ fault, status: 'open' }`". I took "holding" to mean `data`, so the status lives at `data.status` and the top-level `status` is left at its default. A developer could just as easily write top-level `status: 'open'`, which per `app-records-pattern.md` §5d would hide the record from public reads (only `active` is returned).
- **`remove` has no `.admin` twin.** The task is an admin delete, and for create/get/update I used `app.records.admin.*`. For delete there is only the plain `app.records.remove`. `app-records-pattern.md` §5 says it is "admin only, no public path", so I used it, but the reference page itself doesn't say the plain `remove` is admin-only (its line just says "Soft delete a record"). Meanwhile `app-records-pattern.md` §8 lists `remove` and `aggregate` under "Record CRUD (public path)" for public widgets, contradicting its own §5 table.
- `app.records.admin.create` returns `AdminAppRecord`; the plain `create` returns `CreateRecordResponse`. I used the admin one because the caller is an admin. Clear enough from conventions.
- The delete is a soft delete (`app-objects.md`). `Deleted` is typed `{ id; deleted: true }`, so the function can only ever return `true` or throw; I return `result.deleted === true` as asked.
- I did not set `visibility`. The default visibility for a record made through the admin route is not stated in what I read.
- Stale text noticed: `app-records-pattern.md` says "SDK ≥ 2.0", shows `upsert({ …, scope: { productId } })` although `UpsertRecordInput` in the reference has no `scope` and requires `ref`; `app-objects.md` says "`delete` and `bulkDelete`" where the function is `remove`.

## task07: openRepairs

**Pages that mattered:** `reference/app.md` (`RecordListQueryParams`), `app-objects.md` ("Filtering on data fields (admin)", "Fetching all pages"), `lists.md`, `standard-query.md`, `reference/_setup.md`.

**Call chosen**
- `app.records.admin.list({ collectionId, appId: 'repairs', recordType: 'repair', dataFilter: { status: 'open' }, orderBy: [{ createdAt: 'desc' }], limit: 100, cursor })`, looped until `nextCursor` is null.

**Guesses, ambiguities**
- **Two documented ways to do this, and I had to pick.** `app.records.query` with `where: { recordType: 'repair', 'data.status': 'open' }` (standard-query.md has an almost identical example) or `app.records.admin.list` with `dataFilter` (app-objects.md). I chose `list` because its rows are typed (`AdminAppRecord`, with `data`), while `query` answers `QueryResult` whose rows are `Record<string, unknown>` and is a union with the grouped shape, so every read needs narrowing. Also, with `query` I could not tell from the docs what a selected path looks like in the row: does `select: ['id', 'data.fault']` give `{ id, data: { fault } }` or `{ id, 'data.fault': … }`? standard-query.md shows the shape for `expand` but not for a selected path.
- `dataFilter` is typed `Record<string, string | string[]>` in the reference with no description there; its meaning (top-level `data` keys, exact match, `in:a,b`) is only in `app-objects.md`. I found it by searching for the word.
- **Page-size limits disagree.** conventions.md: "50 unless you say, at most 200". lists.md: "each list has its own maximum … 200 on many, 1,000 at the top". app-objects.md, for `dataFilter`: "`limit` is capped at 100 per page". I used 100.
- I wrote the paging loop by hand rather than `all(...)`, because lists.md says `all` "stops at 10,000 items" and does not say whether it stops silently or throws; the task says "every".
- `fault` comes back as `unknown` (`data: Record<string, unknown>`); I return `''` if it isn't a string.
- Same "which status" question as task06: I filter on `data.status`, not the top-level `status` option that `list` also has.

## task08: ordersByStatus

**Pages that mattered:** `standard-query.md`, `reference/orders.md`, `shared-types.md` (`StandardQuery`, `QueryResult`, `QueryGroups`, `QueryWhere`), `shop.md` ("Sales figures", "An order's life").

**Call chosen**
- `orders.query({ collectionId, where: { source: 'shop', createdAt: { gte: since.toISOString() } }, groupBy: ['status'], aggregates: { orders: { count: true } } })`, then read `groups[].status` and `groups[].orders`.

**Guesses, ambiguities**
- **The fields an orders query can use are not in the docs.** standard-query.md says "the field names below are examples, `queryFields` is the list", and `queryFields` is a run-time call, which I can't make (and the task says one call). The `Order` type in `reference/orders.md` has no `source`, `paidAt`, `total` or `currency`, though the guides filter and total on all four. So `source` comes from the guides' examples, and **`createdAt` being filterable on orders is a guess**: it is on the `Order` type and used on other resources' queries, but no orders example uses it (they use `paidAt`).
- **A second function does nearly the same thing:** `orders.reports({ collectionId, groupByStatus: true, createdAfter })` answers `ordersByStatus: Record<string, number>`, exactly the return type asked for. I didn't use it because it has no way to say "shop orders only", `ReportsParams` has no description of whether `createdAfter` includes the moment given, and conventions say counts come from the standard query. A developer could reasonably pick either.
- **Shape of a group row is untyped.** `QueryGroups<G = Record<string, unknown>>`. From the one example (`{ productId: 'kettle', owners: 2, latest: … }`) I assume the group field keeps its own name and each total sits under the name I gave it. Whether a count arrives as a number or as text is not stated; I pass it through `Number(...)`.
- The answer is a union (`QueryRows | QueryGroups`), so I narrow with `'groups' in result`. The docs show `'items' in page` for rows, so I assumed the mirror image is the intended way.
- Dates: `QueryValue` is `string | number | boolean` (no `Date`), so I send `since.toISOString()`. lists.md says list filters accept a `Date`; the standard query does not. Easy to trip on.
- I left `limit` out: there are only six or so statuses and the default is 50 groups. I ignore `more`.
- Contradiction noticed: standard-query.md "What is refused" shows the error as `{ "errorCode": "INVALID_QUERY", "errorText": …, "at": … }`, while conventions.md and upgrading-to-3.md say every error is `{ error: { code, message, details, requestId } }`.

## task09: bestSellers

**Pages that mattered:** `standard-query.md` ("Money, sales and what is waiting"), `shop.md` ("Sales figures"), `reference/orders.md` (`orders.items.query`).

**Call chosen**
- `orders.items.query({ collectionId, where: { orderStatus: { in: ['paid', 'fulfilled'] } }, groupBy: ['productId'], aggregates: { units: { sum: 'quantity' } }, limit: 5 })`, then map `groups[]` to `{ productId, quantity }`.

**Guesses, ambiguities**
- **What "paid" means.** Both guides' "paid only" example filters `orderStatus: { in: ['paid', 'fulfilled'] }`, so I copied it. shop.md also lists `partly-refunded`, which is arguably still a paid order; I left it out because the guides do.
- **The two guides give different filters for the same question.** standard-query.md: `where: { orderStatus: { in: [...] } }`. shop.md: `where: { orderSource: 'shop', orderStatus: { in: [...] } }`. The task says "paid orders", not "shop orders", so I left `orderSource` out. If the expected answer is shop-only, add `orderSource: 'shop'`.
- `orderStatus`, `orderSource`, `lineTotal` are not on the `OrderItem` type in the reference; they exist only in guide examples. Same `queryFields` problem as task08.
- **Ordering relies on one sentence:** "Groups come ordered by the first total, largest first, unless `orderBy` names a group field or a total." I rely on that default with `limit: 5` (the docs say `limit` counts groups when grouping). I did not add `orderBy: [{ units: 'desc' }]`; the sentence implies it is allowed but there is no example of ordering by a total.
- A line with no product (an order line of type `tag`/`proof`/`serial` may have no `productId`) would make a group with a null `productId`. I skip any group whose `productId` isn't a string, which could in theory return fewer than 5. Adding `productId: { isNull: false }` to `where` would be cleaner, but I couldn't confirm `productId` can be filtered on order lines.
- Whether a `sum` arrives as a number or as text isn't stated; I pass it through `Number(...)`.

## task10: getOpeningMessage / setOpeningMessage

**Pages that mattered:** `reference/appConfiguration.md`, `app-data-storage.md`, `overview.md` (Data Storage Patterns, Error Handling), conventions (verb table), `upgrading-to-3.md` (Errors). `appConfig.md` was opened and was no help.

**Calls chosen**
- Read (public): `appConfiguration.getConfig<Record<string, unknown>>({ appId: 'repairs', collectionId })`, return `config.openingMessage` if it is a string, else `''`.
- Save (admin): `appConfiguration.admin.getConfig<Record<string, unknown>>({ appId, collectionId })`, then `appConfiguration.setConfig({ appId, collectionId, config: { ...current, openingMessage: message } })`.

**Guesses, ambiguities, contradictions**
- **What does `getConfig` answer when no config was ever saved?** Not stated: `{}`, `null`, or a 404. Conventions say a `get` of one missing thing is a 404 `NOT_FOUND`, but `getConfig` is not plainly a `get` of a stored thing. I covered all three: catch `SmartlinksApiError` with `statusCode === 404` and treat it as "not set" (and as an empty config before the first save), and tolerate `null`. The cost is that a wrong `collectionId` would also read as "not set".
- **Does `setConfig` merge or replace?** The only statement is the conventions verb table: `set` "replaces one whole setting or value (`setConfig`, …)". The reference line for `setConfig` and `app-data-storage.md` don't say. So I read, merge in the browser, and write the whole config.
- **A trap the docs do warn about, but only in guides:** the merge must start from `appConfiguration.admin.getConfig`, not the plain `getConfig`. The public read drops the config's top-level `admin` block, so read-public-then-`setConfig` would silently delete it. overview.md says to use the admin read in admin screens; the reference page doesn't connect that to saving.
- **The error class's fields are in three places that don't fully agree.** overview.md: `.statusCode`, `.message`, `.isNotFound()`. upgrading-to-3.md: `.statusCode`, `.errorCode`, `.details`, `.requestId`. conventions.md describes the wire shape `{ error: { code, … } }`. There is no reference entry for `SmartlinksApiError` (`reference/errors.md` is the unrelated `errors.report` namespace, and overview.md's "Errors are described on reference/errors.md" link points at it). I used `instanceof SmartlinksApiError` and `.statusCode === 404`, the one property every page agrees on.
- **Types are `any`.** `getConfig<T = any>`, `AppConfigOptions.config?: any`. I passed `Record<string, unknown>` as `T`. The public read's return type is `Public<T>` = `Omit<T, 'admin' | 'owner'>`; with an index-signature type that keeps no named fields, so I read the key with `config['openingMessage']` and check `typeof`.
- `AppConfigOptions` makes `collectionId` optional and also carries `config`, `data`, `itemId`, `productId` for every call (get, set, remove, data items alike), so the type doesn't tell you which fields a given call needs. I took `{ appId, collectionId }` for reads and `+ config` for the save from the guide examples.
- **The linked guide is the wrong one.** `reference/appConfiguration.md` lists `appConfig.md` first as its guide. That page is about the platform's `appConfig` settings document (entitlements, feature flags), not an app's own config, and took a long read to find that out. It also still shows the SDK 2 argument order in two places (`isFeatureEnabled(collectionId, 'crm.broadcasts')`, `isFeatureEnabled(collectionId, 'virtualItems')`) and `collections.getAppsConfig(collectionId)`.
- `app-data-storage.md` contradicts itself and the reference: its "Complete API Reference" table gives SDK 2 signatures (`userAppData.setConfig(appId, config)`, `removeConfig → Promise<void>`, `list(appId) → any[]`) where the reference has `setConfig(appId, { config })` and `Deleted`; and it says keyed data items "are being retired: don't use them in new apps" near the top, then "`setDataItem` is still valuable and should not be treated as deprecated" further down.

---

## Biggest gaps, in order

1. **Write semantics are missing from the reference.** Whether `app.records.update` merges or replaces `data`, and whether `setConfig` merges or replaces, decide whether the code loses data, and neither is stated on the function. Both forced a read-then-write.
2. **The standard query can't be written from the docs alone.** The fields a resource's query accepts come only from the run-time `queryFields` call; the typed `Order` / `OrderItem` don't have the fields the guides query on (`source`, `paidAt`, `total`, `orderStatus`, `orderSource`, `lineTotal`), and the result rows and groups are `Record<string, unknown>` with no statement of key names or number-vs-text for totals.
3. **Missing-thing behaviour and the error class.** What `getConfig` answers for a never-saved config isn't stated, and `SmartlinksApiError` has no reference entry (the page overview.md links to is a different thing).
4. **Older guides disagree with the SDK 3 reference** (`app-records-pattern.md`, `app-data-storage.md`, `appConfig.md`, parts of `app-objects.md`), and two guides give different filters for the same "best sellers" query.
