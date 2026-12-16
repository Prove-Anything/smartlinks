# Notes: Group C (task11 to task15)

Nothing was run or compiled. Only `llms.txt` and pages under `docs/` were read. I did not open the
other agents' files in `answers/`.

## Read once, used for every task

1. `llms.txt`
2. `docs/conventions.md` (whole)
3. `docs/reference/index.md` (whole)

After those two pages the call shapes for task14 and task15 were already guessable; the reference page
only confirmed them. Tasks 11 to 13 needed the namespace page plus a guide, and task11 still ended in a
guess.

---

## task11 `ensureContact`

**Pages, in order**

1. `docs/reference/contacts.md`
2. `docs/reference/shared-types.md` (the `Contact`, `ListOptions`, `ListResult`, `DateRange`, `Deleted` part only, found by searching for `interface Contact`)
3. `docs/contact-search.md`
4. A search across `docs/` for `contacts.resolve|upsert|create`, which led to `docs/API_SUMMARY.md` (contacts section), `docs/server-functions.md` (the `contacts.upsert` paragraph) and `docs/upgrading-to-3.md` (rename table)
5. `docs/members.md`
6. `docs/overview.md` ("Error Handling") and `docs/upgrading-to-3.md` ("Errors"), then `docs/reference/errors.md`, to learn what `SmartlinksApiError` carries

**Calls chosen**

- `contacts.resolve({ collectionId, email })`, with a 404 `SmartlinksApiError` (or an empty answer) taken as "none"
- `contacts.create({ collectionId, email, displayName: name, … })`

**Guessed, ambiguous, contradicted, missing**

- **What `contacts.resolve` does when nobody has the email is not written anywhere.** `reference/contacts.md` gives it no description at all, only the signature (`Promise<ContactResponse>`, not nullable). `conventions.md` says `get` answers 404 when there is none, but says nothing of the kind for `resolve`. I guessed a 404 and also guarded against a null answer. This is the biggest guess in the group.
- **Whether `resolve` matches the email exactly** (case, a secondary email in `emails[]`) is also not said. `contacts.search({ email })` is documented as a *partial* match, which is why I did not use it.
- **`contacts.upsert` could be the intended call and I can't tell.** In the SDK reference it has no description. The only description of an upsert on contacts is the server-function one (`ctx.sl.contacts.upsert` in `server-functions.md`): finds by email or creates, fills only empty fields, returns `{ contactId, created }`. The browser `contacts.upsert` returns `ContactResponse` and the conventions table says an upsert "changes it if one with the same key exists", which would rename an existing contact. The task says not to touch an existing one, so I did find-then-create. If the browser `upsert` also only fills empty fields, it would be one call and race-safe, but nothing says so.
- **`ContactCreateRequest` as documented forces eight fields.** It is `Omit<Contact, "contactId" | "orgId" | "createdAt" | "updatedAt" | "deletedAt" | "erasedAt">`, and in `Contact` the fields `userId`, `firstName`, `lastName`, `displayName`, `company`, `email`, `phone` (all `string | null`) and `customFields` are not optional. So I passed every one, with `null` and `{}`. This is contradicted by the one example of `contacts.create` in the docs (`API_SUMMARY.md`, under `linkLogin`): `contacts.create({ collectionId, userId, source: 'my-service' })`, which would not type-check against the documented type. I trusted the generated type. If the real type is looser, my call still compiles; if `null` is not accepted for these on create at run time, it breaks.
- **Which field takes "name".** `Contact` has `firstName`, `lastName` and `displayName`. No page says which to fill when you have one name string. I put it in `displayName` and left the other two null.
- **`Contact` is not on the contacts page.** `reference/contacts.md` says `ContactResponse = Contact` and stops; there is no "Uses [Contact](shared-types.md#contact)" line under the functions that return it (other functions on the page have "Uses" lines). I had to search for it.
- **`API_SUMMARY.md` has wrong text under most contacts functions.** `create` carries `queryFields`' description; `get`, `update`, `remove`, `resolve`, `upsert`, `publicUpsert`, `publicGetMine`, `publicUpdateMine` all carry `search`'s description and example; `erase` carries `publicGetSchema`'s; `getUser` carries `linkLogin`'s; `list` is shown returning `void`. A function with no comment of its own seems to inherit the one before it. For `resolve` this is actively misleading: it reads as if `resolve` were a search.
- **`SmartlinksApiError` is not in the reference.** `overview.md` says "Errors are described on reference/errors.md", but that page is the `errors.report` namespace. The class's fields (`statusCode`, `errorCode`, `details`, `requestId`, `isNotFound()`) are only in `overview.md` and `upgrading-to-3.md`. That it is importable from the package root I took from an example in `auth-kit.md`.
- Smaller: `contact-search.md` says default limit 20, max 100, while `conventions.md` says 50 and 200 for every list; it points at `src/types/contact.ts` for the `Contact` shape (source, which I may not read); `members.md` still uses SDK 2 calls (`SL.contact.publicGetMine(collectionId)`). The `linkLogin` example reads `err.statusCode` on an untyped `catch` variable, which strict TypeScript refuses.

