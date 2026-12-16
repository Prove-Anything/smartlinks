# Run of 2026-12-16, on 3.0.0-alpha.15

**20 of 20 answers type-checked first time**, with no `any`, cast or ts-ignore.

- Four fresh agents, five tasks each, reading only the published package's `llms.txt`, `README.md` and
  `docs/`. No compiler, no source.
- Every answer was then read against the SDK and API source: all 20 call the right function with the
  right shape. Two rest on a guess the docs could not settle (what an unclaimed proof looks like, and the
  `type: 'record'` value in a realtime filter).
- Limits: the agents ran on the same strong model that wrote the tasks; the tasks give each function's
  signature; they touch 14 of the 79 namespaces; nothing was run against a live API.

## What the agents had to guess (from `answers/notes-*.md`)

1. **A name doesn't say who may call it.** Admin-only calls with no public twin sit at the plain level
   (`products.update`, `app.records.remove`, `bookings.list`); calls with a twin sit under `.admin`. Two
   agents looked in `.admin` first.
2. **The error class had no reference page**, the overview linked to the wrong one, and three pages
   disagreed on where the error code is.
3. **Five guides were still in SDK 2 style** and contradicted the reference: assets, app records, app data
   storage, app config, proof claiming.
4. **152 functions had no description** (`contacts.resolve`, `contacts.upsert`, `translations.resolve`,
   all of `analytics.browser`), and the API summary showed the previous function's text under them.
5. **Types that misled:** `ContactCreateRequest` required eight fields; `Order` and `OrderItem` lacked the
   fields their queries use; types named in signatures were not exported, so the reference could not
   show them; field comments were stripped from the reference.
6. **Write behaviour was not stated:** whether an update merges or replaces `data`, what a config read
   answers when nothing is saved, whether `all` throws or stops at its limit.
7. **A standard query's fields could only be found at run time**, and two guides gave different filters
   for the same best-sellers question.

Items 2 to 7 were fixed in the docs work that followed this run. Item 1 is a naming decision still open.
