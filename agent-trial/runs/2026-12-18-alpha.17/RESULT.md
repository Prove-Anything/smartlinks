# Agent trial: SDK 3.0.0-alpha.17, 2026-12-18

**24 of 24 answers type-check first time**, with no `any`, casts or ts-ignore. Four fresh agents, six
tasks each (the original 20 plus tasks 21 to 24), reading only `llms.txt`, `README.md` and `docs/`.

This is the first run since `.admin` came to mean "needs an admin sign-in" everywhere, the `ai` calls
took one object, and the docs gaps from the alpha.15 run were fixed.

## What went right

- **Every admin call was written under `.admin`, first time.** At least 19 admin calls across the answers, none
  at the plain level. No agent reported looking in the wrong place, which two did in the alpha.15 run.
- **The admin switch was found and used** (`products.adminIf(isAdmin).get`), and the task that must send
  nothing for a visitor (task23) was written as `if (!isAdmin) return …; products.admin.update(…)`.
- **The error class was found by all who needed it** (`SmartlinksApiError`, `isNotFound()`).
- **The new shapes were guessed right:** `functions.call(name, { collectionId, appId, body })`,
  `realtime.onChange({ collectionId, where }, fn)`, `translations.resolve({ … })`,
  `ai.podcasts.admin.getStatus(id, { collectionId })`, `ai.sessions.remove(id, { collectionId })`.

## Answers that pass but deserve a look

- **task05** tests `claimable`, not `userId`, because one guide says to. The type's comments and that
  guide disagree on what `claimable` means for a released proof.
- **task13** `endMembership` calls `memberships.admin.cancel` (ends at the period end). The docs do not
  say how `cancel(…, { atPeriodEnd: false })` differs from `memberships.admin.end`.
- **task16, task17, task20** had to pick a side (`functions.call` or `functions.admin.call`, `onChange`
  or `onStaffChange`, `resolve` or `lookup`) because the task did not say who was calling. That is the
  task sheet's fault as much as the docs'.
- **task21** narrows `ai.chat.responses.admin.create`'s answer with `'output_text' in result`, because
  the call has one signature returning `ResponsesResult | AsyncIterable<…>` whatever `stream` is.

## What the notes found

Checked against the repository unless marked "reported".

**Types and signatures (would change the SDK)**

1. `ai.chat.responses.admin.create` and `ai.chat.completions.admin.create` have no overload on
   `stream`, so the examples in `docs/ai.md` that read `response.output_text` do not compile strictly.
2. Ids are named unevenly: `Contact.contactId`, a membership's `subscriptionId` on `PlanSubscription`,
   the signed-in user's `uid` beside `userId` elsewhere. (reported)
3. `authKit` takes `clientId` in a row in `login` and by name in other calls. (reported)
4. `assets` calls take a nested `scope: { type, … }`, against "one object, flat". (reported)
5. `ProductSearchRequest` has both `q` and a field named `query`. (reported)

**Docs that contradict the SDK**

6. `docs/app-data-storage.md` says "There is no `appConfiguration.admin.setConfig`" (there is, and its
   own examples call it), and that an empty admin read throws on a 204 (it answers `{}` since alpha.17).
7. `docs/proof-claiming-methods.md` says the `Proof` type lists `userId`, `values` and `createdAt` as
   always present (they are optional since alpha.17).
8. `docs/assets.md` still names `publicUploadWithToken`.
9. `docs/server-functions.md` is headed "SmartLinks SDK 2.x".
10. `each` and `all` are not in the reference index; they are only in `lists.md` and `_setup.md`.
11. The largest page size is given differently on different pages (200 in `conventions.md`; other
    figures per list). (partly checked)
12. `docs/ai.md` says nothing about sessions, and `ai.sessions.remove` does not say who may call it.
13. `docs/bookings.md` shows `failures: [{ bookingId, reason }]`; the type is said to differ. (reported)
14. The generated `adminIf` examples name functions one side does not have. (reported)

**Behaviour the docs leave open**

15. Whether `orderBy` on `search` replaces the ranking.
16. Which statuses count as "paid" (`standard-query.md` and `query-fields.md` list different sets).
17. Save rules differ by call and are stated one call at a time: `appConfiguration.admin.setConfig`
    merges, `userAppData.setConfig` replaces, `app.records.admin.update` replaces `data`.

## Limits

- The agents ran on the same model as the session that set the trial. A weaker model may do worse.
- The tasks give each function's signature, and 24 tasks touch 15 of the namespaces.
- Nothing was run against a live API: a passing answer is not proof the call does what was asked.
- Items marked "reported" are the agents' words and were not checked.

## Scored again against 3.0.0-alpha.18

23 of 24. task19 passes `scope: { type, collectionId, productId }` to `assets.admin.upload`, which alpha.18 lays
flat (`{ collectionId, productId, file }`). That is the intended change, and the upgrade tool rewrites it. The
score above is the run as written, against alpha.17.
