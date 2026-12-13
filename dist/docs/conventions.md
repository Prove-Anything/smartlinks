# Conventions

How the SmartLinks SDK and API are named and shaped. Everything new keeps to this page, and the SDK
checks itself against it: `npm run conventions` lists every function and namespace that doesn't, and
`npm test` fails when new work adds to that list. Where something is right as it is despite a rule
(a service is named in the singular), it is listed with its reason in
`test/fixtures/conventions-exceptions.json`.

If you know one of these calls, you can guess the rest.

## Namespaces

- **Stored things are plural:** `contacts`, `orders`, `products`, `bookings`.
- **Services are singular:** `auth`, `i18n`, `cache`, `realtime`, `http`. So are areas that hold several
  kinds of thing (`app`, `shop`, `loyalty`, `dpp`) and mass nouns (`knowledge`, `userAppData`).
- **A thing that belongs to another is nested under it:** `bookings.slots`, `app.records`,
  `claimSets.ranges`.
- **The admin calls are a group:** `products.admin`, `app.records.admin` (see
  [Admin and public](#admin-and-public)).

## Verbs

| Verb | Does | Answers |
|---|---|---|
| `get` | reads one thing by its id | the thing; a 404 `NOT_FOUND` if there is none |
| `getBy<Key>` | reads one thing by another key (`getByDomain`, `getBySerial`) | the thing |
| `resolve` | turns codes people hold (a tag's id, an NFC uid, a short code, an email) into the things they name | what each names |
| `list` | reads many, newest first unless asked | `{ items, nextCursor, count? }` |
| `query` | reads many with the [standard query](standard-query.md) (`where`, `orderBy`, `select`, …) | `{ items, nextCursor, count? }` |
| `search` | reads many, ranked by how well they match | `{ items, nextCursor, count? }` |
| `create` | makes one | the thing made |
| `update` | changes the fields given, and only those | the thing as it now is |
| `upsert` | makes it, or changes it if one with the same key exists | the thing |
| `set` / `set<Thing>` | replaces one whole setting or value (`setConfig`, `setPrice`, `setLayout`) | the value as it now is |
| `remove` | deletes one | `{ id, deleted: true }` |
| `add<Thing>` / `remove<Thing>` | links or unlinks things that exist already (`userGroups.addMember`) | |
| any other verb | an action with its own meaning: `cancel`, `confirm`, `refund`, `verify` | what the action made |

Not used, because each says the same as one above: `fetch`, `find`, `lookup`, `load`, `retrieve`
(say `get`, `list`, `query`, `search` or `resolve`), and `save`, `put`, `post`, `patch` (say `create`,
`update`, `upsert` or `set`). `get` never returns a list.

## Arguments

One rule: **at most one positional argument, and it is the id of the thing the call is about. Everything
else is named, in one object.**

```ts
await products.get(productId, { collectionId })
await products.update(productId, { collectionId, name: 'Rioja 2019', description })
await products.list({ collectionId, limit: 20 })
await app.records.update(recordId, { collectionId, appId, data: { stage: 'packed' } })
await proofs.listForProduct({ collectionId, productId, limit: 50 })
```

- **The thing's own id comes first, on its own:** `get`, `update`, `remove` and actions on one thing
  (`cancel`, `confirm`). It is the only argument whose meaning comes from its place.
- **A call about no one stored thing takes no positional id:** `list`, `create`, `query`, `search`,
  `resolve`, `upsert`. Its `collectionId` and other parents are named like everything else.
- **`collectionId` is positional only in `collections`:** everywhere else the collection is where the
  thing lives, so it is named, even when nothing else is: `jobs.enqueue({ collectionId, task })`,
  `analytics.admin.summary({ collectionId, from, to })`, `address.setFront({ collectionId, … })`. One
  rule, with no judgment about when the collection counts as the thing.
- **One object, flat:** the parents' ids (`collectionId`, `productId`, `appId`), the fields to write and
  the read options (`limit`, `cursor`, `embed`) sit side by side. There is no separate body and
  options object, so there is nothing to put in the wrong one.
- **Data whose keys you choose goes under its own name:** custom fields, a stored item or a config are
  `data`, `item` or `config`, never spread among the call's own names.
- **Why:** two ids in a row are both strings, so swapping them type-checks and fails only at run time.
  Named, they can't be swapped, and the object is the shape of the request and of an AI tool's input.
  It is the convention of the most widely used API SDKs (OpenAI, Anthropic, Cloudflare).

Helpers that make no request (`utils`, `i18n`, `cache`, `adminViews`, the raw `http` client) may take
their one or two values positionally.

## Admin and public

Most calls go one way only. Where a call can be made both ways:

- **The plain function is the public one:** what a visitor may see or do.
- **Its twin in `<namespace>.admin` is the admin one:** the business's own view and actions (Studio,
  an app's admin screens, server functions). It needs an admin sign-in.

```ts
await products.get(productId, { collectionId })        // public
await products.admin.get(productId, { collectionId })  // admin
```

There is no `admin` flag, no `{ admin: true }` option and no `…Admin` name. In a namespace used mostly
by staff, the less common public calls are named `public…` (`attestations.publicList`).

**A screen that serves staff and visitors alike** passes on the `isAdmin` the host gave it, through the
namespace's switch:

```ts
await products.adminIf(isAdmin).get(productId, { collectionId })  // admin if isAdmin is true, public if not
```

- **`adminIf` hands back `<namespace>.admin` or `<namespace>`.** It sends no request and keeps nothing,
  and only functions both have can be called through it.
- **It takes a variable.** A fixed choice is written directly: `products.admin.get`, or the plain
  `products.get`, never `adminIf(true)` or `adminIf(false)`. Anything but `true` or `false` throws.
- **Every namespace whose `.admin` shares functions with its public ones has it,** and no other does.
- **Read an admin-only field only after checking it is there:** the same code runs for visitors, who
  never get it.

## Answers

- **A list** is `{ items, nextCursor, count? }`. Ask with `limit` (50 unless you say, at most 200) and
  pass `nextCursor` back as `cursor`; `null` means that was the last page. See [lists](lists.md).
- **Sorting** is `orderBy: [{ field: 'asc' | 'desc' }]`; a search word is `q`; related things come with
  `expand`.
- **A delete** answers `{ id, deleted: true }`.
- **Nothing there** is not an error for a list (no items); for one thing it is a 404 `NOT_FOUND`.
- **An error** is one shape: `{ error: { code, message, details?, requestId } }`, with `code` stable
  and `message` for people. The SDK throws it as `SmartlinksApiError`.

## Types

- **One name per thing.** `Product` is what a visitor gets; `AdminProduct extends Product` is what the
  business gets, and exists only where admin really gets more. What you write is `ProductInput`; an update
  takes `Partial<ProductInput>`. No second names (`ProductResponse`, `ProductCreateRequest`).
- **Admin extends public, never copies it.** An admin type adds only the fields public answers leave out.
- **Fields that depend on who is signed in are optional on the public type:** the owner part of a record
  its owner sees, for example. That is the session's doing, not admin's.
- **Derive, don't copy.** Kinds of thing with the same layout share one base (`extends`); a near-copy is
  `Pick` or `Omit` of the original.
- **`adminIf(isAdmin)` answers `Product | AdminProduct`,** so code that serves both has to check an
  admin-only field is there before reading it.
- **Every exported type is used** by a function, or is a contract callers implement (an app manifest, a
  host facade), listed as such.

The whole SDK is in [the reference](reference/index.md): one line per namespace, and a page for each with
its functions and the types they use, each type written on one page. It is generated from the source
(`npm run docs:reference`), and the index and every page have a size limit, so an agent can read the
index whole and open only the branch it needs.

## The API underneath

- **Addresses are plural nouns:** `/contacts`, `/orders/:orderId`. An action is
  `POST /<things>/:id/<verb>`.
- **An update is `PATCH`** with the fields that change.
- **Versions are dated** and chosen per request with the `SmartLinks-Version` header (see
  [API versions](api-versions.md)). A change that would break a caller goes into a new version.

## The check

```sh
npm run conventions                # what breaks a rule, by family, and what is left to fix
npm run conventions -- --refresh   # after fixing: take fixed entries off the list
npm run types                      # the type rules: second names, copies, unused types, admin types
npm run types -- --refresh         # after fixing: take fixed entries off test/fixtures/types-exceptions.json
```

Each entry in `test/fixtures/conventions-exceptions.json` is:

- **`allowed`:** right as it is, for the reason written beside it.
- **`to-fix`:** a known fault. They are grouped by family (names, verbs, arguments, admin) and fixed a
  family at a time, each through the [upgrade guide](upgrading-to-3.md), so `smartlinks-upgrade` moves
  apps across.

The check reads names and arguments. Some decisions it cannot see, and they are made by hand: which
namespace a family of calls belongs in (tags, serial numbers, places), and whether two namespaces are
one thing.
