# Notes, group C (tasks 11 to 15 and 23)

Nothing was compiled or run. Every signature below is as the reference pages print it.

Read for all tasks: `llms.txt`, `docs/conventions.md`, `docs/reference/index.md`, `docs/guides.md`, `agent-trial/tasks.md`.

## task11 `ensureContact`

- Pages: `docs/reference/contacts.md`; `docs/reference/shared-types.md` (`Contact`).
- Call: `contacts.admin.upsert({ collectionId, email, displayName: name })`, returning `.contactId`.
- Why: the reference says of `contacts.admin.create`: "To avoid a duplicate when the person may already be there, use `contacts.admin.upsert`", and of `upsert`: "Find the contact with this email (or, failing that, this phone), or create one from what is given". That is the task in one call, so I did not write `resolve` + catch 404 + `create`.
- Guessed: **which field "name" is.** `Contact` has `firstName`, `lastName` and `displayName` and no `name`. I used `displayName` ("The name to show."). `authKit`'s `UpsertContactRequest` does have a `name` field, which made me look twice for one on contacts.
- Ambiguous: the id field is `contactId`, not `id`. Conventions say a delete answers `{ id, deleted }` and most other things in the pages I read (`Booking`, `PlanSubscription`, `Plan`) use `id`; `Contact` is the odd one. Easy to get wrong without opening shared-types.
- Ambiguous: `contacts.admin.resolve` says "A deleted contact is found too: check its `deletedAt`". `upsert` does not say whether a deleted contact with that email counts as "already there". If it does, this function returns the id of a deleted contact. I did not check `deletedAt` because I could not tell what the right repair would be.
- Small: the `contacts.adminIf` text gives `contacts.adminIf(isAdmin).upsert(…)` as its example, but the public `upsert` answers `{ ok, contactId }` and the admin one a whole `Contact`, and they take different inputs. "The same name and the same arguments" (conventions, Admin and public) is not quite true here. Both do have `contactId`, so it works.
- Small: two public "upsert a contact" calls exist, `contacts.upsert` and `authKit.upsertContact`. Not needed here, but I had to rule them out.

## task12 `cancelNextBooking`

- Pages: `docs/reference/bookings.md`; `docs/bookings.md` ("Booking statuses" table, "API reference" table); `docs/lists.md`; `docs/reference/_setup.md` (only the `each` signature).
- Calls: `bookings.admin.list({ collectionId, appId: 'repairs', contactId, from: now, orderBy: [{ startsAt: 'asc' }], limit: 50, cursor })` walked with `each`, then `bookings.admin.cancel(bookingId, { collectionId, appId: 'repairs' })`.
- Guessed: **`appId`.** The function is given no app id and every bookings call needs one. I used `'repairs'` from the task sheet's "The app in these tasks has the id `repairs`". If bookings live under a separate Bookings app, this is wrong and the function cannot know.
- Guessed: **what "upcoming" means.** I took it as: starts after now, and status `held`, `pending` or `confirmed` (the three the statuses table says hold a place before the event; also the default set of `bookings.admin.message`: "Statuses default to held, pending and confirmed"). I left `waitlisted` out ("holds nothing until confirmed"). Arguable either way.
- Ambiguous: `from` is "Bookings overlapping [from, to)" (`BookingListQueryParams`), so a booking already under way comes back. I skip it in code by comparing `startsAt` with now. There is no "starts on or after" list filter that I could find.
- Ambiguous: the list's `status?: string` takes one status. Nothing says whether it takes several (comma list, array) or a "not cancelled" value, so I filter statuses in code and page with `each` in case the first page is all cancelled ones. `bookings.admin.query` with a `where` would have filtered on the server, but I did not open `standard-query.md`/`query-fields.md` since the list plus a loop was enough and I was sure of its types (`QueryResult` items are not typed as `Booking`, as far as the reference shows).
- Ambiguous: `bookings.admin.list` answers `ListResult<Booking>`, not `ListResult<AdminBooking>`, although `admin.get`/`admin.cancel` answer `AdminBooking`. Did not matter here.
- Contradiction: `BookingListOptions` omits `sort`, but its parent's comment still says "Default 'starts_at:asc'" in the server-function spelling; the list's own text says "earliest start first unless you say". I passed `orderBy` explicitly so the default does not matter.
- Contradiction (small): `docs/bookings.md` line 571 shows `failures: [{ bookingId, reason }]`, the reference type `MessageBookersResult` says `{ bookingId, error }`. Not used.
- Not known: whether `bookings.admin.cancel` refunds a paid booking by default (`refund?: 'full' | 'none' | number`; the slot cancel says "'full' by default", the booking cancel says nothing). I passed no `refund` or `reason`.
- `limit: 50` is the documented default written out; `each`'s callback is `(cursor?: string) => Promise<ListResult<T>>` per `_setup.md`.

## task13 `membershipState`, `endMembership`

- Pages: `docs/reference/memberships.md`; `docs/memberships.md` (the status table, "The business's side").
- Calls:
  - `memberships.admin.list({ collectionId, contactId, live: true, limit: 1 })`, then if empty `memberships.admin.list({ collectionId, contactId, limit: 1 })`.
  - `memberships.admin.cancel(membershipId, { collectionId })`.
