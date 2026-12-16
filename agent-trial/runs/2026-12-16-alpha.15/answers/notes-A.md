# Notes: Group A (task01 to task05)

Nothing was run or compiled. Everything below comes from `llms.txt` and pages under `docs\`.

## Reading done for the whole group, in order

1. `llms.txt`
2. `docs/conventions.md` (whole)
3. `docs/reference/index.md` (whole)
4. `docs/reference/products.md` (whole)
5. `docs/reference/proofs.md` (whole)
6. `docs/lists.md` (whole)
7. `docs/reference/shared-types.md`: only the sections `ListOptions`, `ListResult`, `OrderBy`, `Product`, `ProductKey`, `ProductSearchRequest`, `Proof`, `ProofValues`, `Asset`, `AssetRef`, `Deleted`, `DateRange` (found by searching for the `###` headings; the file is long)
8. `docs/reference/_setup.md` (for the signatures of `all` and `each`)
9. `docs/proof-claiming-methods.md` (whole, for task05)
10. A text search of `docs\` for `heroImage` (task01) and for `userId` / `claimable` in the proof guides (task05), then the matching parts of `docs/assets.md` (lines 86 to 115), `docs/proof-ownership-transfer.md` (lines 1 to 50) and `docs/proof-product-data-scoping.md` (lines 28 to 150)

How much reading before I felt sure: tasks 01 to 04 were settled after steps 1 to 7 (conventions + the products reference page + lists + four or five shared types). That is about 6 pages, and I'd have written the same code after conventions + products.md alone, apart from checking field names. Task05 took as much reading again and I am still not sure of it.

---

## task01 `productCard`

- Pages: conventions, reference/products, shared-types (`Product`, `AssetRef`), then a search for `heroImage` that led to assets.md and liquid-templates.md.
- Call: `products.get(productId, { collectionId })` (the public one), then `product.heroImage?.url ?? null`.
- Guessed / unclear:
  - **"Main image" = `heroImage` is not said on the `Product` type.** The type has no comments at all. I took it from `liquid-templates.md` ("`product.heroImage.url`: Primary product image URL") and `assets.md`. A one-line comment on `heroImage` in the reference would have settled it without a search.
  - `assets.md` has a helper `getHeroImageUrl` that returns `ref.thumbnail ?? ref.url`. I returned `url` (the original file), since the task asks for the image's URL, not a compact preview. Either reading is defensible.
  - `proof-product-data-scoping.md` shows a product JSON example with `"image": "…"` at the root. `Product` has no `image` field. I ignored the example.

## task02 `allProductNames`

- Pages: lists.md, reference/products, reference/_setup (`all` signature), shared-types (`ListResult`, `ListOptions`).
- Call: `all((cursor) => products.list({ collectionId, limit: 200, cursor }))`, then map to `{ id, name }`.
- Guessed / unclear:
  - **`all` "stops at 10,000 items"**: lists.md does not say whether it throws or quietly returns the first 10,000. For "every product" that matters. I left the default and did not raise `max`, because I don't know what a very large or infinite `max` does. If it truncates silently, this function is wrong for a collection of more than 10,000 products, and the fix would be `{ max: … }` or `each`.
  - The most `products.list` gives per page is not stated on its reference line. conventions.md says "at most 200", lists.md says "each list has its own maximum … 200 on many, 1,000 at the top". I used 200; lists.md says asking for too many is safe anyway.
  - `all` and `each` have no description on `_setup.md` (signature only); the explanation is only in lists.md. Fine once found, but the reference index doesn't point at them: I knew to look only because conventions.md links to lists.md.
  - Whether `products.list` (public) leaves out anything an admin would see (deleted or inactive products) is not said. The task doesn't say admin, so I used the public list.

## task03 `renameAndRetire`

- Pages: conventions, reference/products (`ProductUpdateRequest`, `ProductWriteInput`), shared-types (`Deleted`).
- Calls: `products.update(productId, { collectionId, name: newName })`, then `products.remove(retiredProductId, { collectionId })`.
- Guessed / unclear:
  - **`update` and `remove` are on `products`, not on `products.admin`.** conventions.md says "the admin calls are a group: `products.admin`", and that the plain function is the public one. On the reference page, `products.admin` has only `get`, `list`, `search`, `listAssets`; `create`, `update`, `remove`, `clone`, `refresh` sit in the plain group and return `AdminProduct`, with no "(admin only)" on their lines (unlike `products.query`, which says it). I worked out the rule as "`.admin` only holds twins of calls that go both ways; one-way admin calls stay plain", which conventions.md does say ("Most calls go one way only"), but I hesitated and looked for `products.admin.update` first.
  - `remove` deletes; the `Product` type has `status: 'deleted'` and `deletedAt`, so it may be a soft delete. The task says "delete", so `remove` it is.

## task04 `findProducts`

- Pages: conventions (verbs table: `search`), reference/products, shared-types (`ProductSearchRequest`, `OrderBy`), lists.md ("The same words on every list").
- Call: `products.search({ collectionId, q: text, limit: 20, orderBy: [{ name: 'asc' }] })`, return `items.map(p => p.id)`.
- Guessed / unclear:
  - `SortDirection` is used by `OrderBy` but I did not open its definition; I took `'asc' | 'desc'` from conventions.md and lists.md.
  - conventions.md says `search` is "ranked by how well they match"; `ProductSearchRequest` also takes `orderBy`. I assume `orderBy` replaces the ranking. Not stated.
  - `ProductSearchRequest` has both `q` and a nested `query: { status, productIds, sku, gtin, facetEquals }`. conventions.md says "No other function has 'query' in its name" and that `query` means the standard query, so a field called `query` holding search filters is confusing. I did not need it.
  - Whether `q` matches the name only, or other fields too, is not said. Whether an empty `text` is allowed is not said.
  - The `.slice(0, 20)` is belt and braces; `limit: 20` should be enough.

## task05 `isClaimed`

- Pages: reference/proofs, shared-types (`Proof`, `ProofValues`), proof-claiming-methods.md (whole), proof-ownership-transfer.md (top), proof-product-data-scoping.md (the proof layout and the bicycle example).
- Call: `proofs.get(proofId, { collectionId, productId })` (public). Then: `false` if `claimable === true && virtual === true`; otherwise `true` when `userId` is a non-empty string.
- Guessed / unclear. This is the one I am least sure of:
  - **No page says what an unclaimed proof looks like.** `Proof.userId` is typed `string`, required, with no comment. So by the type, every proof has an owner and the question can't be asked. I guessed that an unclaimed proof comes back with `userId` empty (or missing, despite the type), and wrote the check so it copes with either.
  - **The owner field has two names in the docs.** The type and `proof-ownership-transfer.md` say `proof.userId` ("Every proof has exactly one owner (`proof.userId`)"). `proof-product-data-scoping.md` says `ownerId` (in the root-columns list and in the bicycle example, `"ownerId": "user_42"`). The reference page for `proofs.query` speaks of following a proof to its `owner`. I went with the type.
  - "Every proof has exactly one owner" contradicts the idea of an unclaimed proof, unless a tag's proof doesn't exist until claimed. If `proofs.get` on an unclaimed tag answers 404, my function throws rather than returning `false`. The docs don't say, so I did not catch the error.
  - The claimable + virtual test is copied from the "Check Claim Status" snippet in `proof-claiming-methods.md`. That snippet calls `proofs.get(proofId)` with one argument, which is not the SDK 3 signature, so the page is out of date and I can't tell how far to trust it. An owner who marks a proof `claimable` for an open release (ownership-transfer guide) presumably still owns it, which is why I did not treat `claimable` alone as "unclaimed".
  - `proof-claiming-methods.md` is two versions of the same guide joined end to end (two "Overview of Claiming Methods" sections, two "Last Updated" footers), and several of its examples don't match the reference: `product.admin?.allowAutoGenerateClaims` read from the public `products.get`, `proofs.create({ id, admin: true, data: { claimable, virtual } })` against a `ProofCreateRequest` with no `id` and `admin` as an object, `serialNumber.generate` (no such namespace in the index), `collections.update('id', {…})`, `claimed.data.seatNumber` with `data` optional, `error.errorCode` where conventions.md says the code is `error.code`. None of that affected my code, but it is the page the proofs reference sends you to first.
  - `proofs.get` has an `include?: string[]` option with no list of what can be included.

## Across the group

- The conventions page did what it promises: after reading it I guessed `get`, `list`, `update`, `remove` and `search` correctly before opening the reference.
- The reference signatures were enough to write tasks 01 to 04. What they lack is a line of meaning on fields: `Product` and `Proof` are bare field lists, and both of my real doubts (which image is the main one, which field says "claimed") are questions about meaning, not shape.
- shared-types.md is too long to read whole; I searched it for headings. It worked, but an agent without a search tool would struggle.
