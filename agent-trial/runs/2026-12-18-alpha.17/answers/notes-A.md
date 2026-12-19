# Notes, group A (tasks 01 to 05, and 21)

Nothing was compiled or run. Every signature below is as printed in `docs/reference/*.md`.

Pages read for all tasks: `llms.txt`, `docs/conventions.md`, `docs/reference/index.md`, `docs/guides.md`,
`docs/lists.md`, `docs/reference/products.md`, `docs/reference/proofs.md`, `docs/reference/ai.md`, and
parts of `docs/reference/shared-types.md` (Product, ProductKey, ProductSearchRequest, Proof, ProofValues,
AssetRef, Asset, ListOptions, OrderBy, DateRange, Deleted), `docs/reference/_setup.md` (`each`, `all`),
`docs/proof-claiming-methods.md` ("Is this proof claimed?"), `docs/ai.md` (start and "Responses API"),
and grep hits in `docs/upgrading-to-3.md`.

## task01 productCard

- Call: `products.get(productId, { collectionId })`, then `product.heroImage?.url ?? null`.
- Pages: reference/products.md (`products.get`), shared-types.md `Product` and `AssetRef`.
- Clear. `Product.heroImage` is commented "The product's main image; null when it has none", which is the
  task's wording almost exactly. `AssetRef.url` is a `string`.
- Small guess: `heroImage` is `AssetRef | null` and also optional (`?`), so it may be missing as well as null.
  `?.` and `?? null` cover both. I returned `url` (the original file), not `thumbnail`.
- Not used: `ProductWriteInput.heroImage` may be a URL string or `{ url }`, but that is the write shape
  only; the read type is always `AssetRef`. A reader who lands on `ProductWriteInput` first (it is on the
  products page, while `Product` is on shared-types) could think a read can return a plain string.

## task02 allProductNames

- Call: `each((cursor) => products.list({ collectionId, limit: 200, cursor }))`, collecting `{ id, name }`.
- Pages: lists.md ("Walking every page"), reference/_setup.md (`each`, `all`), reference/products.md.
- Choice between `all` and `each`: lists.md says "`all` stops at 10,000 items ... At the limit it returns
  the first 10,000 and throws nothing". The task says "Every product", so a silent stop would be wrong for
  a big collection. I used `each`, "which has no limit". `all(...)` would be one line shorter and is
  probably what most people write; the silent cut-off is the reason I did not.
- Guess: `limit: 200`. conventions.md says "50 unless you say, at most 200"; lists.md says "each list has
  its own maximum" and "200 on many, 1,000 at the top". The products page does not give products.list's
  maximum. lists.md says asking for more than the maximum just gives the maximum, so 200 is safe either way.
- Mild contradiction: conventions.md "at most 200" (stated for every list) against lists.md "each list has
  its own maximum ... 1,000 at the top".
- `id` comes from `ProductKey` (`Product extends ProductKey`), which is a separate section; fine once found.
- `each` and `all` are not in the reference index's namespace list; they are only on `_setup.md` and in
  lists.md. I found them through lists.md.

## task03 renameAndRetire

- Calls: `products.admin.update(productId, { collectionId, name: newName })`, then
  `products.admin.remove(retiredProductId, { collectionId })`.
- Pages: conventions.md (verbs table, arguments, the example `products.admin.update(productId, { collectionId, name })`),
  reference/products.md.
- Clear. `ProductUpdateRequest = Partial<Omit<ProductWriteInput, 'id'>>`, so `name` alone type-checks, and
  conventions says `update` "changes the fields given, and only those".
- Guess: order and atomicity. I run the two calls one after the other (rename first, as the task lists
  them). If the delete fails the rename has already happened; the docs show no way to do both in one call.
- I did not check the `Deleted` answer (`{ id, deleted: true }`), since the task returns `void` and a
  failure throws.

## task04 findProducts

- Call: `products.search({ collectionId, q: text, limit: 20, orderBy: [{ name: 'asc' }] })`, map to `id`.
- Pages: reference/products.md (`products.search`), shared-types.md `ProductSearchRequest`, `OrderBy`;
  lists.md ("The same words on every list"); upgrading-to-3.md line 228 has nearly this exact call.
- Public `products.search`, not `products.admin.search`, because the caller is a visitor.
- Ambiguity: conventions.md's verbs table says `search` reads "ranked by how well they match". The task
  wants name A to Z. I assumed `orderBy` replaces the ranking and still returns only matching products;
  no page says what happens to relevance when `orderBy` is given.
- Ambiguity: "up to 20 matching products, sorted by name" could mean "the 20 best matches, then sorted" or
  "the first 20 by name among all matches". One call can only do the second, so that is what this does.
- Naming trap: `ProductSearchRequest` has a field called `query` (the other filters) while conventions.md
  says "No other function has 'query' in its name" and `query` means the standard query. The search text is
  `q`, not `query`. Easy to get wrong.
