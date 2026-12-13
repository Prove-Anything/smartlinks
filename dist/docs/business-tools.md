# Business tools from a few objects: which object for what

SmartLinks is not an ERP, a CRM or an HR system. It is a small set of objects that each keep one rule,
plus **app records** for everything else, so a business can build the tool it actually needs. Before you
model anything, find the object whose rule you need. If none has one, it's an app record.

## The objects, and the rule each keeps

| Object | Use it for | The rule it keeps | Guide |
|---|---|---|---|
| **Contacts** | Every person: customers, members, staff, suppliers' people | One person, one contact; consent; segments for email | [contact-search.md](contact-search.md), [comms.md](comms.md) |
| **App records** | Anything with its own shape: companies, quotes, projects, staff details, certificates, settings | Zones (`data` / `owner` / `admin`), visibility, unique claims, atomic `adjust`, all-or-nothing `transaction` | [app-objects.md](app-objects.md) |
| **Cases** | Anything that waits on someone: a support request, a task, an approval, a defect, a return | A status lifecycle, priority, `assignedTo`, history | [app-objects.md](app-objects.md#cases) |
| **Threads** | Discussion on anything: Q&A, comments, notes | Replies in order, moderation | [app-objects.md](app-objects.md#threads) |
| **Bookings** | Anything that claims time or a place: tables, rooms, berths, classes, shifts, kit on loan | Never double-booked; capacity; holds that expire | [bookings.md](bookings.md) |
| **Attestations** | Facts that must not change: clock-ins, temperature checks, inspections, approvals, sign-offs | Can't be edited or deleted; a correction is a new record with a reason; hash-chained | [attestations.md](attestations.md) |
| **Containers** (places) | Where things are: rooms, shelves, vans, tanks, sites | A tree, with what's in each | [container-tracking.md](container-tracking.md) |
| **Stock** | How much of something, where | Changed only by movements; never below zero | [operations.md](operations.md) |
| **Orders** | Wanted and coming: sales and purchase orders with quantities and due dates | Lines are fulfilled, not rewritten | [operations.md](operations.md) |
| **Bills of materials, made-from** | What a product is made of; what a batch was really made from | Versioned recipes; traceability both ways | [operations.md](operations.md) |
| **Work orders** | A job with stages: production, a repair, fulfilment | Stages move in order; holds need a reason | [operations.md](operations.md) |
| **Products, batches, lots, tags** | The things a business makes or sells, and the physical tags on them | Tag taps are verifiable | [tag-codes.md](tag-codes.md), [lots.md](lots.md) |
| **User groups** | What someone may do in your tool | Checked in server functions | [user-groups.md](user-groups.md) |
| **Shop, payments, memberships** | Taking money: checkout, the business's own payments account, paid plans | Only the payment provider marks something paid | [shop.md](shop.md), [payments.md](payments.md), [memberships.md](memberships.md) |
| **Connectors** | The systems that stay the master: accounting, payroll, HR, tills | Credentials held by the platform, not the app | [connectors.md](connectors.md) |

## Common business needs

| The business wants | Build it from |
|---|---|
| **Staff rotas, clock-in, timesheets** | Booking slots (shifts), bookings (people on them), attestations (`clock`), cases or attestations for approval. Recipe: [workforce.md](workforce.md) |
| **Food safety and other checks** (fridge temperatures, cleaning, safety rounds) | A tag on the fridge (a place); staff tap it and the function records an attestation with the reading. A missed check is a query: no attestation for that place since the last round |
| **Inspections and sign-offs** | Attestations on the thing inspected (a product, batch, asset or place); a failure opens a case |
| **Non-conformance and corrective actions** | A case per problem, linked to the batch or work order; the fix is signed off with an attestation |
| **Tasks and approvals** (a purchase over £5k, a leave request, a discount) | A case assigned to a person or a user group; the decision is an attestation, so it can be proved later |
| **Stock, goods in, stocktakes** | Places, stock and movements; goods in against purchase orders ([operations.md](operations.md)) |
| **Purchasing** | Purchase orders; a supplier is a company record (below); "what will run short" is `ctx.sl.stock.position` |
| **Production** | Bills of materials, work orders with stages, made-from |
| **Customers and suppliers as companies** | An app record per company (below) |
| **Quotes** | An app record with lines and a status; accepted, it becomes a sales order |
| **Invoices and the ledger** | In the accounting system, through a connector. Keep the order here and the invoice there, with the reference back |
| **Projects and job time** | A project is an app record; time against it is a `clock` attestation with `value.projectId`; costs are app records or purchase orders tagged with the project |
| **Field service** | Bookings for the visit, the asset or place being serviced, a work order for the job, attestations for what was checked |
| **Equipment and kit on loan** | Bookings on the item; attestations for condition at hand-out and return |
| **Memberships, events, classes, tables, rooms** | Contacts with a level ([members.md](members.md)), paid plans ([memberships.md](memberships.md)), bookings |
| **Reports and dashboards** | `aggregate` over records, `history.query`, `stock.position`, `bookings.demand`, attestation summaries |

## When it's an app record

Most business ideas are: a company, a quote, a project, a contract, a supplier's price list, a staff
member's details, a certificate. An app record has its own schema, access zones, history, unique claims
and atomic updates. Reach for a platform object only for its rule: double-booking (bookings), facts
that must not change (attestations), quantities that must add up (stock).

**Example: companies.** A company is a record, and its people are contacts that point at it:

```ts
const acme = await ctx.sl.appRecords.create({
  recordType: 'company', ref: 'ACME',
  data: { name: 'Acme Marine Ltd', roles: ['customer', 'supplier'], vatNumber: 'GB123456789' },
  admin: { creditLimit: 5000, paymentTermsDays: 30 },
})
// Each person at Acme is a contact with a custom field: customFields.companyRef = 'ACME'
// A purchase order's party is the company (an admin screen; operations.md):
await SL.order.create(collectionId, { direction: 'purchase', partyId: 'ACME', orderRef: 'PO-2041', items })
```

A contact custom field (rather than a list of people on the company) keeps one fact in one place, and
lets you email "everyone at our suppliers" as a segment.

## What to connect, not build

- **Accounting:** invoices, payments, tax and the ledger stay in the accounting system. Send orders and
  customers out through a connector; bring the paid status back.
- **Payroll:** send approved hours ([workforce.md](workforce.md)); pay rules, tax and payslips stay there.
- **HR:** contracts, pay, reviews and holiday accrual stay in the HR system; rotas and clock-in can live
  here.
- **Tills:** bring sales in, so stock goes down as drinks and meals are sold.

## Don't

- **Don't invent stock, bookings or clock records in app records.** You lose the rule that makes them
  trustworthy: never below zero, never double-booked, never edited.
- **Don't store a total you can work out** (hours, stock on hand, a balance). Work it out from the
  movements, bookings or attestations.
- **Don't build a ledger.** Connect to one.
