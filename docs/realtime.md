# SmartLinks Realtime

Live updates for apps: a big screen showing the raffle draw, an admin list that updates as records
arrive, a menu that refreshes when an app is installed. **No provider library, no keys, no channel
strings in your app.** SmartLinks hands out a stream for exactly what the viewer may see, and messages
you send go through SmartLinks, which checks the channel's rule.

There are two kinds of realtime.

| | What it is | Use it for |
|---|---|---|
| **Change events** | "this changed, here's its id": ids only, never data | refetching a list or a record when it changes |
| **App channels** | messages your app sends, on channels it declares | a draw result, a live status, a chat line |

## Change events: refetch when something changes

```ts
import { realtime } from '@proveanything/smartlinks'

// Refetch the raffle's entries whenever one is added, changed or removed.
const off = realtime.onChange(
  { collectionId },
  { type: 'record', appId: 'quickRaffle', recordType: `entry:${raffleId}` },
  () => refetchEntries(),
)
// …later
off()
```

- **Types:** `product`, `proof`, `asset`, `record`, `collection`, `collection.apps` (an app was
  installed, removed or switched), `settings`.
- **Filter fields:** `type`, `id`, `appId`, `recordType`, `productId`, `proofId`. Every field you give
  must match.
- **Many at once:** a large import doesn't send thousands of product changes. After the first few it
  sends one `{ type: 'product' }` with no `id`, meaning "many products changed". A listener that follows
  one thing, `{ type: 'product', id }`, hears that too (from SDK 2.2.4), since its product may be among
  them. Read again as usual; `change.id` is empty, so don't rely on it.
- **Who hears what:**
  - a collection's **admins** hear every change;
  - **everyone else** hears changes to public things (public app records, products).
- **A change carries ids, never data.** Refetch through the normal API, which applies the normal
  permissions, so realtime can never show someone data they couldn't read anyway.

### Changes to what your app works on: `onStaffChange`

Work orders, containers and stock aren't public and aren't only for admins: the people on a production
floor or in a warehouse need to see them move. Those changes go to the app's **staff feed**:

```ts
// Every screen of a production app refetches when a job, a container or stock changes.
const off = realtime.onStaffChange({ collectionId, appId }, {}, () => queryClient.invalidateQueries())
```

- **Types:** `workOrder` (`id`, `appId`), `container` (`id`, `kind` = its container type), `stock`
  (`id` = the container, `productId`). Filter as with `onChange`: `{ type: 'workOrder', id }`.
- **What is sent:** a change to one of the app's work orders; a change to a container or stock made
  **by the app's own server functions**; and a change to one of the app's own records (`type: 'record'`,
  with `recordType`), except a person's private ones. Sent after the change is saved, each thing once.
- **Who hears it:** someone in one of the app's user groups, and collection admins. By default the
  groups are the ones the app's server functions are limited to (`userGroups` on each function).
  To say otherwise, name them: `"realtime": { "staff": ["manager", "warehouse-operative"] }`.
- **IDs only**, as always: refetch through your own functions, which apply your own rules.

With React Query, invalidate on change:

```ts
useEffect(() => realtime.onChange({ collectionId }, { type: 'record', appId }, () => {
  queryClient.invalidateQueries({ queryKey: ['records', appId] })
}), [collectionId, appId])
```

## App channels: declare them, then subscribe and publish

**1. Declare** each channel in `app.manifest.json`, with who may listen and who may send:

```json
"realtime": {
  "channels": [
    { "name": "draw",  "subscribe": "public",   "publish": "admin"  },
    { "name": "chat",  "subscribe": "signedIn", "publish": "signedIn" },
    { "name": "result","subscribe": "public",   "publish": "server" }
  ]
}
```

| Level | Who |
|---|---|
| `public` | anyone, signed in or not: a big screen, a kiosk |
| `signedIn` | anyone signed in |
| `admin` | the collection's admins |
| `server` (publish only) | only your app's server functions: the authoritative way to announce a result |

- **Names:** lowercase letters, numbers, `-` and `_`, up to 40 characters.
- **Defaults:** if a level is left out, `subscribe` defaults to `admin` and `publish` to `server`.
- **Undeclared channels don't exist,** and anything sent to them is refused.

**2. Subscribe and publish** from your app:

```ts
const draw = realtime.channel({ collectionId, appId }, 'draw')

const off = draw.subscribe('status', (msg) => setStatus(msg.data))   // or '*' for every event
await draw.publish('status', { phase: 'spinning' })                  // 403 unless the rule allows it
```

**3. From a server function**, publish to any of your declared channels. This needs the
`sl:realtime:write` capability:

```ts
await ctx.sl.realtime.publish('result', 'winner', { number: 42 })
```

To have the number on your app's icon in Studio counted again, call `ctx.sl.realtime.menuChanged()`
([menu-marks.md](menu-marks.md)).

Messages are limited to 32 KB. Keep them small: send ids and status, and let clients fetch the rest.

## Messages for one person

`realtime.onMine({ collectionId }, (msg) => …)` hears messages meant only for the signed-in person. For
example, `scan`: a tag they just scanned with Sidekick on another device.

## How it behaves

- **One connection per page** (per collection and app), shared by everything listening. It opens with the
  first listener and closes after the last.
- **It reconnects on its own** and renews its access before it expires.
- **Anonymous viewers** get public channels only. That's enough for a big screen, with no polling.
- **Outside a browser** (SSR, tests) there's no stream: listeners simply never fire.
- **Delivery is best effort.** A message sent while a viewer was offline isn't replayed, so on
  reconnect, refetch what you show.

## Don't

- **Don't add a realtime provider's library or put an API key in your app.** Apps never talk to the
  provider directly. A key in a bundle is a key for everyone.
- **Don't announce authoritative results from the browser.** Use a `server` channel and publish from a
  server function.
- **Don't put personal data in messages.** Publish an id; fetch the details with permissions.

## Legacy

`realtime.getPublicToken()` and `realtime.getAdminToken()` return raw provider tokens for the old
`collection:{id}:*` and `interaction:{uid}` channels. They still work, but publishing is now limited to
the collection's admins. Move to `channel` / `onChange` / `onMine`.

## Changes the host already knows about

An app inside Studio does not need its own connection to hear that the assistant or another app changed
a record: the host passes that into the frame as `smartlinks:data-changed`. Listen with
`SL.onDataChanged` (`docs/data-changed.md`).
