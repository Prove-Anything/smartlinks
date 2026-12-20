# Companies

A company is a customer that isn't one person: a business, a school, a club, a public body. It is the
business's own list, so every call here is an admin call.

A company is thin on purpose: a name, its email domains, the member of staff who looks after it, tags,
its ids in other systems, your own fields and notes. It has no status, stage or value. Deals, leads,
quotes and pipelines are your app's own [records](app-objects.md), and each keeps the id of the company it
is about. So the platform holds the people, the companies and who is at which, and your app is free to
shape the rest.

The same calls are in SDK 3 under the same names, with SDK 3's argument shape
(`companies.admin.get(companyId, { collectionId })`); `smartlinks-upgrade` moves them for you.

## Making and reading

```typescript
import { companies } from '@proveanything/smartlinks'

const acme = await companies.admin.create(collectionId, {
  name: 'Acme Ltd',
  domains: ['acme.com'],
  tags: ['trade'],
  externalIds: { xero: 'C-1042' },
  customFields: { sector: 'Retail' },
})
acme.linked // 3: the contacts already known at acme.com, with no company yet, are now at Acme

await companies.admin.get(collectionId, acme.id)
await companies.admin.update(collectionId, acme.id, { assignedTo: userId, customFields: { terms: '30 days' } })
await companies.admin.remove(collectionId, acme.id) // { id, deleted: true }
```

- **`update` changes only what you give.** `domains` replaces the whole list. `customFields` are merged
  with the ones it has; pass one as `null` to take it off.
- **Deleting keeps the people.** Their links to the company end, and whichever other company each is at
  becomes their primary one.

## Finding

```typescript
// A page at a time, newest first
let page = await companies.admin.list(collectionId, { q: 'acme', tag: 'trade', limit: 50 }) // q: part of the name or a domain
while (page.nextCursor) page = await companies.admin.list(collectionId, { q: 'acme', tag: 'trade', limit: 50, cursor: page.nextCursor })

// Whose address is this? A domain or a whole address: none or one company.
const [owner] = (await companies.admin.list(collectionId, { domain: 'jo@acme.com' })).items

// Anything more: the standard query
await companies.admin.query(collectionId, { where: { people: { gte: 5 }, 'customFields.sector': 'Retail' }, orderBy: [{ name: 'asc' }], count: true })
await companies.admin.query(collectionId, { groupBy: ['assignedTo'], aggregates: { companies: { count: true } } })
```

`companies.admin.queryFields(collectionId)` says what a query can use. See [the standard query](standard-query.md).

## Email domains

A company's `domains` are the part of an email address after the `@`.

- **A domain belongs to one company.** A second company asking for it is refused with a 409
  `DOMAIN_TAKEN`; `details.companyId` is the company that has it.
- **Public mail providers are refused** (`FREE_MAIL_DOMAIN`): anyone can have a gmail.com address.
- **People are linked by their address.** When a company gains a domain, contacts with an address there
  and no company yet are put at it. From then on, so is a contact who gains an address there. Someone
  who is at a company already is left as they are, and someone who left this one stays left.
- **A collection can turn the linking off** in its settings (the `companies` group,
  `linkByDomain: false`). Domains are still kept and still answer "whose address is this?".

## The people at a company

A link joins one contact to one company, with what they do there. A person can be at several companies.
One of them is their **primary** company: the one their contact shows.

```typescript
await companies.contacts.admin.add(collectionId, companyId, { contactId, role: 'Buyer' })
await companies.contacts.admin.list(collectionId, companyId)       // the people, each with name, email and phone
await contact.listCompanies(collectionId, contactId)               // a person's companies, primary first

await companies.contacts.admin.update(collectionId, companyId, contactId, { isPrimary: true })
await companies.contacts.admin.update(collectionId, companyId, contactId, { ended: true }) // they left
await companies.contacts.admin.remove(collectionId, companyId, contactId)                // the link was a mistake
```

- **Their first company is their primary one.** `isPrimary: true` on another moves it there. To stop one
  being primary, make another primary: `isPrimary: false` is refused (`PRIMARY_REQUIRED`).
- **Someone who leaves is ended, not removed.** The link is kept with `endedAt`, so the history still
  reads right, and it is left out of lists unless you pass `includeEnded: true`. `ended: false` brings
  them back.
- **`source` says how the link came about:** `staff`, `domain`, `suggestion`, or `app:<appId>` for one
  made by an app's server function.

## The company on a contact

A contact read carries its primary company:

| Field | What it is |
|---|---|
| `companyId` | Their primary company's id, or `null` |
| `company` | That company's name; for a contact with no company, the name they typed (a form, an import) |

In [the standard query](standard-query.md) on contacts, `company` is the typed name. Ask for `companyId`
and `companyName` by name in `select`, filter and group on them, or bring the company itself with
`expand: ['company']`.

```typescript
await contact.query(collectionId, { where: { companyId: acme.id }, select: ['contactId', 'firstName', 'email'] })
await contact.query(collectionId, { groupBy: ['companyName'], aggregates: { people: { count: true } } })
```

## What a company has done

An order, a conversation, a case, a thread, a booking, a subscription and an app record each carry a
`companyId`: the company it is for. That is how "everything for Acme" is one question per kind of
thing, whoever at Acme it was with.

| It is | Read | Filter the list |
|---|---|---|
| An order | `order.companyId` | `order.list(collectionId, { companyId })` |
| A case | `case.companyId` | `app.cases.list(collectionId, appId, { companyId }, true)` |
| A thread | `thread.companyId` | `app.threads.list(collectionId, appId, { companyId }, true)` |
| A booking | `booking.companyId` | `bookings.list(collectionId, appId, { companyId })` |
| A subscription | `subscription.companyId` | `memberships.admin.list(collectionId, { companyId })` |
| An app record | `record.companyId` | `app.records.list(collectionId, appId, { companyId }, true)` |

