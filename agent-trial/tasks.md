# SDK 3 agent trial: 20 tasks

Each answer is one file, `answers/taskNN.ts`, exporting exactly the functions named.
"Admin" means the caller is signed in as the business's admin. Everything else is a public visitor.
The app in these tasks has the id `repairs`.

## Group A: products, proofs, search

**task01** `productCard(collectionId: string, productId: string): Promise<{ name: string; image: string | null }>`
A public product page. Fetch the product and return its name and its main image's URL (null when it has none).

**task02** `allProductNames(collectionId: string): Promise<Array<{ id: string; name: string }>>`
Every product in the collection, not just the first page.

**task03** `renameAndRetire(collectionId: string, productId: string, newName: string, retiredProductId: string): Promise<void>`
Admin. Change the first product's name, and delete the second product.

**task04** `findProducts(collectionId: string, text: string): Promise<string[]>`
A visitor types into a search box. Return the ids of up to 20 matching products, sorted by name A to Z.

**task05** `isClaimed(collectionId: string, productId: string, proofId: string): Promise<boolean>`
Fetch one proof (an individual item of a product) and say whether somebody has claimed it (it has an owner).

## Group B: app data and queries

**task06** three functions:
- `openRepair(collectionId: string, productId: string, fault: string): Promise<string>`: admin. Create an app record of type `repair`, attached to the product, holding `{ fault, status: 'open' }`. Return the new record's id.
- `closeRepair(collectionId: string, recordId: string): Promise<void>`: admin. Set that record's status to `closed`, keeping its fault.
- `deleteRepair(collectionId: string, recordId: string): Promise<boolean>`: admin. Delete the record. Return whether the API says it was deleted.

**task07** `openRepairs(collectionId: string): Promise<Array<{ id: string; fault: string }>>`
Admin. Every `repair` record of the app whose status is `open`, newest first, across all pages. The filtering is done by the API, not in the browser.

**task08** `ordersByStatus(collectionId: string, since: Date): Promise<Record<string, number>>`
Admin. How many shop orders are in each status, counting only orders created on or after `since`. One call: the API does the counting.

**task09** `bestSellers(collectionId: string): Promise<Array<{ productId: string; quantity: number }>>`
Admin. The 5 products with the most units sold on paid orders, biggest first. One call: the API does the adding up.

**task10** two functions:
- `getOpeningMessage(collectionId: string): Promise<string>`: public. The app keeps a setting called `openingMessage` in its configuration for the collection. Return it, or `''` when it isn't set.
- `setOpeningMessage(collectionId: string, message: string): Promise<void>`: admin. Save that setting without losing the app's other settings.

## Group C: people and business features

**task11** `ensureContact(collectionId: string, email: string, name: string): Promise<string>`
Admin. Find the contact with this email. If there is none, create one with this email and name. Return the contact's id.

**task12** `cancelNextBooking(collectionId: string, contactId: string): Promise<boolean>`
Admin. Find this contact's next upcoming booking and cancel it. Return false when they have none.

**task13** two functions:
- `membershipState(collectionId: string, contactId: string): Promise<'none' | 'active' | 'ended'>`: admin. Whether the contact has a membership, and whether it is active now.
- `endMembership(collectionId: string, membershipId: string): Promise<void>`: admin. Cancel that membership.

**task14** `loadProduct(collectionId: string, productId: string, isAdmin: boolean)`
One screen is used by both visitors and admins. Fetch the product as an admin when `isAdmin` is true and as a visitor when it is false, and return it. Use whatever the SDK offers for this rather than writing the branch yourself. Let the return type be inferred.

**task15** `signIn(clientId: string, email: string, password: string): Promise<string>`
A customer signs in with their email and password using the business's own sign-in set-up (`clientId` identifies it). Return the signed-in user's id.

## Group D: functions, live updates, analytics, files, languages

**task16** `quote(collectionId: string, size: number): Promise<number | null>`
Call the app's server function named `quote` with the input `{ size }`. It answers `{ price: number }`. Return the price. If the API answers "not found", return null; let any other error through.

**task17** `watchCards(collectionId: string, reload: () => void): () => void`
Call `reload` whenever an app record of type `cards` changes in this collection. Return a function that stops listening.

**task18** `trackView(collectionId: string, productId: string): Promise<void>`
Record a page-view event for this product in the business's analytics.

**task19** two functions:
- `attachPhoto(collectionId: string, productId: string, file: File): Promise<string>`: admin. Upload the photo as an asset of the product. Return its URL.
- `productPhotos(collectionId: string, productId: string): Promise<string[]>`: public. The URLs of the product's assets.

**task20** `toFrench(collectionId: string, texts: string[]): Promise<string[]>`
Translate the texts into French using the business's translations, in the same order.

## Added for 3.0.0-alpha.17: the assistant, and who may call what

One extra task for each group (A gets task21, B task22, C task23, D task24).

**task21** `askAssistant(collectionId: string, question: string): Promise<string>`
Admin, on a server. Send one question to a model and return the text of its answer. No streaming.

**task22** two functions:
- `mySessions(collectionId: string): Promise<string[]>`: a signed-in visitor. The ids of their own saved assistant conversations (the first page is enough).
- `forgetSession(collectionId: string, sessionId: string): Promise<void>`: the same visitor deletes one of them.

**task23** `renameIfAllowed(collectionId: string, productId: string, name: string, isAdmin: boolean): Promise<'saved' | 'not-allowed'>`
One screen is used by visitors and admins, and it has a rename button. Rename the product. When the person is not an admin, return `'not-allowed'` and send nothing to the API.

**task24** `podcastReady(collectionId: string, podcastId: string): Promise<boolean>`
Admin. A podcast is being generated. Say whether it has finished successfully.