- Guessed: **"active now" = `live`.** `PlanSubscription.live` is "trialing, active, past_due or cancelling: the plan's grants apply". So a `cancelling` or `past_due` membership reports `'active'`, and `unpaid` (not live, but not `ended` either) reports `'ended'`. If the task meant `status === 'active'` literally, this differs. The return type has no value for "unpaid", so I had to fold it somewhere.
- Guessed: a contact with one ended and one live membership is `'active'`; I ask for live ones first rather than looking at the newest only.
- Ambiguous, the main one: **"Cancel that membership" in a function called `endMembership`.** The SDK has both `memberships.admin.cancel` ("Cancel at the end of the paid period (default), or now with `atPeriodEnd: false`") and `memberships.admin.end` ("End now. A paid one is stopped in Stripe at once"). I followed the task's verb and used `cancel` with its default, so the membership stays live until the period ends. The other reading is `memberships.admin.end(membershipId, { collectionId })`. I also could not tell from the pages how `cancel(…, { atPeriodEnd: false })` differs from `end`.
- Naming: the task says "membership id", the SDK's argument is `subscriptionId` ("One membership by its subscription id"). I took them as the same thing. The namespace is `memberships` but the type is `PlanSubscription` and the id is a subscription id: three words for one thing.
- Not found: an admin call for "this contact's membership" directly. The guide lists `memberOf({ contactId | userId })` under `ctx.sl.memberships` (server functions) only; there is no `memberships.admin.memberOf` in the reference, so a filtered list it is.
- Small: the `memberships.adminIf` text gives `memberships.adminIf(isAdmin).get(…)` and "always public is `memberships.get(…)`", but there is no public `memberships.get`. The generated example names a function the public side does not have.
- A membership made for a `userId` with no `contactId` (`contactId: string | null`) would not be found by a contact filter. Nothing I can do with only a contact id.

## task14 `loadProduct`

- Pages: `docs/conventions.md` ("A screen that serves staff and visitors alike"); `docs/reference/products.md`.
- Call: `products.adminIf(isAdmin).get(productId, { collectionId })`. Inferred return: `Promise<Product | AdminProduct>` (conventions: "`adminIf(isAdmin)` answers `Product | AdminProduct`").
- Nothing guessed. The conventions page gives this exact line.
- One doubt I could not check without a compiler: `adminIf(isAdmin: boolean)` returns `typeof admin | typeof products`, and calling `.get` on that union relies on TypeScript resolving a call on a union of two functions with the same parameters. It should, and the docs say it is the intended use.

## task15 `signIn`

- Pages: `docs/reference/authKit.md`; `docs/auth-kit.md` (the login example and "Handling `MFA_REQUIRED`", found by search, not read end to end: the page is long).
- Call: `authKit.login(clientId, { email, password })`, returning `session.user.uid`.
- Ruled out: `auth.login` ("Platform sign-in for the people who run a collection"). The index line for `authKit` ("Namespace containing helper functions for the new AuthKit API") does not say it is the customers' sign-in; I got there from the guides line "Signing people in: email, social, phone…" and the word `clientId`. An index line saying "sign customers in through the business's own sign-in" would have made it one step.
- Convention break noticed: `authKit.login(clientId, …)` puts `clientId` first, positionally, though it is not "the id of the thing the call is about" in the way conventions describe, and elsewhere in the same namespace it is named (`authKit.upsertContact({ clientId, … })`, `listTrustedDevices({ clientId })`). The same id is also called `authKitId` in `authKit.get(authKitId)` and the admin calls. I assumed `clientId` and `authKitId` are the same value.
- The user's id is `uid` on `AuthKitUser`, where `AuthKitInviteResponse` and contacts call it `userId`. Had to read the type to find it.
- Guessed: what to do about a second step and unverified emails. `login` throws `MFA_REQUIRED` (403) when the kit asks for a second step; I let it through, as the task has no way to return a challenge. `AuthLoginResponse.token` is optional and there are `requiresEmailVerification` / `accountLocked` flags, so a response can come back with a `user` but (I think) no session. I return `user.uid` regardless; the task asks only for the id. Whether `user` is ever missing on such a response the type says no (`user: AuthKitUser` is required).
- I relied on the guide's "bearer token is adopted automatically" (said of `mfaChallengeVerify`: "behaves like login() on success") to mean `login` itself stores the token, so I did nothing with `session.token`. But the guide's own login example says "session.token — store this; pass to initializeApi for subsequent calls". Those two sentences pull in different directions.

## task23 `renameIfAllowed`

- Pages: `docs/conventions.md` (Admin and public); `docs/reference/products.md`; `docs/errors.md` (the `ADMIN_REQUIRED` paragraph, by search).
- Call: `if (!isAdmin) return 'not-allowed'`, else `products.admin.update(productId, { collectionId, name })`.
- Why: conventions say it outright: "A function only the admin side has is not for the switch: write `if (isAdmin) await products.admin.update(…)`, so a visitor is never offered it. The types refuse it through `adminIf`." So `products.adminIf(isAdmin).update` would not compile under strict types, and the alternative of calling it and catching `ADMIN_REQUIRED` needs a cast. The plain branch also meets "send nothing to the API".
- Nothing guessed. Other errors from `update` (a 404, a 403 from the server for a signed-in non-admin whose `isAdmin` flag was wrong) are let through rather than mapped to `'not-allowed'`; the task only defines `'not-allowed'` by the flag.
- Note: task14 says "use whatever the SDK offers rather than writing the branch yourself" and task23 needs the branch written by hand. The conventions page explains the difference well; it is the one place where the two looked like they might conflict and didn't.

## Across the tasks

- The reading order worked: conventions, then the index, then one reference page per task was enough for four of six tasks. Guides were needed only for the meaning of statuses (bookings, memberships) and for MFA.
- The reference pages are big for a single lookup (`authKit.md` is about 1,100 lines to find one function and one type). The function list at the top is what I used; the type I needed was far below.
- Types shared across namespaces (`Contact`, `Product`, `ListOptions`) are on `shared-types.md`, which is too large to read whole; I searched it by heading. `Contact` being there rather than on `contacts.md` cost one extra lookup.
