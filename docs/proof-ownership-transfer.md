# Proof Ownership Transfer

Every proof has exactly **one owner** (`proof.userId`). A *transfer* moves that
owner from A to B — for a resale, a gift, or handing an item on. Ownership carries
the owner-scoped data with it and voids the previous owner's private access.

This covers **push (owner-initiated) transfers** — the current owner consents to the
move. Contested pull-claims and dispute resolution (where a holder claims ownership
the owner never released) are a later addition; the state machine below already
reserves states for them.

---

## Two ways to push

| Mode | How | Who completes it |
|------|-----|------------------|
| **Directed** | Owner names a recipient (`toEmail` / `toPhone` / `toUserId`). The transfer waits for them; you notify them with a comms trigger. | The recipient signs in and calls `acceptTransfer`. |
| **Open release** | Owner marks the proof `claimable`. | Anyone claims it via the normal claim flow. |

### An email or phone: the transfer waits for the address

Naming an email or phone makes **nothing** for that person: no login and no account. The transfer
waits for the address (`transfer.waitingForAddress`), and whoever signs in to this collection with
that address **verified** may accept: a confirmed email, or a phone number they signed in with by
SMS code. The link in your message is just the proof's page; signing in is the proof.

- The address is tidied first, so `Jo@Example.com` and `jo@example.com` are the same person.
- The business gets a contact for the address, marked as coming from a hand-over. Pass
  `keepAddress: false` to keep only a hash: then there is no contact and **no `recipient` message is
  sent**, so tell the person yourself.
- A waiting transfer lapses after 90 days (`transfer.expiresAt`). The proof stays where it was.
- Hand-overs to one address are limited (a `429` when there are too many).
- `toUserId` still names an existing user directly.

A `toPhone` recipient is in E.164. Pair it with an SMS comms trigger to notify them by text:

```ts
await proof.transfer(collectionId, productId, proofId, {
  toPhone: '+14155551234',
  comms: { recipient: { templateId: 'transfer-incoming', channel: 'sms' } },
})
```

Only the current owner (or a collection admin) can start a transfer. A proof can
have **one active transfer at a time**.

### What completion does

When a directed transfer is accepted (or an admin resolves one), the move is
authoritative and atomic:

- `proof.userId` becomes the new owner; `claimable` is cleared.
- The **previous owner's private zones are removed** — `values.owner`,
  `values.personal[oldOwner]`, and their `roles` entry.
- Every **share grant auto-voids** (grants are bound to the owner at issue), so
  stale "I own this" links stop resolving.
- An append-only **`ownership_transfer` attestation** records `from → to`, so the
  chain of custody is verifiable.

---

## Owner flow

```ts
import { proof } from '@proveanything/smartlinks'

// Directed — hand it to a named buyer (they must accept). Notify each party with a
// comms trigger naming a template you authored (see Comms Triggers below).
const { transfer } = await proof.transfer(collectionId, productId, proofId, {
  toEmail: 'buyer@example.com',
  comms: {
    recipient: { templateId: 'transfer-incoming', props: { note: 'Enjoy the watch!' } },
    sender:    { templateId: 'transfer-sent' },
  },
})

// …or an open release — anyone can now claim it
await proof.transfer(collectionId, productId, proofId, { release: true })

// Check status at any time
const { transfer: active } = await proof.getTransfer(collectionId, productId, proofId)

// Change your mind before it's accepted
await proof.cancelTransfer(collectionId, productId, proofId)
```

## Recipient flow (directed)

```ts
// Only the named recipient can accept — a third party is rejected. Optionally
// send completion comms to both parties.
const { proof: mine } = await proof.acceptTransfer(collectionId, productId, proofId, {
  comms: {
    recipient: { templateId: 'transfer-complete-owner' },     // the new owner
    sender:    { templateId: 'transfer-complete-previous' },  // the previous owner
  },
})
```

After sign-in, ask what is waiting for this person in the collection and offer to accept it:

```ts
const { items } = await proof.listWaiting(collectionId)
for (const t of items) {
  await proof.acceptTransfer(collectionId, t.productId, t.proofId)
}
```