**Reading before I felt sure:** I never did. About 6 pages and one cross-docs search, and the not-found behaviour of `resolve` is still a guess.

---

## task12 `cancelNextBooking`

**Pages, in order**

1. `docs/reference/bookings.md` (whole)
2. `docs/bookings.md` (whole)
3. `docs/reference/shared-types.md` (`OrderBy`, `SortDirection`, `ListOptions`, `ListResult`)

**Calls chosen**

- `bookings.list({ collectionId, appId: 'repairs', contactId, from: new Date(), orderBy: [{ startsAt: 'asc' }], limit: 50, cursor })`, paged
- `bookings.admin.cancel(bookingId, { collectionId, appId: 'repairs' })`

**Guessed, ambiguous, contradicted, missing**

- **`appId`.** Every bookings call needs one and the task's signature has none. I used `'repairs'` because `tasks.md` says that is the app in these tasks. This comes from the task sheet, not the docs.
- **What `from` and `to` filter on is not written.** `BookingListQueryParams` lists them with no comment. The guide's `bookings.mine({ collectionId, appId, from: new Date() })` implies "starting from now", so I used it, and also check `startsAt >= now` in the browser in case `from` compares against `endsAt`.
- **Whether `status` takes several statuses** (it is typed `string`) is not said, so I could not ask the API for "held, pending, confirmed or waitlisted" in one filter. I filter out `cancelled`, `completed` and `no_show` in the browser and page until one is found. `bookings.query` with `where` could probably do this on the server, but its rows are untyped (`QueryResult`), and I'd have needed `queryFields` at run time to know the field names.
- **Is a `waitlisted` booking an "upcoming booking"?** The status table says it holds no place. I count it (cancelling it takes the person off the list). A judgment call on the task, not a docs fault.
- **Admin cancel's default refund is not stated.** `bookings.slots.cancel` says "'full' by default"; the guide says the booker's own cancel follows `ownerCancelRefund`; for `bookings.admin.cancel` it says only "Staff choose: refund: 'full' | 'none' | 500". I passed nothing.
- **Plain `bookings.cancel` or `bookings.admin.cancel` for an admin?** The guide is clear on this ("Use the call's twin in `bookings.admin`"), so no guess, but the reference alone would not have told me: `bookings.cancel` is described there without saying it is the public one.
- Sort order: `conventions.md` says lists are newest first unless asked; `BookingListOptions` says earliest start first. I passed `orderBy` explicitly so it doesn't matter. The exception is documented, on the type.
- Not needed, but seen: the guide's `bookings.message` result shows `failures: [{ bookingId, reason }]`, the type says `error`.

**Reading before I felt sure:** two long pages (the bookings guide is about 640 lines). Fairly sure of the types; unsure of `from`.

---

## task13 `membershipState`, `endMembership`

**Pages, in order**

1. `docs/reference/memberships.md` (whole)
2. `docs/members.md` (opened for task11, relevant here)
3. `docs/memberships.md` (whole)

**Calls chosen**

- `memberships.admin.list({ collectionId, contactId, live: true, limit: 1 })`, then the same without `live`
- `memberships.admin.cancel(membershipId, { collectionId })`

