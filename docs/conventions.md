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

- **Ids first, outermost first:** `collectionId`, then the parent's id, then the thing's own.
- **Ids are arguments of their own,** never fields of an options object.
- **After the ids, at most two arguments:** the body (what to write) and the options (how to read or
  write it), in that order.

```ts
await bookings.slots.update(collectionId, appId, slotId, { capacity: 12 })
await app.records.list(collectionId, appId, { recordType: 'tip', limit: 20 })
```

## Admin and public

Most calls go one way only. Where a call can be made both ways:

- **The plain function is the public one:** what a visitor may see or do.
- **Its twin in `<namespace>.admin` is the admin one:** the business's own view and actions (Studio,
  an app's admin screens, server functions). It needs an admin sign-in.

```ts
await products.get(collectionId, productId)        // public
await products.admin.get(collectionId, productId)  // admin
```

There is no `admin` flag, no `{ admin: true }` option and no `…Admin` name. In a namespace used mostly
by staff, the less common public calls are named `public…` (`attestations.publicList`).

## Answers

- **A list** is `{ items, nextCursor, count? }`. Ask with `limit` (50 unless you say, at most 200) and
  pass `nextCursor` back as `cursor`; `null` means that was the last page. See [lists](lists.md).
- **Sorting** is `orderBy: [{ field: 'asc' | 'desc' }]`; a search word is `q`; related things come with
  `expand`.
- **A delete** answers `{ id, deleted: true }`.
- **Nothing there** is not an error for a list (no items); for one thing it is a 404 `NOT_FOUND`.
- **An error** is one shape: `{ error: { code, message, details?, requestId } }`, with `code` stable
  and `message` for people. The SDK throws it as `SmartlinksApiError`.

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
```

Each entry in `test/fixtures/conventions-exceptions.json` is:

- **`allowed`:** right as it is, for the reason written beside it.
- **`to-fix`:** a known fault. They are grouped by family (names, verbs, arguments, admin) and fixed a
  family at a time, each through the [upgrade guide](upgrading-to-3.md), so `smartlinks-upgrade` moves
  apps across.

The check reads names and arguments. Some decisions it cannot see, and they are made by hand: which
namespace a family of calls belongs in (tags, serial numbers, places), and whether two namespaces are
one thing.