The standard queries on records and memberships (`app.records.query`, `memberships.admin.query`) have a
`companyId` field to filter, group and count on, and a `company` link. A conversation's company is in
its query too.

### How it gets there

You rarely set it. The platform stamps it when the thing is written:

1. A staff call that names a company uses it: `companyId` on create.
2. Otherwise it is the contact's primary company at that moment.
3. It then stays. Jane's order for Acme is still Acme's after she moves to Bolt.
4. When a contact with no company gets their first one, what they did before is stamped with it. A
   second company, or one they come back to, changes nothing already written.

Only staff name a company: a visitor's case, booking or record gets their own contact's company, and
a `companyId` they send is ignored. The public never sees `companyId` on a read.

Staff change it on the one thing with its update call, and `null` takes it off:

```typescript
await order.update(collectionId, orderId, { companyId: bolt.id })
await app.cases.update(collectionId, appId, caseId, { companyId: null }, true)
await memberships.admin.update(collectionId, subscriptionId, { companyId: acme.id })   // a company's membership
```

A company that isn't one of yours, or has been deleted, is refused with a 400 `COMPANY_NOT_FOUND`.

### Your own CRM

A deal, a lead or a quote is your app's own record with a `companyId`. Nothing more is needed for a
pipeline that knows its companies:

```typescript
await app.records.create(collectionId, appId, { recordType: 'deal', contactId, companyId, data: { stage: 'proposal', value: 12000 } }, true)
// The board: deals by stage, and what each stage is worth
await app.records.query(collectionId, appId, {
  where: { recordType: 'deal' },
  groupBy: ['data.stage'], aggregates: { deals: { count: true }, value: { sum: 'data.value' } },
})
// One company's deals
await app.records.list(collectionId, appId, { recordType: 'deal', companyId }, true)
```

## Making companies from the contacts you have

Contacts gathered before companies existed carry a typed company name at most. Suggestions group the
ones with no company that look like one company: by work email domain first, then by the name they typed.
Nothing is made until you accept.

```typescript
const { items } = await companies.suggestions.admin.list(collectionId, { minPeople: 2 })
// [{ key: 'domain:acme.com', kind: 'domain', domain: 'acme.com', name: 'Acme', people: 4, sample: ['Jo Bloggs', …] }, …]

const done = await companies.suggestions.admin.accept(collectionId, [
  { key: 'domain:acme.com', name: 'Acme Ltd' },   // make it, under a better name
  { key: 'name:bobs bikes', companyId },           // put the group in a company that exists
])
done.items // one per item: { key, companyId, name, created, linked }, or { key, error } with why
```

Each item stands alone: one that can't be done comes back with `error`, and the rest go ahead. A
suggestion with `company` set is a domain that already belongs to a company; accepting it adds the people.

## Merging two companies

```typescript
await companies.admin.merge(collectionId, keepCompanyId, fromCompanyId)
// { companyId, mergedFrom, moved: { domains, people, facts }, company }
```

The kept company's values win and its empty fields are filled. Domains, tags and external ids are
joined, and everyone at the other company moves across; someone at both keeps one link. Its orders,
conversations, cases, threads, bookings, subscriptions and app records move too (`moved.facts`). The
other company is deleted, and its `customFields.mergedInto` says where it went
(`companies.admin.get(collectionId, id, { includeDeleted: true })`).

A merge is refused with a 409 `EXTERNAL_ID_CONFLICT` when the two carry different ids for the same
outside system (`details.key`): correct one of them first.

Merging two contacts carries their company links too: a link to the same company on both becomes one.

## In a server function

`ctx.sl.companies` gives an app's [server function](server-functions.md) the same companies. Declare
`sl:companies:read` and `sl:companies:write`, and `authority: 'collection'`: this is the business's
shared customer list, never a visitor's own data.

```typescript
const company = await ctx.sl.companies.byDomain(email)                       // or null
const mine = await ctx.sl.companies.forContact(contactId)                    // { items, nextCursor: null }
const made = await ctx.sl.companies.create({ name: 'Acme Ltd', domains: ['acme.com'] })
await ctx.sl.companies.contacts.add(made.id, { contactId, role: 'Buyer' })   // source: 'app:<your app id>'
```

Also `list`, `get`, `update`, and `contacts.list / update / remove`. A function can't delete or merge
companies: those stay with a person in an admin screen.

## When a call is refused

| `error.code` | Status | Means |
|---|---|---|
| `NAME_REQUIRED` | 400 | A company needs a name |
| `BAD_DOMAIN` | 400 | Not an email domain (`details.domain`) |
| `FREE_MAIL_DOMAIN` | 400 | A public mail provider can't belong to a company |
| `DOMAIN_TAKEN` | 409 | Another company has the domain (`details.companyId`) |
| `CONTACT_REQUIRED` | 400 | No `contactId` given |
| `COMPANY_NOT_FOUND` | 400 | The `companyId` named on an order, a case, a booking and the rest is not one of your companies |
| `CONTACT_NOT_FOUND` | 404 | No such contact |
| `PRIMARY_REQUIRED` | 400 | Make another of their companies primary instead |
| `SAME_COMPANY` | 400 | A company can't be merged into itself |
| `KEEP_DELETED` | 409 | The company to keep has been deleted |
| `EXTERNAL_ID_CONFLICT` | 409 | The two have different ids for one outside system (`details.key`) |
| `CONFLICT` | 409 | Something else changed it at the same moment: try again |
| `NOT_FOUND` | 404 | No company with that id, or they are not at this company |
