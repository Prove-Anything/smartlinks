# Server functions ("edge functions")

> **SmartLinks SDK 2.x** (current `latest`). Part of the installable-app platform
> (author → register → install → run → test). Install `@proveanything/smartlinks@^2`.

A **server function** is arbitrary server-side JavaScript your app deploys directly into
SmartLinks. It runs on the SmartLinks servers — with access to the full SDK, to your app's
secrets, and to outbound network — so you can do things a browser app can't: validate and
write on the server, call third-party systems with credentials the client never sees, react
to events, and run scheduled work.

Every server function has the **same shape**, no matter how it's triggered or where it runs:

```ts
export async function myFunction(ctx, event) {
  // ctx  — a SmartLinks SDK pre-scoped to your declared authority, plus secrets, caller, fetch, log
  // event — the trigger payload (the HTTP body, the event, or the cron tick)
  return { ok: true }   // returned to the caller (http) or recorded as the run result (event/cron)
}
```

You never receive a raw API key or a superuser client. The platform builds `ctx` fresh for
each invocation and **pre-scopes every handle to exactly what your function declared** — this
is how a function stays safe even when it runs with elevated authority.

---

## Declaring a function

Functions are declared in your `app.manifest.json` under `functions`, and the handlers ship
in a bundle alongside your widgets/containers:

```jsonc
{
  "functions": {
    "files": { "js": { "umd": "functions.umd.js" } },
    "definitions": [
      {
        "name": "submitCompetitionEntry",
        "description": "Validate a competition entry and record it server-side.",
        "trigger":    { "type": "http", "methods": ["POST"] },
        "visibility": "public",              // WHO may call it
        "authority":  "collection",          // WHOSE authority it runs as
        "elevated":   true,                  // required ack for public + collection
        "capabilities": ["sl:records:write", "network:api.recaptcha.net"],
        "apiVersion": "2026-09"
      },
      {
        "name": "onProofCreated",
        "trigger":    { "type": "event", "eventTypes": ["proof.created"] },
        "capabilities": ["sl:records:write", "secrets:crm-key", "network"]
      },
      {
        "name": "nightlyReconcile",
        "trigger":    { "type": "cron", "schedule": "0 2 * * *" },
        "capabilities": ["sl:products:read", "sl:records:write"]
      }
    ]
  }
}
```

Each definition maps to an exported handler of the same `name` (override with `handler`).

## Building the functions bundle

