# Badges and paired devices

A badge is a person's key for **stepping in** on a shared device: the kitchen tablet, the till, a
scanner on line 2. The person taps or scans their badge and acts as themselves for one action or a
few minutes, without signing in. Badges are their own tool, not tags: a tag says *what a thing is*, a
badge says *who is here*.

Only for a site with its own logins (its own AuthKit sign-in pool).

## Switching it on

Badges, paired devices and stepping in are one capability, **workforce**, and it is **off** until both:

- the plan includes it (`appConfig.system.features.workforce`; an enterprise account has it unless refused), and
- the business switched it on (`appConfig.enabled.workforce === true`, Studio → Settings → What your
  business uses). Unlike older switches, a missing value is off.

Off, every badge and device route answers `403` with `WORKFORCE_OFF` (or `WORKFORCE_NOT_IN_PLAN`), a
step-in token is refused, and a paired device's own session stops working. Nothing is deleted: switched
back on, badges and devices are as they were.

An app built on badges declares it, and installing the app switches it on when the plan has it:

```json
"requires": ["workforce"]
```

Check it in an admin screen with `appConfiguration.resolveEnabled(cfg, 'workforce')` and
`resolveFeature(cfg.system, 'workforce')`.

## The pieces

| Piece | What it is | Calls |
|---|---|---|
| **Paired device** | A shared device the business trusts, with its own session. Tied to a place, in user groups that say what may be done on it | `devices.create`, `devices.pair`, `devices.unpair`, `devices.renewCode`, `devices.list` |
| **Badge** | A person's NFC chip, card, printed QR code or staff number | `badges.issue`, `badges.revoke`, `badges.list`, `badges.get` |
| **Person who only steps in** | Staff with a badge but no password: they can't sign in anywhere | `badges.operatives.create`, `.disable`, `.enable` |
| **Step-in** | A short-lived token for one person on one device. Never a sign-in | `badges.stepIn`, `badges.challenge`, `badges.stepOut` |

## Five levels of how sure

| Level | How the badge was read | Proves |
|---|---|---|
| `named` | A picked name, a scanned QR, a typed staff number, a card's serial number | Nothing: it says who, for speed ("everything on this tablet is Jane's now"). A site turns it on |
| `tap` | A signed NFC tap (NTAG 424: a fresh code each tap, a replay is refused) | The badge was here just now |
| `present` | Challenge and response with the chip, through our native app | The chip is here now, answering our question |
| `signed-in` | The person's own sign-in | |
| `second-step` | Their own sign-in plus their second step | |

SmartLinks believes only what it can check itself (the chip's cryptography), never an app saying "this
came from a native scan". A card's serial number can be copied, so it only ever counts as `named`.
Every step-in is recorded, with the level, so reports can tell vouched from proved.

## Setting up (admin)

```ts
// A device for the kitchen, allowed to host step-ins
const { device, code } = await devices.create({ collectionId, name: 'Kitchen tablet', userGroups: ['floor-devices'] })
// code: six digits, ten minutes, works once. On the tablet:
const paired = await devices.pair({ collectionId, code })
setBearerToken(paired.token)            // the tablet's own session from now on

// Someone who only steps in, and their badge
const jane = await badges.operatives.create({ collectionId, firstName: 'Jane', lastName: 'Smith', userGroups: ['kitchen'] })
const { code: qr } = await badges.issue({ collectionId, userId: jane.userId, kind: 'qr' })   // print qr; shown this once
await badges.issue({ collectionId, userId: jane.userId, kind: 'nfc', chipUid, key })          // an NTAG 424 card
```

The site's step-in settings live on its AuthKit (`stepIn`): which user groups' logins may host
step-ins besides paired devices (`deviceGroups`), which levels are allowed (`allow`, default
`['tap']`), and how long a step-in lasts (`length`: `'one-action'`, 1–15 minutes, or `'until-changed'`
for `named` only, ended by the next person or `idleMinutes`).

## On the device

```ts
// Tap: the badge's URL carries d (the encrypted block) and c (its signature)
const s = await badges.stepIn({ collectionId, level: 'tap', badgeId, d, c })
await functions.call(collectionId, 'clockIn', { shiftId }, { stepIn: s.token })

// Present (native app only): two round trips with the chip
const ch = await badges.challenge({ collectionId, chipUid, block: firstAnswer })
const s2 = await badges.stepIn({ collectionId, level: 'present', challengeId: ch.challengeId, block: secondAnswer })

await badges.stepOut({ collectionId, token: s.token })
```

## In a server function

Say how sure the function needs to be with `signIn` (see [server functions](server-functions.md)):

```jsonc
{ "name": "clockIn", "trigger": { "type": "http", "surface": "public" }, "signIn": "tap", "userGroups": ["kitchen"] }
```

```js
export default async function clockIn(ctx, input) {
  const who = ctx.caller.userId                 // the person, not the device
  const how = ctx.caller.operative?.proved      // 'tap' | 'present' | … (null when signed in themselves)
  const where = ctx.caller.device?.placeId      // the device's place
}
```

- A step-in caller is never an admin, and has only the user groups **both** they and the device are in.
- A function without `signIn`, or with `signed-in` / `second-step`, refuses a step-in
  (`STEP_IN_NOT_ACCEPTED`). An admin function always does.
- The device's own session is not a person: a function with `signIn` refuses it until someone steps in
  (`STEP_IN_REQUIRED`).

## Hardware

- iPads have no NFC: shared devices are Android tablets, phones with our native app, or a USB/Bluetooth
  reader with the native app.
- Chrome on Android reads signed taps from a web page; challenge and response needs our native app.
- Badge-only staff, revoked badges and unpaired devices stop working at their next request.

## Errors

`WORKFORCE_OFF`, `WORKFORCE_NOT_IN_PLAN`, `STEP_IN_OFF`, `NOT_A_DEVICE`, `DEVICE_NOT_PAIRED`, `BADGE_NOT_ACCEPTED` (with `details.reason`),
`PERSON_NOT_ACTIVE`, `TOO_MANY_TRIES`, `STEP_IN_UNAVAILABLE` (try again: nobody can step in for a moment,
the device keeps working), `STEP_IN_ENDED`, `STRONGER_BADGE_REQUIRED`, `STEP_IN_NOT_ACCEPTED`,
`STEP_IN_REQUIRED`, `SECOND_STEP_REQUIRED`, `OWN_LOGINS_REQUIRED`, `BAD_CODE`, `DUPLICATE`.
