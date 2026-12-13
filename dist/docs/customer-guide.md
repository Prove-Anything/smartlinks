# The customer guide

A business's assistant for its visitors, in Portal and the Hub, by voice or by text. It knows the business
(a brief written for visitors), where the visitor is (the product, the item scanned, the app on screen) and
what that screen says, and it can open another app for them. The business switches it on and shapes it in
Studio (Configure → Guide). Design: prove `server/docs/design/customer-assistant.md`.

Everything that shapes the guide — its instructions, voice, tools and limits — is fixed by SmartLinks when a
conversation starts. A page only says where the visitor is and what is on their screen.

---

## For a host (Portal, the Hub, a custom site)

```ts
import * as SL from '@proveanything/smartlinks'

const info = await SL.ai.guide.get(collectionId, 'portal')   // { enabled, name, modes, suggestions, handoff }
if (!info.enabled) return

const chat = await SL.ai.guide.start(collectionId, {
  surface: 'portal',                    // or 'hub'
  mode: info.modes.start,               // 'voice' or 'text'
  productId, proofId,
  apps: [{ id: 'recipes', title: 'Recipes' }],   // the apps on the visitor's page: their pages come from the deep-link registry
  where: { appId: 'recipes', path: '/method' },  // where the visitor is now
  screen: await SL.ai.content.request({ frame: appIframe.contentWindow }),
  showApp: (appId) => openApp(appId),
  openPage: ({ appId, path, params }) => openApp(appId, path, params),   // a page the guide chose (look_in → open_page)
  goTo: (productId) => openProduct(productId),                         // another product it found (find → go_to)
  onShow: (card) => showFound(card),                                    // what find found, rows with goTo
  offerPerson: (handoff) => showContact(handoff),
  // A signed-in visitor: something that changes their own records (a customer tool). Show the title with
  // Yes / No; the guide is told the answer and the result.
  onConfirm: (card, { yes, no }) => showConfirm(card.title, yes, no),
  // The hand-over is "Send to the inbox": the guide's message, for the visitor to check and send.
  onHandOver: (form, send) => showMessageForm(form.summary, form.needEmail, send),
  onState: setState,                    // idle | connecting | listening | hearing | thinking | speaking | paused | error
  onCaption: setCaption,                // what it is saying or writing, as it goes
  onError: setError,
})

chat.pause(); chat.resume(); chat.stop()
chat.send('What is it made of?')       // text mode (works in voice mode too)
chat.note('The visitor is now on Dishwasher DW-60 (product id p9), in Manual at /troubleshooting.')   // where they are; it doesn't answer
```

The guide knows the pages around the visitor from SmartLinks' deep-link registry (`linkable` in each app's
manifest, and each app's config `linkable` per collection and per product; see deep-link-discovery.md).
Register your pages there and the guide can open them by name.

- Voice needs the microphone; ask for it on a tap (browsers require it).
- A signed-in visitor (Auth Kit bearer on the SDK) owns their conversation; otherwise it is anonymous.
- The guide's `read_screen` tool asks the app on screen what it shows (below). Pass `readScreen` to answer
  it yourself.
- Limits per visitor and per business are set in Studio; a refusal comes back as `GUIDE_LIMIT` (429).
- Conversations run on the business's AI credits. With none left the guide doesn't start: `GUIDE_PAUSED`
  (402), with a plain message to show. Each reply's usage is passed back to SmartLinks for charging
  automatically (`ai.guide.start` does this; a custom client built on `startLive` should set
  `endpoints.usage`).

## Customer tools

For a signed-in visitor, the guide can use the apps' own functions for that visitor's records: "where is my
order", "move my booking to Friday", "cancel my membership". An app offers one by marking an http function:

```json
{
  "name": "cancelBooking",
  "trigger": { "type": "http" },
  "visibility": "public",
  "authority": "caller",
  "agent": {
    "tool": true,
    "audience": ["customer"],
    "description": "Cancel one of the visitor's own bookings.",
    "input": { "type": "object", "properties": { "bookingId": { "type": "string" }, "when": { "type": "string" } }, "required": ["bookingId"] },
    "approval": "require",
    "confirm": "Cancel your booking on {{when}}?"
  }
}
```

- Only for a signed-in visitor, and only on the apps on their page. It runs as them (public surface, their
  identity), so your function's own checks decide what they may see and change. A function with
  `authority: "collection"` is never offered.
- `approval: "require"`: the guide can't run it on its own. The host shows `confirm` (your words, the
  visitor's values) with Yes and No; only Yes runs it, once. A host without `onConfirm` isn't offered these
  tools at all.

## Handing over to a person

With the business's hand-over set to "Send to the inbox" (Studio → Customer guide), the guide writes a short
summary of what the visitor needs and the host shows it for them to check and send (`onHandOver`). It opens a
conversation in that inbox in Messages, and the inbox's person is told. Once per conversation. A host without
`onHandOver` isn't offered it.

The chat so far goes with it, so staff see the whole chat: by default what the visitor typed and what the guide
answered. A host that shows more (what was said by voice) passes its own: `send({ message, transcript })`, with
`transcript` as `[{ who: 'visitor' | 'guide', text }]` (the latest 40 turns are kept).

### Then: talking with the team

When `send()` answers `{ ok: true, chat: true }`, the chat carries on with a person at the business. Open it,
and keep the session id to open it again if the page reloads:

```ts
const sessionId = handle.session()
localStorage.setItem('guide-chat', sessionId)
const chat = await SL.ai.guide.teamChat(collectionId, sessionId, {
  onMessages: (all) => render(all), // [{ id, who: 'you' | 'team' | 'guide', text, by?, cut?, earlier?, at }], oldest first
})
await chat?.send('Thanks, which day will it come?')
chat?.close() // when the visitor closes the chat
```

While the chat is open (the SDK checks in every 30 seconds), the business's answer appears in it at once.
Once it's closed, the answer goes by email instead, and shows here too next time (`by: 'email'`; `cut` when
only the start of a long email is shown). `earlier` marks the chat with the guide before the hand-over: a page
that still shows it can leave those out. A visitor's messages are theirs alone: a signed-in visitor's chat
needs their sign-in, an anonymous one its session id. At most 60 messages a day per chat.

## For an app: say what your screen shows

```ts
useEffect(() => SL.ai.content.provide(() => ({
  appId: 'pages',
  title: page.title,
  content: page.text,          // plain words: the exhibit, the recipe, what this form is for
})), [page])
```

`provide` works the same in an iframe (the host asks by message) and as a direct component. Return what a
person reading the screen would take in, not markup. Without it, a host may fall back to the page's text.

## Your own live conversation

`SL.ai.live.start({ endpoints: { mint, tool, event }, mode, screenTools, … })` is the client the guide and the
Studio assistant use: WebRTC straight to the realtime service with a key your server minted, tools split
between the page (`screenTools`) and your server (`endpoints.tool`). See `src/live.ts`.