**Guessed, ambiguous, contradicted, missing**

- **`live` is never defined.** It is a field on `PlanSubscription` and a list filter, with no comment on either. The guide says "check `live`" and its status table has an "Access" column; I took `live` to be that column (trialing, active, past_due, cancelling). So "active now" in my answer means `live`, not `status === 'active'`.
- **Cancel or end.** The task's function is called `endMembership` and its text says "Cancel". The SDK has both `memberships.admin.cancel` (at the end of the paid period by default, or now with `atPeriodEnd: false`) and `memberships.admin.end` ("End now"). I followed the word "Cancel" and the default. The docs are clear here; the task is what's ambiguous.
- **`contactId` filter and sign-in-only members.** `PlanSubscription.contactId` is `string | null` and there is a separate `userId`. Nothing says whether a membership a person bought while signed in always carries their contact id. If not, listing by `contactId` would answer 'none' for a paying member.
- **Naming.** The id is `subscriptionId` in every signature, the task says `membershipId`; the guide's "Which word where" paragraph explains this well.
- `members.md` opens with "SmartLinks has no separate 'membership' object", which reads as a contradiction of the `memberships` namespace until you reach `memberships.md`. `SubscriptionStatus`'s description in the reference is cut off mid-word ("no acc").

**Reading before I felt sure:** two pages. Sure of the calls and types; `live` is inferred.

---

## task14 `loadProduct`

**Pages, in order**

1. `docs/conventions.md` ("Admin and public")
2. `docs/reference/products.md` (first 80 lines: functions and `products.admin`)

**Call chosen**

- `products.adminIf(isAdmin).get(productId, { collectionId })`

**Guessed, ambiguous, contradicted, missing**

- Nothing. The conventions page has this exact line, and the reference shows the three overloads and that both `products.get` and `products.admin.get` take the same arguments. The inferred return is `Promise<Product | AdminProduct>`.

**Reading before I felt sure:** one section of one page.

---

## task15 `signIn`

**Pages, in order**

1. `docs/reference/index.md` (to choose between `auth` and `authKit`)
2. `docs/reference/authKit.md` (function list, then `AuthLoginResponse` and `AuthKitUser`, by search)
3. `docs/auth-kit.md` (searched for `authKit.login(` and `MFA_REQUIRED`; read those parts)
4. `docs/members.md` (already open; its "Sign-in" section confirms the auth kit is the business's own sign-in)

**Call chosen**

- `authKit.login(clientId, { email, password })`, returning `session.user.uid`

**Guessed, ambiguous, contradicted, missing**

- **`auth.login` or `authKit.login`.** The index lists both, and `auth` has no description line, so the index alone doesn't say which one is for a business's customers. `clientId` in the task and "AuthKit" in the `authKit` line settled it.
- **The user's id is `uid`, not `id` or `userId`.** Found only by reading `AuthKitUser`. Elsewhere the same value is called `userId` (`Contact.userId`, `PlanSubscription.userId`), so a guess from the conventions would have been wrong.
- `authKit.login(clientId, { … })` puts `clientId` first on its own. It works as "the id of the thing the call is about", but it is the kit's id rather than the id of a stored thing being read, and one function on the same page (`authKit.upsertContact({ clientId, … })`) names it instead. I copied the signature, so no guess.
- `auth-kit.md` says the MFA `trustedDeviceToken` is "the last positional argument", which is SDK 2 wording; the signatures have it in the object. Its lockout example reads `err.errorCode` on an untyped `catch` variable.
- I did not handle `MFA_REQUIRED`, lockout or unverified-email errors: the task asks only for the id, so they are let through.

**Reading before I felt sure:** the reference signature plus two type blocks.

---

## Overall

- **Worked well:** `conventions.md` plus the index. For task14 and task15 the first guess was the right call, and the generated reference types were enough to write strict code.
- **Where it broke down:** functions with no description (`contacts.create`, `get`, `resolve`, `upsert`, `erase`), fields with no comment (`live`, `from`, `to`, `status`), and anything about what a call answers when there is nothing there other than `get`.
- **Roughly how much reading:** 3 shared pages, then 1 to 2 pages per task, except task11, which took 6 and a search.