- `'name'` is in the `orderBy` field union, so `[{ name: 'asc' }]` type-checks. `SortDirection` I did not
  open; I assumed `'asc' | 'desc'` from conventions.md ("`orderBy: [{ field: 'asc' | 'desc' }]`").
- Empty `text`: I pass it through as `q: ''`. Not documented whether an empty `q` matches everything or
  is refused.

## task05 isClaimed

- Call: `proofs.get(proofId, { collectionId, productId })`, then
  `!(proof.claimable === true || proof.values?.claimable === true)`.
- Pages: reference/proofs.md, shared-types.md `Proof`, `ProofValues`, proof-claiming-methods.md
  "Is this proof claimed?".
- The task's own wording ("it has an owner") points at `userId`, and the `Proof` type comments `userId` as
  "The owner's login id". The guide says the opposite test is right: "**Do not use `userId` as the test.**
  It is missing on some unclaimed proofs and filled in on others", and "Check `claimable`. A proof is open
  to claim when `claimable` is `true`. Anything else means it has an owner." I followed the guide. Without
  opening that guide (it is one of four linked from the proofs page) I would have written
  `Boolean(proof.userId)`, which is wrong for pre-made and released proofs.
- Added the old-data test from the same guide's last paragraph ("a page that must handle old data can test
  `proof.claimable === true || proof.values?.claimable === true`"). The guide's main example tests only
  `proof.claimable`. This is a judgment call; for current data both give the same answer.
- Contradiction inside the docs: the guide says of the unclaimed stand-in "It has no `userId`, no `values`
  and no `createdAt`. The `Proof` type lists those as always present". The `Proof` type on shared-types.md
  lists all three as optional (`userId?`, `values?`, `createdAt?`). One of the two is out of date.
- Contradiction: `Proof.claimable` is commented "`true` while the proof is open to claim: nobody owns it
  yet", but the guide's table has "A proof its owner has released for anyone to claim": `claimable: true`,
  `userId` "still the owner who released it". So claimable does not strictly mean nobody owns it. I treat
  a released proof as not claimed, as the guide does.
- A 404 (`NOT_FOUND`, an id that is not a proof or code of the product) is let through as a throw; the task
  does not say what to return for it.
- Caching: the guide says "The SDK keeps a proof read for 30 seconds", so the answer can be up to 30 seconds
  stale right after a claim. I did not clear the cache; the task does not ask for it and I did not look up
  the call that does.
- The `proofs.get` description ("Retrieves a single Proof by Collection ID, Product ID, and Proof ID. Both
  public and admin endpoints now include productId in the path") reads like older prose and does not say
  "public", unlike `products.get`. conventions.md's rule (no `.admin` means public) settles it.

## task21 askAssistant

- Call: `ai.chat.responses.admin.create({ collectionId, input: question, stream: false })`, return
  `output_text`.
- Pages: reference/ai.md, docs/ai.md (the "Which API for which job" box, "Responses API", "Streaming Responses").
- Why this call: ai.md says "`ai.chat.responses`: the default for new work" and "New AI features: start
  with `ai.chat.responses.admin.create(...)`". The alternatives were `ai.chat.completions.admin.create`
  ("only to drop into existing OpenAI-style code") and `ai.agent.admin.run` (a tool loop; its `finalText` is
  `string | null`, and it is more than "send one question to a model").
- Main difficulty: the reference gives one signature,
  `Promise<ResponsesResult | AsyncIterable<ResponsesStreamEvent>>`, with no overload on `stream`. The guide's
  examples read `response.output_text` straight off the result, which would not compile in strict
  TypeScript against that union. With no casts allowed I narrowed with `'output_text' in result` and throw
  if it is somehow a stream. If the real SDK does have overloads keyed on `stream`, the narrowing is
  harmless. I could not tell from the docs which is true.
- Guess: `stream: false` is passed explicitly. ai.md says "If you omit `stream: true`, the same method
  returns the final `ResponsesResult` object", so leaving it out would do too.
- Guess: no `model`. `ResponsesRequest.model` is optional, and one ai.md example (the streaming one) leaves
  it out, so I assumed the server has a default. Other examples pass `'google/gemini-2.5-flash'`, while
  `ResponsesResult.provider` is typed as only `'openai'` and `AIModel.provider` as `'gemini' | 'openai'`;
  these do not agree with each other.
- "On a server": ai.md's quick start shows `initializeApi({ ..., apiKey: process.env.SMARTLINKS_API_KEY })`
  with the comment "Required for admin endpoints". The task says to assume the SDK is initialised, so I
  did nothing about it.
- I did not handle `status: 'failed' | 'incomplete'` on the result; `output_text` is typed as always a
  string, and a failed call is assumed to throw `SmartlinksApiError`.
- Minor: the reference lists the function under `ai.chat.responses.admin` (admin after the group), which
  matches conventions.md, but ai.md's box names it `ai.chat.responses` without `.admin`.
- The ai reference page is very long (about 1,900 lines, mostly PDF and guide types); the one type needed
  (`ResponsesResult`) is near the end.