`listWaiting` returns the transfers that name the signed-in user and the ones waiting for an email or
phone their login has proven. Until they accept, the proof still belongs to the seller.

The person must have signed in to **this** collection. A session made by signing in at another one is
refused with 403 `SIGN_IN_HERE`, the same answer whether or not anything is waiting: ask them to sign in
here. The same goes for accepting and turning down a transfer that waits for an address.

It isn't theirs, or they don't want it? They can turn it down. The proof stays with its owner:

```ts
await proof.declineTransfer(collectionId, productId, proofId)
```

`listSent` is the other side: the transfers the signed-in person has started that nobody has accepted
yet, so a list of their items can say one is on its way.

### Issuing a proof to an address (admin)

An admin create can issue the proof straight to an email or phone. No login is made: the proof is
made in the name of whoever issues it and a transfer waits for the address, exactly as above. The
answer carries `transfer`.

```ts
await proof.create(collectionId, productId, {
  assign: { email: 'buyer@example.com', name: 'Sam' },
  comms: { recipient: { templateId: 'item-issued' } },
})
```

---

## State machine

```
              transfer({toEmail})                accept
 (owned) ────────────────────────▶ pending ─────────────▶ completed
    │                                 │
    │        transfer({release})      │  cancel
    └────────────────────────────────▶├─────────────────▶ cancelled
                                       │
                                       │  (later: dispute / escalation)
                                       └─────────▶ disputed / escalated / rejected
```

- `pending` — a transfer is in flight (directed earmark or open release).
- `completed` — ownership moved.
- `cancelled` — the owner withdrew it before acceptance.
- `expired` / `disputed` / `escalated` / `rejected` — reserved for contested
  claims + dispute resolution (later).

---

## Security notes

- **Directed accept is access-controlled.** Only the named user (`transfer.toUserId`), or a login
  that has proven the address the transfer waits for, can accept. The check reads the login's own
  record: an unconfirmed email does not count, and nothing sent in the request does. A directed
  transfer can't be grabbed by a bystander.
- **Ownership only moves one way** — through completion. There is no path that
  silently strips an active owner without their consent (contested claims, when
  added, are dispute-protected and never auto-transfer by default).
- **Every state change is audited** as an append-only attestation on the proof.

## Comms

Every transfer action takes an optional `comms` map (role → comms trigger) that
sends a transactional message once the action's write is durable. Roles:

| Action | Roles |
|--------|-------|
| `transfer` (directed) | `recipient`, `sender` |
| `transfer` (`release: true`) | `owner` |
| `acceptTransfer` | `recipient` (new owner), `sender` (previous owner) |
| `declineTransfer` | `sender` |
| `cancelTransfer` | `owner`, `recipient` (directed only) |

You author each template; the server owns who each role resolves to and hydrates
`{{ proof }}` / `{{ product }}` / `{{ contact }}` / `{{ proofUrl }}`. Pass
`notify: false` on a role (or omit `comms`) to send nothing. Full detail:
[Comms Triggers](./proof-comms-triggers.md).

## API

| Method | Endpoint |
|--------|----------|
| `proof.transfer(c, p, id, opts)` | `POST …/proof/:id/transfer` |
| `proof.acceptTransfer(c, p, id, opts?)` | `POST …/proof/:id/transfer/accept` |
| `proof.declineTransfer(c, p, id, opts?)` | `POST …/proof/:id/transfer/decline` |
| `proof.cancelTransfer(c, p, id, opts?)` | `POST …/proof/:id/transfer/cancel` |
| `proof.getTransfer(c, p, id)` | `GET …/proof/:id/transfer` |
| `proof.listWaiting(c)` | `GET …/collection/:id/proof/transfers/waiting` |
| `proof.listSent(c)` | `GET …/collection/:id/proof/transfers/sent` |

`opts` on transfer/accept/decline/cancel carries the `comms` map (and `notify`).

See also [Comms Triggers](./proof-comms-triggers.md),
[Proof Share Grants](./proof-share-grants.md) and
[Proof Claiming Methods](./proof-claiming-methods.md).
