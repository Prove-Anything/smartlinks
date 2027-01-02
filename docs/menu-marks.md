# A number on your app's icon

Studio's menu can show a small red number on your app's icon ("5 bookings to confirm"), or an amber exclamation mark when
something needs looking at. It changes by itself, within seconds, while Studio is open. Messages has one: the conversations
waiting for a reply.

You don't send us a number. You name a server function that **counts**, and we ask it again when something it depends on has
changed. So the number can't drift, and nothing has to clear it: confirm a booking and the count is one lower.

## Declare it

At the top level of `app.manifest.json`:

```json
"menuMark": { "function": "menuMark", "refresh": { "on": ["bookings"], "maxAge": "1h" } },
"functions": {
  "definitions": [
    { "name": "menuMark", "trigger": { "type": "http" }, "visibility": "admin",
      "authority": "collection", "capabilities": ["sl:bookings:read"] }
  ]
}
```

| Field | Meaning |
|---|---|
| `function` | An **admin** http server function that returns the mark. |
| `refresh.on` | What the number depends on: the same words as a dashboard card ([admin-cards.md](admin-cards.md)). `bookings`, `cases` and `records:<type>` are this app's own. |
| `refresh.maxAge` | Count again at least this often. Default 6h, minimum 1m. For a number that changes with the clock. |

One per app. A menu group, and **More**, show the total of the apps inside them.

## Return it

```ts
import type { MenuMark } from '@proveanything/smartlinks'

export async function menuMark(ctx): Promise<MenuMark> {
  const count = await countBookingsToConfirm(ctx)   // one cheap query
  if (!count) return {}                             // nothing to show
  return { count, text: `${count} booking${count === 1 ? '' : 's'} to confirm` }
}
```

| Field | Shown as |
|---|---|
| `count` | The number. 0 shows nothing; over 99 reads "99+". |
| `attention` | `true`: an exclamation mark, **in place of** the number. |
| `text` | What it says when you point at it. Up to 140 letters. |

Use the number for work waiting to be done, and `attention` for something wrong:
`{ attention: true, text: 'The till is offline' }`.

- **Count what is waiting, not what is "new".** Everyone in the business sees the same answer, so count something that goes
  down when the work is done: to confirm, to answer, to send. Never make it about the person looking. There is no "since you
  last looked".
- The function has about 2 seconds, like a card's.

## News from outside SmartLinks

When a webhook or another system tells you something, and nothing in `refresh.on` changes, say so from the server function
that heard it:

```ts
await ctx.sl.realtime.menuChanged()   // needs sl:realtime:write
```

It carries no number. It means "ask my function again".

## Keep your open screen up to date too

The icon changes on its own, but a list your app already has on screen is yours to refresh. Studio tells an open app what
changed: listen with `SL.onDataChanged` and read again ([data-changed.md](data-changed.md)).

## Check it

`smartlinks-doctor` checks that the function is there, is an admin http function, and that `refresh.on` uses words we know.