The handlers ship as a **self-contained UMD** — one file, all dependencies compiled in, no
`require`/`import` of platform or Node modules (see [Runtime](#runtime--what-your-function-can-use)).
Your functions entry just **named-exports** each handler:

```js
// src/functions/index.js — the functions entry
export async function submitCompetitionEntry(ctx, event) { /* … */ }
export async function onProofCreated(ctx, event) { /* … */ }
```

Build it to `dist/functions.umd.js` with a Vite lib build — **UMD format, nothing externalised**
(so it's self-contained), and don't wipe the widgets you built into the same `dist/`:

```ts
// vite.functions.config.ts
import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    lib: { entry: 'src/functions/index.js', formats: ['umd'], name: 'functions',
           fileName: () => 'functions.umd.js' },
    outDir: 'dist',
    emptyOutDir: false,            // co-exist with the widgets/containers build
    rollupOptions: { external: [] } // bundle everything — no Node/platform externals
  },
})
```

```jsonc
// package.json — build widgets/containers as usual, then the functions bundle
"scripts": {
  "build": "vite build && vite build --config vite.functions.config.ts"
}
```

That emits `dist/functions.umd.js`, whose named exports the platform pairs with your manifest
`definitions`. In the manifest, `functions.files.js.umd` is **`functions.umd.js`** — relative to the
published build (the contents of `dist/`), like the widget and container files; not
`dist/functions.umd.js`. Publishing refuses a release whose functions bundle isn't there.

Then **deploy** it — for dev, `smartlinks-publish` uploads `dist/` and registers in one step (see
[Deploying & registering](deploying-apps.md)).

---

## The two security questions every function answers

Server-side code needs two questions answered up front. SmartLinks makes both **explicit and
declarative** — you state them in the manifest, and the platform enforces them. This is the
same split every extensible platform lands on (Salesforce `with/without sharing`, Shopify
online/offline tokens, Lambda's invoke-policy vs execution-role).

### 1. `visibility` — who is allowed to call it? *(http only)*

| Value | Meaning |
|---|---|
| `admin`  *(default)* | Callable only from an authenticated admin surface. |
| `public` | Publicly callable — no authenticated user required. |

### 2. `authority` — whose authority does it run as?

This decides what `ctx.sl` can do.

| Value | `ctx.sl` is scoped to | Use when |
|---|---|---|
| `caller` *(default)* | The **invoking user** (their session/JWT). Can only do what that user could. | Admin actions that should respect the user's own permissions and be attributed to them. |
| `collection` | A **collection-admin principal for _this_ collection only** — never a global superuser. | A privileged server-side action a public/anonymous caller can't be trusted to do directly. |

`authority` **defaults to `caller`** — secure by default. `event`- and `cron`-triggered
functions have no external caller, so they always run as `collection`.

### Limiting it to some people: `userGroups`

An `http` function can name the [user groups](user-groups.md) allowed to call it:

```jsonc
"userGroups": ["qc-controller", "manager"]   // the caller must be in at least one
```

The platform checks this before your code runs. A signed-in caller in none of them gets
`403 NOT_IN_USER_GROUP`; an anonymous one gets `401 SIGN_IN_REQUIRED`; a collection admin always
passes. Inside any function, `ctx.caller.userGroups` lists the caller's own keys for finer rules.
`userGroups` doesn't replace `elevated: true` on a `public` + `collection` function.

### The combinations

- **`http` + `admin` + `caller`** — a delegated admin function; runs as the signed-in admin.
- **`http` + `public` + `caller`** — runs as the anonymous/public user (limited). The safe public default.
- **`http` + `public` + `collection`** — publicly callable, runs with collection authority.
  The powerful one (e.g. "submit competition entry" needs to validate then write a record no
  anonymous user may write directly). **Your responsibility:** validate the input and prevent
  abuse — see below.
- **`event` / `cron`** — background work; runs as `collection`.

> ### ⚠️ Public + collection authority is the sharp edge
> A `public` + `collection` function is reachable by anyone and runs with elevated authority.
> The platform shrinks the blast radius for you — the authority is capped to **this one
> collection**, and further capped by your declared **capabilities** (a competition-entry
> function that declares only `sl:records:write` cannot delete products or read other
> secrets, even though it's "elevated"). But **validating the request is still your job**:
> check the payload, rate-limit using `ctx.caller`, guard against replay. Treat the function
> body as a trust boundary.
>
> Because it's the sharp edge, a `public` + `collection` function must **explicitly opt in**
> with `elevated: true` in its declaration — a conscious acknowledgment that you're exposing
> collection authority to public callers. Without it, install/validation fails.

---

## Capabilities — least privilege, declared and capped

`capabilities` is the allow-list of what your function may reach. It is surfaced at install
time for consent and **enforced at runtime** — including for `collection`-authority functions.
Declare the minimum you need.

| Capability | Grants |
|---|---|
| `sl:<resource>:read` / `sl:<resource>:write` | SDK access to that resource, e.g. `sl:products:read`, `sl:records:write`, `sl:attestations:write`, `sl:contacts:write`, `sl:bookings:write`. |
| `sl:allcontacts:read` / `:write` | Every contact the business has. `sl:contacts:write` is only the details you are given. See [People and conversations](#people-and-conversations). |
| `sl:cases:erase` | Erase a customer from your app's cases, for good. `sl:cases:write` does not include it. |
| `sl:conversations:read` | Read the business's Messages. Shown to the business as high risk. |
| `sl:replies:read` | Read what people write back to the messages your app sends, with the files they send: ask for replies, hear them and read them (see [Hearing replies to your messages](#hearing-replies-to-your-messages)). `sl:messages:write` does not include it. |
| `network` | `ctx.fetch` to any host. |
| `network:<host>` | `ctx.fetch` to that host only (repeat for several). Prefer this over blanket `network`. |
| `network:*.<domain>` | `ctx.fetch` to any subdomain of `<domain>` (not `<domain>` itself), for a customer's own endpoint at a provider, e.g. `network:*.servicebus.windows.net`. `<domain>` needs at least two labels (`*.com` is not honoured). |
| `secrets:<name>` | `ctx.secrets.get('<name>')` for that one secret (see [Secrets](#secrets--api-keys-per-collection)). |
| `tools:<name>` / `tools:<family>.*` | `ctx.sl.tools.run('<name>', args)` for a platform tool, e.g. `tools:pdf.create`, or `tools:pdf.*` for every PDF tool (see [Platform tools](#platform-tools--pdfs-labels-barcodes)). |

If you don't declare `network`, `ctx.fetch` is absent. Reading a secret you didn't declare with
`secrets:<name>` throws.

---

## The `ctx` object

```ts
interface ServerFunctionContext {
  collectionId: string
  appId: string

  /** SmartLinks SDK, pre-scoped to your declared `authority`. Capabilities cap what it may do.
   *  Key resources: `sl.appRecords` (per-app records, incl. race-safe `claim`), `sl.appData`
   *  (general/app-wide config + data — URLs, flags, arrays), `sl.counters` (atomic numbering),
   *  `sl.tags`, `sl.contacts`, `sl.interactions`, `sl.products`, `sl.attestations`. */
  sl: SmartLinks

  /** Capability-gated secrets (need `secrets:<name>`). `get(name)` reads this app's own secret on the
   *  collection first, then the app-level one; `app(name)` reads the app-level secret only. */
  secrets: { get(ref: string): Promise<string | null>; app(ref: string): Promise<string | null> }

  /** Who invoked this function. */
  caller: {
    userId: string | null   // null for anonymous/public/system calls
    anonymous: boolean
    origin?: string | null  // http
    ip?: string | null      // http
    via: 'http' | 'event' | 'cron'
    userGroups: readonly string[]  // keys of the user groups the caller is in ([] when anonymous)
  }

  /** Outbound HTTP — present only if you declared `network` (host-scoped if `network:<host>`). */
  fetch: typeof fetch

  /** Structured logging — returned inline on the admin surface and recorded as an
   *  execution activity event (owner Errors & Activity console). See "Seeing your
   *  function's runs and logs" below. */
  log: (message: string, data?: Record<string, any>) => void
}
```

**Use `ctx.sl` for anything SmartLinks** — it is the same SDK surface you use client-side,
already authenticated as your declared authority and scoped to the collection. Do **not** try
to construct your own SDK client or carry your own key; that's what `ctx.sl` is for, and it's
the only way authority stays correct.

### Calling a function from your app (client side)

From a page/UI, invoke an `http`-trigger function with the SDK — no manual fetch, no URL building:

```ts
// public function (runs on the caller's authority — signed-in owner, else public):
const res = await SL.functions.call(collectionId, 'increment', { /* becomes event.body */ })
// admin surface (needs an admin session):
const res = await SL.functions.callAdmin(collectionId, 'recomputeTotals', { … })
```

`res` is whatever your handler returns. See the `edge-function-test` example for a full page +
function + manifest.

#### Functions are ALWAYS app-scoped

A function belongs to an app, so the canonical route carries the appId:
`POST /collection/:collectionId/app/:appId/functions/:name`. Two different installed apps can each
ship a function of the same name without clashing.

The SDK fills the appId in for you. Initialize with your app's id once, then call by bare name —
the SDK routes it app-scoped:

```ts
SL.initializeApi({ baseURL, appId: 'my-counter-app' })   // usually done by the host/bootstrap
await SL.functions.call(collectionId, 'pressCounter')     // → /collection/:c/app/my-counter-app/functions/pressCounter
```

To call a *different* app's function, pass the appId explicitly:

```ts
await SL.functions.call(collectionId, 'pressCounter', {}, { appId: 'some-other-app' })
```

**Where it runs.** A function runs on a collection when the app is **installed** there (enabled in
the collection's apps); or the app is **restricted** to a list of collections (what publishing from
Forge sets for every developer) and this collection is on it, e.g. your own sandbox; or the app is
**public**, meaning a registered app with no restriction list, which only platform admins can
publish. Anything else gets `404 APP_NOT_INSTALLED`: a function can run with the collection's own
authority and secrets, so a developer's app can't reach a collection that hasn't taken it on.

**Who may run server code at all.** Until functions move to an isolated runner, only TRUSTED apps
execute: public (unrestricted) apps, or apps a platform admin has marked `functionsTrusted: true`.
Developer apps — restricted to their own collections, which includes every app published from
self-serve Forge — get `403 FUNCTIONS_NOT_ENABLED` until they're trusted. A platform admin can also
switch any app's functions off with `functionsTrusted: false`.

**Which release.** With no channel, the server runs the release the collection has **installed** (stable for a
public app that isn't installed) — what production wants, so app code just calls `SL.functions.call(collectionId, name)`. To run
another release, the channel goes **in the path**: `/app/:appId/<dev|alpha|beta|stable>/functions/:name`.
The SDK adds it for you when the host tells the app which channel it's running as — Forge's preview
of a Test build passes `appChannel=dev` in the app's context, so the same code calls the dev build
there and the installed build in production. You can also set it yourself:

```ts
SL.initializeApi({ baseURL, appId: 'my-counter-app', appChannel: 'dev' }) // whole app
await SL.functions.call(collectionId, 'pressCounter', {}, { channel: 'beta' }) // one call
await SL.functions.call(collectionId, 'pressCounter', {}, { channel: null })   // force the installed release
```

**Public address on the collection's own site (webhooks, integrations).** Every collection has a
site host — `<name>.smartlinks.host` once a name is claimed, else `c-<collectionId>.smartlinks.host` —
returned as `collection.siteHost`. App functions are reachable there:

```
https://<siteHost>/_fn/<appId>[/<channel>]/<function>[/<sub-path…>]
```

```ts
const col = await SL.collection.get(collectionId)
const webhookUrl = SL.functions.siteUrl(col, 'stripeWebhook', { appId: 'my-shop' })
// → https://acme.smartlinks.host/_fn/my-shop/stripeWebhook   (give this to Stripe)
```

Built for integrations: **every HTTP method** the function declares in `trigger.methods` (default
POST only), **any content type** with the exact bytes in `event.rawBody` (verify signatures with
`crypto.subtle`), **sub-paths** after the name when the function declares `trigger.path` (`"/*"`, or a
pattern like `"/orders/:id"` → `event.params.id`), and the function's own `Response` — status, headers,
CORS — goes back unchanged (the platform adds no CORS headers there; declare `OPTIONS` and answer
preflights yourself if browsers call you cross-origin). Bodies up to 6 MB.

```js
// manifest: { name: 'orders', trigger: { type: 'http', methods: ['GET', 'PUT'], path: '/orders/:id' }, visibility: 'public' }
export async function orders(ctx, event) {
  if (event.method === 'GET') return ctx.sl.appRecords.get(event.params.id)
  // PUT: verify the sender first — e.g. an HMAC over event.rawBody with a secret
}
```

Security: the platform never hands a caller's SmartLinks credential to function code (if it signed
the caller in from `Authorization`, that header is removed and you get `ctx.caller`); your OWN
`Authorization` scheme for webhooks passes through. `siteUrl` only includes a channel you ask for —
point production webhooks at the bare address and test ones at `/dev/`.

The channel is never a query parameter: the function owns its query string (`?channel=sms` reaches
your handler untouched), and a configured URL — a webhook, a third-party callback — can only ever
hit the channel it names. Point production webhooks at the bare path and test ones at `/dev/`.

If no appId is available (not set on init, none passed), the call falls back to the **deprecated
flat path** `/collection/:c/functions/:name`, which searches only the collection's **enabled** apps,
resolves by bare name, and **rejects with `409 AMBIGUOUS_FUNCTION`** when more than one defines that
name (a first-party builtin still wins). Always prefer an appId.

> There is no such thing as an app-less function. First-party builtins (e.g. the `functions.ping`
> diagnostic) belong to the reserved `smartlinks` app. A "global" function is just an app enabled on
> the `global` collection and called at `/collection/global/app/:appId/functions/:name` — same two
> facets (collection + app), with `global` as the sentinel collection.

---

## Inputs — data handed to your function

Declare what your function needs and the platform fetches it **before** the run: read it from `ctx.inputs` instead of calling `ctx.sl` first. One less round trip — and for functions running in the isolated runner, one less network hop.

```jsonc
// app.manifest.json → functions.definitions[]
{
  "name": "onProductChanged",
  "trigger": { "type": "event", "eventTypes": ["product.updated"] },
  "capabilities": ["sl:products:read", "sl:data:read"],
  "inputs": { "appConfig": true }            // entity is on by default for event triggers
}
```

```js
export async function onProductChanged(ctx, event) {
  const product = ctx.inputs.entity                     // the product that changed
  const { interactionIds } = ctx.inputs.appConfig || {} // this app's config for the collection
}
```

| Input | What you get | Needs | Triggers |
|---|---|---|---|
| `entity` | The record the event is about: the product, your app's record, the interaction event, or [a reply to your message](#hearing-replies-to-your-messages). **On by default**; `"entity": false` opts out. | read on that resource (`sl:products:read`, `sl:records:read`, `sl:replies:read`) | event |
| `collection` | The collection's public record | — | all |
| `appConfig` | Your app's config for this collection (where setup like `interactionIds` lives) | `sl:data:read` | all |
| `product` | A product named by the request: `{ "from": "body.productId" }`, `"query.<field>"` or `"path"` | `sl:products:read` | http |

- **Same rules as `ctx.sl`.** Inputs are fetched with your function's authority and capabilities, scoped to the collection it runs in — a product from another collection is never fetched.
- **Never an error.** Not found, not allowed or larger than 256 KB → that input is `null`. Check before you use it.
- **Current state.** Event inputs are fetched when your function runs, so you see the record as it is now; `event` still carries the ids.
- **Checked at publish.** An unknown input, a bad `from`, or a missing capability fails validation.
- **Testing:** pass `inputs` to the test context — `createFunctionTestContext({ def, inputs: { entity: { id: 'p1', name: 'Kettle' } } })`.

## Exposing a function to the AI agent

An `http` function can be offered to the AI agent as a **callable tool**, alongside the built-in
tools. The model calls it, the server runs it, and the result is fed back into the loop. Opt in from
the manifest with an `agent` block (full reference: [agent-tools.md](agent-tools.md)):

```jsonc
{
  "name": "getLoyaltyBalance",
  "trigger": { "type": "http" },
  "visibility": "admin",
  "authority": "caller",
  "capabilities": ["sl:records:read"],
  "agent": {
    "tool": true,
    "title": "Loyalty balance",
    "description": "Look up a member's current loyalty points balance.",
    "input": {
      "type": "object",
      "properties": { "memberId": { "type": "string" } },
      "required": ["memberId"]
    },
    "approval": "auto"                       // 'require' = human confirms before each call
  }
}
```

The agent becomes **just another caller surface** — your function's `visibility`, `authority`, and
`capabilities` are enforced exactly as on the http route. Nothing new is granted. The agent's tool
arguments arrive as the function's request `body`, and whatever you return becomes the tool result the
model sees. `approval: "require"` tools are held back from the autonomous server-side loop until the
human-approval UX ships.

Include your app's functions in an agent run:

```ts
// Agentic Responses:
await SL.ai.chat.responses.create(collectionId, {
  model: 'balanced', input: 'What is member 42's balance?',
  server_tools: true,                              // built-in tools
  app_functions: { appId: 'my-loyalty-app' },      // + this app's ai.tool functions
})

// Or the one-shot agent loop:
await SL.ai.agent.run(collectionId, {
  input: '…', appFunctions: { appId: 'my-loyalty-app' },
})
```

On the **consumer surface**, a `visibility: "public"` function reaches a public assistant via the
public agent loop — the caller runs as the signed-in consumer (`'owner'`, send the authKit bearer) or
anonymous (`'public'`):

```ts
await SL.ai.publicClient.agentRun(collectionId, {
  input: '…',
  appFunctions: { appId: 'my-app' },   // this app's public agent tools
  server_tools: ['web.search'],         // built-ins are an explicit allowlist on the public surface
})
```

`channel` (default `'stable'`, pass `'dev'` to test a dev build) and `only: string[]` narrow which
functions are exposed. Only `http` functions with `agent.tool: true` are eligible; `event`/`cron`
functions never are. A built-in tool of the same name wins the clash.

### One unified toolbelt

Rather than juggling `server_tools` + `app_functions`, declare everything in one `toolbelt` — built-in
tools, one **or several** apps' functions, and (reserved, staged) front-end client tools:

```ts
await SL.ai.chat.responses.create(collectionId, {
  input: '…',
  toolbelt: {
    builtins: ['web.search', 'document.read'],      // true = all, [names] = subset, omit = none
    appFunctions: [{ appId: 'loyalty' }, { appId: 'catalog' }],  // several apps at once
    // clientTools: [ … ]  // reserved — the client-tool bridge is staged
  },
})
```

The same `toolbelt` works on `ai.agent.run` and `ai.publicClient.agentRun` (on the public surface
`builtins` is an explicit allowlist — `true` is treated as none). Precedence on a name clash: a
built-in wins, then earlier `appFunctions` sources win over later ones.

> Directly (no model): every function is also callable deterministically — `SL.functions.call` /
> `callAdmin` (above), the same way the built-in tools are callable via `SL.ai.tools.run`.

---

## Runtime — what your function can use

Your function runs in a **web-standard sandbox** (think Cloudflare Workers / Deno), **not
Node**. Concretely it targets the **WinterTC Minimum Common Web Platform API** (WinterTC is the
Ecma International technical committee for this, formerly WinterCG) — the same surface those
runtimes guarantee — so what you can rely on is portable, and the future isolated runner will
host the same bundle unchanged.

**Available globals** (no import needed):
- **Data / encoding:** `JSON`, `URL`, `URLSearchParams`, `TextEncoder` / `TextDecoder`,
  `atob` / `btoa`, `Buffer`, `structuredClone`.
- **Crypto:** `crypto` (Web Crypto) — `crypto.subtle` for hashing / HMAC / encrypt / sign /
  verify, `crypto.getRandomValues`, `crypto.randomUUID`.
- **HTTP:** `fetch`, `Headers`, `Request`, `Response`, `FormData`, `Blob`, `File`,
  `AbortController` / `AbortSignal` (use one for **request timeouts**).
- **Streams & timing:** `ReadableStream` / `WritableStream` / `TransformStream`,
  `CompressionStream` / `DecompressionStream` (gzip/deflate for third-party payloads), the timer
  functions, `queueMicrotask`, `performance`, `console`.
- **Runtime identity:** `navigator.userAgent` reports the runtime key (currently
  `"SmartLinks-Functions"`) — use it if a portable dependency needs to feature-detect the host.
  It stays stable when functions move to the isolated runner.

**Not available:** `require` / `import` of platform or Node modules, `process`, `fs`, and the
Node built-ins (`node:crypto`, `node:http`, …). There is no ambient database, key, or network
handle — everything the platform gives you comes through **`ctx`**.

**Dependencies:** bundle them. Your build must produce a **self-contained** UMD (deps compiled
in), and those deps must be **edge-compatible** — pure JS / Web APIs. A library that reaches for
Node built-ins (e.g. `axios`'s Node adapter, anything using `node:crypto`) will fail to load.
Prefer the platform primitives above over a dependency; when you do need one, pick edge-safe:

| Need | Native? | Recommended (bundle, edge-safe) |
|---|---|---|
| JSON | **native** — `JSON.parse/stringify` | — |
| XML parse / build | no | `fast-xml-parser` |
| CSV | no | `papaparse` |
| Schema validation of inputs | no | `zod` |
| JWT (sign/verify for a third-party API) | Web Crypto can, verbosely | `jose` |
| Hash / HMAC / encrypt | **native** — `crypto.subtle` | — |
| PDF **text** extraction (cheap first-pass, no AI) | no | `unpdf` — a serverless/WASM pdf.js build with no Node deps; `import { extractText } from 'unpdf'`. Text only. |

> **PDFs in a server function:** for a cheap text-layer check use `unpdf` (edge-safe, WASM). For
> anything heavier — rendering pages, vision extraction, **barcode/QR decode**, or prepress/spot-colour
> inspection, **OCR of small print** — call the platform tools `pdf.render` / `pdf.extract` /
> `pdf.decodeBarcodes` / `pdf.inspectGraphics` / `image.ocr` via `ai.tools.run`; those run in the full
> platform runtime, not the sandbox.

**The common actions, and how to do each:**

| You want to… | Use | Requires |
|---|---|---|
| Call a third-party API (GET/POST) | `ctx.fetch(url, init)` — the standard Fetch API | capability `network` or `network:<host>` |
| Read a secret (API key, signing key) | `await ctx.secrets.get('<ref>')` | capability `secrets:<ref>` |
| Hash / HMAC-sign / verify / encrypt | `crypto.subtle` (Web Crypto) | — |
| Random id / bytes | `crypto.randomUUID()` / `crypto.getRandomValues()` | — |
| Read or write SmartLinks data | `ctx.sl.*` (records, products, attestations, …) | the matching `sl:<res>:<read\|write>` |
| Read/write your app's own data (config, URLs, counters, arrays) | `ctx.sl.appData.get()` / `ctx.sl.appData.set({…})` — collection-scoped by default; `ctx.sl.appData.global.*` (or `{ scope:'global' }`, or declare `dataScope:'global'`) for the app-wide bucket. It's your OWN namespace, so **any** authority may read/write it | `sl:data:read` / `sl:data:write` |
| Read ANOTHER app's data (as the caller may see it) | `ctx.sl.app('other-app').data.get()` — caller-authority, this collection, public-filtered, read-only | `sl:data:read` |
| Guarantee a UNIQUE claim (one entry per tag, one-per-user, idempotency key, a number nobody else holds) | `ctx.sl.appRecords.claim({ …, singletonPer, customId })` → `{ record, created, conflict? }` — see below | `sl:records:write` |
| Hand out the next number (tickets, order numbers) | `ctx.sl.counters.next('tickets')` — atomic, distinct per caller | `sl:data:write` |
| Track a job through its stages (a production job, a repair, a fulfilment) | `ctx.sl.workOrders` — the shared work order; stages, holds, progress → `operations.md` | `sl:workorders:write` |
| Know how much of something there is and where; move, allocate, hold or count it | `ctx.sl.stock` — quantities in containers, changed by movements, never below zero → `operations.md` | `sl:stock:write` |
| Ask whether you will run short, and when | `ctx.sl.stock.position({ productId, horizonDays })` — on hand, on order, being made, needed, first short day | `sl:stock:read` |
| Say what a product is made of, or what a batch really used | `ctx.sl.boms`, `ctx.sl.madeFrom` → `operations.md` | `sl:boms:write`, `sl:madefrom:write` |
| Change numbers in a record (stock, counts, balances) without losing updates | `ctx.sl.appRecords.adjust(id, { qty: -5 }, { atLeast: { qty: 0 } })` — in place, conditions checked after the change | `sl:records:write` |
| Several record writes that land together or not at all (a stock move) | `ctx.sl.transaction([ops], { idempotencyKey })` — see below | `sl:records:write` |
| Totals: stock per location, forecast per SKU | `ctx.sl.appRecords.aggregate({ groupBy: ['data.location'], metrics: ['sum:qty'] })` | `sl:records:read` |
| Keep a history of what happened (stock moves, counts) without growing your records | `ctx.sl.history.log('stock.moved', {…})`, or a `log` op in a transaction; read with `ctx.sl.history.query({…})` | `sl:history:write` / `sl:history:read` |
| Check a tapped tag is real | `ctx.sl.tags.resolve(proofId)` → `{ id, claimSetId, code }` or `null` | `sl:tags:read` |
| Put a visitor's details on a contact | `ctx.sl.contacts.upsert({ email, firstName, … })` → `{ contactId, created }` (fills empty fields only) | `sl:contacts:write` |
| Record "they did X" | `ctx.sl.interactions.record({ interactionId, contactId, outcome, metadata })` | `sl:interactions:write` |
| Message one person: a confirmation, a reminder, a cancellation, an update | `ctx.sl.messages.send({ to: 'caller' \| contactId, templateId \| message: { subject, body, languages? }, about: { type, id, view?, params? } })` → `{ ok, channel }` or `{ ok: false, reason }` — their preferred channel, their opt-outs respected, logged with your app and what it's about; see [comms.md](comms.md#messaging-one-person-from-an-app) | `sl:messages:write` |
| Hear what they write back | Send with `replies: 'app'` and `about`, and listen for `message.replied:<about.type>`; see [Hearing replies to your messages](#hearing-replies-to-your-messages) | `sl:replies:read` |
| Find, add or change any contact; put people in user groups; email staff; work with your app's cases and threads; read Messages | See [People and conversations](#people-and-conversations) | each its own |
| Land a loyalty / CRM provider's view of a person (member id, tier, points, tags, external ids) | `ctx.sl.members.apply({ identity, contact?, loyalty?, tags?, externalIds? }, { provider })` → `{ contactId, op }` — matches by id, external id, email or phone; profile fields fill-empty only; see [connectors.md](connectors.md#loyalty-and-crm-connectors) | `sl:members:write` |
| Invoke a connector's action — redeem, enrol, issue a coupon, raise a ticket — with the connector's credentials | `ctx.sl.connectors.call('acme-loyalty', 'redeem', { rewardId })` → the action's result; `ctx.sl.connectors.actions(appId)` lists them; see [connectors.md](connectors.md#actions-provider-operations-on-demand) | `sl:connectors:write` |
| Ask "is this person gold or above?" without holding their member record | `ctx.sl.entitlements.check('tier>=gold')` → `{ allowed, basis, asOf, attributes }` for the signed-in caller (or `{ identity, token, fallback }`); see [entitlements.md](entitlements.md) | `sl:entitlements:read` |
| Is the caller a paid-up member, and at what level? Grant a plan by hand | `ctx.sl.memberships.memberOf()` → `{ member, level, subscriptions }`; `ctx.sl.memberships.grant({ planId, contactId })` (memberships.md) | `sl:memberships:read` / `sl:memberships:write` |
| Which company is this address at? Make a company, put someone at it | `ctx.sl.companies.byDomain(email)`; `ctx.sl.companies.create({ name, domains })`; `ctx.sl.companies.contacts.add(companyId, { contactId, role })` (companies.md; needs `authority: 'collection'`) | `sl:companies:read` / `sl:companies:write` |
| Take a booking with your own checks (hours, queue token, payment) | `ctx.sl.bookings.create({ slotId \| resource + time, contactId, status, idempotencyKey })` — never oversold, never double-booked; also `confirm` / `cancel` / `move` / `mine` / `freebusy` / `message` (everyone booked, hydrated) / `slots.*` / `blocks.*` (see [bookings.md](bookings.md)) | `sl:bookings:write` (`sl:bookings:read` to read) |

Notes:
- **Talking to the SmartLinks core is `ctx.sl`, not HTTP.** The common pattern — *validate /
  process, then act on the core* — is: check the input, then call `ctx.sl.appRecords.create(…)`,
  `ctx.sl.products.update(…)`, etc. `ctx.sl` is already authenticated as your declared authority
  and capped by your capabilities, so you never construct a SmartLinks API URL or carry a key.
  Use `fetch`/`ctx.fetch` for *third-party* servers; use `ctx.sl` for SmartLinks itself.
- **There is one `fetch`, and it is capability-gated.** Whether you call the global `fetch` or
  `ctx.fetch`, the behaviour is identical: the call **throws** unless your declared `network`
  (or `network:<host>`) capability covers the target host — the same way Deno's `fetch` throws
  without `--allow-net`. There is no ungated escape hatch. Declare the hosts you need.
- **Secrets are read-only at runtime.** You fetch a secret you declared; you do **not** set or
  rotate secrets from a function — that's an admin/deploy-time operation on the platform.
- **Signing a webhook / verifying a signature** is `crypto.subtle` with an HMAC key imported
  from a secret — no Node `crypto` needed.

---

## Uniqueness, numbering and people — the race-safe primitives

A public function is called by many people at once. These primitives make the outcome right no matter
how the calls interleave — the **database** decides, never a read-then-write in your code.

### `appRecords.claim(fields)` — a unique create

Like `create`, but the record names a **unique key**, and it's inserted only if that key is free.
Otherwise you get the record already holding it back, **unchanged** (never updated):

```ts
const { record, created, conflict } = await ctx.sl.appRecords.claim({
  recordType: 'entry',
  singletonPer: 'proof', proofId: tag.id,   // key 1: one live entry per tag
  customId: String(number),                 // key 2: one record per number, ever
  data: { number },
})
// created: true  → you got it
// created: false → conflict 'singleton' (this tag already has an entry: `record` is it)
//                  or 'customId' (that number is held by someone else: take another)
```

- **`singletonPer`** — `'collection' | 'product' | 'variant' | 'batch' | 'proof'`, with its anchor id
  (`productId`, `proofId`, …). One **live** record per key; deleting it frees the key.
- **`customId`** — unique per `(recordType, scopeType, scopeId, sourceSystem)`, case-insensitive, and
  **never reused** (deleted records keep theirs). Right for numbers that must never be handed out twice.
- Give at least one; with both, the record is created only if both are free.
- Of any number of concurrent claims on one key, **exactly one** gets `created: true`.

### `counters.next(name, { start?, by? })` — the next number

An atomic counter for your app in this collection: every caller gets a distinct value, even under a
burst (one row, incremented in one statement). The first call returns `start` (default 1). Counters only
move forward and live apart from your config, so no config save can rewind one. `counters.get(name)`
reads the last value handed out (`null` before the first). Name a new counter to start again from `start`.

**Counter + claim = a number nobody else can ever hold.** Take `next()`, then `claim` with
`customId: String(n)`. If the claim says `conflict: 'customId'`, take `next()` again. A failed or raced
attempt only leaves a gap — never a duplicate.

### `appRecords.adjust(id, by, { atLeast?, atMost? })` — numbers that never lose an update

Adds to numbers in a record's `data` in ONE statement, so twenty scanners taking from the same bin at
once each land: no read-then-write, no lost counts. A missing value counts as 0. `atLeast` / `atMost` are
checked on the values **after** the change, inside the same statement:

```ts
// Take 5 from bin A — refused (nothing changes) if it would go below zero.
await ctx.sl.appRecords.adjust(binA, { qty: -5 }, { atLeast: { qty: 0 } })
```

Refusals carry `code`: `NOT_FOUND` (not this app's record in this collection, or deleted), `NOT_A_NUMBER`
(the key holds something else), `CONDITION_FAILED` (409, with the `current` values). Only top-level data
keys; a key named only in a condition is checked as it stands.

### `transaction(ops, { idempotencyKey? })` — all or nothing

Several writes as ONE transaction: every op lands, or none does. The classic: take stock out of bin A,
put it on order line B, and log the move.

```ts
const { results, replayed } = await ctx.sl.transaction([
  { op: 'adjust', recordId: binA, by: { qty: -5 }, atLeast: { qty: 0 } },
  { op: 'adjust', recordId: orderLineB, by: { picked: 5 } },
  { op: 'create', record: { recordType: 'movement', data: { from: binA, to: orderLineB, qty: 5 } } },
], { idempotencyKey: scanId })
```

- Ops: `create` (`record`), `update` (`recordId`, `fields`), `adjust` (`recordId`, `by`, `atLeast?`,
  `atMost?`), `delete` (`recordId`), `log` (`type`, `data`, `entityId?`: a history event, see below).
  Up to 50, run in order. This app's records in this collection only.
- A failing op rolls everything back. The error says which op (`opIndex`) and why (its `code`).
- Change events and realtime updates go out only after the transaction commits, never for a rollback.
- **`idempotencyKey`** ("this was already done"): recorded in the same commit, with what was written
  (ids only). The same key again within 7 days doesn't write; it returns those records as they are now,
  with `replayed: true`. So a handheld that retries after a dropped signal never moves stock twice. Two
  calls with one key at the same moment: one commits, the other replays it. A transaction that failed
  leaves its key free, so a retry can still succeed.
- Use the scan's or the request's own id as the key (one key = one intended change).
- Browser code never writes stock directly: a warehouse screen calls your function.

### `history` — what happened, kept without growing your records

Keep **current state** in records (a bin's quantity, an order's status) and **what happened** in the app's
history: append-only events in SmartLinks' analytics store, kept for good, cheap however many there
are. Picking every order line for years would bloat records; as history it costs nothing operational.

```ts
// In a transaction: commits with the stock change, or not at all.
await ctx.sl.transaction([
  { op: 'adjust', recordId: binA, by: { qty: -5 }, atLeast: { qty: 0 } },
  { op: 'log', type: 'stock.moved', entityId: binA, data: { sku: 'EDP-50', from: 'A1', to: orderId, qty: 5 } },
], { idempotencyKey: scanId })

// On its own:
await ctx.sl.history.log('count.taken', { bin: 'A1', counted: 40, expected: 42 }, { entityId: binA })

// Reading back: this app's events in this collection, newest first (default last 30 days, max 400).
const moves = await ctx.sl.history.query({ types: 'stock.moved', entityId: binA, limit: 20 })
// → [{ id, at, type, entityId, data, actorType, actorId }]
```

- `type`: lowercase letters, digits and `. _ -` (`stock.moved`). `data`: up to 32 KB, so **log a summary**:
  one line for "5 of EDP-50", not five; one line for an RFID count, not one per tag.
- Delivery takes seconds and is retried until it lands; a logged event is never lost. A query reads the
  analytics store, so expect about a second: right for a history panel, not for a hot path.
- The person who called your function is recorded as the actor.

### `appRecords.aggregate(params)` — totals

Counts and sums over your app's records, worked out in the database:

```ts
await ctx.sl.appRecords.aggregate({
  groupBy: ['data.location', 'data.sku'],          // columns, or top-level data keys
  metrics: ['count', 'sum:qty'],                   // sum: / avg: / min: / max: over data numbers
  filters: { record_type: 'bin', data: { warehouse: 'north' }, dataRange: { qty: { gt: 0 } } },
})
// → { groups: [{ 'data.location': 'A1', 'data.sku': 'EDP-50', count: 3, sum_qty: 42 }, …] }
```

Non-numbers are ignored by `sum`/`avg`/`min`/`max`. The same request works from the browser through
`app.records.aggregate` (admin) — see [app-objects.md](app-objects.md).

### `tags.resolve(id)` — is this tap real?

A tap hands your app the virtual-proof id `<claimSetId>-<code>`. `resolve` returns
`{ id, claimSetId, code }` when that code exists in a claim set of **this** collection, else `null`.
Key records to the returned canonical `id`, and refuse `null` — otherwise anyone can invent ids.

### `contacts.upsert(details)` / `contacts.forCaller()`

`upsert` finds the contact by `email` or `phone` (one is required) or creates it, and only **fills
empty fields** — it never overwrites a name or field the contact already has, because a visitor's typed
details are unverified. It's race-safe: two simultaneous entries with one email end on one contact.
Returns `{ contactId, created }`. `forCaller()` is the signed-in caller's own contact (`null` when
anonymous): `{ contactId, email, phone, firstName, lastName, displayName, tags, customFields }`. Use it
to check what a member is before returning member-only content — a level the staff set
(`customFields.level`), a tag. It includes staff-only fields, so return only what the caller may see
(see members.md). **Never return contact ids to public callers** — keep them on your records.

This is not consent. A ticked "keep me updated" box is evidence you can record (below); subscribing
someone to marketing is the double opt-in flow (`comms.signup`, see comms.md).

### `interactions.record(event)` — "they did X"

Records an event of one of **your app's interaction types**: create the type once in admin with
`SL.interactions.ensureType(collectionId, { appId, key: 'raffle-entry' })`, keep its id in your app
config, and pass that id. Unknown ids are refused (`INTERACTION_TYPE_NOT_FOUND`). The event runs the
type's effects and emits `interaction.submitted`, like any submission.

```ts
await ctx.sl.interactions.record({
  interactionId: config.interactionIds.entered,
  contactId,                         // optional
  outcome: 'entered',
  scope: 'raffle-2027',              // optional: a label to count or list these events by
  metadata: { number, consent: true },
  about: { type: 'entry', id: entryId, view: 'entry', params: { entryId }, label: `Entry ${number}` }, // optional
})
```

`about` is the record it concerns, one of your own. An email the type's flow sends then carries it: a reply
opens in Messages with a link to that record, and a function listening for `message.replied:entry` hears it.
The platform's own events (a booking, an order, a membership, a case) carry theirs already: types `booking`,
`order`, `subscription` and `case`, opening your admin views `booking` (`bookingId`), `order` (`orderId`),
`member` (`subscriptionId`) and `case` (`caseId`) where you declare them.

### `bookings.*` — places and time that can't be oversold

`ctx.sl.bookings` is your app's own bookings, slots and blocks (`sl:bookings:read` / `write`). A
function books **admin-side**: any status, the admin zone, any contact — your app's public booking
rules (`publicCreate.bookings`) don't apply, because the function *is* your rules. The platform still
guarantees no overbooking and no overlapping time, so a clash throws (`code`: `SLOT_FULL`,
`RESOURCE_TAKEN`, `PER_CONTACT_LIMIT`, `HOLD_EXPIRED`, …; with `status` and `details`). Pass an
`idempotencyKey` so a retried request returns the first booking (`replayed: true`).

```ts
const me = await ctx.sl.contacts.forCaller()
if (!me) return Response.json({ error: 'sign in' }, { status: 401 })
try {
  const booking = await ctx.sl.bookings.create({
    slotId: body.slotId, quantity: body.quantity, contactId: me.contactId,
    status: 'held', holdMinutes: 15, idempotencyKey: body.requestId,
  })
  return Response.json({ id: booking.id, holdExpiresAt: booking.holdExpiresAt })
} catch (e: any) {
  if (e.code === 'SLOT_FULL') return Response.json({ error: 'sold out', remaining: e.details?.remaining }, { status: 409 })
  throw e
}
```

`ctx.sl.bookings.message({ templateId, slotId | from, to, resourceType?, resourceId?, channel? })` sends a
template to everyone booked (each hydrated with their own booking) — the five-line reminder cron:

```ts
// manifest: { name: 'remind', trigger: { type: 'cron', schedule: '0 17 * * *' }, capabilities: ['sl:bookings:write'] }
export async function remind(ctx) {
  const from = new Date(); from.setDate(from.getDate() + 1); from.setHours(0, 0, 0, 0)
  const to = new Date(from); to.setDate(to.getDate() + 1)
  return ctx.sl.bookings.message({ templateId: 'bp.' + ctx.collectionId + '.reminder', from, to })
}
```

The local harness runs bookings in memory with the same rules (capacity, per-person limits, no
overlaps, idempotency, holds): `ctx.memory.bookings`.

---

## Platform tools — PDFs, labels, barcodes

`ctx.sl.tools.run(name, args)` runs one of the platform's deterministic tools from your function: no
model, no agent loop. Declare each tool as a capability: `tools:pdf.create`, or `tools:pdf.*` for the
whole family. Open to functions: `pdf.create`, `pdf.merge`, `pdf.fill`, `pdf.inspect`, `pdf.render`,
`pdf.decodeBarcodes`, `pdf.inspectGraphics`, `pdf.preflight`, `pdf.printReady`, `pdf.edit`,
`image.transform`, `image.ocr`, and `pdf.extract` (a PDF + a JSON schema → its fields; it calls a model, so it is refused when the collection's AI budget is used up) (arguments as in [ai.md](ai.md)). A site's server code may use them too.

- **Identity:** the call runs as the function's collection, whatever the caller. An anonymous caller
  holding only your own key gets the same result; the work is attributed and billed to the collection.
- **Rate:** per collection (10 calls a second by default); bursts wait rather than fail.
- **Failure:** throws an `Error` with `code` (`bad_args`, `too_large`, `too_many_pages`,
  `resource_timeout`, `timeout`, `busy`, `TOOL_NOT_AVAILABLE`, or a capability denial).

**Labels with `pdf.create`.** Exact page sizes, many pages in one render, and bytes straight back:

```ts
// capabilities: ["tools:pdf.create", "tools:pdf.decodeBarcodes"]
export async function printLabel(ctx, event) {
  const { gtin, lot, expiry, qty = 1 } = event.body
  const barcode = bwipjs.toSVG({ bcid: 'gs1-128', text: `(01)${gtin}(10)${lot}(17)${expiry}` }) // inline SVG
  const pdf = await ctx.sl.tools.run('pdf.create', {
    width: 100, height: 50, unit: 'mm',                      // exact; output is 1:1
    head: '<style>.l{position:absolute;font:3mm Arial}</style>',
    pages: Array.from({ length: qty }, () => `<div class="l" style="left:4mm;top:3mm">Lot ${lot}</div>
      <div style="position:absolute;left:4mm;top:10mm;width:92mm">${barcode}</div>`),
    return: 'base64',                                        // or 'signedUrl' + expiresIn
  })
  return { pdf: pdf.base64, pages: pdf.pageCount }
}
```

- **Page size:** `width` + `height` (+ `unit`: mm, cm, in, pt, px) is exact to the point. Otherwise
  `format` ("A4", "Letter"), or the document's own CSS `@page { size }` when neither is given.
- **Pages:** `pages: [html, …]` lays one fragment per page; with an exact size and no margin each page
  box is that size (overflow hidden), so a long value can't push onto the next label. Up to 2000 pages
  and 10 MB of HTML per render.
- **Output:** 1:1 at scale 1 with backgrounds; text stays text and SVG stays vector (render barcodes as
  inline SVG, e.g. bwip-js `toSVG`, never as a canvas bitmap). Colour is RGB; for CMYK pass the result
  through `pdf.printReady`.
- **What loads:** JavaScript does not run. Images, fonts and stylesheets load only from SmartLinks hosts
  (our CDN), Google Fonts or inline `data:` URIs; anything else is skipped and listed in `warnings`.
  Embed brand fonts as `data:` URIs in `@font-face`, or host them on the SmartLinks CDN.
- **Delivery:** `return: 'base64'` (nothing stored), `'signedUrl'` (private link that expires after
  `expiresIn` seconds, default 900, max 7 days — use this for anything with lot, expiry or serial
  data), or `'url'` (public and permanent — artwork and documents meant to be shared).
- **Cache:** the same inputs return the earlier render without rendering again (`cached: true`).
- **Verify:** `pdf.decodeBarcodes` on a `signedUrl` reads the codes back deterministically, so you can
  confirm the digits before answering.

## Files — `ctx.sl.assets`

The collection's assets are its lasting files: a record per file, kept as long as the asset is. Server
code reads them (a PDF to parse, a photo to check) and saves what it makes (a job sheet, a label, a
report) as assets of its own app. Declare `sl:assets:read` or `sl:assets:write`, with **collection
authority** (an asset belongs to the collection, not to a visitor).

```ts
// capabilities: ["sl:assets:write", "tools:pdf.create"], authority: "collection"
const pdf = await ctx.sl.tools.run('pdf.create', { format: 'A4', html, return: 'base64' })
const sheet = await ctx.sl.assets.create({
  name: `Job ${job.ref}.pdf`, contentType: 'application/pdf', base64: pdf.base64,
  labels: ['job-sheet'], metadata: { workOrderId: job.id },
})
// later: the bytes back
const { base64, contentType } = await ctx.sl.assets.read(sheet.id)
```

- **Reads see every asset** in the collection: `get`, `list({ productId?, proofId?, appId?, labels? })`,
  `read(id)` (base64, or `{ as: 'text' }`).
- **Writes act on this app's own assets only.** `create` stamps the asset with your app;
  `replace(id, file)` keeps the old file as a version (same id, same `assetUrl`); `update(id, { name,
  labels, metadata })`; `remove(id)`. Changing another app's asset is refused (`NOT_YOURS`).
- **Size.** `read`, `create` and `replace` carry the file as base64, so up to **7 MB**. Bigger files go
  straight to storage, never through SmartLinks:

```ts
// capabilities add: "network:storage.googleapis.com"
const { uploadId, sessionUrl } = await ctx.sl.assets.startUpload({ name: 'line-3.mp4', contentType: 'video/mp4' })
await ctx.fetch(sessionUrl, { method: 'PUT', body: bytes })     // one request, or chunks with Content-Range
const video = await ctx.sl.assets.finishUpload(uploadId)
```

  To read a large file, fetch its `url` (declare the CDN host, `network:cdn.smartlinks.app`).
- **Who can open the file.** An asset's file is served from the CDN under an unguessable address, as
  every asset is. Keep the address to the people who should have it.

## Temporary and fetched files — `ctx.sl.files`

For files nobody browses: a page or a PDF fetched to read, what was read from it, a result to pass between steps.
They're private to your app, temporary unless kept, and never show in asset lists (see [files.md](files.md)).
Declare `sl:files:read` / `sl:files:write`.

```ts
// capabilities: ["sl:files:write"], authority: "collection"
const page = await ctx.sl.files.fetch('https://supplier.example/spec.pdf', { ttl: '7d' })  // cached by address
const { text } = await ctx.sl.files.extract(page.id, 'markdown')                          // read once, kept beside it
const { data } = await ctx.sl.files.extract(page.id, 'json', { schema })                  // typed fields
const note = await ctx.sl.files.put({ name: 'step.json', data: { done: 2 }, ttl: '1d' })
const { url } = await ctx.sl.files.link(note.id, { minutes: 15 })                         // a signed link
await ctx.sl.files.keep(page.id)                                                           // permanent + public
```

- `fetch(url, { ttl?, maxAge?, force? })`: the same address gives your app the same file while it's fresh; once
  stale, an unchanged page isn't downloaded again. Public addresses only, up to 50 MB.
- `extract(id, 'text' | 'markdown' | 'ocr' | 'json', { schema?, prompt? })`: each file is read each way once.
- `get`, `read(id, { as: 'text' | 'base64' })`, `link`, `keep`, `remove`, `list({ origin?, derivedFromId? })`.
- `ttl` is `1h` to `30d` (default `1d`); a temporary file is removed when it expires.

## AI — `ctx.sl.ai`

`ctx.sl.ai.generate({ prompt, system?, files?, schema?, quality? })` asks a model. `files` are PDFs,
photos or text (`{ assetId }`, `{ base64, contentType }` or `{ text }`); with a `schema` (JSON
Schema) the answer is parsed into `data`. Declare `sl:ai:write`; any authority may use it.

```ts
// capabilities: ["sl:ai:write", "sl:assets:read"], authority: "collection"
const { data } = await ctx.sl.ai.generate({
  prompt: 'Read this sales order.',
  files: [{ assetId }],
  schema: { type: 'object', properties: { salesOrderNumber: { type: 'string' }, lines: { type: 'array', items: { type: 'object', properties: { code: { type: 'string' }, qty: { type: 'number' } } } } } },
})
```

- **Budget, enforced.** Every call is recorded and priced against the collection and your app. When the
  collection's monthly AI budget or credits are used up, the call throws `AI_BUDGET_EXCEEDED` /
  `AI_CREDITS_EXHAUSTED` (402) before anything is spent. Catch it and tell the person plainly.
- **Quality.** `'fast'` (the default) is quick and cheap; `'best'` thinks harder and costs more.
- **Limits.** Up to 10 files and 7 MB in all; 5 calls a second per collection (bursts wait).
- **Failure.** `AI_BAD_JSON` (502) when the answer wasn't JSON of the shape asked for: try again, or ask
  for less at once.

### Uploaded files on a site

In a site's own functions, a file posted to the function arrives intact: `event.rawBytes` holds the
exact bytes of any request, and a multipart form's files are in `event.files` as
`[{ field, filename, contentType, size, base64 }]` (its text fields in `event.body`). `base64` goes
straight into `ctx.sl.assets.create` or `ctx.sl.ai.generate`.

### Making an email attachment

A flow step can attach a file your function makes: `"attach": [{ "function": "receiptPdf" }]` in a
site's `cloud/flows.json` (or an app's blueprint). When the email goes, the platform calls your function
(your app's, in this collection, as the collection, like a connector step) with:

```ts
event.body = { purpose: 'attachment', eventType, interactionId, outcome, contactId, metadata, booking? } // booking: ready-formatted
```

and attaches what it returns:

```ts
// capabilities: ["tools:pdf.create"]
export async function receiptPdf(ctx, event) {
  const b = event.body.booking
  const pdf = await ctx.sl.tools.run('pdf.create', { format: 'A4', html: `<h1>Receipt</h1><p>${b.serviceName}, ${b.when.dateTime}</p>`, return: 'signedUrl' })
  return { filename: `receipt-${b.id}.pdf`, file: pdf.url }          // a private file you made
  // or { filename, contentType: 'application/pdf', content: '<base64>' }, a list of those, or null for none
}
```

- Files: PDF, calendar (`.ics`), images, text / CSV and Office documents; at most 5 per email and 10 MB
  in all. A private file must be one this platform made (`return: 'signedUrl'`), never an outside URL.
- If your function fails or returns something else, the email still goes without it (the reason is in
  your function's runs).
- Other sources need no code: `"calendar"` (a booking event's calendar invite) and
  `{ "asset": "<assetId>" }` (a file in the collection's assets) — see bookings.md, "Flows on booking events".

---

## Worked example — a public competition entry

```ts
// dist/functions — handler for the manifest definition above
export async function submitCompetitionEntry(ctx, event) {
  const { name, email, answer, captchaToken } = event.body || {}

  // 1. Validate — this is YOUR job on a public function.
  if (!email || !answer) return { ok: false, error: 'missing_fields' }

  // 2. Use a declared secret + declared host to verify a captcha.
  const secret = await ctx.secrets.get('recaptcha-secret')
  const verify = await ctx.fetch('https://api.recaptcha.net/verify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: captchaToken }),
  }).then(r => r.json())
  if (!verify.success) return { ok: false, error: 'captcha_failed' }

  // 3. Write with collection authority — something an anonymous caller can't do directly.
  const entry = await ctx.sl.appRecords.create({
    recordType: 'competition-entry',
    data: { name, email, answer, ip: ctx.caller.ip, submittedAt: new Date().toISOString() },
  })

  ctx.log('entry recorded', { entryId: entry.id })
  return { ok: true, entryId: entry.id }
}
```

Declared as `public` + `collection` + `['sl:records:write', 'secrets:recaptcha-secret',
'network:api.recaptcha.net']`, this function is publicly callable, verifies the request
itself, and writes a record no anonymous user could write — but it cannot touch products,
other secrets, or any other collection.

---

## Secrets — API keys per collection

A function that calls another system needs that system's key, and each collection (each customer)
has its own. Your app's **admin screen** saves it; your **functions** read it by the same name.

**1. Declare it** on every function that reads it:

```jsonc
{ "name": "pullOrders", "trigger": { "type": "cron", "schedule": "0,30 * * * *" },
  "capabilities": ["network:api.example-shop.com", "secrets:shop-api-key"] }
```

**2. Save it from your admin screen**, signed in as a collection admin:

```ts
await SL.secrets.put(collectionId, 'shop-api-key', apiKeyFromTheForm)   // create or replace
const { secrets } = await SL.secrets.listOwn(collectionId)              // names + masked hints, e.g. "••••1234"
await SL.secrets.removeOwn(collectionId, 'shop-api-key')
```

The app comes from the SDK's app context (`initializeApi({ appId })`), or pass `{ appId }` as the
last argument. Secrets are write-only: nothing ever returns the value, so show the hint ("saved,
ends 1234") and offer "replace", not "edit". Build this into your own settings screen; the platform
doesn't prompt for it at install.

**3. Read it in the function:**

```ts
const key = await ctx.secrets.get('shop-api-key')   // null until an admin has saved it
if (!key) { ctx.log('shop not connected yet'); return { skipped: 'not connected' } }
```

**Each app's secrets are its own.** `shop-api-key` saved by your app and `shop-api-key` saved by
another app on the same collection are two different secrets; your functions only ever read yours.

`ctx.secrets.get(name)` looks in this order:
1. your app's secret on this collection (saved with `SL.secrets.put`);
2. *SmartLinks' own apps only:* a collection-wide secret of that name. Third-party apps never read these;
3. your app's shared, app-level secret (the same for every collection), if Forge has one for it.

Don't use `SL.secrets.set` for this. It creates a collection secret with a **generated** ref
(`sec_…`) for integration flows, which a function can't name in its manifest.

---

## Scheduled functions (cron)

A `cron` function runs on a schedule, on **every collection that has the app installed**, with
`collection` authority (there's no caller). It's the shape for polling another system ("pull new
orders every 15 minutes"), nightly reconciles, digests and clean-ups.

```jsonc
{
  "name": "pullOrders",
  "trigger": { "type": "cron", "schedule": "*/15 * * * *" },
  "capabilities": ["sl:records:write", "network:api.example-shop.com", "secrets:shop-api-key"]
},
{
  "name": "morningDigest",
  "trigger": { "type": "cron", "schedule": "0 9 * * MON-FRI", "timezone": "Europe/London" },
  "capabilities": ["sl:records:read", "network:hooks.slack.com", "secrets:slack-webhook"]
}
```

- **`schedule`** — standard 5-field cron: minute, hour, day-of-month, month, day-of-week. Lists,
  ranges and steps (`0,30`, `9-17`, `*/15`), month and day names (`JAN`, `MON-FRI`; Sunday is 0 or 7),
  and `@hourly` / `@daily` / `@weekly` / `@monthly` / `@yearly`. When both day-of-month and
  day-of-week are restricted, a day matching either fires (as in cron).
- **`timezone`** *(optional)* — an IANA zone like `"Europe/London"`; the schedule follows its
  summer time. Default UTC.
- **At most every 5 minutes.** A faster schedule, a bad expression or an unknown zone fails the
  release (`SCHEDULE_INVALID`), so it never silently doesn't run.

**What runs:** each installation runs the current release of the channel it's installed on, so a
test collection with the app on `dev` runs your dev build on its schedule. Disabled installs and
expired dev installs don't run.

**The event** your handler receives:

```ts
{ type: 'cron', schedule: '*/15 * * * *', timezone: null, scheduledAt: '2026-10-06T10:15:00.000Z' }
```

`scheduledAt` is the minute the run was due, which is not always the moment it starts: runs queue,
and a late one still carries its own minute. Use it, not `Date.now()`, as the end of the window
you're syncing.

**Write it to be safe to run twice.** Each (collection, function, minute) is enqueued once, but a
run that fails part-way can be retried, and a slow run can still be going when the next one starts.
Keep a cursor (last `scheduledAt` or the other system's own cursor) in the app's records or config,
and upsert by the other system's ID instead of inserting blindly.

Each run is logged like any other function run, and a failure shows in the collection's Errors view.

---

## People and conversations

A function can work with the business's people, and with what is said to them and by them.

| Call | What it does | Needs |
|---|---|---|
| `contacts.get`, `list`, `search`, `lookup`, `query`, `queryFields` | Find any contact | `sl:allcontacts:read`, collection authority |
| `contacts.create`, `update`, `remove` | Add, change or hide one contact | `sl:allcontacts:write`, collection authority |
| `companies.query`, `queryFields` | Search companies | `sl:companies:read`, collection authority |
| `companies.suggestions` | Contacts who look like one company | `sl:allcontacts:read`, collection authority |
| `userGroups.list`, `get`, `members`, `ofUser`, `history` | See groups and who is in them | `sl:usergroups:read`, collection authority |
| `userGroups.addMember`, `removeMember` | Put a person in a group, or take them out | `sl:usergroups:write`, collection authority |
| `comms.preferences`, `channels` | What a person agreed to receive, and how they can be reached | `sl:consent:read`, collection authority |
| `team.notify` | Email the business's own staff | `sl:team:write` |
| `cases.create`, `get`, `update`, `query`, `entries`, `addEntry`, `aggregate`, `summary` | Your app's own cases and their history | `sl:cases:read` / `:write`, collection authority |
| `cases.erase` | Erase the customer from a case, for good | `sl:cases:erase`, collection authority |
| `threads.create`, `get`, `list`, `update`, `reply`, `removeReply` | Your app's own threads and the replies under them | `sl:threads:read` / `:write` |
| `threads.query`, `queryFields`, `aggregate`, `remove` | Search, count and take down your app's threads | the same, and collection authority |
| `conversations.query`, `queryFields`, `about` | Read the business's Messages | `sl:conversations:read`, collection authority |
| `replies.get`, `list` | Read what people wrote back to your app's messages | `sl:replies:read`, collection authority |
| `replies.file` | Open a file that came with one | the same, and `sl:files:write` |

Collection authority means `"authority": "collection"`, or a function that runs on a schedule or an event.
An id that isn't this business's answers `null` (or `false`), not an error. Lists answer
`{ items, nextCursor }`: pass `nextCursor` back as `cursor`. `query` takes the
[standard query](standard-query.md); `expand` also needs the permission to read what it brings in.

### Contacts

```js
// capabilities: ["sl:allcontacts:write"], authority: "collection"
const c = await ctx.sl.contacts.lookup({ email: 'ana@example.com' })
if (c) await ctx.sl.contacts.update(c.id, { tags: [...(c.tags || []), 'vip'], customFields: { level: 'gold' } })
```

- **Two permissions.** `sl:contacts:write` takes the details a visitor typed (`upsert`) and reads the
  caller's own contact (`forCaller`). `sl:allcontacts` is the whole list. Ask for it only if you need it:
  the business sees it as its own line.
- `update` changes only the fields you give. `customFields` and `externalIds` are merged, `tags` are replaced,
  an email or phone is added beside those they have, and `null` clears a text field.
- `create` throws `IDENTITY_CONFLICT` when somebody has that email or phone already. `details.contactId` says who.
- `remove` hides one contact, and staff can bring them back. Erasing, merging and exporting stay with a person.
- **Never return a contact, or a contact id, to a public caller.**

### What people agreed to receive

`comms.preferences(contactId)` says what they said yes and no to; one that is missing was never asked.
`comms.channels(contactId)` says how they can be reached now, and why not. You don't need either before
`messages.send`, which checks for itself. A function can't set them: the yes is the person's own to give.

### Telling the business's staff

```js
// capabilities: ["sl:team:write"]
const out = await ctx.sl.team.notify({
  to: { userGroup: 'warehouse' },       // or 'team' (the default), or { userId }
  message: { subject: 'Low on labels', body: 'Two rolls left.' },
})
if (!out.ok) ctx.log('nobody told', { reason: out.reason })   // 'no_group', 'no_email', 'daily_limit' …
```

It can't write to an email address, so it can't reach anybody but staff. Each app has a daily limit per business.

### Cases

```js
const c = await ctx.sl.cases.create({ category: 'repair', contactId, data: { item }, once: submitId })
await ctx.sl.cases.update(c.id, { status: 'waiting' }, { ifRev: c.rev, entries: [{ kind: 'update', text: 'We have your kettle.' }] })
```

`once` makes a repeat answer the first case, with `existing: true`. `ifRev` refuses the save
(`CONDITION_FAILED`) if somebody saved since you read it; the case as it is now comes in `details.current`.
In a case's history a `note` is for the team and an `update` is for the customer to see.

### Threads

```js
// capabilities: ["sl:threads:write"]: runs as whoever calls it
const t = await ctx.sl.threads.create({ title, body: { text }, visibility: 'public' })
await ctx.sl.threads.reply(t.id, { text: 'Welcome!' })
```

- **Running as the caller** (the default), a function sees public threads and that person's own, and always
  writes as them. It changes only their own thread and removes only a reply they wrote. Changing somebody
  else's throws `FORBIDDEN`. `list()` gives their own; `list({ visibility: 'public' })` gives everybody's public ones.
- **With collection authority** it sees and changes all of your app's threads, so check who is asking yourself.
- Your app's `ownerEdit.threads` setting says when people may change their own thread directly from the
  browser. `{ "whileStatus": [] }` closes that, so every change goes through your function.

### The business's Messages

`conversations.about({ type, id })` lists everything said about one of your app's records: what you and staff
sent, and what the person wrote. It leaves out the team's notes and spam. `conversations.query` reaches every
conversation the business has.

The business sees `sl:conversations:read` marked as high risk. If you only need the answers to what your app
sent, use `replies` instead.

### Testing them

The [test context](#testing--preview) enforces the permissions and authority above. It has no store for these
calls: give your own (`sl: { threads: { get: async () => thread } }`), or get a stub back.

## Hearing replies to your messages

Your app emails or texts somebody and they write back. A function that listens for `message.replied` gets what
they wrote, so your app can act on it: post it in the forum thread, add it to the repair, answer the
question.

**1. Ask for replies when you send** ([comms.md](comms.md#replies-that-come-back-to-your-app)):

```js
await ctx.sl.messages.send({
  contactId,
  message: { subject: 'Your repair is ready', body: 'Reply to this email if you have a question.' },
  about: { type: 'repair', id: repairId },   // your app's own record: a reply says which one it answers
  replies: 'app',
})
```

**2. Declare a function that listens.** Both the sending function and this one need `sl:replies:read`.

```jsonc
{
  "name": "onEmailReply",
  "trigger": { "type": "event", "eventTypes": ["message.replied:repair"] },
  "capabilities": ["sl:replies:read", "sl:records:write"]
}
```

`message.replied:<about.type>` hears replies about one kind of record; plain `message.replied` hears them
all. Listening without `sl:replies:read` is refused when you publish (`EVENT_CAPABILITY`). The business sees
the permission as "Read what people reply to the messages this app sends", with the files they send, and a
third-party app hears nothing until the business has approved it.

**3. Act on the reply:**

```js
export async function onEmailReply(ctx, event) {
  const { messageId, contactId, about } = event.context
  const reply = ctx.inputs.entity
  if (!reply) throw new Error('reply not available')   // tried again later
  if (!reply.text) return                              // nothing to post: leave it in Messages for a person

  // The message id is the record's unique key, so a second run adds nothing.
  await ctx.sl.appRecords.claim({
    recordType: 'repair-note',
    customId: messageId,
    data: { repairId: about.id, contactId, text: reply.text },
  })
  return { handled: true }                             // done: close the conversation
}
```

**The event** (`event`) carries ids only:

```ts
{
  type: 'message.replied:repair',
  entityType: 'message', entityId: '<messageId>',
  context: {
    appId,                    // your app
    messageId,                // the reply
    conversationId,           // its conversation in Messages
    contactId,                // who replied: the person you wrote to
    channel,                  // 'email', 'sms' or 'whatsapp'
    inReplyTo,                // the message of yours it answers
    about: { type, id },      // what that message was about
    matchedBy,                // texts and WhatsApp only: 'quoted' or 'latest' (see below)
  },
}
```

**The reply** (`ctx.inputs.entity`) is on by default, like any event's record:

| Field | What it is |
|---|---|
| `id`, `conversationId`, `contactId`, `channel`, `inReplyTo` | The same ids as in `event.context` (`id` is the `messageId`) |
| `subject` | The email's subject, or `null` (a text has none) |
| `text` | What they wrote, without the quoted email and signature, up to 50,000 characters. **It can be `null`** (a long reply whose stored email can't be read) or empty (only a photo, say). If they wrote nothing above the quoted email, it is the quoted email |
| `attachments` | `[{ filename, contentType, size }]`: what came with it. Open one with `ctx.sl.replies.file(reply.id, index)` (below) |
| `createdAt` | When it was sent. Read it with `new Date(reply.createdAt)` |

- **Act once per `messageId`.** The same reply can run your function twice. Return `{ handled: true }` the
  second time too.
- **Throw to be tried again.** Unlike other events, a run that throws is tried again: up to 10 tries over
  about three and a half hours. After that the reply is still in Messages, waiting for a person.
- **Return `{ handled: true }` when you have dealt with it.** That closes the conversation, which staff can
  still read under Closed. It stays open if a member of staff has taken it, staff wrote last, or another
  message in it still waits for a person. Without it, every reply waits in Messages as needing an answer.
- **Only your app hears it.** The event goes to the app that sent the email, never to other apps or to
  integration flows, even those listening for `*`.
- **Without `replies: 'app'`** you still hear the reply if the email had an `about` and the business has
  chosen to have every reply come to Messages.
- **Test it** by passing the reply in: `createFunctionTestContext({ def, inputs: { entity: { id: 'm1', text: 'Thanks!' } } })`.

### Opening what they sent

```js
// capabilities: ["sl:replies:read", "sl:files:write"]
const file = await ctx.sl.replies.file(reply.id, 0, { ttl: '7d' })   // the first attachment
if (file) { const { url } = await ctx.sl.files.link(file.id, { minutes: 15 }) }
```

It is saved as a private file of your app's, for a day unless you give a `ttl` (`1h` to `30d`). `null` means
there is no such file, or it is gone. `ctx.sl.files.keep` makes it permanent **and public**, so look before you
keep what a stranger sent. `ctx.sl.replies.list({ type, id })` lists the replies about one record, for a
function that wasn't listening.

### Texts and WhatsApp

An email says which message it answers. A text doesn't, so `event.context.matchedBy` says how sure we are:

- **`'quoted'`**: they pressed Reply on your WhatsApp message. It is certain.
- **`'latest'`**: yours was the last message they were sent on that channel, within the last three days. It is a
  good guess: they may be writing about something else. If staff or another app has written since, you are not told.

**Before you show their words to anyone else** (posting them in a forum, say), act on `'quoted'` only. They may
not know they are answering in public. Use `'latest'` for what only the business sees.

### When you are not told

These replies raise no event. They wait in Messages for a person:

- **Somebody else answered.** The sender's address is not one we hold for the person you wrote to (a
  forwarded email, for example). Another address of the same contact is fine.
- **Spam,** or an email whose sender is forged.
- **Automatic answers,** such as an out-of-office.
- **Too many.** More than 20 in an hour from one person about one record: the rest wait.
- **It answers staff.** A reply to something a member of staff wrote in the conversation is between them.

- **It can't be matched.** A text or WhatsApp message that answers nothing of yours, by the rules above.
- **STOP** and the other words that opt a person out.

An email carrying a virus is dropped and is not kept at all.

So never tell people your app has seen every reply, and don't use a missing reply as a "no".

---

## Invoking an http function

An `http` function is called by POSTing to the app-scoped functions endpoint on the
surface that matches its `visibility`:

```
POST /admin/collection/:collectionId/app/:appId/functions/:name    # visibility: admin  (collection-admin auth)
POST /public/collection/:collectionId/app/:appId/functions/:name   # visibility: public (auth optional)
GET  /{admin|public}/collection/:collectionId/app/:appId/functions # list this app's functions on the surface
POST /{admin|public}/collection/:collectionId/app/:appId/dev/functions/:name  # a specific channel's release
```

Add a channel segment to run a specific release: `/app/:appId/dev/functions/:name` (also `alpha`,
`beta`, `stable`; anything else is a 404). Without one, the collection's installed release runs.
The app must be installed on the collection, on the app's restricted list, or a public app (see
"Where it runs"); otherwise `404 APP_NOT_INSTALLED`.

The bare-name form (`/collection/:c/functions/:name`, no `/app/:appId`) is a **deprecated alias**:
it searches only the collection's **enabled** apps, resolves by name, lets a first-party builtin
win, and returns `409 AMBIGUOUS_FUNCTION` when two enabled apps define the same name. Prefer the
app-scoped route (the SDK emits it automatically once an appId is set — see "Calling a function
from your app").

The handler receives the request as `event`: `event.body` (parsed JSON), `event.query`,
`event.headers`, `event.rawBody` (raw bytes, for XML/form/other inputs), and `event.contentType`.
A function only runs on its own surface — calling an `admin` function on the public endpoint is a
`403`. `GET` on either endpoint lists the functions callable on that surface.

**Response contract — your return IS the response (no envelope):**
- Return a **plain value** → it becomes the JSON body, HTTP `200`. (`SL.functions.call()` gives you
  that value directly — `res.value`, not `res.result.value`.)
- Return a web-standard **`Response`** → passed through verbatim: your status, headers, content-type
  and body (XML, CSV, text, binary, redirect, custom status). `Response` is a runtime global.
  ```js
  return new Response(toXml(data), { status: 200, headers: { "content-type": "application/xml" } })
  ```
- **Throw** → HTTP `500` `{ error: "FUNCTION_ERROR", message, code }`. For *expected* errors (400/404/
  409…), return a `Response` with your own status + body.

One rule: **plain object ⇒ 200; want any other status/headers/content-type ⇒ return a `Response`.**
Timing comes back in an `X-SL-Function-Duration-Ms` header (admin surface); your `ctx.log` lines land
in the collection's Errors & Activity feed — the body stays purely your output.

The admin surface is collection-admin gated, so an admin function's `caller` authority runs
at admin level, attributed to the signed-in admin. The public surface resolves auth if a
token is present (→ `owner`) and treats its absence as anonymous (→ `public`); a
`collection`-authority function runs elevated regardless.

### Before it will resolve

An http call returns `404 FUNCTION_NOT_FOUND` unless **both** of these are true (this is the
most common first-run surprise):

1. **The app's release is registered on the channel** the collection follows (see
   [deploying-apps.md](deploying-apps.md)) — that's what publishes the function bundle into
   the registry the runtime loads from.
2. **The app is enabled on the collection** (`appConfig.apps[]`, on that same channel — see
   [appConfig.md](appConfig.md)).

So the end-to-end path is: *write → register the release → enable on a collection → call.*

### Seeing your function's runs and logs

Every invocation is recorded as an **execution** activity event, carrying your `ctx.log`
lines. Where to look, easiest first:

- **Admin-surface response** — timing comes back in the `X-SL-Function-Duration-Ms` header (logs are in Errors & Activity, not the body).
- **Deployed test mode** — see below; real run, isolated logging.
- **Owner console** — the collection's **Advanced → Errors & Activity → events** tab,
  filtered to **source = execution**: each run shows as `function <name> ok` (or an error),
  and the detail carries your `ctx.log` output. (Telemetry is streamed, so allow a few
  seconds.)

## Testing & preview

You don't have to deploy to find out whether a function works. There are three levels of
fidelity — use them in order.

### 1. Local harness (fast, offline)

`@proveanything/smartlinks/testing` builds a `ctx` that **enforces the declared capability
envelope**, so a function fails locally the same way it would in production — the common
"I forgot to declare `sl:records:write`" bug is caught before you deploy, not after.

```ts
import { createFunctionTestContext } from '@proveanything/smartlinks/testing'
import manifest from '../public/app.manifest.json'
import { submitCompetitionEntry } from '../src/functions'

const def = manifest.functions.definitions.find(d => d.name === 'submitCompetitionEntry')

const ctx = createFunctionTestContext({
  def,                                       // capabilities enforced come from the manifest itself
  caller: { userId: 'tester' },
  secrets: { 'recaptcha-secret': 'test-value' },   // fixtures — real secrets are server-only
})

const res = await submitCompetitionEntry(ctx, { method: 'POST', body: { email: 'a@b.com', answer: '42' } })
// ctx.sl.appRecords.create(...) throws CapabilityError unless `def` declares sl:records:write
// With no `sl` impl, records / counters / contacts / interactions / messages run in memory with the platform's
// uniqueness rules — assert on ctx.memory. Share createFunctionTestMemory() between contexts to
// simulate concurrent callers; restrict ids with knownTags / knownInteractionTypes.
```

Nothing is really sent: `ctx.sl.messages.send` makes the platform's main checks and keeps each message in
`ctx.memory.messages`. To test somebody who can't be reached, pass
`sl: { messages: { send: () => ({ ok: false, reason: 'opted_out' }) } }`.

Pass the **`def`** (not a hand-typed capability list) so "tested" can't drift from
"declared". By default `ctx.sl` methods return a stub result (pure unit test — no network);
inject `sl` to delegate to your live SDK for real reads/writes:

```ts
const ctx = createFunctionTestContext({
  def,
  sl: { appRecords: { create: (fields) => mySdk.app.records.create(fields) } },
})
```

### 2. Deployed test mode (high fidelity, safe)

Register to the `dev` channel and invoke on the real server — real secrets, real data —
without a live run *(coming next)*: a test invocation is forced to `caller` authority,
side-effecting writes are dry-run, and the traffic is logged separately from live metrics.

### 3. Live

Point a real collection at the channel and invoke for real.

### What differs across the three

| | Capabilities | `ctx.sl` | Secrets | Authority | Writes |
|---|---|---|---|---|---|
| **Local harness** | Enforced (from `def`) | Stub, or your injected SDK | Fixtures you pass | Informational | Whatever your impl does |
| **Deployed test** | Enforced | Real (test-scoped) | Real | Forced to `caller` | Dry-run |
| **Live** | Enforced | Real | Real | As declared | Real |

### Recommended CI pattern

1. **Unit** — run each handler through `createFunctionTestContext` (no network); assert
   behaviour *and* that capabilities are sufficient (an under-declared capability throws).
2. **Post-deploy smoke** — after registering to `dev`, hit each function once in test mode.

## Where functions run (and why it doesn't change how you write them)

SmartLinks runs first-party (trusted) functions **in-process** and untrusted third-party
functions in an **isolated runner**. The difference is enforcement, not authoring:

- **In-process** trusts the author; `ctx` is built directly.
- **Isolated runner** enforces the `authority` boundary and `capabilities` at the container
  edge — `ctx.sl` is a proxy over the declared authority, `ctx.fetch` is filtered to the
  declared hosts, and there is no ambient filesystem, network, or environment.

Because the **contract is identical**, a function you write today runs unchanged if it later
moves lanes. Write to the `ctx` contract and declare your capabilities honestly, and the
platform takes care of the rest.
