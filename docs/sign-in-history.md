# Sign-in history

SmartLinks keeps a record of every sign-in on every sign-in route (password, email link, text message code,
WhatsApp, Google, Apple, Microsoft, LinkedIn, second steps): when, whether it worked (and why not), how, the
site, a short device summary ("Chrome on Windows"), the IP address and country, and whether the device or
country is new for the person. It never holds a password, code or token.

Sign-outs are in it too (`outcome: 'signed_out'`, `method: 'sign_out'`): when someone signs out and the
session they end is found. Closing a tab or letting a session run out is not a sign-out.

Entries are kept for a year (failed attempts that match no account, 30 days). Erasing a contact removes
their entries on the business's own sign-ins; deleting a login removes all of its entries.

## Who sees what

| Call | Who can | What |
|---|---|---|
| `signInHistory.mine(clientId)` | the signed-in person | their own sign-ins, everywhere their login is used |
| `signInHistory.contact(collectionId, contactId)` | the business's admins | that contact's sign-ins on the business's own sign-ins |
| `signInHistory.staff(collectionId, { userId? })` | owners and admins (people only) | the team's sign-ins on the business's own sign-ins and on SmartLinks Studio, each with `person` |
| `signInHistory.platform(userId)` | platform admins | any person's sign-ins |

A business never sees what its customers or staff did on another business's site.

## A page of entries

Every list is newest first, 25 at a time (up to 100 with `limit`). Pass `nextCursor` back as `cursor` for
the next page; it is `null` at the end.

```ts
import { signInHistory } from '@proveanything/smartlinks'

const page = await signInHistory.contact(collectionId, contactId, { limit: 20 })
for (const e of page.items) {
  // e.at, e.outcome ('success' | 'failed' | 'second_step' | 'signed_out'), e.methodLabel ("Password"),
  // e.reasonLabel ("Wrong email or password"), e.site, e.device, e.ip, e.country, e.city,
  // e.newDevice / e.newPlace (true, false, or null when there was nothing earlier to compare with)
}
const older = page.nextCursor ? await signInHistory.contact(collectionId, contactId, { cursor: page.nextCursor }) : null
```

Show `methodLabel` and `reasonLabel` as they are: they are plain words. `reason` is the code behind
`reasonLabel` (e.g. `INVALID_CREDENTIALS`) for filtering or your own wording. Filter with
`outcome: 'failed'` to see only refused attempts.

`network` says when a sign-in came through Tor, iCloud Private Relay or a hosting provider (a server or a
VPN), which is worth a second look for a staff account.
