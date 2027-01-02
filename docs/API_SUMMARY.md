# Smartlinks API Summary

Version: 3.0.1  |  Generated: 2027-01-02T10:17:57.709Z

This is a concise summary of all available API functions and types.

## Documentation

Every guide, one line each by task: [guides.md](guides.md). Every namespace and function: [reference/index.md](reference/index.md). Some of the guides:

- **[SmartLinks Microapp Overview](overview.md)** - Platform architecture, data model, auth patterns, storage, anti-patterns, and quick-reference for all SDK docs
- **[Lists](lists.md)** - Every list returns `{ items, nextCursor, count? }` and pages with `limit` and `cursor`; `each` and `all` walk the pages
- **[Upgrading to SDK 3](upgrading-to-3.md)** - What changed from SDK 2 and how to move each call (the same changes as data: `upgrade/3.json`)
- **[The Standard Query](standard-query.md)** - One request body to filter, sort, page, count, total and follow links, the same on proofs, contacts, products and app records: `proofs.admin.query`, `contacts.admin.query`, `products.admin.query`, `app.records.admin.query`
- **[Assets](assets.md)** - Asset object, AssetRef, upload, replace, soft-delete, restore, bulk-delete, and public token-based uploads
- **[AI & Chat Completions](ai.md)** - Chat completions, RAG (document-grounded Q&A), voice integration, streaming, tool calling, podcast generation
- **[Translations](translations.md)** - Runtime translation lookup, browser-side IndexedDB caching, and admin translation management
- **[Widgets](widgets.md)** - Embeddable React components for parent applications
- **[Building React Components](building-react-components.md)** - Foundational guide to building React widgets and containers for SmartLinks
- **[Containers](containers.md)** - Building full-app embeddable containers (lazy-loaded)
- **[Mobile Admin Container](mobile-admin-container.md)** - Building mobile-optimised operator/admin containers as a separate bundle
- **[Container Tracking](container-tracking.md)** - Hierarchical physical/logical container groupings with item membership
- **[Multi-Page App Architecture](mpa.md)** - Vite MPA build pipeline: public/admin entry points, widget/container/executor bundles, content-hashed CDN assets
- **[App Configuration Files](app-manifest.md)** - `app.manifest.json` and `app.admin.json` reference — bundles, components, setup questions, import schemas, tunable fields, and metrics
- **[Executor Model](executor.md)** - Programmatic JS bundles for AI-driven setup, server-side SEO metadata generation, and LLM content for AI crawlers
- **[Server Functions](server-functions.md)** - App-authored server-side "edge functions" (`async (ctx, event) => result`): http/event/cron triggers, the visibility/authority/capabilities security model, and the pre-scoped `ctx` (authority-scoped SDK, capability-gated secrets + fetch)
- **[Deploying & Registering an App](deploying-apps.md)** - Publish → build → register: the app CDN layout (smartlinks.app), dev/beta/prod channels, channel-scoped deploy keys, the `POST /apps/:appId/releases` registration endpoint + validation, and how to wire it into your build so a bad manifest fails the deploy
- **[Realtime](realtime.md)** - Real-time data updates and WebSocket connections
- **[iframe Responder](iframe-responder.md)** - iframe integration and cross-origin communication (incl. hand-rolled streaming protocol)
- **[Utilities](utils.md)** - Helper functions for building portal paths, URLs, and common tasks
- **[UI Utils](ui-utils.md)** - Reusable, themeable admin UI React component library for microapps
- **[Headless Providers](headless-providers.md)** - Declaring an app's content for other sites: the manifest `data` + `headless` blocks (types, storage, public fields, examples, read recipes, categories), declared actions a site may call, `SL.headless.validate`, `smartlinks-headless`, and the procedure for adding a headless mode
- **[Websites: SEO + GEO](site-seo.md)** - For apps served as websites: platform-generated robots/sitemap/llms.txt, canonical addresses, `SL.seo.head` / `SL.seo.jsonLd` / `SL.seo.schema.*`, `SL.site.ready()`, routes in `sitemap-paths.txt`
- **[Agent Tools](agent-tools.md)** - Exposing app functions as AI agent tools
- **[Host Dependency Contract](host-dependency-contract.md)** - The shared dependencies (React, the SDK…) the host provides, and what an app must externalise
- **[Theme Tokens](theme-tokens.md)** - The `--sl-*` semantic token contract hosts set and apps bind to (`theme.css`)
- **[CSS Baseline](css-baseline.md)** - The frozen `sl-*` structural helper classes hosts guarantee
- **[Caching](caching.md)** - Multi-tier caching strategy (in-memory, SessionStorage, IndexedDB) used by the SDK
- **[Native Facade](native-facade.md)** - Contract layer for accessing device capabilities (share, NFC, haptics) across host shells
- **[i18n](i18n.md)** - Internationalization and localization
- **[Liquid Templates](liquid-templates.md)** - Dynamic templating for content generation
- **[Theme System](theme.system.md)** - Theme configuration and customization
- **[Theme Defaults](theme-defaults.md)** - Default theme values and presets
- **[Proof Claiming Methods](proof-claiming-methods.md)** - All methods for claiming/registering product ownership (NFC tags, serial numbers, auto-generated claims)
- **[Proof Share Grants](proof-share-grants.md)** - Delegated, scoped, revocable bearer access to a single proof (read/comment/verify-owner links)
- **[Proof Ownership Transfer](proof-ownership-transfer.md)** - Moving a proof to a new owner: directed transfer, open release, accept/cancel, and the state machine
- **[Comms Triggers](proof-comms-triggers.md)** - Sending transactional comms from proof actions (claim/transfer/accept/cancel): the role→template map, per-action roles, and the trust boundary
- **[Lots](lots.md)** - Collection-scoped production groupings spanning many SKUs; facet/product selectors, member resolution, and GS1 AI(10) batch-then-lot resolution
- **[Item Context](item-context.md)** - The `itemContext` container prop derived from a serial-proof URL or NFC tap (what item the URL points at)
- **[Product Facets SDK](PRODUCT_FACETS_SDK.md)** - Admin and public product facet endpoints and TypeScript interfaces
- **[Attestations](attestations.md)** - Append-only fact log with cryptographic chain integrity, time-series analytics, and public/owner/admin visibility
- **[Auth Kit](auth-kit.md)** - End-user authentication flows (email/password, magic link, OTP, OAuth) for microapps
- **[Portal Request Login](portal-request-login.md)** - Sub-apps delegate user authentication to the portal; `useSafeAuth().requestLogin` hook and iframe postMessage contract, redirect-bounce handling
- **[Portal Auth Broadcast](portal-auth-broadcast.md)** - Publishing a custom-flow session to the portal so the header, sibling apps, and SDK all stay in sync
- **[Portal Request Action](portal-request-action.md)** - Invoking portal built-in actions (`__qrScanner`, `__share`, `__logout`, etc.) from containers, widgets, and iframes
- **[Portal Back Button](portal-back-button.md)** - `parentPath` contract for hierarchy-aware "up" navigation; `useDeepLinkSync` integration
- **[Contact Search](contact-search.md)** - Admin contact search: free-text, typeahead, identity/tag/JSONB filters, and pagination
- **[App Data Storage](app-data-storage.md)** - User-specific and collection-scoped app data storage
- **[Product/Proof Data Scoping](proof-product-data-scoping.md)** - Canonical spec for `product.data`/`.admin` and `proof.data`/`.admin`/`.values` (owner/personal) buckets, read/write authority, and the `productFields`/`proofFields` collection-settings schemas
- **[appConfig / Feature Flags](appConfig.md)** - `appConfig` settings contract, entitlements (`system.features`/`entitledAppGroups`/`meters`), and the `isFeatureEnabled()` / `isFeatureEnabledSync()` SDK helpers
- **[Forms](forms.md)** - Platform-managed form definitions, submissions, and schema-driven React form UI
- **[App Objects: Cases, Threads & Records](app-objects.md)** - Generic app-scoped building blocks for support cases, discussions, bookings, registrations, and more
- **[App Records Pattern](app-records-pattern.md)** - Canonical pattern for storing per-product, per-facet, or rule-targeted app data
- **[Communications](comms.md)** - Transactional sends, multi-channel broadcasts, consent management, push registration, and analytics
- **[Interactions & Event Tracking](interactions.md)** - Log user events, count outcomes, query history, and define interaction types with permissions
- **[Analytics](analytics.md)** - Web analytics, link-click tracking, QR/tag scan telemetry, and event reporting
- **[Loyalty: Points, Members & Earning Rules](loyalty.md)** - Loyalty schemes, automatic point earning via interaction rules, member balances, transaction history, and manual adjustments
- **[Integrations](integrations.md)** - Inbound/outbound integration flows + the sealed-secret store; triggers (manual/event/schedule), event patterns, the event envelope (interaction/contact/event sources), identity policy, event mapping, signed deliveries, contact as a target, field mappings
- **[Connectors](connectors.md)** - Connector apps (adapters for one external provider): a manifest `connector` block + server functions (testConnection/describeTarget/sample/fetch/shape/serialize/send/describeEvents/lookup); loyalty and CRM connectors; actions (provider operations on demand); core does the mapping
- **[Entitlements](entitlements.md)** - "Is this person gold or above?" answered on demand from signed claims, a connector lookup (cached), or the contact — never a mirrored member base; gates on interaction types and in server functions
- **[AI Tools & Skills](ai-tools-and-skills.md)** - The AI capability catalog: skills apps invoke by name (e.g. research.brand), the tools the AI reaches for (web fetch/screenshot/brand assets/image gen), the agent loop, and how apps discover them
- **[Deep Link Discovery](deep-link-discovery.md)** - Registering and discovering navigable app states for portal menus and AI orchestration
- **[AI Guide Template](ai-guide-template.md)** - A sample for an app on how to build an AI setup guide

## Choosing App Storage

When you need flexible app-specific data, choose the storage model based on shape and lifecycle, not just on what can hold JSON.

- **`appConfiguration.getConfig` / `setConfig`** - One config blob per scope. Best for settings, feature flags, and app setup.
- **`appConfiguration.getData` / `getDataItem` / `setDataItem`** - Small keyed documents attached to a scope. Best for lookup tables, content fragments, menus, FAQs, or a handful of standalone items where you already know the ID.
- **`app.records`** - Default choice for richer app-owned entities that need status, visibility, ownership zones, querying, filtering, parent-child links, or lifecycle fields.
- **`app.cases`** - Use when the entity is a workflow item that moves toward resolution and may need assignment, priority, and history.
- **`app.threads`** - Use for conversations, comments, Q&A, or any object centered on replies.

Rule of thumb: if you are modelling a real domain object that users will browse, filter, secure, or evolve over time, start with app objects. If you just need a simple keyed payload hanging off a collection or product, scoped data items are still a good fit.

## Settings Visibility

For `appConfiguration` config blobs and `collection` settings groups, keep endpoint choice separate from visibility semantics.

- **`admin: true` means "use the admin endpoint"** for reads or writes.
- **It does not make every root field private.** Writing through an admin endpoint still saves the normal shared payload.
- **Root-level fields are the public/shared settings view.** Put public labels, colors, toggles, and general config there.
- **Use a top-level `admin` object for confidential values.** Public reads omit that block; admin reads include it.
- **Applies to both** `appConfiguration.getConfig` / `setConfig` **and** `collection.getSettings` / `updateSettings`.

## API Namespaces

The Smartlinks SDK is organized into the following namespaces:

— Core Data & Configuration —
- **collection** - Manage collections, settings, and identifiers for your workspace.
- **variant** - Manage product variants per product; includes serial number helpers.
- **asset** - Upload and manage media assets for collections, products, and proofs.
- **batch** - Group products into batches; manage serial number ranges and lookups.
- **crate** - Organize products in containers/crates for logistics and grouping.
- **form** - Build and manage dynamic forms used by apps and workflows.
- **appConfiguration** - Read/write app configuration and scoped data (collection/product/proof); hosts the deep-link registry. → [Guide](deep-link-discovery.md)
- **app** - Flexible app-scoped objects: use records for structured entities, cases for workflows, and threads for discussions. → [Guide](app-objects.md)

— Identity & Access —
- **auth** - Admin authentication and account ops: login/logout, tokens, account info.
- **authKit** - End‑user auth flows (email/password, OAuth, phone); profiles and verification.
- **contact** - Manage customer contacts; CRUD, lookup, upsert, erase, and admin search. → [Guide](contact-search.md)

— Messaging & Audience —
- **comms** - Send notifications (push, email, wallet); templating, severity, delivery status. → [Guide](comms.md)
- **broadcasts** - Define broadcast campaigns; append recipients/events; analytics and CRUD.
- **segments** - Define dynamic/static audience segments; estimate and list recipients; schedule calculations.

— Analytics & Events —
- **interactions** - Log and analyze interactions/outcomes; aggregates and actor lists; interaction definition CRUD. → [Guide](interactions.md)
- **loyalty** - Loyalty programmes: schemes, earning rules tied to interactions, member balances, transaction ledger, and manual adjustments. → [Guide](loyalty.md)

— Automation —
- **journeys** - Configure automated flows triggered by events or schedules; steps, rules; full CRUD.

— NFC, Proofs & Claims —
- **nfc** - Claim and validate NFC tags; perform tag lookups.
- **proof** - Create, update, claim, and list product proofs (digital certificates).
- **claimSet** - Manage claim sets and tag assignments; queries, reports, and updates.
- **qr** - Lookup short codes to resolve collection/product/proof context.

— AI & Utilities —
- **ai** - Chat completions, RAG (document Q&A), podcast generation, TTS, content/image generation, voice integration.

— Other —
- **address** - Functions for address operations
- **adminCards** - Functions for adminCards operations
- **aiGuide** - Functions for aiGuide operations
- **analytics** - Functions for analytics operations
- **attestation** - Functions for attestation operations
- **attestations** - Functions for attestations operations
- **badges** - Functions for badges operations
- **bookings** - Functions for bookings operations
- **companies** - Functions for companies operations
- **conditions** - Functions for conditions operations
- **config** - Functions for config operations
- **containers** - Functions for containers operations
- **conversations** - Functions for conversations operations
- **devices** - Functions for devices operations
- **dpp** - Functions for dpp operations
- **errors** - Functions for errors operations
- **facets** - Functions for facets operations
- **files** - Functions for files operations
- **functions** - Functions for functions operations
- **http** - Functions for http operations
- **integrations** - Functions for integrations operations
- **jobs** - Functions for jobs operations
- **journeysAnalytics** - Functions for journeysAnalytics operations
- **knowledge** - Functions for knowledge operations
- **location** - Functions for location operations
- **lots** - Functions for lots operations
- **memberships** - Functions for memberships operations
- **navigation** - Functions for navigation operations
- **operations** - Functions for operations operations
- **order** - Functions for order operations
- **partner** - Functions for partner operations
- **payments** - Functions for payments operations
- **places** - Functions for places operations
- **products** - Functions for products operations
- **publicAccess** - Functions for publicAccess operations
- **realtime** - Functions for realtime operations
- **research** - Functions for research operations
- **secrets** - Functions for secrets operations
- **serviceAccounts** - Functions for serviceAccounts operations
- **shop** - Functions for shop operations
- **shortLinks** - Functions for shortLinks operations
- **signInHistory** - Functions for signInHistory operations
- **tagCodes** - Functions for tagCodes operations
- **tags** - Functions for tags operations
- **template** - Functions for template operations
- **translations** - Functions for translations operations
- **userGroups** - Functions for userGroups operations
- **wallet** - Functions for wallet operations

## HTTP Utilities

Core HTTP functions for API configuration and communication:

**getClientHeaders**() → `Record<string, string>`
The identity headers for this client: API version, SDK release and (in an app) the app.

**getApiVersion**() → `string`
The API version this client asks for (the SDK's own, unless `initializeApi({ apiVersion })` set another).

**getHttpCacheDiagnostics**() → `void`
Snapshot of cache counters + current keys. Call from the console via `window.__slHttpDiag()`.

**resetHttpCacheDiagnostics**() → `void`
Reset the diagnostics counters (does not touch the cache itself).

**isProxyEnabled**() → `boolean`
Return whether proxy mode is currently enabled.

**getAppContext**() → `string | undefined`
The current app context (appId), if the SDK was initialized with one.

**setAppContext**(id: string | undefined) → `void`
Set (or clear) the current app context — the appId used to scope SL.functions calls.

**getAppChannel**() → `string | undefined`
The release channel explicitly set for this app build (initializeApi({ appChannel }) / setAppChannel).

**setAppChannel**(channel: string | undefined) → `void`
Set (or clear) the release channel SL.functions calls target.

**initializeApi**(options: {
  baseURL: string
  apiKey?: string
  bearerToken?: string
  proxyMode?: boolean
  ngrokSkipBrowserWarning?: boolean
  extraHeaders?: Record<string, string>
  /**
   * Declares the host platform. Set to `'native'` on native/Capacitor hosts to opt into
   * AuthKit refresh tokens — the SDK then sends `X-Client-Platform: native` on every
   * request, so login endpoints return `refreshToken`/`refreshTokenExpiresAt` and a
   * short-lived access token. Omit (or `'web'`) → `void`
Set the SDK up, once, before any call: where the API is (`baseURL`), who is calling (`apiKey` or `bearerToken`), and, in an app, which app this is (`appId`). Inside Portal or Hub the host has already done this for the app.

**setNgrokSkipBrowserWarning**(flag: boolean) → `void`
Enable/disable automatic "ngrok-skip-browser-warning" header.

**setExtraHeaders**(headers: Record<string, string>) → `void`
Replace or augment globally applied custom headers.

**setBearerToken**(token: string | undefined) → `void`
Allows setting the bearerToken at runtime (e.g. after login/logout). Clears the HTTP cache whenever the token actually changes so that stale user-scoped responses (e.g. /account/profile) are not served after a login or logout event.

**setGrantToken**(token: string | undefined) → `void`
Set (or clear) the per-proof share-grant token. When set, it is attached as the `X-Grant-Token` header on every request, so a recipient who has opened a shared link can read/comment on the granted proof's data. Pass `undefined` to clear it. The server re-checks the grant against the database on every request, so calling `revokeGrant` invalidates an in-flight token immediately. Clears the GET cache on change so grant-tier responses are not served after the token changes. ```ts // On opening ?proofId=…&shareToken=abc setGrantToken(shareToken) const { attestations } = await proofs.get(...)  // now sees owner-tier memories ```

**getGrantToken**() → `string | undefined`
Returns the currently-set share-grant token, or `undefined`.

**getBearerToken**() → `string | undefined`
Returns the bearer token currently held by the SDK, or `undefined` if none is set. In proxy mode, credentials are held by the parent frame, not the local SDK, so this returns `undefined` even when the caller is authenticated.

**getBaseURL**() → `string | null`
Get the currently configured API base URL. Returns null if initializeApi() has not been called yet.

**isInitialized**() → `boolean`
Returns true if initializeApi() has been called at least once. Useful for guards in widgets or shared modules that want to skip initialization when another module has already done it. ```ts if (!isInitialized()) { initializeApi({ baseURL: 'https://smartlinks.app/api/v1' }) } ```

**hasAuthCredentials**() → `boolean`
Returns true if the SDK currently has any auth credential set (bearer token or API key). Use this as a cheap pre-flight check before calling endpoints that require authentication, to avoid issuing a network request that you already know will return a 401. ```ts if (hasAuthCredentials()) { const account = await auth.getAccount() } ```

**configureSdkCache**(options: {
  enabled?: boolean
  ttlMs?: number
  maxEntries?: number
  persistence?: 'none' | 'indexeddb'
  persistenceTtlMs?: number
  serveStaleOnOffline?: boolean
  clearOnPageLoad?: boolean
}) → `void`
Configure the SDK's built-in in-memory GET cache. The cache is transparent — it sits inside the HTTP layer and requires no changes to your existing API calls. Public GET requests benefit automatically. Admin GETs (`/admin/...`) are never kept, whatever is set here: see docs/caching.md. Per-resource rules (collections/products → 1 h, proofs → 30 s, etc.) override this value. in-memory only (`'none'`, default). Ignored in Node.js. fallback, from the original fetch time (default: 7 days). `SmartlinksOfflineError` with stale data instead of propagating the network error. caches on page load/refresh. IndexedDB persists for offline. ```ts // Enable IndexedDB persistence for offline support configureSdkCache({ persistence: 'indexeddb' }) // Disable cache entirely in test environments configureSdkCache({ enabled: false }) // Keep caches across page refreshes (not recommended for production) configureSdkCache({ clearOnPageLoad: false }) ```

**invalidateCache**(urlPattern?: string, options?: InvalidateCacheOptions) → `void`
Manually invalidate entries in the SDK's GET cache. Note: the GET cache is **in-memory, per page load** (with an optional L2 IndexedDB layer when persistence is enabled) — it does not persist across reloads unless you opt into persistence, so it rarely needs disabling "for correctness". *contains* this string is removed). With `{ exact: true }`, matches the path precisely. Omit to wipe the entire cache. ```ts invalidateCache()                                  // clear everything invalidateCache('/collection/abc123')              // that collection AND everything under it invalidateCache('/collection/abc123', { exact: true }) // ONLY that collection entry invalidateCache('/products/')                      // all canonical plural product responses ```

**proxyUploadFormData**(path: string,
  formData: FormData,
  onProgress?: (percent: number) → `void`
Upload a FormData payload via proxy with progress events using chunked postMessage. Parent is expected to implement the counterpart protocol.

**request**(path: string) → `Promise<T>`
Internal helper that performs a GET request to `${baseURL}${path}`, injecting headers for apiKey or bearerToken if present. Cache pipeline (when caching is not skipped): L1 hit  → return from memory (no I/O) L2 hit  → return from IndexedDB, promote to L1 (no network) Miss    → fetch from network, store in L1 + L2 Offline → serve stale L2 entry via SmartlinksOfflineError (if persistence enabled) Admin paths (`/admin/...`) are never kept (see isAdminPath): every call goes to the network. Concurrent identical GETs share one in-flight promise (deduplication), admin ones included. Node-safe: IndexedDB calls are no-ops when IDB is unavailable.

**post**(path: string,
  body: any,
  extraHeaders?: Record<string, string>) → `Promise<T>`
Internal helper that performs a POST request to `${baseURL}${path}`, injecting headers for apiKey or bearerToken if present. If body is FormData, Content-Type is not set. Returns the parsed JSON as T, or throws an Error.

**put**(path: string,
  body: any,
  extraHeaders?: Record<string, string>) → `Promise<T>`
Internal helper that performs a PUT request to `${baseURL}${path}`, injecting headers for apiKey or bearerToken if present. If body is FormData, Content-Type is not set. Returns the parsed JSON as T, or throws an Error.

**patch**(path: string,
  body: any,
  extraHeaders?: Record<string, string>) → `Promise<T>`
Internal helper that performs a PATCH request to `${baseURL}${path}`, injecting headers for apiKey or bearerToken if present. If body is FormData, Content-Type is not set. Returns the parsed JSON as T, or throws an Error.

**requestWithOptions**(path: string,
  options: RequestInit) → `Promise<T>`
Internal helper that performs a request to `${baseURL}${path}` with custom options, injecting headers for apiKey or bearerToken if present. Returns the parsed JSON as T, or throws an Error.

**requestStream**(path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: any
    headers?: Record<string, string>
  }) → `Promise<AsyncIterable<T>>`
Internal helper that performs a streaming request using the shared auth and proxy transport. The response is expected to be `text/event-stream` with JSON payloads in `data:` frames.

**del**(path: string,
  extraHeaders?: Record<string, string>) → `Promise<T>`
Internal helper that performs a DELETE request to `${baseURL}${path}`, injecting headers for apiKey or bearerToken if present. Returns the parsed JSON as T, or throws an Error.

**getApiHeaders**() → `Record<string, string>`
Returns the common headers used for API requests, including apiKey and bearerToken if set.

**sendCustomProxyMessage**(request: string, params: any) → `Promise<T>`
Sends a custom proxy message to the parent Smartlinks application when running in an iframe. This function is used to communicate with the parent window when the SDK is embedded in an iframe and proxyMode is enabled. It sends a message to the parent and waits for a response.

## Error Handling

A failed call throws `SmartlinksApiError`. Narrow with `instanceof SmartlinksApiError`, then read:

- **statusCode** `number` - the HTTP status (404)
- **errorCode** `string | undefined` - the server's own code as text, in UPPER_SNAKE ("NOT_FOUND"). Check this in code. It is not in `details`.
- **message** `string` - for people; the wording may change, so never match on it
- **details** `object | undefined` - extra facts the server sent
- **requestId** `string | undefined` - quote it when reporting a problem
- **code** `number | undefined` - the status again; NOT the server's code
- **isNotFound()**, **isAuthError()**, **isRateLimited()**, **isClientError()**, **isServerError()** `boolean`

The codes, what each status means, and the errors the SDK throws itself: [errors.md](errors.md). Every member: [reference/_errors.md](reference/_errors.md).

## Types

### address

**AddressPage** (interface)
```typescript
interface AddressPage {
  appId: string
  title: string
  name: string
  defaultName: string
  listed: boolean
  live: boolean
  url: string
}
```

**AddressWebsite** (interface)
```typescript
interface AddressWebsite {
  appId: string
  title: string
  live: boolean
  channel: string | null
}
```

**AddressResult** (interface)
```typescript
interface AddressResult {
  name: string | null
  host: string
  defaultHost: string | null
  domain: { host: string; live: boolean } | null
  front: AddressFront
  websites: AddressWebsite[]
  pages: AddressPage[]
}
```

**AddressNameAvailability** (interface)
```typescript
interface AddressNameAvailability {
  available: boolean
  host: string
}
```

**AppPageLink** (interface)
```typescript
interface AppPageLink {
  url: string
  pageUrl: string
  name: string
  live: boolean
  isFront: boolean
  host: string
  channel: string | null
}
```

**AddressFront** = ``

### adminCards

**AdminCardRefresh** (interface)
```typescript
interface AdminCardRefresh {
  on?: AdminCardRefreshOn[]
  maxAge?: number | string
}
```

**AdminCardDeclaration** (interface)
```typescript
interface AdminCardDeclaration {
  id: string
  title: string
  description?: string
  kind?: 'data' | 'component'
  function?: string
  component?: string
  sizes?: AdminCardSize[]
  priority?: number
  levels?: Array<'collection'>
  refresh?: AdminCardRefresh
}
```

**MenuMarkDeclaration** (interface)
```typescript
interface MenuMarkDeclaration {
  function: string
  refresh?: AdminCardRefresh
}
```

**MenuMark** (interface)
```typescript
interface MenuMark {
  count?: number
  attention?: boolean
  text?: string
}
```

**AppManifestAdminCards** (interface)
```typescript
interface AppManifestAdminCards {
  cards: AdminCardDeclaration[]
  files?: {
  js: { umd: string; esm?: string }
  css?: string
  }
}
```

**AdminCardAction** (interface)
```typescript
interface AdminCardAction {
  label: string
  path?: string
  url?: string
  run?: string
  input?: Record<string, unknown>
  confirm?: string
  danger?: boolean
}
```

**AdminCardActionInput** (interface)
```typescript
interface AdminCardActionInput {
  id: string
  input: Record<string, unknown>
}
```

**AdminCardActionResult** (interface)
```typescript
interface AdminCardActionResult {
  payload: AdminCardPayload | null
  message: string | null
}
```

**AdminCardStatus** (interface)
```typescript
interface AdminCardStatus {
  tone: 'ok' | 'attention' | 'neutral' | 'error'
  text: string
}
```

**AdminCardItem** (interface)
```typescript
interface AdminCardItem {
  title: string
  subtitle?: string
  meta?: string
  date?: string
  amount?: string
  status?: AdminCardStatus
  image?: string
  path?: string
  url?: string
  menu?: AdminCardAction[]
}
```

**AdminCardPayload** (interface)
```typescript
interface AdminCardPayload {
  title?: string
  value?: number | string
  label?: string
  unit?: string
  trend?: { direction: 'up' | 'down' | 'flat'; label?: string; good?: boolean }
  status?: AdminCardStatus
  progress?: { done: number; total: number; label?: string }
  chart?: { type?: 'bar' | 'line'; points: Array<{ label: string; value: number }>; unit?: string }
  details?: Array<{ label: string; value: string }>
  layout?: 'list' | 'pictures' | 'dates'
  items?: AdminCardItem[]
  more?: AdminCardAction
  todo?: Array<{ text: string; action?: AdminCardAction }>
  actions?: AdminCardAction[]
  empty?: { text: string; action?: AdminCardAction }
}
```

**AdminCard** (interface)
```typescript
interface AdminCard {
  key: string
  appId: string
  cardId: string
  title: string
  description?: string
  kind: 'data' | 'component'
  sizes: AdminCardSize[]
  size: AdminCardSize
  priority: number
  state: AdminCardState
  payload: AdminCardPayload | null
  computedAt: number | null
  error?: string
  component?: { name: string; files: NonNullable<AppManifestAdminCards['files']> }
}
```

**StudioHomeLayout** (interface)
```typescript
interface StudioHomeLayout {
  version: 1
  cards: Array<{ key: string; size?: AdminCardSize; hidden?: boolean }>
}
```

**AdminCardSize** = `'small' | 'medium' | 'wide' | 'full'`

**AdminCardRefreshOn** = ``

**AdminCardAnswer** = `AdminCardPayload & { message?: string }`

**AdminCardState** = ``

### ai

**ContentPart** (interface)
```typescript
interface ContentPart {
  type: 'text' | 'image_url'
  text?: string
  image_url?: {
  url: string
  detail?: 'auto' | 'low' | 'high'
  }
}
```

**FunctionCall** (interface)
```typescript
interface FunctionCall {
  name: string
  arguments: string
}
```

**ToolCall** (interface)
```typescript
interface ToolCall {
  id: string
  type: 'function'
  function: {
  name: string
  arguments: string
  }
}
```

**ChatMessage** (interface)
```typescript
interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'function' | 'tool'
  content: string | ContentPart[]
  name?: string
  function_call?: FunctionCall
  tool_calls?: ToolCall[]
  tool_call_id?: string
}
```

**ToolDefinition** (interface)
```typescript
interface ToolDefinition {
  type: 'function'
  function: {
  name: string
  description: string
  parameters: {
  type: 'object'
  properties: Record<string, {
  type: string
  description?: string
  enum?: string[]
  }>
  required?: string[]
  }
  }
}
```

**ResponseTool** (interface)
```typescript
interface ResponseTool {
  type: string
  name?: string
  description?: string
  parameters?: Record<string, any>
  output_schema?: Record<string, any>
  allowed_callers?: Array<'assistant' | 'programmatic'>
  [key: string]: any
}
```

**ResponseInputItem** (interface)
```typescript
interface ResponseInputItem {
  role?: 'system' | 'user' | 'assistant' | 'function' | 'tool'
  type?: string
  content?: string | Array<ResponseInputPart | ContentPart>
  name?: string
  function_call?: FunctionCall
  tool_calls?: ToolCall[]
  tool_call_id?: string
  [key: string]: any
}
```

**ResponsesRequest** (interface)
```typescript
interface ResponsesRequest {
  model?: string
  input?: string | ResponseInputItem[]
  messages?: ResponseInputItem[]
  previous_response_id?: string
  conversation?: string | Record<string, any>
  tools?: Array<ToolDefinition | ResponseTool>
  tool_choice?:
  | 'none'
  | 'auto'
  | 'required'
  | { type: 'function'; function: { name: string } }
  | { type: 'function'; name: string }
  stream?: boolean
  temperature?: number
  max_output_tokens?: number
  store?: boolean
  instructions?: string
  include?: string[]
  reasoning?: Record<string, any>
  parallel_tool_calls?: boolean
  truncation?: 'auto' | 'disabled'
  text?: Record<string, any>
  metadata?: Record<string, string>
  prompt_cache_key?: string
  multi_agent?: {
  enabled: boolean
  max_concurrent_subagents?: number
  }
  service_tier?: 'auto' | 'default' | 'standard' | 'flex' | 'priority'
  feature?: string
  session_id?: string
  server_tools?: boolean | AiToolName[]
  allowCapabilities?: AiToolCapability[]
  only?: AiToolName[]
  exclude?: AiToolName[]
  maxSteps?: number
  app_functions?: AgentAppFunctionsOption
  toolbelt?: AgentToolbelt
}
```

**ResponsesResult** (interface)
```typescript
interface ResponsesResult {
  id: string
  object: 'response'
  created: number
  model: string
  status?: 'completed' | 'failed' | 'in_progress' | 'queued' | 'cancelled' | 'incomplete'
  output: any[]
  output_text: string
  usage: {
  input_tokens: number
  output_tokens: number
  total_tokens: number
  }
  error?: any
  incomplete_details?: { reason?: 'max_output_tokens' | 'content_filter' } | null
  previous_response_id?: string | null
  conversation?: unknown
  provider: 'openai'
  responseTime: number
  _agent?: ResponsesAgentTrace
}
```

**ResponsesStreamEvent** (interface)
```typescript
interface ResponsesStreamEvent {
  type: string
  [key: string]: any
}
```

**ChatCompletionRequest** (interface)
```typescript
interface ChatCompletionRequest {
  messages: ChatMessage[]
  model?: string
  stream?: boolean
  tools?: ToolDefinition[]
  tool_choice?: 'none' | 'auto' | 'required' | { type: 'function'; function: { name: string } }
  temperature?: number
  max_completion_tokens?: number
  max_tokens?: number
  service_tier?: 'auto' | 'default' | 'standard' | 'flex' | 'priority'
  top_p?: number
  frequency_penalty?: number
  presence_penalty?: number
  response_format?: { type: 'text' | 'json_object' }
  user?: string
}
```

**ChatCompletionChoice** (interface)
```typescript
interface ChatCompletionChoice {
  index: number
  message: ChatMessage
  finish_reason: 'stop' | 'length' | 'function_call' | 'tool_calls' | 'content_filter' | null
}
```

**ChatCompletionResponse** (interface)
```typescript
interface ChatCompletionResponse {
  id: string
  object: 'chat.completion'
  created: number
  model: string
  choices: ChatCompletionChoice[]
  usage: {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  }
}
```

**ChatCompletionChunk** (interface)
```typescript
interface ChatCompletionChunk {
  id: string
  object: 'chat.completion.chunk'
  created: number
  model: string
  choices: Array<{
  index: number
  delta: Partial<ChatMessage>
  finish_reason: string | null
  }>
}
```

**AiModel** (interface)
```typescript
interface AiModel {
  id: string
  provider: 'gemini' | 'openai'
  modelId: string
  name: string
  description: string
  capabilities: Array<'text' | 'vision' | 'audio' | 'code'>
  contextWindow: number
  pricing: {
  input: number
  output: number
  cached?: number
  }
  features: string[]
  recommended?: string
}
```

**AiModelListOptions** (interface)
```typescript
interface AiModelListOptions {
  provider?: 'gemini' | 'openai'
  capability?: 'text' | 'vision' | 'audio' | 'code'
}
```

**AiModelListResult** (interface)
```typescript
interface AiModelListResult {
  object: 'list'
  data: AiModel[]
}
```

**Session** (interface)
```typescript
interface Session {
  sessionId: string
  productId: string
  userId: string
  messageCount: number
  createdAt: string
  lastActivityAt: string
  messages: ChatMessage[]
}
```

**RateLimitStatus** (interface)
```typescript
interface RateLimitStatus {
  used: number
  remaining: number
  resetAt: string
}
```

**SessionStatistics** (interface)
```typescript
interface SessionStatistics {
  totalSessions: number
  activeSessions: number
  totalMessages: number
  rateLimitedUsers: number
}
```

**AiSession** (interface)
```typescript
interface AiSession {
  id: string
  collectionId: string
  appId?: string | null
  scope: AiSessionScope
  title?: string | null
  status: string
  ownerId?: string | null
  authorId?: string | null
  productId?: string | null
  proofId?: string | null
  feature?: string | null
  items: ResponseInputItem[]
  summary?: Record<string, any>
  usage?: Record<string, any>
  itemCount: number
  lastTurnAt?: string | null
  createdAt: string
  updatedAt: string
  expiresAt?: string | null
}
```

**AiSessionCreate** (interface)
```typescript
interface AiSessionCreate {
  appId?: string
  title?: string
  productId?: string
  proofId?: string
  feature?: string
  ttlMs?: number
  items?: ResponseInputItem[]
}
```

**AiUsageOptions** (interface)
```typescript
interface AiUsageOptions {
  groupBy?: string | string[]
  from?: string
  to?: string
}
```

**AiUsageReport** (interface)
```typescript
interface AiUsageReport {
  groupBy: string[]
  from?: string | null
  to?: string | null
  totals: AiUsageTotals
  groups: Array<Record<string, any> & AiUsageTotals>
}
```

**AiUsageTotals** (interface)
```typescript
interface AiUsageTotals {
  promptTokens: number
  outputTokens: number
  cachedTokens: number
  totalTokens: number
  requests: number
  images: number
}
```

**AiGenerateImageInput** (interface)
```typescript
interface AiGenerateImageInput {
  prompt: string
  provider?: string
  model?: string
  size?: string
  [key: string]: any
}
```

**AiSearchPhotosInput** (interface)
```typescript
interface AiSearchPhotosInput {
  query: string
  per_page?: number
  orientation?: 'landscape' | 'portrait' | 'squarish'
  [key: string]: any
}
```

**AiSearchPhotosPhoto** (interface)
```typescript
interface AiSearchPhotosPhoto {
  id?: string
  url: string
  thumb?: string
  alt?: string
  width?: number
  height?: number
  photographer?: string
  photographerUrl?: string
  [key: string]: any
}
```

**AiSearchPhotosResult** (interface)
```typescript
interface AiSearchPhotosResult {
  provider: string
  results: AiSearchPhotosPhoto[]
  total?: number
  total_pages?: number
  [key: string]: any
}
```

**AiGeneratedImage** (interface)
```typescript
interface AiGeneratedImage {
  url: string | null
  b64_json: string | null
  revised_prompt?: string
  [key: string]: any
}
```

**AiGenerateImageResult** (interface)
```typescript
interface AiGenerateImageResult {
  provider: string
  model?: string
  images: AiGeneratedImage[]
  [key: string]: any
}
```

**AiUploadedFile** (interface)
```typescript
interface AiUploadedFile {
  name?: string
  uri?: string
  url?: string
  mimeType?: string
  sizeBytes?: number | string
  state?: string
  [key: string]: any
}
```

**AiCacheRef** (interface)
```typescript
interface AiCacheRef {
  name?: string
  model?: string
  expireTime?: string
  [key: string]: any
}
```

**AgentRunInput** (interface)
```typescript
interface AgentRunInput {
  input?: string
  prompt?: string
  instructions?: string
  model?: string
  maxSteps?: number
  allowCapabilities?: string[]
  only?: string[]
  exclude?: string[]
  appFunctions?: AgentAppFunctionsOption
  toolbelt?: AgentToolbelt
}
```

**AgentAppFunctionsOption** (interface)
```typescript
interface AgentAppFunctionsOption {
  appId: string
  channel?: string
  only?: string[]
}
```

**AgentToolbelt** (interface)
```typescript
interface AgentToolbelt {
  builtins?: boolean | AiToolName[]
  appFunctions?: AgentAppFunctionsOption | AgentAppFunctionsOption[]
  connectors?: boolean | string[]
  clientTools?: ClientToolDeclaration[]
}
```

**ClientToolDeclaration** (interface)
```typescript
interface ClientToolDeclaration {
  name: string
  description?: string
  input?: Record<string, any>
}
```

**ClientToolCall** (interface)
```typescript
interface ClientToolCall {
  callId: string
  name: string
  args: Record<string, any>
}
```

**RequiresActionResult** (interface)
```typescript
interface RequiresActionResult {
  status: 'requires_action'
  client_tool_calls: ClientToolCall[]
  items: any[]
  steps?: number
  toolResults?: AgentToolResult[]
  availableTools?: string[]
}
```

**ClientTool** (interface)
```typescript
interface ClientTool {
  declaration: ClientToolDeclaration
  handler: (args: Record<string, any>) => any | Promise<any>
}
```

**RunWithClientToolsOptions** (interface)
```typescript
interface RunWithClientToolsOptions {
  input: string
  tools: ClientTool[]
  surface?: 'admin' | 'public'
  instructions?: string
  model?: string
  maxSteps?: number
  toolbelt?: AgentToolbelt
  maxRounds?: number
}
```

**PublicAgentRunInput** (interface)
```typescript
interface PublicAgentRunInput {
  input?: string
  prompt?: string
  instructions?: string
  model?: string
  maxSteps?: number
  server_tools?: AiToolName[]
  only?: AiToolName[]
  exclude?: AiToolName[]
  allowCapabilities?: AiToolCapability[]
  appFunctions?: AgentAppFunctionsOption
  toolbelt?: AgentToolbelt
  userId?: string
}
```

**AgentToolResult** (interface)
```typescript
interface AgentToolResult {
  name: string
  isError: boolean
  result: any
}
```

**ToolRunResult<T = any>** (interface)
```typescript
interface ToolRunResult<T = any> {
  name: string
  isError: boolean
  result: T
}
```

**AgentRunResult** (interface)
```typescript
interface AgentRunResult {
  finalText: string | null
  steps: number
  maxStepsReached: boolean
  toolResults: AgentToolResult[]
  availableTools: string[]
}
```

**AgentToolDefinition** (interface)
```typescript
interface AgentToolDefinition {
  name: string
  description: string
  capabilities: string[]
  parameters: any
}
```

**AgentToolsOptions** (interface)
```typescript
interface AgentToolsOptions {
  allowCapabilities?: string
  only?: string
  exclude?: string
}
```

**SkillDescriptor** (interface)
```typescript
interface SkillDescriptor {
  name: string
  description: string
  inputSchema: any
  outputSchema: any
  capabilities: string[]
}
```

**CatalogResult** (interface)
```typescript
interface CatalogResult {
  tools: AgentToolDefinition[]
  skills: SkillDescriptor[]
}
```

**WebFetchPageArgs** (interface)
```typescript
interface WebFetchPageArgs {
  url: string; type?: string; forceRefresh?: boolean
}
```

**WebExtractSchemaArgs** (interface)
```typescript
interface WebExtractSchemaArgs {
  url: string; schemaType?: string; forceRefresh?: boolean
}
```

**WebScreenshotArgs** (interface)
```typescript
interface WebScreenshotArgs {
  url: string
}
```

**WebSearchArgs** (interface)
```typescript
interface WebSearchArgs {
  query: string; limit?: number; scrapeContent?: boolean
}
```

**BrandAssetsArgs** (interface)
```typescript
interface BrandAssetsArgs {
  url: string
}
```

**DocumentReadArgs** (interface)
```typescript
interface DocumentReadArgs {
  url: string; forceRefresh?: boolean
}
```

**DataExtractArgs** (interface)
```typescript
interface DataExtractArgs {
  url: string; schema?: Record<string, any>; prompt?: string
}
```

**ImageDescribeArgs** (interface)
```typescript
interface ImageDescribeArgs {
  imageUrl: string; prompt?: string
}
```

**ImageGenerateArgs** (interface)
```typescript
interface ImageGenerateArgs {
  prompt: string; size?: string; provider?: 'openai' | 'gemini'
}
```

**ImageFromReferenceArgs** (interface)
```typescript
interface ImageFromReferenceArgs {
  prompt: string; imageUrls: string[]; size?: string; model?: string
}
```

**ImageSearchStockArgs** (interface)
```typescript
interface ImageSearchStockArgs {
  query: string; per_page?: number; orientation?: 'landscape' | 'portrait' | 'squarish'
}
```

**ImageTransformArgs** (interface)
```typescript
interface ImageTransformArgs {
  imageUrl: string
  resize?: { width?: number; height?: number; fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside'; allowUpscale?: boolean }
  crop?: { left: number; top: number; width: number; height: number }
  rotate?: number
  flip?: boolean
  flop?: boolean
  grayscale?: boolean
  tint?: string
  modulate?: { brightness?: number; saturation?: number; hue?: number; lightness?: number }
  format?: 'jpeg' | 'png' | 'webp' | 'avif'
  quality?: number
}
```

**ImageOcrArgs** (interface)
```typescript
interface ImageOcrArgs {
  imageUrl?: string
  url?: string
  page?: number
  dpi?: number
  clip?: PdfClip
  languages?: string[]
}
```

**PdfClip** (interface)
```typescript
interface PdfClip {
  x0: number; y0: number; x1: number; y1: number
}
```

**PdfCreateArgs** (interface)
```typescript
interface PdfCreateArgs {
  html?: string
  pages?: string[]
  head?: string
  width?: number
  height?: number
  unit?: 'mm' | 'cm' | 'in' | 'pt' | 'px'
  format?: string
  landscape?: boolean
  margin?: string
  return?: 'url' | 'signedUrl' | 'base64'
  expiresIn?: number
  filename?: string
  cache?: boolean
}
```

**PdfCreateResult** (interface)
```typescript
interface PdfCreateResult {
  url?: string
  hostedUrl?: string
  base64?: string
  expiresAt?: string
  contentType: 'application/pdf'
  size: number
  pageCount: number
  cached: boolean
  renderer?: string
  warnings?: string[]
}
```

**PdfFillArgs** (interface)
```typescript
interface PdfFillArgs {
  url: string; fields: Record<string, string | number | boolean>; flatten?: boolean
}
```

**PdfMergeArgs** (interface)
```typescript
interface PdfMergeArgs {
  urls: string[]
}
```

**PdfInspectArgs** (interface)
```typescript
interface PdfInspectArgs {
  url: string; maxPages?: number; minTextChars?: number
}
```

**PdfRenderArgs** (interface)
```typescript
interface PdfRenderArgs {
  url: string
  page?: number
  dpi?: number
  clip?: PdfClip
}
```

**PdfExtractArgs** (interface)
```typescript
interface PdfExtractArgs {
  url: string; schema?: Record<string, any>; prompt?: string; maxPages?: number; dpi?: number; includeConfidence?: boolean; includeBoxes?: boolean
}
```

**PdfDecodeBarcodesArgs** (interface)
```typescript
interface PdfDecodeBarcodesArgs {
  url: string; page?: number; dpi?: number
}
```

**PdfInspectGraphicsArgs** (interface)
```typescript
interface PdfInspectGraphicsArgs {
  url: string; page?: number
}
```

**PdfBox** (interface)
```typescript
interface PdfBox {
  x: number; y: number; w: number; h: number
}
```

**PdfEditArgs** (interface)
```typescript
interface PdfEditArgs {
  url: string
  replaceText?: { id?: string; page?: number; find: string; replace: string; bold?: boolean; align?: 'left' | 'center' | 'right' }[]
  addText?: { id?: string; page: number; box: PdfBox; text: string; size?: number; bold?: boolean; colour?: PdfColour; align?: 'left' | 'center' | 'right' }[]
  addImages?: { id?: string; page: number; box: PdfBox; imageUrl: string; colorSpace?: 'rgb' | 'cmyk' }[]
  preserveColour?: boolean
}
```

**PdfPreflightArgs** (interface)
```typescript
interface PdfPreflightArgs {
  url: string; profile?: PdfXProfile; bleed?: { mm: number }; minDpi?: number
}
```

**PdfPrintReadyArgs** (interface)
```typescript
interface PdfPrintReadyArgs {
  url: string
  profile?: PdfXProfile | 'none'
  outputIntent?: string
  colour?: 'cmyk' | 'gray' | 'keep'
  spotColours?: 'keep' | 'convert'
  outlineFonts?: boolean
  embedFonts?: boolean
  downsample?: { dpi: number }
  pages?: string
  annotations?: 'remove' | 'flatten' | 'keep'
  layers?: { hide?: string[]; show?: string[] }
  bleed?: { mm: number }
  bleedIncluded?: { mm: number; force?: boolean }
  cropMarks?: { offsetMm?: number; lengthMm?: number; weightPt?: number }
  flattenTransparency?: boolean
  minDpi?: number
  title?: string
}
```

**HttpRequestArgs** (interface)
```typescript
interface HttpRequestArgs {
  url: string; method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD'; headers?: Record<string, string>; body?: any
}
```

**KnowledgeSearchArgs** (interface)
```typescript
interface KnowledgeSearchArgs {
  query: string; sets?: string[]; filters?: Record<string, any>; k?: number
}
```

**TranslateArgs** (interface)
```typescript
interface TranslateArgs {
  text: string; targetLanguages: string[]; sourceLanguage?: string
}
```

**AiToolArgsMap** (interface)
```typescript
interface AiToolArgsMap {
  'web.fetchPage': WebFetchPageArgs
  'web.extractSchema': WebExtractSchemaArgs
  'web.screenshot': WebScreenshotArgs
  'web.search': WebSearchArgs
  'brand.assets': BrandAssetsArgs
  'document.read': DocumentReadArgs
  'data.extract': DataExtractArgs
  'image.describe': ImageDescribeArgs
  'image.generate': ImageGenerateArgs
  'image.fromReference': ImageFromReferenceArgs
  'image.searchStock': ImageSearchStockArgs
  'image.transform': ImageTransformArgs
  'image.ocr': ImageOcrArgs
  'pdf.create': PdfCreateArgs
  'pdf.fill': PdfFillArgs
  'pdf.merge': PdfMergeArgs
  'pdf.inspect': PdfInspectArgs
  'pdf.render': PdfRenderArgs
  'pdf.extract': PdfExtractArgs
  'pdf.decodeBarcodes': PdfDecodeBarcodesArgs
  'pdf.inspectGraphics': PdfInspectGraphicsArgs
  'pdf.edit': PdfEditArgs
  'pdf.preflight': PdfPreflightArgs
  'pdf.printReady': PdfPrintReadyArgs
  'http.request': HttpRequestArgs
  'translate': TranslateArgs
  'knowledge.admin.search': KnowledgeSearchArgs
}
```

**WebSearchResultItem** (interface)
```typescript
interface WebSearchResultItem {
  url: string | null; title: string | null; description: string | null; markdown?: string
}
```

**WebSearchResult** (interface)
```typescript
interface WebSearchResult {
  query: string; results: WebSearchResultItem[]
}
```

**DocumentReadResult** (interface)
```typescript
interface DocumentReadResult {
  url: string; text: string | null; metadata?: any; provider?: string; cached?: boolean
}
```

**DataExtractResult** (interface)
```typescript
interface DataExtractResult {
  url: string; data: Record<string, any>
}
```

**WebFetchPageResult** (interface)
```typescript
interface WebFetchPageResult {
  url: string; markdown?: string | null; html?: string | null; metadata?: any; schemas?: any[]; provider?: string; cached?: boolean; status?: number | null
}
```

**ImageDescribeResult** (interface)
```typescript
interface ImageDescribeResult {
  imageUrl: string; text: string | null
}
```

**HostedAssetResult** (interface)
```typescript
interface HostedAssetResult {

}
```

**HttpRequestResult** (interface)
```typescript
interface HttpRequestResult {
  status: number; headers: Record<string, any>; body: any; truncated: boolean; finalUrl: string
}
```

**TranslateResult** (interface)
```typescript
interface TranslateResult {
  translations: Record<string, string>; sourceLanguage: string
}
```

**PdfInspectPage** (interface)
```typescript
interface PdfInspectPage {
  page: number; width: number; height: number; textChars: number; hasText: boolean; imageCount: number; likelyType: 'text-native' | 'text+raster' | 'raster-only' | 'curve-only'
}
```

**PdfInspectResult** (interface)
```typescript
interface PdfInspectResult {
  url: string; pageCount: number; inspectedPages: number; totalTextChars: number; isTextNative: boolean; isCurveOnly: boolean; recommendedPath: 'text' | 'vision'; note: string; pages: PdfInspectPage[]
}
```

**PdfRenderResult** (interface)
```typescript
interface PdfRenderResult {
  url: string | null; page: number; pageCount: number; dpi: number; width: number; height: number; clip?: PdfClip
}
```

**PdfRenderTooLarge** (interface)
```typescript
interface PdfRenderTooLarge {
  error: string; code: 'too_large'; requestedPixels: number; maxPixels: number; suggestedDpi: number; width: number; height: number
}
```

**OcrBox** (interface)
```typescript
interface OcrBox {
  x: number; y: number; w: number; h: number
}
```

**OcrWord** (interface)
```typescript
interface OcrWord {
  text: string; confidence: number; bbox: OcrBox
}
```

**OcrLine** (interface)
```typescript
interface OcrLine {
  text: string; confidence: number; bbox: OcrBox
}
```

**ImageOcrResult** (interface)
```typescript
interface ImageOcrResult {
  words: OcrWord[]
  lines: OcrLine[]
  text: string
  width: number | null
  height: number | null
  languages: string[]
  page?: number
  dpi?: number
  clip?: PdfClip
  engine: string
}
```

**PdfFieldMeta** (interface)
```typescript
interface PdfFieldMeta {
  confidence?: number | null; source?: 'text' | 'vision' | 'inferred'; bbox?: { x: number; y: number; w: number; h: number; page: number }
}
```

**PdfExtractResult** (interface)
```typescript
interface PdfExtractResult {
  url: string; method: 'text' | 'vision'; pagesRead: number; fields: Record<string, any>; fieldsMeta?: Record<string, PdfFieldMeta>
}
```

**PdfBarcode** (interface)
```typescript
interface PdfBarcode {
  type: string; format: string; value: string; page: number; bbox?: { x: number; y: number; w: number; h: number }; confidence: number
}
```

**PdfDecodeBarcodesResult** (interface)
```typescript
interface PdfDecodeBarcodesResult {
  url: string; pagesScanned: number; codes: PdfBarcode[]
}
```

**PdfGraphicsPage** (interface)
```typescript
interface PdfGraphicsPage {
  page: number; paths: number; images: number; textRuns: number; colourSpaces: string[]
}
```

**PdfInspectGraphicsResult** (interface)
```typescript
interface PdfInspectGraphicsResult {
  url: string; pages: PdfGraphicsPage[]; spotColours: string[]; note: string
}
```

**PdfEditItemResult** (interface)
```typescript
interface PdfEditItemResult {
  id: string
  status: 'done' | 'failed'
  note?: string
  verified?: boolean
  usedFallbackFont?: boolean
}
```

**PdfEditResult** (interface)
```typescript
interface PdfEditResult {
  url: string; results: PdfEditItemResult[]; warnings: string[]
}
```

**PdfPreflightFinding** (interface)
```typescript
interface PdfPreflightFinding {
  severity: 'error' | 'warning'; code: string; page?: number; message: string
}
```

**PdfPreflightResult** (interface)
```typescript
interface PdfPreflightResult {
  url: string
  compliant: boolean
  profile: PdfXProfile | null
  version: string | null
  findings: PdfPreflightFinding[]
  stats: {
  pageCount: number
  fonts: { name: string; embedded: boolean; subset: boolean; type: string; pages: number[] }[]
  spotColours: string[]
  images: { page: number; dpi: number; width: number; height: number; space: string; placedMm: { w: number; h: number } }[]
  transparency: boolean
  outputIntent: { identifier: string | null; hasProfile: boolean } | null
  annotations: number
  layers: { name: string; visible: boolean }[]
  [key: string]: any
  }
}
```

**PdfPrintReadyResult** (interface)
```typescript
interface PdfPrintReadyResult {
  url: string
  report: {
  compliant: boolean
  profile: PdfXProfile | 'none'
  outputIntent: string
  findings: PdfPreflightFinding[]
  changes: { code: string; message: string }[]
  before: { compliant: boolean; errors: number; findings: PdfPreflightFinding[] }
  stats: Record<string, any>
  note: string
  }
}
```

**AiToolFailure** (interface)
```typescript
interface AiToolFailure {
  error: string
  code?: string
}
```

**AiToolResultMap** (interface)
```typescript
interface AiToolResultMap {
  'web.fetchPage': WebFetchPageResult
  'web.extractSchema': any
  'web.screenshot': any
  'web.search': WebSearchResult
  'brand.assets': any
  'document.read': DocumentReadResult
  'data.extract': DataExtractResult
  'image.describe': ImageDescribeResult
  'image.generate': HostedAssetResult & Record<string, any>
  'image.fromReference': HostedAssetResult & Record<string, any>
  'image.searchStock': any
  'image.transform': HostedAssetResult
  'image.ocr': ImageOcrResult | PdfRenderTooLarge
  'pdf.create': PdfCreateResult
  'pdf.fill': HostedAssetResult
  'pdf.merge': HostedAssetResult
  'pdf.inspect': PdfInspectResult
  'pdf.render': PdfRenderResult | PdfRenderTooLarge
  'pdf.extract': PdfExtractResult
  'pdf.decodeBarcodes': PdfDecodeBarcodesResult
  'pdf.inspectGraphics': PdfInspectGraphicsResult
  'pdf.edit': PdfEditResult
  'pdf.preflight': PdfPreflightResult
  'pdf.printReady': PdfPrintReadyResult
  'http.request': HttpRequestResult
  'translate': TranslateResult
  'knowledge.admin.search': any
}
```

**ResponsesAgentTrace** (interface)
```typescript
interface ResponsesAgentTrace {
  steps: number
  maxStepsReached: boolean
  toolResults: AgentToolResult[]
  availableTools: string[]
}
```

**AgentToolCallEvent** (interface)
```typescript
interface AgentToolCallEvent {
  type: 'agent.tool_call'; name: string; args: Record<string, any>
}
```

**AgentToolResultEvent** (interface)
```typescript
interface AgentToolResultEvent {
  type: 'agent.tool_result'; name: string; isError: boolean; result: any
}
```

**AgentResponseCompletedEvent** (interface)
```typescript
interface AgentResponseCompletedEvent {
  type: 'response.completed'; response: ResponsesResult; _agent: ResponsesAgentTrace
}
```

**ResponseInputPart** = ``

**AiSessionScope** = `'admin' | 'owner' | 'public'`

**AiToolCapability** = ``

**AiToolName** = ``

**PdfColour** = `string | [number, number, number, number]`

**PdfXProfile** = `'pdfx-1a' | 'pdfx-4'`

**AgentStreamEvent** = ``

### analytics

**AnalyticsStandardEventFields** (interface)
```typescript
interface AnalyticsStandardEventFields {
  visitorId?: string
  referrer?: string
  referrerHost?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmContent?: string
  utmTerm?: string
  entryType?: string
  group?: string
  tag?: string
  campaign?: string
  placement?: string
  linkGroup?: string
  linkPlacement?: string
  linkPosition?: string | number
  linkTitle?: string
  destinationDomain?: string
  pagePath?: string
  pageId?: string
  qrCodeId?: string
  scanMethod?: string
}
```

**AnalyticsTrackOptions** (interface)
```typescript
interface AnalyticsTrackOptions {
  preferBeacon?: boolean
}
```

**AnalyticsBrowserConfig** (interface)
```typescript
interface AnalyticsBrowserConfig {
  sessionStorageKey?: string
  sessionIdFactory?: () => AnalyticsSessionId
  visitorId?: string
  visitorStorage?: AnalyticsStorageMode
  visitorStorageKey?: string
  visitorIdFactory?: () => string
  autoCaptureCampaignParams?: boolean
  campaignParamMap?: Partial<Record<keyof AnalyticsStandardEventFields, string | string[]>>
  defaultCollectionEvent?: Partial<CollectionAnalyticsEvent>
  defaultTagEvent?: Partial<TagAnalyticsEvent>
  getCollectionDefaults?: () => Partial<CollectionAnalyticsEvent> | undefined
  getTagDefaults?: () => Partial<TagAnalyticsEvent> | undefined
  getLocation?: () => GeoLocation | null | undefined
}
```

**AnalyticsVisitorIdOptions** (interface)
```typescript
interface AnalyticsVisitorIdOptions {
  persist?: boolean
  storage?: AnalyticsStorageMode
  storageKey?: string
}
```

**AnalyticsPageViewBindingOptions** (interface)
```typescript
interface AnalyticsPageViewBindingOptions {
  trackInitialPageView?: boolean
  includeHashChanges?: boolean
  event?: Partial<CollectionAnalyticsEvent>
  trackOptions?: AnalyticsTrackOptions
  getEvent?: (path: string) => Partial<CollectionAnalyticsEvent> | null | undefined
}
```

**AnalyticsLinkBindingOptions** (interface)
```typescript
interface AnalyticsLinkBindingOptions {
  root?: Document | HTMLElement
  selector?: string
  trackInternal?: boolean
  event?: Partial<CollectionAnalyticsEvent>
  trackOptions?: AnalyticsTrackOptions
  getEvent?: (anchor: HTMLAnchorElement, event: MouseEvent) => Partial<CollectionAnalyticsEvent> | null | undefined
}
```

**AnalyticsTrackResult** (interface)
```typescript
interface AnalyticsTrackResult {
  queued: boolean
  transport: 'beacon' | 'fetch' | 'unavailable'
}
```

**AnalyticsFilterOptions** (interface)
```typescript
interface AnalyticsFilterOptions {
  source?: AnalyticsSource
  from?: string
  to?: string
  eventType?: string
  eventTypes?: string[]
  productId?: string
  productIds?: string[]
  proofId?: string
  proofIds?: string[]
  batchId?: string
  batchIds?: string[]
  variantId?: string
  variantIds?: string[]
  sessionId?: AnalyticsSessionId
  sessionIds?: AnalyticsSessionId[]
  country?: string
  countries?: string[]
  metadata?: Record<string, any>
  appId?: string
  appIds?: string[]
  destinationAppId?: string
  destinationAppIds?: string[]
  linkId?: string
  linkIds?: string[]
  href?: string
  path?: string
  hrefContains?: string
  pathContains?: string
  isExternal?: boolean
  codeId?: string
  codeIds?: string[]
  claimId?: string
  claimIds?: string[]
  isAdmin?: boolean
  hasLocation?: boolean
  sources?: string[]
  redirectMode?: string
  redirectModes?: string[]
}
```

**AnalyticsSummaryData** (interface)
```typescript
interface AnalyticsSummaryData {
  totalEvents?: number
  uniqueSessions?: number
  uniqueVisitors?: number
  uniqueCountries?: number
  uniqueLinks?: number
  externalEvents?: number
  internalEvents?: number
  firstEventAt?: string | null
  lastEventAt?: string | null
  uniqueCodes?: number
  uniqueClaims?: number
  adminEvents?: number
  customerEvents?: number
  locationEvents?: number
  [key: string]: any
}
```

**AnalyticsSummaryResult** (interface)
```typescript
interface AnalyticsSummaryResult {
  source: AnalyticsSource
  summary: AnalyticsSummaryData
}
```

**AnalyticsTimeseriesRow** (interface)
```typescript
interface AnalyticsTimeseriesRow {
  period: string
  count: number
  uniqueSessions?: number
  uniqueVisitors?: number
  value: number
  [key: string]: any
}
```

**AnalyticsTimeseriesResult** (interface)
```typescript
interface AnalyticsTimeseriesResult {
  source: AnalyticsSource
  granularity: AnalyticsGranularity
  metric: AnalyticsMetric
  rows: AnalyticsTimeseriesRow[]
}
```

**AnalyticsBreakdownRow** (interface)
```typescript
interface AnalyticsBreakdownRow {
  dimensionValue: string | number | boolean | null
  count: number
  uniqueSessions?: number
  uniqueVisitors?: number
  value: number
  [key: string]: any
}
```

**AnalyticsBreakdownResult** (interface)
```typescript
interface AnalyticsBreakdownResult {
  source: AnalyticsSource
  dimension: string
  metric: AnalyticsMetric
  rows: AnalyticsBreakdownRow[]
}
```

**LegacyAnalyticsInput** (interface)
```typescript
interface LegacyAnalyticsInput {
  collection?: string
  collectionId?: string
  productId?: string
  appId?: string
  startDate?: string
  endDate?: string
  location?: string
  tagId?: string
  qrCodeUrl?: string
  [key: string]: any
}
```

**AnalyticsDashboardMetrics** (interface)
```typescript
interface AnalyticsDashboardMetrics {
  [key: string]: string | number | null
}
```

**AnalyticsDashboardCharts** (interface)
```typescript
interface AnalyticsDashboardCharts {
  [key: string]: any[]
}
```

**AnalyticsDashboardResult** (interface)
```typescript
interface AnalyticsDashboardResult {
  metrics: AnalyticsDashboardMetrics
  charts: AnalyticsDashboardCharts
  locationData: any[]
}
```

**AnalyticsProductsRow** (interface)
```typescript
interface AnalyticsProductsRow {
  productId: string
  totalEvents: number
}
```

**AnalyticsProductsResult** (interface)
```typescript
interface AnalyticsProductsResult {
  products: string[]
  rows: AnalyticsProductsRow[]
}
```

**AnalyticsQrCodeRow** (interface)
```typescript
interface AnalyticsQrCodeRow {
  href: string
  visits: number
  displayName: string
  code: string
}
```

**AnalyticsTagRow** (interface)
```typescript
interface AnalyticsTagRow {
  tagId: string
  claimId: string
  codeId: string
  displayName: string
  scans: number
  activeDays: number
}
```

**AnalyticsTagsResult** (interface)
```typescript
interface AnalyticsTagsResult {
  tags: AnalyticsTagRow[]
}
```

**AnalyticsSource** = `'events' | 'tag'`

**AnalyticsEventType** = `string`

**AnalyticsGranularity** = `'hour' | 'day' | 'week' | 'month'`

**AnalyticsMetric** = `'count' | 'uniqueSessions' | 'uniqueVisitors'`

**AnalyticsStorageMode** = `'local' | 'session' | false`

**AnalyticsSessionId** = `number`

**EventAnalyticsDimension** = ``

**TagAnalyticsDimension** = ``

**AnalyticsQrCodesResult** = `AnalyticsQrCodeRow[]`

### appConfiguration

**WidgetInstanceGetOptions** (interface)
```typescript
interface WidgetInstanceGetOptions {
  appId: string
  collectionId?: string
  productId?: string
  variantId?: string
  batchId?: string
  widgetId: string
}
```

**WidgetInstance<TWidget = any>** (interface)
```typescript
interface WidgetInstance<TWidget = any> {
  id: string
  name?: string
  widget?: TWidget
  [key: string]: any
}
```

**WidgetInstanceSummary** (interface)
```typescript
interface WidgetInstanceSummary {
  id: string
  name: string
  type?: string
  [key: string]: any
}
```

**AppEntry** (interface)
```typescript
interface AppEntry {
  id: string
  uniqueName: string
  customName?: string
  active: boolean
  all?: boolean
  live?: boolean
  faIcon?: string
  versionChannel?: 'stable' | 'beta' | 'dev'
  reason?: 'not_entitled'
  [key: string]: unknown
}
```

**MeterEntry** (interface)
```typescript
interface MeterEntry {
  included: number
  stripePriceId?: string
  stripeMeterId?: string
}
```

**AppliedOverridesSummary** (interface)
```typescript
interface AppliedOverridesSummary {
  features?: string[]
  meters?: string[]
  entitledAppGroups?: string[]
  addOnKeys?: string[]
  apps?: string[]
  accountType?: boolean
  note?: string
}
```

**SystemBlock** (interface)
```typescript
interface SystemBlock {
  basePlanId?: string
  productMode?: ProductMode | (string & {})
  addOnKeys?: string[]
  apps?: string[]
  features?: Record<string, boolean>
  meters?: Record<string, MeterEntry>
  entitledAppGroups?: string[]
  accountType?: 'enterprise' | 'standard'
  syncedAt?: string
  syncedFromSubscriptionId?: string
  appliedOverrides?: AppliedOverridesSummary
}
```

**AppConfigSettings** (interface)
```typescript
interface AppConfigSettings {
  id: 'appConfig'
  apps: AppEntry[]
  addOns?: string[]
  requestedBasePlanId?: string
  itemRecordMode?: 'registered' | 'owned' | null
  enabled?: Record<string, boolean>
  system?: SystemBlock
}
```

**ProductMode** = `'simple_redirect' | 'rich_redirect' | 'inform' | 'engage'`

### appManifest

**AppBundle** (interface)
```typescript
interface AppBundle {
  js: string | null;
  css: string | null;
  source?: string;
  styles?: string;
}
```

**AppManifestFiles** (interface)
```typescript
interface AppManifestFiles {
  js: {
  umd: string;
  esm?: string;
  };
  css?: string | null;
}
```

**AppWidgetComponent** (interface)
```typescript
interface AppWidgetComponent {
  name: string;
  description?: string;
  sizes?: Array<'compact' | 'standard' | 'large' | string>;
  props?: {
  required?: string[];
  optional?: string[];
  };
  settings?: Record<string, any>;
  styleSupport?: WidgetStyleSupport;
  role?: AppRole;
}
```

**WidgetStyleSupport** (interface)
```typescript
interface WidgetStyleSupport {
  accent?: boolean;
  text?: boolean;
  textAlign?: boolean;
  background?: 'transparent' | 'own';
}
```

**AppManifestWidgets** (interface)
```typescript
interface AppManifestWidgets {
  files: AppManifestFiles;
  components: AppWidgetComponent[];
  instanceResolution?: boolean;
  instanceParam?: string;
}
```

**AppContainerComponent** (interface)
```typescript
interface AppContainerComponent {
  name: string;
  description?: string;
  props?: {
  required?: string[];
  optional?: string[];
  };
}
```

**DeepLinkEntry** (interface)
```typescript
interface DeepLinkEntry {
  id?: string;
  title: string;
  path?: string;
  params?: Record<string, string>;
  accepts?: PublicViewOptions;
  widget?: true;
}
```

**ExecutorContext** (interface)
```typescript
interface ExecutorContext {
  collectionId: string;
  appId: string;
  SL: any;
}
```

**SEOInput** (interface)
```typescript
interface SEOInput {
  collectionId: string;
  appId: string;
  productId?: string;
  proofId?: string;
  SL: any;
  collection?: Collection;
  product?: Product;
  proof?: Proof;
}
```

**SEOResult** (interface)
```typescript
interface SEOResult {
  title?: string;
  description?: string;
  ogImage?: string;
  jsonLd?: Record<string, any> | Record<string, any>[];
  contentSummary?: string;
  topics?: string[];
}
```

**LLMContentSection** (interface)
```typescript
interface LLMContentSection {
  heading: string;
  content: string;
  order?: number;
}
```

**LLMContentInput** (interface)
```typescript
interface LLMContentInput {
  collectionId: string;
  appId: string;
  productId?: string;
  proofId?: string;
  SL: any;
  collection?: Collection;
  product?: Product;
  proof?: Proof;
  pageSlug?: string;
}
```

**LLMContentResult** (interface)
```typescript
interface LLMContentResult {
  sections: LLMContentSection[];
}
```

**AppManifestExecutor** (interface)
```typescript
interface AppManifestExecutor {
  files: AppManifestFiles;
  factory?: string;
  exports?: string[];
  description?: string;
  llmContent?: {
  function: string;
  timeout?: number;
  responseShape?: Record<string, any>;
  };
}
```

**AppFunctionTrigger** (interface)
```typescript
interface AppFunctionTrigger {
  type: AppFunctionTriggerType;
  eventTypes?: string[];
  schedule?: string;
  timezone?: string;
  route?: string;
  methods?: Array<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>;
}
```

**AppFunctionDef** (interface)
```typescript
interface AppFunctionDef {
  name: string;
  description?: string;
  trigger: AppFunctionTrigger;
  visibility?: AppFunctionVisibility;
  authority?: AppFunctionAuthority;
  elevated?: boolean;
  userGroups?: string[];
  capabilities?: string[];
  dataScope?: 'collection' | 'global';
  inputs?: AppFunctionInputs;
  apiVersion?: string;
  handler?: string;
  agent?: AppFunctionAgentExposure;
}
```

**AppFunctionAgentExposure** (interface)
```typescript
interface AppFunctionAgentExposure {
  tool: boolean;
  title?: string;
  description?: string;
  input?: Record<string, any>;
  approval?: 'auto' | 'require';
  audience?: Array<'app' | 'public' | 'assistant'>;
}
```

**AppManifestFunctions** (interface)
```typescript
interface AppManifestFunctions {
  files: AppManifestFiles;
  definitions: AppFunctionDef[];
}
```

**AppDataOpts** (interface)
```typescript
interface AppDataOpts {
  scope?: 'collection' | 'global';
  productId?: string;
  variantId?: string;
  batchId?: string;
  dataId?: string;
  queries?: Record<string, any>;
}
```

**AppDataHandle** (interface)
```typescript
interface AppDataHandle {
  get(opts?: AppDataOpts): Promise<any>;
  set(data: any, opts?: AppDataOpts): Promise<any>;
  getData(opts?: AppDataOpts): Promise<any>;
  setData(data: any, opts?: AppDataOpts): Promise<any>;
  delete(opts?: AppDataOpts): Promise<any>;
}
```

**AppRecordClaimResult<T = any>** (interface)
```typescript
interface AppRecordClaimResult<T = any> {
  record: T;
  created: boolean;
  conflict?: 'singleton' | 'customId';
}
```

**ServerFunctionCounters** (interface)
```typescript
interface ServerFunctionCounters {
  next(name: string, opts?: { start?: number; by?: number }): Promise<number>;
  get(name: string): Promise<number | null>;
}
```

**ResolvedTag** (interface)
```typescript
interface ResolvedTag {
  id: string;
  claimSetId: string;
  code: string;
}
```

**ContactUpsertDetails** (interface)
```typescript
interface ContactUpsertDetails {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  company?: string;
  locale?: string;
  timezone?: string;
  customFields?: Record<string, string | number | boolean>;
}
```

**ServerFunctionInteractionEvent** (interface)
```typescript
interface ServerFunctionInteractionEvent {
  interactionId: string;
  contactId?: string | null;
  outcome?: string;
  metadata?: Record<string, any>;
  productId?: string;
  proofId?: string;
  variantId?: string;
  batchId?: string;
  eventType?: string;
  scope?: string;
  about?: AboutTarget;
}
```

**ServerFunctionBookings** (interface)
```typescript
interface ServerFunctionBookings {
  create(input: BookingInput): Promise<Booking & { replayed: boolean }>;
  get(bookingId: string): Promise<Booking | null>;
  query(params?: BookingListFilters): Promise<PaginatedResult<Booking>>;
  mine(params?: BookingListFilters): Promise<PaginatedResult<Booking>>;
  update(bookingId: string, fields: BookingUpdateInput): Promise<Booking>;
  confirm(bookingId: string, opts?: { payment?: 'waive' }): Promise<Booking>;
  cancel(bookingId: string, opts?: { reason?: string; refund?: 'full' | 'none' | number }): Promise<Booking>;
  checkout(input: BookingCheckoutInput): Promise<Omit<BookingCheckoutResult, 'editToken'> & { replayed?: boolean }>;
  refund(bookingId: string, opts?: { amount?: number; reason?: string }): Promise<{ booking: Booking; refunded: number; pending: boolean }>;
  move(bookingId: string, input: MoveBookingInput): Promise<Booking>;
  reassign(bookingId: string, input: { contactId?: string | null; replace?: Array<{ from: string | { type: string; id: string }; to: string | { type: string; id: string } }> }): Promise<Booking>;
  extendHold(bookingId: string, holdMinutes: number): Promise<Booking>;
  complete(bookingId: string): Promise<Booking>;
  noShow(bookingId: string): Promise<Booking>;
  reopen(bookingId: string): Promise<Booking>;
  door(q: BookingDoorOptions): Promise<BookingDoorList>;
  arrivals(input: BookingArrivalsInput): Promise<BookingArrivalsResult>;
  tickets(bookingId: string): Promise<BookingTickets>;
  freebusy(q: FreeBusyOptions): Promise<FreeBusyResult>;
  demand(q: { from: string; to: string; bucket?: '15m' | '1h' | 'day'; apps?: string[]; timezone?: string }): Promise<{
  from: string; to: string; bucket: '15m' | '1h' | 'day'; timezone: string;
  rows: Array<{ appId: string; bucketStart: string; slots: number; capacity: number; booked: number; open: number }>;
  }>;
  message(input: MessageBookersInput): Promise<MessageBookersResult>;
  slots: {
  create(input: SlotInput): Promise<BookingSlot>;
  createMany(inputs: SlotInput[], opts?: { seriesId?: string }): Promise<BookingSlot[]>;
  get(slotId: string): Promise<BookingSlot | null>;
  query(params?: SlotListFilters): Promise<PaginatedResult<BookingSlot>>;
  update(slotId: string, fields: SlotUpdateInput): Promise<BookingSlot>;
  delete(slotId: string): Promise<{ success: boolean }>;
  };
  blocks: {
  create(input: BlockInput): Promise<BookingAllocation>;
  query(params?: BlockListFilters): Promise<PaginatedResult<BookingAllocation>>;
  delete(blockId: string): Promise<{ success: boolean }>;
  };
}
```

**AppHistoryEvent** (interface)
```typescript
interface AppHistoryEvent {
  id: string;
  at: string;
  type: string;
  entityId: string | null;
  data: Record<string, any>;
  actorType: 'user' | 'contact' | null;
  actorId: string | null;
}
```

**AppHistoryOptions** (interface)
```typescript
interface AppHistoryOptions {
  types?: string | string[];
  entityId?: string;
  data?: Record<string, string | number | boolean | Array<string | number | boolean>>;
  from?: string;
  to?: string;
  limit?: number;
}
```

**ServerFunctionMessage** (interface)
```typescript
interface ServerFunctionMessage {
  contactId?: string;
  to?: 'caller';
  templateId?: string;
  message?: TypedMessage;
  channel?: 'preferred' | 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet';
  props?: Record<string, unknown>;
  include?: Record<string, unknown>;
  about?: AboutTarget;
  ref?: string;
  attach?: EmailAttachmentSpec[];
  replies?: 'app';
}
```

**ServerFunctionSl** (interface)
```typescript
interface ServerFunctionSl {
  workOrders: WorkOrdersApi;
  stock: StockApi;
  boms: BomsApi;
  madeFrom: MadeFromApi;
  operations: OperationsApi;
  companies: CompaniesApi & ServerFunctionCompanyReads;
  query: ServerFunctionQueries;
  bookings: ServerFunctionBookings;
  appRecords: {
  claim(fields: Record<string, any>): Promise<AppRecordClaimResult>;
  adjust(recordId: string, by: Record<string, number>, opts?: { atLeast?: Record<string, number>; atMost?: Record<string, number> }): Promise<any>;
  aggregate(params?: import('./appObjects').AggregateInput): Promise<import('./appObjects').AggregateResult & Record<string, unknown>>;
  all(recordType: string): Promise<any[]>;
  [method: string]: any;
  };
  appOptions: {
  get(source: string, opts?: { q?: string; version?: string }): Promise<import('./appOptions').AppOptionsResult>;
  };
  userGroups: ServerFunctionUserGroups;
  transaction(ops: RecordTransactionOp[], opts?: { idempotencyKey?: string }): Promise<{ results: any[]; replayed: boolean }>;
  history: {
  log(type: string, data?: Record<string, any>, opts?: { entityId?: string }): Promise<{ id: string }>;
  query(params?: AppHistoryOptions): Promise<AppHistoryEvent[]>;
  };
  counters: ServerFunctionCounters;
  tags: {
  resolve(id: string): Promise<ResolvedTag | null>;
  verifyTap(input: { claimSetId: string; code: string; d?: string; c?: string; purpose?: string }): Promise<{ valid: boolean; fresh: boolean; reason?: string; secure: boolean; tag: ResolvedTag | null; counter?: number }>;
  };
  contacts: {
  upsert(details: ContactUpsertDetails): Promise<{ contactId: string; created: boolean }>;
  forCaller(): Promise<CallerContact | null>;
  } & ServerFunctionAllContacts;
  comms: ServerFunctionComms;
  team: ServerFunctionTeam;
  cases: ServerFunctionCases;
  threads: ServerFunctionThreads;
  conversations: ServerFunctionConversations;
  replies: ServerFunctionReplies;
  files: any;
  interactions: { record(event: ServerFunctionInteractionEvent): Promise<{ eventId: string }> };
  messages: { send(input: ServerFunctionMessage): Promise<ServerFunctionMessageResult> };
  memberships: {
  plans(): Promise<Array<import('./memberships').Plan & { prices: import('./memberships').PlanPrice[] }>>;
  list(params?: import('./memberships').SubscriptionListFilters): Promise<import('./memberships').SubscriptionPage<import('./memberships').PlanSubscription>>;
  get(subscriptionId: string): Promise<import('./memberships').PlanSubscription | null>;
  mine(): Promise<import('./memberships').PlanSubscription[]>;
  memberOf(who?: { contactId?: string; userId?: string }): Promise<import('./memberships').MembershipStatus>;
  grant(input: import('./memberships').SubscriptionGrantInput): Promise<import('./memberships').PlanSubscription>;
  end(subscriptionId: string, opts?: { reason?: string }): Promise<import('./memberships').PlanSubscription>;
  cancel(subscriptionId: string, opts?: { atPeriodEnd?: boolean }): Promise<import('./memberships').PlanSubscription>;
  reapply(who: { contactId?: string; userId?: string }): Promise<{ level?: string | null; groups: string[] }>;
  };
  tools: { run<T = any>(name: string, args?: Record<string, any>): Promise<T> };
  assets: ServerFunctionAssets;
  ai: ServerFunctionAi;
  products: any;
}
```

**ServerFunctionAsset** (interface)
```typescript
interface ServerFunctionAsset {
  id: string;
  appId: string | null;
  productId: string | null;
  proofId: string | null;
  name: string;
  assetType: string;
  mimeType: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
  hash: string | null;
  url: string | null;
  assetUrl: string | null;
  thumbnail: string | null;
  labels: string[];
  metadata: Record<string, any>;
  access: AssetAccess;
  versions: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}
```

**ServerFunctionAssets** (interface)
```typescript
interface ServerFunctionAssets {
  shares: ServerFunctionAssetShares;
  get(assetId: string): Promise<ServerFunctionAsset | null>;
  list(params?: { productId?: string | null; proofId?: string | null; appId?: string | null; labels?: string | string[]; assetType?: string; limit?: number; offset?: number }): Promise<ServerFunctionAsset[]>;
  read(assetId: string, opts?: { as?: 'base64' }): Promise<{ id: string; name: string; contentType: string; size: number; base64: string }>;
  read(assetId: string, opts: { as: 'text' }): Promise<{ id: string; name: string; contentType: string; size: number; text: string }>;
  create(input: ServerFunctionFileInput & { name: string; productId?: string; proofId?: string; labels?: string[]; metadata?: Record<string, any>; private?: boolean }): Promise<ServerFunctionAsset>;
  link(assetId: string, opts?: { minutes?: number }): Promise<AdminAssetLink>;
  replace(assetId: string, input: ServerFunctionFileInput & { name?: string }): Promise<ServerFunctionAsset>;
  update(assetId: string, patch: { name?: string; labels?: string[]; metadata?: Record<string, any> }): Promise<ServerFunctionAsset>;
  remove(assetId: string): Promise<{ id: string; deleted: true }>;
  startUpload(input: { name: string; contentType: string; productId?: string; proofId?: string; replaceAssetId?: string }): Promise<{ uploadId: string; sessionUrl: string; expiresAt: string }>;
  finishUpload(uploadId: string, input?: { name?: string; metadata?: Record<string, any> }): Promise<ServerFunctionAsset>;
}
```

**ServerFunctionAiInput** (interface)
```typescript
interface ServerFunctionAiInput {
  prompt?: string;
  system?: string;
  files?: Array<{ assetId: string } | { base64: string; contentType: string } | { text: string; name?: string }>;
  schema?: Record<string, any>;
  quality?: 'fast' | 'best';
}
```

**ServerFunctionAi** (interface)
```typescript
interface ServerFunctionAi {
  generate<T = any>(request: ServerFunctionAiInput): Promise<{ text: string; data?: T; model: string; usage: { inputTokens: number; outputTokens: number } }>;
}
```

**ServerFunctionCaller** (interface)
```typescript
interface ServerFunctionCaller {
  userId: string | null;
  anonymous: boolean;
  origin?: string | null;
  ip?: string | null;
  via: AppFunctionTriggerType;
  userGroups: readonly string[];
}
```

**CallerContact** (interface)
```typescript
interface CallerContact {
  id: string;
  email: string | null;
  phone: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
}
```

**ServerFunctionContext** (interface)
```typescript
interface ServerFunctionContext {
  collectionId: string;
  appId: string;
  sl: ServerFunctionSl;
  secrets: {
  get(ref: string): Promise<string | null>;
  app(ref: string): Promise<string | null>;
  };
  caller: ServerFunctionCaller;
  fetch: typeof fetch;
  log: (message: string, data?: Record<string, any>) => void;
  inputs: Readonly<ServerFunctionInputs>;
}
```

**AppFunctionInputs** (interface)
```typescript
interface AppFunctionInputs {
  entity?: boolean;
  collection?: boolean;
  appConfig?: boolean;
  product?: { from: `body.${string}` | `query.${string}` | 'path' };
}
```

**ServerFunctionInputs** (interface)
```typescript
interface ServerFunctionInputs {
  entity?: Record<string, any> | null;
  collection?: Collection | null;
  appConfig?: Record<string, any> | null;
  product?: Product | null;
}
```

**ServerFunctionReplyEvent** (interface)
```typescript
interface ServerFunctionReplyEvent {
  type: string;
  entityType: 'message';
  entityId: string;
  context: {
  appId: string;
  messageId: string;
  conversationId: string;
  contactId: string;
  channel: 'email' | 'sms' | 'whatsapp';
  inReplyTo: string;
  about: { type: string; id: string };
  matchedBy?: 'quoted' | 'latest';
  };
}
```

**ServerFunctionReply** (interface)
```typescript
interface ServerFunctionReply {
  id: string;
  conversationId: string;
  contactId: string;
  channel: 'email' | 'sms' | 'whatsapp';
  inReplyTo: string;
  subject: string | null;
  text: string | null;
  attachments: Array<{ filename: string; contentType: string; size: number }>;
  createdAt: string | Date;
}
```

**ServerFunctionHttpEvent<TBody = any>** (interface)
```typescript
interface ServerFunctionHttpEvent<TBody = any> {
  method: string;
  body: TBody;
  query: Record<string, any>;
  headers: Record<string, any>;
  rawBody?: string | Buffer | null;
  contentType?: string | null;
}
```

**AppAdminConfig** (interface)
```typescript
interface AppAdminConfig {
  $schema?: string;
  aiGuide?: string;
  setup?: {
  description?: string;
  questions?: Array<{
  id: string;
  prompt: string;
  type: string;
  default?: any;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  }>;
  configSchema?: Record<string, any>;
  saveWith?: {
  method: string;
  scope: 'collection' | 'product' | string;
  admin?: boolean;
  note?: string;
  };
  contentHints?: Record<string, {
  aiGenerate?: boolean;
  prompt?: string;
  }>;
  };
  import?: {
  description?: string;
  scope?: string;
  fields?: Array<{
  name: string;
  type: string;
  required?: boolean;
  default?: any;
  description?: string;
  }>;
  csvExample?: string;
  saveWith?: {
  method: string;
  scope: string;
  admin?: boolean;
  note?: string;
  };
  };
  tunable?: {
  description?: string;
  fields?: Array<{
  name: string;
  description?: string;
  type: string;
  options?: string[];
  }>;
  };
  metrics?: {
  interactions?: Array<{ id: string; description?: string }>;
  kpis?: Array<{ name: string; compute?: string }>;
  };
}
```

**PublicViewOptions** (interface)
```typescript
interface PublicViewOptions {
  required?: string[];
  optional?: string[];
}
```

**PublicView** (interface)
```typescript
interface PublicView {
  id: string;
  title: string;
  route?: string;
  set?: Record<string, string>;
  params?: PublicViewOptions;
}
```

**AdminView** (interface)
```typescript
interface AdminView {
  id: string;
  title: string;
  path: string;
  group?: 'main' | 'settings' | 'record' | 'report';
  within?: string;
  icon?: string;
  description?: string;
  params?: Record<string, string>;
  card?: string;
  responds?: ReportResponds;
  data?: { function: string };
}
```

**ReportResponds** (interface)
```typescript
interface ReportResponds {
  period?: boolean | { default?: ReportPeriodName };
  compare?: boolean;
  by?: Array<'day' | 'week' | 'month' | 'year'>;
  filters?: ReportFilter[];
}
```

**ReportFilter** (interface)
```typescript
interface ReportFilter {
  key: string;
  kind: 'product' | 'choice' | 'text' | 'toggle';
  label: string;
  options?: Array<{ value: string; label: string }>;
  many?: boolean;
  default?: string;
}
```

**AppManifest** (interface)
```typescript
interface AppManifest {
  $schema?: string;
  provides?: AppRole[];
  meta?: {
  name: string;
  description?: string;
  version: string;
  platformRevision?: string;
  appId: string;
  moduleFormat?: 'umd' | 'esm' | 'dual';
  sharedDependencies?: string;
  cssBaseline?: string;
  respectsHostTheme?: boolean;
  themeTokens?: string;
  globals?: Record<string, string>;
  seo?: {
  strategy?: 'executor' | string;
  priority?: number;
  contract?: {
  function: string;
  input?: string[];
  timeout?: number;
  responseShape?: Record<string, string>;
  };
  };
  };
  admin?: string;
  adminPage?: string;
  widgets?: AppManifestWidgets;
  containers?: {
  files: AppManifestFiles;
  components: AppContainerComponent[];
  };
  linkable?: DeepLinkEntry[];
  publicViews?: PublicView[];
  adminViews?: AdminView[];
  requires?: AppRequirement[];
  executor?: AppManifestExecutor;
  functions?: AppManifestFunctions;
  realtime?: {
  channels?: RealtimeChannelDeclaration[];
  staff?: string[];
  };
  adminCards?: AppManifestAdminCards;
  menuMark?: MenuMarkDeclaration;
  conversations?: AppManifestConversations;
  panels?: PersonPanelDeclaration[];
  data?: AppDataDeclaration;
  headless?: AppHeadlessDeclaration;
  connector?: AppConnectorDeclaration;
  assistant?: AppAssistantDeclaration;
  docs?: AppDocsDeclaration;
  [key: string]: any;
}
```

**AppDocsPage** (interface)
```typescript
interface AppDocsPage {
  file: string;
  title: string;
  description?: string;
  audience?: AppDocsAudience;
}
```

**AppDocsDeclaration** (interface)
```typescript
interface AppDocsDeclaration {
  pages: AppDocsPage[];
  listed?: boolean;
}
```

**AppAssistantFile** (interface)
```typescript
interface AppAssistantFile {
  name: string;
  description?: string;
  file: string;
}
```

**AppAssistantDeclaration** (interface)
```typescript
interface AppAssistantDeclaration {
  skills?: AppAssistantFile[];
  knowledge?: AppAssistantFile[];
  preview?: string;
  purpose?: string;
  objects?: AssistantObject[];
  words?: Record<string, string>;
  recipes?: AssistantRecipe[];
}
```

**AssistantObject** (interface)
```typescript
interface AssistantObject {
  object: string;
  where?: Record<string, string | number | boolean>;
  means: string;
  fields?: Record<string, string>;
  write?: 'direct' | 'actions' | 'none';
}
```

**AssistantRecipe** (interface)
```typescript
interface AssistantRecipe {
  question: string;
  answer: string;
}
```

**ConnectorConnectionField** (interface)
```typescript
interface ConnectorConnectionField {
  name: string
  label: string
  description?: string
  secret?: string
  required?: boolean
  type?: 'text' | 'url' | 'select' | 'number' | 'boolean'
  options?: Array<{ value: string; label: string }>
  placeholder?: string
}
```

**ConnectorPreset** (interface)
```typescript
interface ConnectorPreset {
  id: string
  title: string
  description?: string
  direction: 'inbound' | 'outbound'
  entity: string
  flow?: Record<string, unknown>
}
```

**ConnectorPanel** (interface)
```typescript
interface ConnectorPanel {
  id: string
  title: string
  component: string
}
```

**ConnectorAction** (interface)
```typescript
interface ConnectorAction {
  name: string
  title?: string
  description?: string
  function: string
  visibility?: 'admin' | 'member' | 'public'
  input?: Record<string, unknown>
  output?: Record<string, unknown>
  agent?: { tool: true; approval?: 'auto' | 'require'; description?: string }
}
```

**ConnectorAuth** (interface)
```typescript
interface ConnectorAuth {
  method: 'oauth2'
  provider: string
  scopes?: string[]
}
```

**AppConnectorDeclaration** (interface)
```typescript
interface AppConnectorDeclaration {
  provider: string
  title?: string
  directions: Array<'inbound' | 'outbound'>
  entities: string[]
  enriches?: boolean
  connection?: { fields: ConnectorConnectionField[]; auth?: ConnectorAuth }
  settings?: Record<string, unknown>
  presets?: ConnectorPreset[]
  functions: {
  testConnection?: string
  describeTarget?: string
  sample?: string
  shape?: string
  serialize?: string
  send?: string
  fetch?: string
  describeEvents?: string
  lookup?: string
  }
  panels?: ConnectorPanel[]
  actions?: ConnectorAction[]
  aiGuide?: string
  recordId?: string
  limits?: { requestsPerSecond?: number; maxEvents?: number; maxAttributes?: number }
}
```

**ConnectorInstallation** (interface)
```typescript
interface ConnectorInstallation {
  collectionId: string
  appId: string
  flowId?: string | null
  connection: Record<string, unknown>
  settings: Record<string, unknown>
  oauth?: ConnectorOAuthStatus
}
```

**ConnectorOAuthStatus** (interface)
```typescript
interface ConnectorOAuthStatus {
  connected: boolean
  integration?: string | null
  connectedAt?: string | null
  connectedBy?: string | null
}
```

**ConnectorTestResult** (interface)
```typescript
interface ConnectorTestResult {
  ok: boolean
  message: string
}
```

**ConnectorTargetField** (interface)
```typescript
interface ConnectorTargetField {
  path: string
  label?: string
  type?: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array'
  required?: boolean
  description?: string
  enum?: string[]
}
```

**ConnectorTargetSchema** (interface)
```typescript
interface ConnectorTargetSchema {
  fields: ConnectorTargetField[]
}
```

**ConnectorRecords** (interface)
```typescript
interface ConnectorRecords {
  records: Array<Record<string, unknown>>
  nextCursor?: string | null
}
```

**ConnectorShapeInput** (interface)
```typescript
interface ConnectorShapeInput {
  installation: ConnectorInstallation
  records: Array<Record<string, unknown>>
}
```

**ConnectorShapeResult** (interface)
```typescript
interface ConnectorShapeResult {
  documents: Array<Record<string, unknown> | null>
  skipped?: Array<{ index: number; reason: string }>
}
```

**ConnectorSerializeInput** (interface)
```typescript
interface ConnectorSerializeInput {
  installation: ConnectorInstallation
  documents: Array<Record<string, unknown>>
  entities?: Array<{ id: string | null; name?: string | null; deleted?: boolean }>
  targetOptions?: Record<string, Record<string, unknown>>
  eventType?: string
  vocab?: Array<Record<string, unknown> | null>
  mapped?: boolean
}
```

**ConnectorSerializeResult** (interface)
```typescript
interface ConnectorSerializeResult {
  payloads: Array<unknown | null>
  skipped?: Array<{ index: number; reason: string }>
}
```

**ConnectorSendInput** (interface)
```typescript
interface ConnectorSendInput {
  installation: ConnectorInstallation
  payloads: unknown[]
}
```

**ConnectorSendResult** (interface)
```typescript
interface ConnectorSendResult {
  results: Array<{
  index: number
  ok: boolean
  status?: number
  error?: string
  externalId?: string
  retryable?: boolean
  retryAfterSeconds?: number
  }>
}
```

**ConnectorFetchInput** (interface)
```typescript
interface ConnectorFetchInput {
  installation: ConnectorInstallation
  cursor?: string | null
  limit?: number
}
```

**CollectionAppWidget** (interface)
```typescript
interface CollectionAppWidget {
  appId: string;
  manifest: AppManifest;
  widget: AppBundle;
  container: AppBundle | null;
  admin: string | null;
}
```

**CollectionWidgetsGetOptions** (interface)
```typescript
interface CollectionWidgetsGetOptions {
  force?: boolean;
}
```

**AppFunctionTriggerType** = `'http' | 'event' | 'cron'`

**AppFunctionVisibility** = `'admin' | 'public'`

**AppFunctionAuthority** = `'caller' | 'collection'`

**RecordTransactionOp** = ``

**ServerFunctionMessageResult** = ``

**ServerFunctionFileInput** (type)
```typescript
type ServerFunctionFileInput = { base64: string; contentType: string }
```

**ReportPeriodName** = ``

**AppDocsAudience** = `'team' | 'admin' | 'customer' | 'developer'`

**CollectionWidgetsResult** = `import('./list').ListResult<CollectionAppWidget>`

**AppNeed** = `'signIn' | 'crm' | 'products' | 'claimableItems' | 'payments'`

**AppRequirement** = `AppNeed | { need: AppNeed`

### appObjects

**PaginatedResult<T>** (interface)
```typescript
interface PaginatedResult<T> {
  data: T[]
  pagination: {
  total: number
  limit: number
  offset: number
  hasMore: boolean
  }
}
```

**AggregateInput** (interface)
```typescript
interface AggregateInput {
  filters?: {
  status?: string
  category?: string // cases only
  record_type?: string // records only
  product_id?: string
  created_at?: { gte?: string; lte?: string }
  closed_at?: '__notnull__' | { gte?: string; lte?: string } // cases only
  expires_at?: { lte?: string } // records only
  updated_at?: { gte?: string; lte?: string } // records only
  data?: Record<string, string | number | boolean | Array<string | number | boolean>>
  dataRange?: Record<string, { gte?: number; gt?: number; lte?: number; lt?: number }>
  }
  groupBy?: string[]
  metrics?: string[]
  timeSeriesField?: string // e.g. 'created_at'
  timeSeriesInterval?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'
}
```

**AggregateResult** (interface)
```typescript
interface AggregateResult {
  groups?: ({ count?: number } & Record<string, unknown>)[]
  timeSeries?: ({ bucket: string; count: number } & Record<string, unknown>)[]
  count?: number
  avg_close_time_seconds?: number
  p50_close_time_seconds?: number
  p95_close_time_seconds?: number
  total_replies?: number
  avg_replies?: number
}
```

**AppObject** (interface)
```typescript
interface AppObject {
  id: string
  collectionId: string
  appId: string
  visibility: Visibility
  productId: string | null
  proofId?: string | null
  contactId?: string | null
  companyId?: string | null
  userId?: string | null
  createdAt: string // ISO 8601
  updatedAt: string
  deletedAt: string | null // admin callers only
  data: Record<string, unknown>
  owner?: Record<string, unknown>
}
```

**AdminAppObject** (interface)
```typescript
interface AdminAppObject {
  admin: Record<string, unknown>
}
```

**CaseEntry** (interface)
```typescript
interface CaseEntry {
  id: string
  caseId: string
  kind: 'change' | 'note' | 'update'
  visibility: 'staff' | 'customer'
  byType: 'staff' | 'customer' | 'app' | 'system' | null
  createdAt: string
  data: Record<string, unknown>
}
```

**EraseCaseInput** (interface)
```typescript
interface EraseCaseInput {
  keep?: { data?: Record<string, unknown>; owner?: Record<string, unknown>; admin?: Record<string, unknown> }
  ifRev?: number
}
```

**CaseEntryInput** (interface)
```typescript
interface CaseEntryInput {
  kind: 'note' | 'update'
  text?: string
  files?: unknown[]
  data?: Record<string, unknown>
  key?: string
}
```

**CaseInput** (interface)
```typescript
interface CaseInput {
  visibility?: Visibility // default 'owner'
  ref?: string
  status?: string // default 'open'
  priority?: number
  category?: string
  assignedTo?: string // admin only
  dueAt?: string
  firstResponseDueAt?: string
  productId?: string
  proofId?: string
  contactId?: string
  companyId?: string
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown> // admin only
  once?: string
}
```

**CaseUpdateInput** (interface)
```typescript
interface CaseUpdateInput {
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown>
  status?: string
  priority?: number
  category?: string
  assignedTo?: string
  ref?: string
  companyId?: string | null
  dueAt?: string | null
  firstResponseDueAt?: string | null
  firstResponseAt?: string | true
  ifRev?: number
  entries?: CaseEntryInput[]
}
```

**AppendHistoryInput** (interface)
```typescript
interface AppendHistoryInput {
  entry?: Record<string, unknown> // free-form entry object; 'at' is auto-set
  historyTarget?: 'owner' | 'admin' // which zone receives the entry (default 'admin')
  status?: string // optionally update status atomically
  priority?: number
  assignedTo?: string
}
```

**CaseSummaryInput** (interface)
```typescript
interface CaseSummaryInput {
  period?: { from: string; to: string } // ISO 8601 date range
}
```

**CaseSummaryResult** (interface)
```typescript
interface CaseSummaryResult {
  total: number
  byStatus: Record<string, number>
  byPriority: Record<string, number>
  trend: { week: string; count: number }[]
  firstResponse: { count: number; avgSeconds: number | null; p50Seconds: number | null }
  targets: CaseTargetFigures
  overdue: number
  byCategory: (CaseGroupFigures & { category: string | null })[]
  byAssignee: (CaseGroupFigures & { assignedTo: string | null })[]
}
```

**CaseTargetFigures** (interface)
```typescript
interface CaseTargetFigures {
  firstResponse: { met: number; missed: number; metShare: number | null }
  resolve: { met: number; missed: number; metShare: number | null }
}
```

**CaseGroupFigures** (interface)
```typescript
interface CaseGroupFigures {
  total: number
  firstResponse: { count: number; avgSeconds: number | null; p50Seconds: number | null }
  avgCloseSeconds: number | null
  targets: CaseTargetFigures
  overdue: number
}
```

**ReplyEntry** (interface)
```typescript
interface ReplyEntry {
  at: string // ISO 8601, auto-set
  authorId?: string
  authorType?: string
  userId?: string | null
  [key: string]: unknown
}
```

**ThreadInput** (interface)
```typescript
interface ThreadInput {
  visibility?: Visibility // default 'owner'
  slug?: string
  title?: string
  status?: string // default 'open'
  authorId?: string
  authorType?: string
  productId?: string
  proofId?: string
  contactId?: string
  companyId?: string
  parentType?: string
  parentId?: string
  body?: Record<string, unknown>
  tags?: string[]
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown> // admin only
  firstReply?: ReplyInput
}
```

**ThreadUpdateInput** (interface)
```typescript
interface ThreadUpdateInput {
  body?: Record<string, unknown>
  tags?: string[]
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown>
  title?: string
  slug?: string
  status?: string
  visibility?: Visibility
  companyId?: string | null
}
```

**ReplyInput** (interface)
```typescript
interface ReplyInput {
  authorId?: string
  authorType?: string
  [key: string]: unknown // any extra fields stored on the reply object
}
```

**FacetRuleClause** (interface)
```typescript
interface FacetRuleClause {
  facetKey: string
  anyOf: string[]
}
```

**FacetRule** (interface)
```typescript
interface FacetRule {
  all: FacetRuleClause[]
}
```

**RecordTarget** (interface)
```typescript
interface RecordTarget {
  productId?: string
  variantId?: string
  proofId?: string
  batchId?: string
  facets?: Record<string, string[]>
}
```

**BulkUpsertItem** (interface)
```typescript
interface BulkUpsertItem {
  ref: string
  recordType?: string
  productId?: string | null
  variantId?: string | null
  batchId?: string | null
  proofId?: string | null
  customId?: string | null
  sourceSystem?: string | null
  startsAt?: string | null
  expiresAt?: string | null
  status?: string | null
  data?: Record<string, unknown> | null
  metadata?: Record<string, unknown> | null
  facetRule?: FacetRule | null
}
```

**BulkUpsertResult** (interface)
```typescript
interface BulkUpsertResult {
  saved: number
  failed: number
  results: Array<
  | { index: number; status: 'created'; id: string; ref: string; created: true }
  | { index: number; status: 'updated'; id: string; ref: string; created: false }
  | { index: number; status: 'error'; error: string }
  >
}
```

**BulkDeleteResult** (interface)
```typescript
interface BulkDeleteResult {
  deleted: number
}
```

**RecordUpsertInput** (interface)
```typescript
interface RecordUpsertInput {
  ref?: string
  recordType?: string
  productId?: string | null
  variantId?: string | null
  batchId?: string | null
  proofId?: string | null
  customId?: string | null
  sourceSystem?: string | null
  startsAt?: string | null
  expiresAt?: string | null
  status?: string | null
  data?: Record<string, unknown> | null
  metadata?: Record<string, unknown> | null
  facetRule?: FacetRule | null
  singletonPer?: 'collection' | 'product' | 'variant' | 'batch' | 'proof'
}
```

**MatchRecordsInput** (interface)
```typescript
interface MatchRecordsInput {
  target: RecordTarget
  strategy?: 'all' | 'best'
  recordType?: string
  limit?: number
  cursor?: string
  includeScheduled?: boolean
  includeExpired?: boolean
  at?: string
}
```

**RecordInput** (interface)
```typescript
interface RecordInput {
  recordType?: string
  visibility?: Visibility
  ref?: string
  status?: string
  productId?: string | null
  variantId?: string | null
  batchId?: string | null
  proofId?: string | null
  contactId?: string
  companyId?: string
  authorId?: string
  authorType?: string
  parentType?: string
  parentId?: string
  startsAt?: string | null
  expiresAt?: string | null
  scopeType?: string | null
  scopeId?: string | null
  customId?: string | null
  sourceSystem?: string | null
  singletonPer?: string
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown>
  metadata?: Record<string, unknown>
  facetRule?: FacetRule | null
}
```

**RecordUpdateInput** (interface)
```typescript
interface RecordUpdateInput {
  data?: Record<string, unknown>
  owner?: Record<string, unknown>
  admin?: Record<string, unknown>
  status?: string
  visibility?: Visibility
  ref?: string
  recordType?: string
  productId?: string | null
  variantId?: string | null
  batchId?: string | null
  proofId?: string | null
  startsAt?: string | null
  expiresAt?: string | null
  scopeType?: string | null
  scopeId?: string | null
  customId?: string | null
  sourceSystem?: string | null
  companyId?: string | null
  metadata?: Record<string, unknown>
  facetRule?: FacetRule | null
}
```

**ResolveAllOptions** (interface)
```typescript
interface ResolveAllOptions {
  context: {
  productId?: string
  variantId?: string
  batchId?: string
  proofId?: string
  facets?: Record<string, string | string[]>
  }
  recordType?: string
  tiers?: Array<MatchedAt>
  limit?: number
  cursor?: string
  at?: string
  includeScheduled?: boolean
  includeExpired?: boolean
}
```

**ResolveAllEntry** (interface)
```typescript
interface ResolveAllEntry {
  record: AppRecord
  matchedAt: MatchedAt
  specificity: number
  matchedRule?: FacetRule
  matchedClauseCount?: number
}
```

**PreviewRuleOptions** (interface)
```typescript
interface PreviewRuleOptions {
  facetRule: FacetRule
  recordType?: string
  limit?: number
}
```

**PreviewRuleResult** (interface)
```typescript
interface PreviewRuleResult {
  matchingProducts: Array<{ productId: string; name?: string; facets: Record<string, string[]> }>
  total: number
  rule: FacetRule
}
```

**RelatedResult** (interface)
```typescript
interface RelatedResult {
  threads: AppThread[]
  records: AppRecord[]
}
```

**RateLimitWindow** (interface)
```typescript
interface RateLimitWindow {
  max: number
  windowSeconds: number
}
```

**PublicCreateRateLimit** (interface)
```typescript
interface PublicCreateRateLimit {
  perAddress?: RateLimitWindow | false
  perEmail?: RateLimitWindow | false
  perApp?: RateLimitWindow
}
```

**BotCheckOptions** (interface)
```typescript
interface BotCheckOptions {
  botCheckToken?: string
}
```

**PublicCreatePolicy** (interface)
```typescript
interface PublicCreatePolicy {
  cases?:   PublicCreateObjectRule
  threads?: PublicCreateObjectRule
  records?: PublicCreateObjectRule
}
```

**PublicCreateObjectRule** (interface)
```typescript
interface PublicCreateObjectRule {
  anonymous?:     PublicCreateBranch
  authenticated?: PublicCreateBranch
}
```

**PublicCreateBranch** (interface)
```typescript
interface PublicCreateBranch {
  allow: boolean
  rateLimit?: PublicCreateRateLimit
  botCheck?: boolean
  enforce?: {
  visibility?: 'public' | 'owner' | 'admin'
  status?:     string
  }
  edit?: {
  editToken: boolean
  windowMinutes?: number
  }
}
```

**Visibility** = `'public' | 'owner' | 'admin'`

**BulkDeleteInput** = ``

**MatchedAt** = ``

**PublicRecordListOptions** = `Omit<`

### appOptions

**AppOption** (interface)
```typescript
interface AppOption {
  id: string;
  label: string;
  sublabel?: string;
  active: boolean;
  order: number | null;
}
```

**AppOptionValueInput** (interface)
```typescript
interface AppOptionValueInput {
  code: string;
  label?: string;
  active?: boolean;
}
```

**AppOptionsResult** = ``

**AppOptionsList** = ``

### asset

**AssetRef** (interface)
```typescript
interface AssetRef {
  id: string
  url: string
  thumbnail: string | null
}
```

**AssetVersion** (interface)
```typescript
interface AssetVersion {
  url: string
  mimeType: string | null
  fileType: string | null
  size: number | null
  hash: string | null
  thumbnail: string | null
  replacedAt: string
  replacedBy: string | null
}
```

**Asset** (interface)
```typescript
interface Asset {
  id: string
  collectionId: string
  productId: string | null
  proofId: string | null
  appId: string | null
  url: string | null
  access: AssetAccess
  link?: AssetLink
  assetUrl: string | null
  thumbnail: string | null
  name: string
  cleanName: string | null
  assetType: 'Image' | 'Video' | 'Audio' | 'Document'
  fileType: string | null
  type: string | null
  mimeType: string | null
  contentType: string | null
  size: number | null
  width: number | null
  height: number | null
  hash: string | null
  labels: string[]
  description: string | null
  metadata: Record<string, any>
  versions: AssetVersion[]
  retention?: 'permanent' | 'temporary'
  expiresAt?: string | null
  origin?: 'upload' | 'fetched' | 'derived' | 'generated'
  sourceKey?: string | null
  derivedFromId?: string | null
  variant?: string | null
  status: AssetStatus
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}
```

**AssetPlace** (interface)
```typescript
interface AssetPlace {
  collectionId: string
  productId?: string
  proofId?: string
}
```

**AssetUpdateOptions** (interface)
```typescript
interface AssetUpdateOptions {
  collectionId: string
  name?: string
  appId?: string
  labels?: string[]
  description?: string
  metadata?: Record<string, any>
  thumbnail?: string
}
```

**ReplaceAssetFileOptions** (interface)
```typescript
interface ReplaceAssetFileOptions {
  collectionId: string
  file: File
  onProgress?: (percent: number) => void
}
```

**AssetDeleteOptions** (interface)
```typescript
interface AssetDeleteOptions {
  collectionId: string
  graceDays?: number
}
```

**BulkDeleteAssetsOptions** (interface)
```typescript
interface BulkDeleteAssetsOptions {
  collectionId: string
  assetIds: string[]
  graceDays?: number
}
```

**UploadPolicyConfig** (interface)
```typescript
interface UploadPolicyConfig {
  enabled: boolean
  requireLevel?: 'anonymous' | 'contact' | 'owner'
  allowedMimeTypes?: string[]
  maxFileSizeBytes?: number
  reviewRequired?: boolean
  tokenTtlSeconds?: number
  maxUsesPerToken?: number
  private?: boolean
}
```

**RequestUploadTokenOptions** (interface)
```typescript
interface RequestUploadTokenOptions {
  collectionId: string
  appId: string
  productId?: string
  proofId?: string
}
```

**UploadTokenPolicy** (interface)
```typescript
interface UploadTokenPolicy {
  requireLevel: 'anonymous' | 'contact' | 'owner'
  allowedMimeTypes: string[]
  maxFileSizeBytes: number
  reviewRequired: boolean
  productId: string | null
  proofId: string | null
  private?: true
}
```

**UploadTokenResult** (interface)
```typescript
interface UploadTokenResult {
  tokenId: string
  expiresAt: string
  policy: UploadTokenPolicy
}
```

**PublicTokenUploadOptions** (interface)
```typescript
interface PublicTokenUploadOptions {
  collectionId: string
  tokenId: string
  file: File
  name?: string
  metadata?: Record<string, any>
  onProgress?: (percent: number) => void
}
```

**ResumableStartOptions** (interface)
```typescript
interface ResumableStartOptions {
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}
```

**ResumableUploadHandle** (interface)
```typescript
interface ResumableUploadHandle {
  readonly id: string
  readonly size: number
  start(options?: ResumableStartOptions): Promise<Asset>
  pause(): void
  resume(options?: ResumableStartOptions): Promise<Asset>
}
```

**AssetLink** (interface)
```typescript
interface AssetLink {
  url: string
  thumbnail?: string
  poster?: string
  expiresAt: string
}
```

**RecordAssetRef** (interface)
```typescript
interface RecordAssetRef {
  $asset: string
  access?: AssetAccess
  url?: string
  thumbnail?: string
  poster?: string
  expiresAt?: string
  mimeType?: string
  assetType?: 'Image' | 'Video' | 'Audio' | 'Document'
  width?: number
  height?: number
  name?: string
}
```

**AssetLinkOptions** (interface)
```typescript
interface AssetLinkOptions {
  collectionId: string
  purpose?: 'view' | 'once'
}
```

**AssetReview** (interface)
```typescript
interface AssetReview {
  step?: number
  stepKey?: string
  stepName?: string
  group?: string | null
  dueAt?: string | null
  note?: string | null
  comment?: string | null
  submittedAt?: string
  submittedBy?: string | null
  approvedAt?: string
  version?: string
  liveUrl?: string
}
```

**AssetRights** (interface)
```typescript
interface AssetRights {
  licence?: string | null
  credit?: string | null
  holder?: string | null
  territory?: string | null
  notes?: string | null
}
```

**AssetApprovalStep** (interface)
```typescript
interface AssetApprovalStep {
  key?: string
  name: string
  group?: string | null
  dueDays?: number | null
}
```

**AssetField** (interface)
```typescript
interface AssetField {
  key?: string
  label: string
  type?: 'text' | 'textarea' | 'select' | 'date' | 'number'
  required?: boolean
  options?: string[]
}
```

**AssetManagementSettings** (interface)
```typescript
interface AssetManagementSettings {
  approvalRequired: boolean
  shareInteraction?: { appId: string; interactionId: string } | null
  steps: Array<Required<Pick<AssetApprovalStep, 'key' | 'name'>> & { group: string | null; dueDays: number | null }>
  fields: Array<Required<Pick<AssetField, 'key' | 'label' | 'type' | 'required'>> & { options?: string[] }>
}
```

**AssetManagementState** (interface)
```typescript
interface AssetManagementState {
  on: boolean
  inPlan: boolean
}
```

**AssetRightsInput** (interface)
```typescript
interface AssetRightsInput {
  until?: string | null
  licence?: string | null
  credit?: string | null
  holder?: string | null
  territory?: string | null
  notes?: string | null
}
```

**AssetHistoryEntry** (interface)
```typescript
interface AssetHistoryEntry {
  id: string
  attestationType: string
  value: Record<string, any> | null
  authorId?: string | null
  createdAt: string
  [key: string]: any
}
```

**AssetSuggestions** (interface)
```typescript
interface AssetSuggestions {
  tags: string[]
  description?: string
  at: string | null
}
```

**AssetSuggestionChoice** (interface)
```typescript
interface AssetSuggestionChoice {
  tags?: string[] | 'all'
  description?: true
}
```

**DecideSuggestionsInput** (interface)
```typescript
interface DecideSuggestionsInput {
  accept?: AssetSuggestionChoice
  dismiss?: AssetSuggestionChoice
}
```

**MediaLibrarySettings** (interface)
```typescript
interface MediaLibrarySettings {
  suggestions: boolean
  language: string | null
}
```

**MediaLibraryRun** (interface)
```typescript
interface MediaLibraryRun {
  state: 'running' | 'done' | 'stopped'
  asked: number
  done: number
  failed: number
  startedAt: string
  endedAt?: string
  reason?: 'finished' | 'nothing_left' | 'stopped' | 'switched_off' | 'allowance'
  maxUsd: number
}
```

**MediaLibraryStatus** (interface)
```typescript
interface MediaLibraryStatus {
  settings: MediaLibrarySettings
  counts: {
  pictures: number
  waiting: number
  toReview: number
  }
  run: MediaLibraryRun | null
  estimate: {
  usdPerPicture: number
  maxPerRun: number
  }
}
```

**SizedUrlOptions** (interface)
```typescript
interface SizedUrlOptions {
  apiBase?: string | null
}
```

**AssetShareRule** (interface)
```typescript
interface AssetShareRule {
  labels?: string[]
}
```

**AssetShare** (interface)
```typescript
interface AssetShare {
  id: string
  name: string
  note: string | null
  assetIds: string[]
  rule: AssetShareRule
  access: AssetShareAccess
  userGroups: string[]
  allowDownload: boolean
  expiresAt: string | null
  state: 'active' | 'ended' | 'revoked'
  revokedAt: string | null
  revokedBy?: string | null
  createdBy?: string | null
  viewCount: number
  downloadCount: number
  lastViewedAt: string | null
  createdAt: string
  url: string
}
```

**AssetShareInput** (interface)
```typescript
interface AssetShareInput {
  name: string
  note?: string | null
  assetIds?: string[]
  rule?: AssetShareRule
  access?: AssetShareAccess
  userGroups?: string[]
  expiresAt?: string | null
  allowDownload?: boolean
}
```

**AssetShareSummary** (interface)
```typescript
interface AssetShareSummary {
  token: string
  name: string
  note: string | null
  expiresAt: string | null
  allowDownload: boolean
  createdAt: string
}
```

**AssetShareFile** (interface)
```typescript
interface AssetShareFile {
  id: string
  name: string
  mimeType: string | null
  size: number | null
  width: number | null
  height: number | null
  labels: string[]
  credit: string | null
  licence: string | null
  usableUntil: string | null
  url: string
  thumbnail: string | null
  linkExpiresAt: string | null
  download?: string
}
```

**AssetShareView** (interface)
```typescript
interface AssetShareView {
  share: { name: string; note: string | null; access: AssetShareAccess; expiresAt: string | null; allowDownload: boolean }
  files: AssetShareFile[]
  unavailable: number
}
```

**AssetStatus** = `'active' | 'pending_review' | 'approved' | 'rejected' | 'deleted'`

**AssetAccess** = `'public' | 'private'`

**AssetReviewState** = `'none' | 'draft' | 'in_review' | 'changes_requested' | 'approved' | 'withdrawn'`

**AssetShareAccess** = `'link' | 'signed_in'`

### attestation

**AttestationResponse** (interface)
```typescript
interface AttestationResponse {
  id: string
  createdAt: string
  updatedAt: string
  public: Record<string, any>
  private: Record<string, any>
  proof: Record<string, any>
}
```

**AttestationCreateRequest** (interface)
```typescript
interface AttestationCreateRequest {
  public: Record<string, any>
  private: Record<string, any>
  proof: Record<string, any>
}
```

**AttestationUpdateRequest** (interface)
```typescript
interface AttestationUpdateRequest {
  type?: string
  data?: Record<string, any>
}
```

### attestations

**Attestation** (interface)
```typescript
interface Attestation {
  id: string
  collectionId: string
  subjectType: AttestationSubjectType
  subjectId: string
  attestationType: string
  recordedAt: string
  visibility: AttestationVisibility
  value?: Record<string, any>
  ownerData?: Record<string, any>
  adminData?: Record<string, any>
  unit?: string
  source?: string
  authorId?: string
  grantId?: string | null
  moderationStatus?: AttestationModerationStatus
  metadata?: Record<string, any>
  contentHash: string
  prevHash?: string
  createdAt: string
}
```

**LatestAttestation** (interface)
```typescript
interface LatestAttestation {
  attestationType: string
  latest: Attestation
}
```

**AttestationSummaryBucket** (interface)
```typescript
interface AttestationSummaryBucket {
  period: string
  count: number
  values?: Record<string, any>
}
```

**ChainVerifyResult** (interface)
```typescript
interface ChainVerifyResult {
  valid: boolean
  checkedCount: number
  failedAt?: string
  message: string
}
```

**AttestationInput** (interface)
```typescript
interface AttestationInput {
  subjectType: AttestationSubjectType
  subjectId: string
  productId?: string
  attestationType: string
  recordedAt?: string
  visibility?: AttestationVisibility
  value?: Record<string, any>
  ownerData?: Record<string, any>
  adminData?: Record<string, any>
  unit?: string
  source?: string
  authorId?: string
  metadata?: Record<string, any>
}
```

**OwnerAttestationInput** (interface)
```typescript
interface OwnerAttestationInput {
  subjectType: AttestationSubjectType
  subjectId: string
  productId?: string
  attestationType: string
  recordedAt?: string
  visibility?: 'public' | 'owner'
  value?: Record<string, any>
  ownerData?: Record<string, any>
  unit?: string
  source?: string
  metadata?: Record<string, any>
  guestName?: string
}
```

**ModerateAttestationInput** (interface)
```typescript
interface ModerateAttestationInput {
  decision: 'approve' | 'reject'
}
```

**ModerateAttestationResult** (interface)
```typescript
interface ModerateAttestationResult {
  attestation: Attestation
}
```

**OwnerAttestationCreateResult** (interface)
```typescript
interface OwnerAttestationCreateResult {
  attestation: Attestation
}
```

**AttestationSummaryResult** (interface)
```typescript
interface AttestationSummaryResult {
  summary: AttestationSummaryBucket[]
}
```

**PublicAttestationSummaryResult** (interface)
```typescript
interface PublicAttestationSummaryResult {
  summary: AttestationSummaryBucket[]
  audience: 'public'
}
```

**AttestationLatestResult** (interface)
```typescript
interface AttestationLatestResult {
  latest: LatestAttestation[]
}
```

**PublicAttestationLatestResult** (interface)
```typescript
interface PublicAttestationLatestResult {
  latest: LatestAttestation[]
  audience: AttestationAudience
}
```

**AttestationTreeSummaryResult** (interface)
```typescript
interface AttestationTreeSummaryResult {
  summary: AttestationSummaryBucket[]
  subjectCount: number
}
```

**PublicAttestationTreeSummaryResult** (interface)
```typescript
interface PublicAttestationTreeSummaryResult {
  summary: AttestationSummaryBucket[]
  audience: 'public'
  subjectCount: number
}
```

**AttestationTreeLatestResult** (interface)
```typescript
interface AttestationTreeLatestResult {
  latest: LatestAttestation[]
  subjectCount: number
}
```

**PublicAttestationTreeLatestResult** (interface)
```typescript
interface PublicAttestationTreeLatestResult {
  latest: LatestAttestation[]
  audience: 'public'
  subjectCount: number
}
```

**AttestationItemOptions** (interface)
```typescript
interface AttestationItemOptions {
  productId?: string
}
```

**AttestationSummaryOptions** (interface)
```typescript
interface AttestationSummaryOptions {
  subjectType: AttestationSubjectType
  subjectId: string
  attestationType: string
  valueField?: string
  groupBy?: AttestationGroupBy
  recordedAt?: DateRange
  limit?: number
}
```

**AttestationLatestOptions** (interface)
```typescript
interface AttestationLatestOptions {
  subjectType: AttestationSubjectType
  subjectId: string
}
```

**AttestationVerifyOptions** (interface)
```typescript
interface AttestationVerifyOptions {
  subjectType: AttestationSubjectType
  subjectId: string
  attestationType: string
}
```

**AttestationTreeSummaryOptions** (interface)
```typescript
interface AttestationTreeSummaryOptions {
  subjectId: string
  attestationType: string
  valueField?: string
  groupBy?: AttestationGroupBy
  recordedAt?: DateRange
  limit?: number
  includeItems?: boolean
}
```

**AttestationTreeLatestOptions** (interface)
```typescript
interface AttestationTreeLatestOptions {
  subjectId: string
  includeItems?: boolean
}
```

**AttestationSubjectType** = ``

**AttestationVisibility** = `'public' | 'owner' | 'admin'`

**AttestationModerationStatus** = `'approved' | 'pending' | 'rejected'`

**AttestationAudience** = `'public' | 'owner' | 'admin'`

**AttestationGroupBy** = `'hour' | 'day' | 'week' | 'month'`

**AttestationListResult** = `ListResult<Attestation>`

**AdminAttestationListOptions** = `Omit<AttestationListOptions, 'subjectType' | 'subjectId'>`

### auth

**UserAccountRegistrationInput** (interface)
```typescript
interface UserAccountRegistrationInput {
  name: string
  email?: string
  phone?: string
  password?: string
  sendAccountConfirmation?: boolean
  collectionId?: string,
  tokenType?: 'bearer' | 'firebase'
}
```

**GeoLocation** (interface)
```typescript
interface GeoLocation {
  latitude?: number
  longitude?: number
  area?: number
  country?: string
  [key: string]: any
}
```

**AuthLocationCacheOptions** (interface)
```typescript
interface AuthLocationCacheOptions {
  cache?: 'session' | false
  ttlMs?: number
  storageKey?: string
  forceRefresh?: boolean
}
```

**AccountFirebaseInfo** (interface)
```typescript
interface AccountFirebaseInfo {
  identities?: Record<string, string[]>
  sign_in_provider?: string
  [key: string]: any
}
```

**AccountClientInfo** (interface)
```typescript
interface AccountClientInfo {
  createdAt?: string
  createdVia?: string
  [key: string]: any
}
```

**AccountFeatureFlags** (interface)
```typescript
interface AccountFeatureFlags {
  actionLogger?: boolean
  apiKeys?: boolean
  analytics?: boolean
  webhooks?: boolean
  creating?: boolean
  helpDocs?: boolean
  certificateTemplates?: boolean
  contentLibrary?: boolean
  devScanner?: boolean
  appScanner?: boolean
  [key: string]: boolean | undefined
}
```

**AccountInfoResult** (interface)
```typescript
interface AccountInfoResult {
  id: string
  uid: string
  userId: string
  user_id?: string
  sub: string
  name: string
  email: string
  email_verified: boolean
  picture?: string | null
  iss: string
  aud?: string
  auth_time: number
  iat: number
  exp?: number
  firebase?: AccountFirebaseInfo
  accessType?: string
  clientType?: string
  analyticsCode?: string
  analyticsId?: string
  baseCollectionId?: string
  collectionGroup?: string
  contactId?: string
  features: AccountFeatureFlags
  adminCollections?: string[]
  clients?: Record<string, AccountClientInfo>
  sites?: Record<string, boolean>
  whitelabel?: Record<string, any>
  location?: GeoLocation | null
  prefs?: Record<string, any>
  [key: string]: any
}
```

### authKit

**AuthKitUser** (interface)
```typescript
interface AuthKitUser {
  uid: string
  email?: string
  displayName?: string | null
  photoURL?: string | null
  phoneNumber?: string | null
  emailVerified?: boolean
  accountData?: Record<string, any>
}
```

**ProfileUpdateData** (interface)
```typescript
interface ProfileUpdateData {
  displayName?: string
  photoURL?: string | null
  accountData?: Record<string, any>
}
```

**SuccessResult** (interface)
```typescript
interface SuccessResult {
  success: boolean
  message?: string
  token?: string // some flows may return a refreshed token
}
```

**AuthLoginResult** (interface)
```typescript
interface AuthLoginResult {
  token?: string
  user: AuthKitUser
  accountData?: Record<string, any>
  emailVerificationMode?: 'immediate' | 'verify-auto-login' | 'verify-manual-login'
  requiresEmailVerification?: boolean  // True if email verification is required but not yet completed
  emailVerificationDeadline?: number   // Unix timestamp - for 'immediate' mode grace period deadline
  accountLocked?: boolean              // True if account is locked due to expired verification deadline
  isNewUser?: boolean
  expiresAt?: number | null
  refreshToken?: string
  refreshTokenExpiresAt?: number
}
```

**RefreshResult** (interface)
```typescript
interface RefreshResult {
  token: string
  refreshToken: string
  refreshTokenExpiresAt: number
  expiresAt: number
  user: AuthKitUser
  accountData?: Record<string, any>
}
```

**LogoutResult** (interface)
```typescript
interface LogoutResult {
  success: true
}
```

**MicrosoftLoginOptions** (interface)
```typescript
interface MicrosoftLoginOptions {
  returnOrigin?: string
  trustedDeviceToken?: string
}
```

**AuthKitAccess** (interface)
```typescript
interface AuthKitAccess {
  mode: 'anyone' | 'organisation'
  domains?: string[]
  emails?: string[]
  microsoftTenants?: Record<string, string>
}
```

**AppleLoginOptions** (interface)
```typescript
interface AppleLoginOptions {
  authorizationCode?: string
  nonce?: string
  userInfo?: { email?: string; name?: string }
  trustedDeviceToken?: string
}
```

**MfaRequiredDetails** (interface)
```typescript
interface MfaRequiredDetails {
  mfaSessionToken: string
  availableFactors: MfaFactor[]
  preferredFactor: MfaFactor
  maskedDestinations: { email?: string; sms?: string; totp?: string }
}
```

**MfaChallengeSendResult** (interface)
```typescript
interface MfaChallengeSendResult {
  success: true
  factor: MfaFactor
  destination: string
  expiresAt: string
}
```

**MfaEnrollSendResult** (interface)
```typescript
interface MfaEnrollSendResult {
  mfaSessionToken: string
  destination: string
  expiresAt: string
}
```

**MfaTotpEnrollResult** (interface)
```typescript
interface MfaTotpEnrollResult {
  mfaSessionToken: string
  secret: string
  otpauthUri: string
  issuer: string
  account: string
  expiresAt: string
}
```

**MfaEnrolledResult** (interface)
```typescript
interface MfaEnrolledResult {
  enrolled: true
  factor: MfaFactor
}
```

**MfaFactorsResult** (interface)
```typescript
interface MfaFactorsResult {
  enrolledFactors: {
  email?: { enrolledAt: string; destination: string }
  sms?: { enrolledAt: string; destination: string }
  totp?: { enrolledAt: string; destination: string }
  }
  recoveryCodesRemaining: number
  mfaEnabledForClient: boolean
}
```

**TrustedDevice** (interface)
```typescript
interface TrustedDevice {
  id: string
  label: string | null
  createdAtMs: number
  lastUsedAtMs: number
  expiresAtMs: number
}
```

**AuthKitActionResult** (interface)
```typescript
interface AuthKitActionResult {
  success: boolean
  message: string
}
```

**PhoneSendCodeResult** (interface)
```typescript
interface PhoneSendCodeResult {
  verificationId: string
  message: string
}
```

**PhoneVerifyResult** (interface)
```typescript
interface PhoneVerifyResult {
  token: string
  user: AuthKitUser
}
```

**VerifyResetTokenResult** (interface)
```typescript
interface VerifyResetTokenResult {
  valid: boolean
  email?: string
  expiresAt?: number
  message?: string
}
```

**PasswordResetCompleteResult** (interface)
```typescript
interface PasswordResetCompleteResult {
  success: boolean
  message: string
  token?: string
  user?: AuthKitUser
  accountData?: Record<string, any> | null
  emailVerificationMode?: 'immediate' | 'verify-auto-login' | 'verify-manual-login'
  refreshToken?: string
  refreshTokenExpiresAt?: number
  expiresAt?: number
}
```

**EmailVerifyTokenResult** (interface)
```typescript
interface EmailVerifyTokenResult {
  success: boolean
  message: string
  token?: string
  user?: AuthKitUser
  accountData?: Record<string, any>
  emailVerificationMode?: 'immediate' | 'verify-auto-login' | 'verify-manual-login'
}
```

**WhatsAppReplyCta** (interface)
```typescript
interface WhatsAppReplyCta {
  body: string
  buttonLabel: string
  buttonUrl: string
  mediaUrl?: string  // optional image (JPEG/PNG, public https) — selects image card template
}
```

**WhatsAppReplyOptions** (interface)
```typescript
interface WhatsAppReplyOptions {
  contentSid?: string
  contentVariables?: Record<string, unknown>
  cta?: WhatsAppReplyCta
  text?: string
}
```

**WhatsAppContactData** (interface)
```typescript
interface WhatsAppContactData {
  name?: string
  firstName?: string
  lastName?: string
  displayName?: string
  email?: string
  source?: string
  customFields?: Record<string, unknown>
  externalIds?: Record<string, unknown>
}
```

**SendWhatsAppInput** (interface)
```typescript
interface SendWhatsAppInput {
  redirectUrl?: string
  prefillMessage?: string
  reply?: WhatsAppReplyOptions
  contactData?: WhatsAppContactData
}
```

**SendWhatsAppResult** (interface)
```typescript
interface SendWhatsAppResult {
  waLink: string
  code: string
  token: string
  sessionKey?: string
  expiresAt: string
}
```

**ExchangeWhatsAppSessionResult** (interface)
```typescript
interface ExchangeWhatsAppSessionResult {
  success: boolean
  token: string
  user: AuthKitUser
  accountData?: Record<string, any>
}
```

**VerifyWhatsAppResult** (interface)
```typescript
interface VerifyWhatsAppResult {
  success: boolean
  verified: boolean
  redirectUrl?: string | null
}
```

**WhatsAppStatusResult** (interface)
```typescript
interface WhatsAppStatusResult {
  ok: boolean
  status: VerifyStatus
  verified: boolean
  redirectUrl?: string | null
  phoneNumber?: string | null
  updatedAt?: unknown
}
```

**SendSmsVerifyInput** (interface)
```typescript
interface SendSmsVerifyInput {
  phoneNumber: string
  redirectUrl: string
  ctaText?: string
}
```

**SendSmsVerifyResult** (interface)
```typescript
interface SendSmsVerifyResult {
  success: boolean
  expiresAt: string
}
```

**VerifySmsResult** (interface)
```typescript
interface VerifySmsResult {
  verified: boolean
  redirectUrl?: string | null
  phoneNumber?: string | null
}
```

**ContactUpsertInput** (interface)
```typescript
interface ContactUpsertInput {
  collectionId?: string
  phone?: string
  email?: string
  name?: string
  firstName?: string
  lastName?: string
  displayName?: string
  source?: string
  customFields?: Record<string, unknown>
  externalIds?: Record<string, unknown>
}
```

**ContactUpsertResult** (interface)
```typescript
interface ContactUpsertResult {
  ok: boolean
  collectionId: string
  contactId: string
  userId: string | null
  created: boolean
}
```

**AuthKitBrandingConfig** (interface)
```typescript
interface AuthKitBrandingConfig {
  logoUrl?: string | null
  title?: string
  subtitle?: string
  registerTitle?: string
  registerSubtitle?: string
  primaryColor?: string
  secondaryColor?: string
  backgroundColor?: string
  buttonStyle?: 'rounded' | 'square' | 'pill' | string
  fontFamily?: string
  theme?: 'light' | 'dark' | 'auto'
  inheritHostStyles?: boolean
  minimal?: boolean
  customCss?: string
  termsUrl?: string
  privacyUrl?: string
  [key: string]: unknown
}
```

**AuthKitEmailTemplate** (interface)
```typescript
interface AuthKitEmailTemplate {
  subject?: string
  header?: string
  introText?: string
  buttonText?: string
  footerText?: string
}
```

**AuthKitMfaConfig** (interface)
```typescript
interface AuthKitMfaConfig {
  mode?: 'off' | 'optional' | 'risk-based' | 'always'
  factorsEnabled?: { email?: boolean; sms?: boolean; totp?: boolean; recoveryCodes?: boolean }
  minimumFactors?: number
  trustedDeviceDurationDays?: number
  enforceForAdmins?: boolean
}
```

**AuthKitConfig** (interface)
```typescript
interface AuthKitConfig {
  id: string
  name?: string
  branding?: AuthKitBrandingConfig
  enabledProviders?: AuthKitProvider[]
  providerOrder?: AuthKitProvider[]
  emailDisplayMode?: 'form' | 'button'
  signupProminence?: 'none' | 'minimal' | 'balanced' | 'emphasized'
  signupRedirectUrl?: string
  googleClientId?: string
  googleOAuthFlow?: 'oneTap' | 'popup' | 'redirect'
  whitelistedGoogleDomains?: string[]
  appleClientIds?: string[]
  linkedInClientId?: string
  whatsappPrefillMessage?: string
  whatsappReply?: { enabled?: boolean; text?: string; cta?: { body?: string; buttonLabel?: string; buttonUrl?: string; mediaUrl?: string } }
  registrationFields?: Array<{ key: string; showDuringRegistration?: boolean; placement?: 'inline' | 'after'; required?: boolean }>
  collectNameOnPasswordlessSignup?: boolean
  emailVerificationMode?: 'immediate' | 'verify-auto-login' | 'verify-manual-login'
  emailVerificationGracePeriod?: number
  lockUnverifiedAfterGrace?: boolean
  allowPasswordReset?: boolean
  mfa?: AuthKitMfaConfig
  afterSignInUrl?: string
  allowedRedirectDomains?: string[]
  texts?: Partial<Record<AuthKitTextKey, string>>
  textsLanguage?: string
  textsByLanguage?: Record<string, Partial<Record<AuthKitTextKey, string>>>
  emailTemplates?: Partial<Record<AuthKitEmailKind, AuthKitEmailTemplate>>
  emailBranding?: { logoUrl?: string; buttonColor?: string; footerHtml?: string }
  secrets?: Record<string, { ref: string; hint?: string | null; collectionId?: string; setAt?: string }>
  customCss?: string
  termsUrl?: string
  privacyUrl?: string
  supportEmail?: string
  redirectUrl?: string
  updatedAt?: string
  security?: AuthKitSecurityConfig
  collectionIds?: string[]
  identity?: AuthKitIdentity
  signUp?: 'open' | 'invite'
  access?: AuthKitAccess
  microsoftClientId?: string
}
```

**AuthKitInviteInput** (interface)
```typescript
interface AuthKitInviteInput {
  email: string
  firstName?: string
  lastName?: string
  displayName?: string
  customFields?: Record<string, unknown>
  redirectUrl?: string
}
```

**AuthKitInviteResult** (interface)
```typescript
interface AuthKitInviteResult {
  ok: true
  userId: string
  contactId: string
  created: boolean
  expiresAt: string
}
```

**AuthKitIdentity** (interface)
```typescript
interface AuthKitIdentity {
  mode: 'shared' | 'own'
  tenantId?: string
  createdAt?: string
}
```

**AuthKitSetIdentityResult** (interface)
```typescript
interface AuthKitSetIdentityResult {
  identity: AuthKitIdentity
  message: string
}
```

**AuthKitSchema** (interface)
```typescript
interface AuthKitSchema {
  providers: AuthKitProvider[]
  emailKinds: AuthKitEmailKind[]
  emailFields: Array<keyof AuthKitEmailTemplate>
  textKeys: AuthKitTextKey[]
  secrets: string[]
  serverOwned: string[]
  fields: Array<{ path: string; group: string; where: 'screens' | 'server' | 'both' | 'host'; default: unknown; description: string }>
}
```

**AuthKitCheck** (interface)
```typescript
interface AuthKitCheck {
  level: 'problem' | 'warning' | 'info'
  code: string
  message: string
  setting?: string
}
```

**AuthKitSettingsResult** (interface)
```typescript
interface AuthKitSettingsResult {
  authKitId: string
  ownLogins: 'own' | 'shared'
  config: AuthKitConfig
  effective: Required<Pick<AuthKitConfig, 'enabledProviders' | 'providerOrder' | 'signUp' | 'allowPasswordReset' | 'emailVerificationMode'>> & AuthKitConfig
  secrets: Record<string, { set: boolean; hint?: string | null; setAt?: string | null; legacy?: boolean }>
  checks: AuthKitCheck[]
}
```

**AuthKitRedirectDomain** (interface)
```typescript
interface AuthKitRedirectDomain {
  domain: string
  collectionId: string
  title: string
}
```

**AuthKitRedirectDomainsResult** (interface)
```typescript
interface AuthKitRedirectDomainsResult {
  automatic: AuthKitRedirectDomain[]
  allowed: string[]
  suggested: AuthKitRedirectDomain[]
  canSuggest: boolean
}
```

**AuthKitSetupInput** (interface)
```typescript
interface AuthKitSetupInput {
  name?: string
  ownLogins?: boolean
  settings?: AuthKitConfigInput
}
```

**AuthKitSetupResult** (interface)
```typescript
interface AuthKitSetupResult {
  authKit: AuthKitConfig
  created: boolean
  ownLogins: 'own' | 'shared'
  changed: string[]
}
```

**AuthKitEmailPreview** (interface)
```typescript
interface AuthKitEmailPreview {
  kind: AuthKitEmailKind
  subject: string
  html: string
}
```

**AuthKitSecretLink** (interface)
```typescript
interface AuthKitSecretLink {
  url: string
  expiresAt: string
}
```

**AuthKitSecurityConfig** (interface)
```typescript
interface AuthKitSecurityConfig {
  passwordPolicy?: AuthKitPasswordPolicy
  session?: AuthKitSessionPolicy
  lockout?: AuthKitLockoutPolicy
}
```

**AuthKitPasswordPolicy** (interface)
```typescript
interface AuthKitPasswordPolicy {
  minLength?: number
  requireUppercase?: boolean
  requireLowercase?: boolean
  requireNumber?: boolean
  requireSymbol?: boolean
  blockCommonPasswords?: boolean
  expiryDays?: number
  historyCount?: number
}
```

**AuthKitSessionPolicy** (interface)
```typescript
interface AuthKitSessionPolicy {
  inactivityTimeoutMinutes?: number
  inactivityWarningSeconds?: number
  absoluteTimeoutHours?: number
  rememberMe?: boolean
}
```

**AuthKitLockoutPolicy** (interface)
```typescript
interface AuthKitLockoutPolicy {
  enabled?: boolean
  maxFailedAttempts?: number
  attemptWindowMinutes?: number
  lockoutMinutes?: number
  notifyUserOnLockout?: boolean
}
```

**RefreshErrorCode** = ``

**AuthKitErrorCode** = ``

**MfaFactor** = `'email' | 'sms' | 'totp'`

**MfaErrorCode** = ``

**VerifyStatus** = `'pending' | 'verified' | 'failed' | 'expired' | 'unknown'`

**AuthKitProvider** = `'email' | 'magic-link' | 'phone' | 'whatsapp' | 'google' | 'apple' | 'microsoft' | 'linkedin'`

**AuthKitEmailKind** = `'passwordReset' | 'emailVerification' | 'magicLink' | 'memberInvite' | 'invite' | 'addedToCollection' | 'mfaCode' | 'providerLinked'`

**AuthKitTextKey** = ``

**AuthKitConfigInput** = ``

**PasswordPolicyErrorCode** = ``

**LoginSecurityErrorCode** = ``

### badges

**Badge** (interface)
```typescript
interface Badge {
  id: string
  userId: string
  kind: BadgeKind
  chipUid: string | null
  label: string | null
  status: BadgeStatus
  proves: SignInLevel[]
  issuedAt: string
  issuedBy: string | null
  revokedAt: string | null
  reason: string | null
  lastUsedAt: string | null
}
```

**BadgeIssued** (interface)
```typescript
interface BadgeIssued {
  badge: Badge
  code?: string
}
```

**BadgeListOptions** (interface)
```typescript
interface BadgeListOptions {
  userId?: string
  includeEnded?: boolean
  limit?: number
  cursor?: string
}
```

**OperativeInput** (interface)
```typescript
interface OperativeInput {
  displayName?: string
  firstName?: string
  lastName?: string
  userGroups?: string[]
}
```

**Operative** (interface)
```typescript
interface Operative {
  userId: string
  contactId: string | null
  displayName: string
  userGroupsNotFound: string[]
}
```

**StepIn** (interface)
```typescript
interface StepIn {
  token: string
  expiresAt: string
  proved: 'named' | 'tap' | 'present'
  length: 'one-action' | 'until-changed' | number
  person: { userId: string; displayName: string | null }
}
```

**StepInChallenge** (interface)
```typescript
interface StepInChallenge {
  challengeId: string
  apdu: string
  expiresIn: number
}
```

**Device** (interface)
```typescript
interface Device {
  id: string
  name: string
  placeId: string | null
  userId: string
  status: DeviceStatus
  pairingExpiresAt: string | null
  pairedAt: string | null
  unpairedAt: string | null
  lastSeenAt: string | null
  createdAt: string
}
```

**DeviceInput** (interface)
```typescript
interface DeviceInput {
  name: string
  placeId?: string
  userGroups?: string[]
}
```

**DevicePairingCode** (interface)
```typescript
interface DevicePairingCode {
  device: Device
  code: string
  expiresAt: string
}
```

**DevicePaired** (interface)
```typescript
interface DevicePaired {
  token: string
  device: Device
  clientId: string
}
```

**DeviceListOptions** (interface)
```typescript
interface DeviceListOptions {
  includeUnpaired?: boolean
  limit?: number
  cursor?: string
}
```

**SignInLevel** = `'named' | 'tap' | 'present' | 'signed-in' | 'second-step'`

**BadgeKind** = `'nfc' | 'card' | 'qr' | 'number'`

**BadgeStatus** = `'active' | 'lost' | 'returned' | 'revoked'`

**BadgeIssueInput** = ``

**StepInInput** = ``

**DeviceStatus** = `'pairing' | 'paired' | 'unpaired'`

### batch

**Batch** (interface)
```typescript
interface Batch {
  id: string                      // Batch ID
  name?: string | null            // Batch name
  expiryDate?: string | null
  productId?: string              // Product ID
  collectionId?: string           // Collection ID
  createdAt?: string              // ISO 8601
  updatedAt?: string              // ISO 8601
  deleted?: boolean
  deletedAt?: string              // ISO 8601
  [key: string]: any              // Additional (schemaless) batch fields
}
```

**BatchInput** (interface)
```typescript
interface BatchInput {
  name?: string
  expiryDate?: string | Date
  [key: string]: any              // Additional batch fields
}
```

**BatchTag** (interface)
```typescript
interface BatchTag {
  code: string                    // Code/tag ID
  claimSetId: string              // Claim set ID
  collectionId?: string           // Collection ID
  productId?: string              // Associated product ID
  batchId?: string                // Batch ID
  tagId?: string                  // Tag identifier
  index?: number                  // Position in claim set
}
```

### bookings

**BookingAllocation** (interface)
```typescript
interface BookingAllocation {
  id: string
  bookingId: string | null
  slotId: string | null
  resourceType: string
  resourceId: string
  startsAt: string
  endsAt: string
  quantity: number
  mode: 'exclusive' | 'capacity'
  active: boolean
  sourceSystem?: string | null
  data: Record<string, any>
}
```

**Booking** (interface)
```typescript
interface Booking {
  id: string
  collectionId: string
  appId: string
  visibility: BookingVisibility
  contactId?: string
  companyId?: string | null
  userId?: string | null
  status: BookingStatus
  startsAt: string
  endsAt: string
  timezone?: string | null
  quantity: number
  holdExpiresAt?: string | null
  flags: string[]
  cancelReason?: string | null
  idempotencyKey?: string | null
  seriesId?: string | null
  ref?: string | null
  customId?: string | null
  sourceSystem?: string | null
  productId?: string | null
  proofId?: string
  parentType?: string | null
  parentId?: string | null
  createdAt: string
  updatedAt: string
  cancelledAt?: string | null
  data: Record<string, any>
  owner?: Record<string, any>
  allocations: BookingAllocation[]
  arrived?: number
  editToken?: string
  payment?: BookingPayment
}
```

**BookingSlot** (interface)
```typescript
interface BookingSlot {
  id: string
  collectionId: string
  appId: string
  visibility: BookingVisibility
  resourceType?: string | null
  resourceId?: string | null
  startsAt: string
  endsAt: string
  timezone?: string | null
  capacity: number
  booked: number
  remaining: number
  perContactLimit?: number | null
  status: 'open' | 'closed' | 'cancelled'
  seriesId?: string | null
  ref?: string | null
  customId?: string | null
  sourceSystem?: string | null
  productId?: string | null
  createdAt: string
  updatedAt: string
  data: Record<string, any>
  owner?: Record<string, any>
  admin?: Record<string, any>
}
```

**BookingInput** (interface)
```typescript
interface BookingInput {
  slotId?: string
  quantity?: number
  resourceType?: string
  resourceId?: string
  resource?: { type: string; id: string }
  startsAt?: string | Date
  endsAt?: string | Date
  allocations?: BookingClaimInput[]
  status?: 'held' | 'pending' | 'confirmed' | 'waitlisted'
  holdMinutes?: number
  bufferBefore?: number
  bufferAfter?: number
  idempotencyKey?: string
  contactId?: string
  companyId?: string
  timezone?: string
  visibility?: BookingVisibility
  ref?: string
  customId?: string
  sourceSystem?: string
  productId?: string
  proofId?: string
  parentType?: string
  parentId?: string
  seriesId?: string
  data?: Record<string, any>
  owner?: Record<string, any>
  admin?: Record<string, any>
}
```

**BookingUpdateInput** (interface)
```typescript
interface BookingUpdateInput {
  data?: Record<string, any>
  owner?: Record<string, any>
  admin?: Record<string, any>
  visibility?: BookingVisibility
  ref?: string
  timezone?: string
  productId?: string
  proofId?: string
  contactId?: string
  companyId?: string | null
  sourceSystem?: string
  customId?: string
  flags?: string[]
}
```

**MoveBookingInput** (interface)
```typescript
interface MoveBookingInput {
  slotId?: string
  resourceType?: string
  resourceId?: string
  resource?: { type: string; id: string }
  startsAt?: string | Date
  endsAt?: string | Date
  allocations?: BookingClaimInput[]
  bufferBefore?: number
  bufferAfter?: number
}
```

**BookingListFilters** (interface)
```typescript
interface BookingListFilters {
  status?: string
  contactId?: string
  companyId?: string
  slotId?: string
  resourceType?: string
  resourceId?: string
  from?: string | Date
  to?: string | Date
  ref?: string
  customId?: string
  sourceSystem?: string
  productId?: string
  seriesId?: string
  sort?: string
  limit?: number
  offset?: number
}
```

**SlotInput** (interface)
```typescript
interface SlotInput {
  startsAt: string | Date
  endsAt: string | Date
  capacity: number
  perContactLimit?: number
  resourceType?: string
  resourceId?: string
  blockResource?: boolean
  status?: 'open' | 'closed' | 'cancelled'
  timezone?: string
  visibility?: BookingVisibility
  seriesId?: string
  ref?: string
  customId?: string
  sourceSystem?: string
  productId?: string
  data?: Record<string, any>
  owner?: Record<string, any>
  admin?: Record<string, any>
}
```

**CancelSlotInput** (interface)
```typescript
interface CancelSlotInput {
  refund?: 'full' | 'none' | number
  reason?: string
}
```

**CancelSlotResult** (interface)
```typescript
interface CancelSlotResult {
  slot: BookingSlot
  cancelled: number
  refunded: number
  failed: Array<{ bookingId: string; error: string }>
}
```

**SlotListFilters** (interface)
```typescript
interface SlotListFilters {
  status?: string
  available?: boolean
  from?: string | Date
  to?: string | Date
  resourceType?: string
  resourceId?: string
  productId?: string
  seriesId?: string
  ref?: string
  customId?: string
  sort?: string
  limit?: number
  offset?: number
}
```

**BlockInput** (interface)
```typescript
interface BlockInput {
  resourceType: string
  resourceId: string
  startsAt: string | Date
  endsAt: string | Date
  sourceSystem?: string
  data?: Record<string, any>
}
```

**BlockListFilters** (interface)
```typescript
interface BlockListFilters {
  resourceType?: string
  resourceId?: string
  from?: string | Date
  to?: string | Date
  limit?: number
  offset?: number
}
```

**FreeBusyOptions** (interface)
```typescript
interface FreeBusyOptions {
  resources: BookingResourceRef[]
  from: string | Date
  to: string | Date
}
```

**FreeBusyInterval** (interface)
```typescript
interface FreeBusyInterval {
  start: string
  end: string
}
```

**FreeBusyResult** (interface)
```typescript
interface FreeBusyResult {
  from: string
  to: string
  resources: Array<{ resourceType: string; resourceId: string; busy: FreeBusyInterval[] }>
}
```

**MessageBookersInput** (interface)
```typescript
interface MessageBookersInput {
  templateId?: string
  message?: { subject: string; body: string; sms?: string }
  channel?: 'email' | 'sms' | 'whatsapp' | 'push' | 'preferred'
  props?: Record<string, any>
  slotId?: string
  from?: string | Date
  to?: string | Date
  resourceType?: string
  resourceId?: string
  statuses?: BookingStatus[]
  ref?: string
  attach?: import('./comms').EmailAttachmentSpec[]
}
```

**MessageBookersResult** (interface)
```typescript
interface MessageBookersResult {
  matched: number
  sent: number
  skipped: { noContact: number; duplicate: number; failed: number }
  failures: Array<{ bookingId: string; error: string }>
}
```

**BookingAccessOptions** (interface)
```typescript
interface BookingAccessOptions {
  editToken?: string
}
```

**BookingTicket** (interface)
```typescript
interface BookingTicket {
  id: string
  number: number
  code: string
  label?: string
  seat?: string
  link?: string
}
```

**BookingTickets** (interface)
```typescript
interface BookingTickets {
  items: BookingTicket[]
  nextCursor: null
}
```

**BookingArrival** (interface)
```typescript
interface BookingArrival {
  id: string
  itemId: string
  mark: 'in' | 'absent'
  counted: boolean
  place?: number
  ticketId?: string
  quantity?: number
  session?: string
  at: string
  device?: string
  by?: string
  problem?: BookingArrivalProblem
}
```

**BookingDoorOptions** (interface)
```typescript
interface BookingDoorOptions {
  slotIds?: string[]
  from?: string | Date
  to?: string | Date
  resourceType?: string
  resourceId?: string
  since?: string
  cursor?: string
  limit?: number
  data?: string[]
}
```

**BookingDoorList** (interface)
```typescript
interface BookingDoorList {
  slots: BookingSlot[]
  items: BookingDoorItem[]
  gone: string[]
  reload?: true
  nextCursor: string | null
  since: string
}
```

**BookingArrivalsInput** (interface)
```typescript
interface BookingArrivalsInput {
  device?: string
  items: BookingArrivalInput[]
}
```

**BookingArrivalResult** (interface)
```typescript
interface BookingArrivalResult {
  id: string
  result: BookingArrivalOutcome
  counted: number
  bookingId?: string
  ticketIds?: string[]
  arrived?: number
  places?: number
  first?: { at: string; device?: string; by?: string }
  status?: BookingStatus
  slot?: { id: string; startsAt: string; endsAt: string; title: string | null } | null
  message?: string
}
```

**BookingArrivalsResult** (interface)
```typescript
interface BookingArrivalsResult {
  items: BookingArrivalResult[]
  now: string
}
```

**BookingArrivalsConfig** (interface)
```typescript
interface BookingArrivalsConfig {
  complete?: boolean
}
```

**ScheduleHours** (interface)
```typescript
interface ScheduleHours {
  start: string
  end: string
}
```

**ScheduleOverride** (interface)
```typescript
interface ScheduleOverride {
  date?: string
  from?: string
  to?: string
  hours: ScheduleHours[]
}
```

**StandardSchedule** (interface)
```typescript
interface StandardSchedule {
  timezone: string
  weekly?: Partial<Record<ScheduleDay, ScheduleHours[]>>
  overrides?: ScheduleOverride[]
}
```

**BookingPaymentLine** (interface)
```typescript
interface BookingPaymentLine {
  priceId: string
  label: string
  unitAmount: number
  quantity: number
}
```

**BookingPayment** (interface)
```typescript
interface BookingPayment {
  status: 'awaiting' | 'paid' | 'partially_refunded' | 'refunded' | 'waived'
  total: number
  currency: string
  refunded: number
  lines: BookingPaymentLine[]
  paidAt?: string
  payBy?: string
  requested?: boolean
  link?: string
}
```

**BookingPrice** (interface)
```typescript
interface BookingPrice {
  id: string
  label: string
  amount: number
  durationMinutes?: number
  resourceIds?: string[]
  members?: boolean
  levels?: string[]
}
```

**BookingPaymentsConfig** (interface)
```typescript
interface BookingPaymentsConfig {
  required?: boolean
  currency?: string
  prices?: BookingPrice[]
  sessionMinutes?: number
  ownerCancelRefund?: 'full' | 'none'
  payWithinHours?: number
  successUrl?: string
  cancelUrl?: string
  allowedHosts?: string[]
  offerHours?: number
}
```

**BookingRemindersConfig** (interface)
```typescript
interface BookingRemindersConfig {
  hoursBefore?: number[]
  followUp?: boolean
  off?: boolean
}
```

**BookingInteractionsConfig** (interface)
```typescript
interface BookingInteractionsConfig {
  interactionId: string
}
```

**BookingPriceLine** (interface)
```typescript
interface BookingPriceLine {
  priceId: string
  quantity?: number
}
```

**BookingCheckoutResult** (interface)
```typescript
interface BookingCheckoutResult {
  booking: Booking
  editToken?: string
  checkoutUrl: string | null
  expiresAt: string | null
  total: number
  currency: string | null
  request?: boolean
  waitlisted?: boolean
}
```

**BookingPayLinkResult** (interface)
```typescript
interface BookingPayLinkResult {
  checkoutUrl?: string
  done?: 'paid' | 'closed'
  url?: string | null
}
```

**BookingStatus** = ``

**BookingVisibility** = `'public' | 'owner' | 'admin'`

**BookingClaimInput** = ``

**SlotUpdateInput** = `Partial<Omit<SlotInput, 'blockResource' | 'seriesId' | 'resourceType' | 'resourceId'>> & {`

**BookingResourceRef** (type)
```typescript
type BookingResourceRef = { type: string; id: string }
```

**BookingErrorCode** = ``

**BookingArrivalProblem** = ``

**BookingDoorWho** = ``

**BookingArrivalInput** = ``

**BookingArrivalOutcome** = ``

**ScheduleDay** = `'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'`

**BookingRefundResult** = `Booking & { refunded: number`

### broadcasts

**BroadcastRecord** (interface)
```typescript
interface BroadcastRecord {
  id: string
  collectionId: string
  appId: string
  templateId?: string | null
  segmentId?: string | null
  status?: string | null
  scheduledAt?: string | null
  sentAt?: string | null
  data?: {
  display?: {
  title?: string
  description?: string
  icon?: string
  color?: string
  }
  broadcastType?: string
  topic: string
  templateParams?: Record<string, unknown>;
  channelSettings?: {
  mode?: 'preferred' | 'channels' | 'all'
  channels?: Array<{
  channel: BroadcastChannel
  enabled?: boolean
  priority?: number
  }>
  }
  attach?: Array<{ asset: string }>
  [key: string]: unknown
  }
  createdAt: string
}
```

**BroadcastPreviewInput** (interface)
```typescript
interface BroadcastPreviewInput {
  contactId?: string
  email?: string
  phone?: string
  props?: Record<string, any>
  channelOverride?: BroadcastChannel
  hydrate?: boolean
  include?: { product?: boolean; proof?: boolean; user?: boolean; [k: string]: boolean | undefined }
}
```

**BroadcastSendTestResult** (interface)
```typescript
interface BroadcastSendTestResult {
  ok: boolean; id?: string; channel?: BroadcastChannel
}
```

**BroadcastSendManualInput** (interface)
```typescript
interface BroadcastSendManualInput {
  limit?: number
  offset?: number
  dryRun?: boolean
  sharedContext?: Record<string, any>
}
```

**BroadcastSendManualResult** (interface)
```typescript
interface BroadcastSendManualResult {
  ok: boolean
  counts: { sent: number; failed: number; skipped: number }
  page: { limit: number; offset: number; total: number }
  results: Array<{
  contactId: string
  status: 'sent' | 'failed' | 'skipped' | 'dry_run'
  id?: string
  error?: string
  message?: string
  }>
}
```

**BroadcastSendInput** (interface)
```typescript
interface BroadcastSendInput {
  scheduledAt?: string | null
  pageSize?: number
  maxPages?: number
  sharedContext?: Record<string, any>
  channel?: BroadcastChannel
  hydrate?: boolean
  include?: { product?: boolean; proof?: boolean; user?: boolean; [k: string]: boolean | undefined }
}
```

**BroadcastSendResult** (interface)
```typescript
interface BroadcastSendResult {
  ok: true
  enqueued: true
  runId: string
  status: 'scheduled' | 'sending'
  scheduledAt: string | null
}
```

**BroadcastAppendEventInput** (interface)
```typescript
interface BroadcastAppendEventInput {
  broadcastId: string
  contactId?: string
  channel?: BroadcastChannel
  templateId?: string
  eventType: string
  outcome?: 'success' | 'failed'
  failureReason?: string
  metadata?: Record<string, any>
}
```

**BroadcastAppendBulkInput** (interface)
```typescript
interface BroadcastAppendBulkInput {
  ids: string[]
  idField?: string
  params: Record<string, any> // merged with collectionId server-side
}
```

**BroadcastChannel** = `'email' | 'push' | 'sms' | 'whatsapp'`

**BroadcastPreviewResult** = ``

### claimSet

**ClaimCodeRef** (interface)
```typescript
interface ClaimCodeRef {
  codeId: string
  claimId: string
}
```

**ClaimDataUpdateInput** (interface)
```typescript
interface ClaimDataUpdateInput {
  data: Record<string, any>
  codes: ClaimCodeRef[]
}
```

**AssignClaimsInput** (interface)
```typescript
interface AssignClaimsInput {
  id: string
  collectionId?: string
  productId?: string
  batchId?: string
  proofId?: string
  clearClaim?: boolean
  start?: number
  end?: number
  codeId?: string
  data?: Record<string, any>
}
```

**ClaimSetTagInput** (interface)
```typescript
interface ClaimSetTagInput {
  id?: string
  tagId?: string
  productId?: string
  collectionId?: string
  batchId?: string
  password?: string
  data?: Record<string, unknown>
}
```

**ClaimSetInput** (interface)
```typescript
interface ClaimSetInput {
  name: string
  claimMode: string
  allocationMode: string
  codes?: string[]
  codeMap?: Record<string, string>
  qrCode?: boolean
  [key: string]: any
}
```

**ClaimSetUpdateInput** (interface)
```typescript
interface ClaimSetUpdateInput {
  name?: string
  claimMode?: string
  allocationMode?: string
  codes?: string[]
  codeMap?: Record<string, string>
  qrCode?: boolean
  [key: string]: any
}
```

**ClaimSet** (interface)
```typescript
interface ClaimSet {
  id: string
  name: string
  claimMode: string
  allocationMode: string
  collectionId?: string | null
  userId?: string
  global?: boolean
  secure?: boolean
  qrCode?: boolean
  tagType?: ClaimSetTagType
  tapDomain?: string
  owner?: { type: 'platform' | 'partner' | 'collection' | 'user'; id: string | null }
  written?: number
  nextCodeIndex?: number
  createdAt?: string
  deleted?: boolean
  deletedAt?: string | { _seconds: number; _nanoseconds: number }
  [key: string]: any
}
```

**ClaimSetCode** (interface)
```typescript
interface ClaimSetCode {
  id: string
  index?: number
  tagId?: string
  key?: string
  count?: number
  collectionId?: string | null
  productId?: string | null
  batchId?: string | null
  proofId?: string | null
  rangeId?: string
  groupId?: string
  data?: Record<string, any> | null
  createdAt?: string
  claimSetId?: string
  [key: string]: any
}
```

**ClaimSetSummary** (interface)
```typescript
interface ClaimSetSummary {
  collectionId: string
  count: number
  batchIds?: Record<string, number>
  productIds?: Record<string, number>
  data?: Record<string, Record<string, number>>
  tags?: ClaimSetCode[]
}
```

**ClaimSetTagSummary** (interface)
```typescript
interface ClaimSetTagSummary {
  claimSets: { id: 'claimSets'; claimSets: Array<{ id: string; [key: string]: any }>; [key: string]: any } | null
  assignmentData: { id: 'assignmentData'; [key: string]: any } | null
  summaries: Record<string, ClaimSetSummary | null>
}
```

**ImportClaimSetTagItem** (interface)
```typescript
interface ImportClaimSetTagItem {
  id: string
  tagId?: string
  index?: number
}
```

**ImportClaimSetTagsInput** (interface)
```typescript
interface ImportClaimSetTagsInput {
  tags: ImportClaimSetTagItem[]
  mode?: 'upsert' | 'replace'
}
```

**ImportClaimSetTagsResult** (interface)
```typescript
interface ImportClaimSetTagsResult {
  written: number
}
```

**ClaimSetTagCreateResult** (interface)
```typescript
interface ClaimSetTagCreateResult {
  id: string
  claimSetId: string
  createdAt: string
  tagId?: string
  productId?: string
  collectionId?: string
  batchId?: string
  password?: string
  data?: Record<string, unknown>
}
```

**ClaimSetRange** (interface)
```typescript
interface ClaimSetRange {
  id: string
  claimSetId: string
  namespace: string
  kind: ClaimSetRangeKind
  name: string
  notes: string | null
  startIndex: number | null
  endIndex: number | null
  quantity: number
  tagType: ClaimSetTagType
  fulfilment: 'printer' | 'sidekick'
  stage: 'minting' | 'minted' | 'sent' | 'received'
  status: ClaimSetRangeStatus
  intendedCollectionId: string | null
  intendedProductId: string | null
  intendedBatchId: string | null
  manufacturer: string | null
  orderRef: string | null
  counts: { programmed: number; assigned: number; claimed: number }
  sentAt: string | null
  receivedAt: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
}
```

**ClaimSetRangeInput** (interface)
```typescript
interface ClaimSetRangeInput {
  kind?: ClaimSetRangeKind
  name: string
  quantity?: number
  intendedCollectionId?: string
  intendedProductId?: string
  intendedBatchId?: string
  fulfilment?: 'printer' | 'sidekick'
  notes?: string
  manufacturer?: string
  orderRef?: string
}
```

**ClaimSetRangeUpdateInput** (interface)
```typescript
interface ClaimSetRangeUpdateInput {
  name?: string
  notes?: string | null
  manufacturer?: string | null
  orderRef?: string | null
  fulfilment?: 'printer' | 'sidekick'
  stage?: 'minted' | 'sent' | 'received'
}
```

**ClaimSetRangeTag** (interface)
```typescript
interface ClaimSetRangeTag {
  code: string
  printed: string
  index: number
  uid: string | null
  key?: string
  collectionId: string | null
  productId: string | null
  batchId: string | null
  proofId: string | null
  rangeId: string | null
  groupId: string | null
  programmedAt: string | null
  scans: number
}
```

**AddClaimSetRangeMemberInput** (interface)
```typescript
interface AddClaimSetRangeMemberInput {
  code?: string
  uid?: string
  collectionId?: string
  productId?: string
  batchId?: string
  data?: Record<string, unknown>
  clear?: boolean
}
```

**AddClaimSetRangeMemberResult** (interface)
```typescript
interface AddClaimSetRangeMemberResult {
  tag: ClaimSetRangeTag
  range: ClaimSetRange
  assigned: { changed: number; skipped: Array<{ code: string; index: number | null; reason: 'other_range' | 'has_proof' | 'assigned_elsewhere'; collectionId?: string }> }
  movedFrom: string | null
}
```

**ImportClaimSetRangeUidsInput** (interface)
```typescript
interface ImportClaimSetRangeUidsInput {
  csv?: string
  rows?: Array<Record<string, string | number>>
  commit?: boolean
}
```

**ImportClaimSetRangeUidsResult** (interface)
```typescript
interface ImportClaimSetRangeUidsResult {
  summary: { rows: number; ok: number; unchanged: number; problems: number; notInFile: number; committed: boolean }
  rows: Array<{ line: number; code: string; index: number | null; uid: string; result: ClaimSetImportResult; message?: string }>
  range: ClaimSetRange
}
```

**AssignClaimSetRangeInput** (interface)
```typescript
interface AssignClaimSetRangeInput {
  collectionId?: string
  productId?: string
  batchId?: string
  start?: number
  end?: number
  clear?: boolean
  data?: Record<string, unknown>
}
```

**AssignClaimSetRangeResult** (interface)
```typescript
interface AssignClaimSetRangeResult {
  changed: number
  wholeRange?: boolean
  skipped: Array<{ code: string; index: number; reason: 'other_range' | 'has_proof' | 'assigned_elsewhere'; collectionId?: string }>
  range: ClaimSetRange
}
```

**ClaimSetRangeFile** (interface)
```typescript
interface ClaimSetRangeFile {
  filename: string
  contentType: string
  csv?: string
  base64?: string
  markdown?: string
}
```

**Partner** (interface)
```typescript
interface Partner {
  id: string
  name: string
  status: 'active' | 'suspended'
  tapDomains: string[]
  features: Record<string, boolean>
  role?: 'owner' | 'admin' | 'assigner'
  members?: Array<{ userId: string; role: 'owner' | 'admin' | 'assigner'; grantedBy: string | null; grantedAt: string }>
  createdAt: string
  updatedAt: string
}
```

**PartnerClaimSet** (interface)
```typescript
interface PartnerClaimSet {
  id: string
  namespace: string
  name: string | null
  tagType: ClaimSetTagType
  tapDomain: string
  owner: { type: 'platform' | 'partner' | 'collection' | 'user'; id: string | null }
  codes: number
  codeSource?: 'stored' | 'computed'
  sigBits?: number
  bareCodes?: boolean
  unassignedUrl?: string | null
  deleted: boolean
  createdAt: string | null
}
```

**PartnerTagHit** (interface)
```typescript
interface PartnerTagHit {
  namespace: string
  claimSetId: string
  set: PartnerClaimSet | null
  tag: ClaimSetRangeTag & { url: string | null }
  range: ClaimSetRange | null
  group: ClaimSetRange | null
}
```

**PartnerClaimSetInput** (interface)
```typescript
interface PartnerClaimSetInput {
  name: string
  tagType: ClaimSetTagType
  tapDomain?: string
  codeSource?: 'stored' | 'computed'
  sigBits?: number
  bareCodes?: boolean
  unassignedUrl?: string
}
```

**TagCodeRef** (interface)
```typescript
interface TagCodeRef {
  scan?: string
  url?: string
  claimSetId?: string
  code?: string
  tagId?: string
}
```

**TagCodeState** (interface)
```typescript
interface TagCodeState {
  kind: 'claim' | 'chip'
  claimSetId?: string
  code?: string
  url?: string
  computed?: boolean
  tagId?: string
  tagType: ClaimSetTagType | 'chip'
  status: 'free' | 'attached' | 'elsewhere'
  on?: TagCodeOn | null
  productId?: string | null
  proofId?: string | null
}
```

**PlaceMoveResult** (interface)
```typescript
interface PlaceMoveResult {
  moved: Array<{ item: PlaceMoveItem; from: string | null; to: string | null }>
  unchanged: PlaceMoveItem[]
  refused: Array<{ item: PlaceMoveItem; errorCode: string; errorText: string }>
}
```

**ClaimSetReport** = `Record<string, number>`

**AssignClaimsResult** = `Array<ClaimSetCode | null>`

**ClaimDataUpdateResult** = `Array<ClaimSetCode | null>`

**ClaimSetScope** (type)
```typescript
type ClaimSetScope = { collectionId: string }
```

**ClaimSetRangeScope** = `ClaimSetScope & { claimSetId: string }`

**ClaimSetTagType** = `'ntag424' | 'ntag21x' | 'qr'`

**ClaimSetRangeKind** = `'range' | 'open' | 'group'`

**ClaimSetRangeStatus** = `'minting' | 'minted' | 'sent' | 'received' | 'assigned' | 'open' | 'group'`

**CloseClaimSetRangeResult** = `ClaimSetRange | { id: string`

**ClaimSetImportResult** = ``

**TagCodeOn** = ``

**PlaceMoveItem** (type)
```typescript
type PlaceMoveItem = { productId: string; proofId: string }
```

### clientLog

**ClientErrorReport** (interface)
```typescript
interface ClientErrorReport {
  app?: string
  appVersion?: string
  collectionId?: string
  operation?: string
  severity?: 'debug' | 'info' | 'warning' | 'error' | 'critical'
  errorCode?: string
  errorType?: string
  message?: string
  stack?: string
  entityType?: string
  entityId?: string
  labels?: Record<string, unknown>
  context?: Record<string, unknown>
  refId?: string
  correlationId?: string
}
```

**ClientErrorEvent** (interface)
```typescript
interface ClientErrorEvent {
  id: string
  time: string
  event_category: string
  event_action: string | null
  log_level: string
  error_code: string | null
  error_message: string | null
  service_name: string | null
  service_version: string | null
  collection_id: string | null
  user_id: string | null
  labels: Record<string, unknown> | null
  context: Record<string, unknown> | null
}
```

### collection

**CollectionVersion** (interface)
```typescript
interface CollectionVersion {
  title: string
  code: string
  description?: string
}
```

**Collection** (interface)
```typescript
interface Collection {
  id: string
  title: string
  description: string
  headerImage?: AssetRef | null
  logoImage?: AssetRef | null
  loaderImage?: {
  overwriteName: string
  name: string
  type: string
  url: string
  }
  languages?: {
  code: string
  lang: string
  supported: boolean
  }[],
  roles?: {
  [userId: string]: string
  }
  groupTags?: string[] // Array of group tag names
  redirectUrl?: string // Whether the collection has a custom domain
  hubName?: string
  hubCustomDomain?: string
  siteHost?: string | null
  shortId: string, // The shortId of this collection
  dark?: boolean // if dark mode is enabled for this collection
  primaryColor?: string
  secondaryColor?: string
  portalUrl?: string // URL for the collection's portal (if applicable)
  shortCodeUrl?: string
  versions?: CollectionVersion[]
  allowAutoGenerateClaims?: boolean
  homepageApp?: string
  defaultAuthKitId?: string | null
}
```

**CollectionRedirectConfig** (interface)
```typescript
interface CollectionRedirectConfig {
  mode: 'fixed' | 'dynamic' | 'deep'
  url?: string
  template?: string
}
```

**HubAvailabilityResult** (interface)
```typescript
interface HubAvailabilityResult {
  available: boolean
  domain: string
}
```

**AppConfig** (interface)
```typescript
interface AppConfig {
  id: string
  srcAppId: string
  name: string
  description?: string
  faIcon?: string
  category: "Authenticity" | "Documentation" | "Commerce" | "Engagement" | "AI" | "Digital Product Passports" | "Integration" | "Web3" | "Other";
  active?: boolean
  ownersOnly?: boolean
  hidden?: boolean
  publicIframeUrl?: string
  manifestUrl?: string
  supportsDeepLinks?: boolean;
  usage: {
  collection: boolean;  // use at the collecton level
  product: boolean; // use at the product level
  proof: boolean;  // use at the proof level
  widget: boolean; // has a widget component available
  }
  directComponent: boolean; // Whether the app provides a direct React component for embedding (instead of using an iframe)
  [key: string]: any
}
```

**CollectionUser** (interface)
```typescript
interface CollectionUser {
  uid: string
  access: CollectionAccessLevel | string
  name?: string
  email?: string
}
```

**InviteUserInput** (interface)
```typescript
interface InviteUserInput {
  email: string
  name?: string
  access: CollectionAccessLevel | string
  loginCollectionId?: string
  consoleOrigin?: string
}
```

**ReadinessItem** (interface)
```typescript
interface ReadinessItem {
  level: 'problem' | 'warning' | 'info'
  code: string
  message: string
  app?: string
  appName?: string
  fix?: { label: string; open: { appId: string; view?: string }; studioPath: string }
}
```

**CollectionReadiness** (interface)
```typescript
interface CollectionReadiness {
  ready: boolean
  items: ReadinessItem[]
}
```

**CustomHostnameStatus** (interface)
```typescript
interface CustomHostnameStatus {
  provider: 'cloudflare'
  id: string
  hostname: string
  status: string
  sslStatus: string | null
  state: 'ACTIVE' | 'PROVISIONING' | 'FAILED'
  managed: { domains: string[]; state: 'ACTIVE' | 'PROVISIONING' | 'FAILED' }
  errors: string[]
}
```

**DomainOtherHalf** (interface)
```typescript
interface DomainOtherHalf {
  domain: string
  connected: boolean
  reason?: 'DOMAIN_TAKEN' | 'DOMAIN_IN_USE' | 'ERROR'
}
```

**GoogleManagedCertificate** (interface)
```typescript
interface GoogleManagedCertificate {
  name: string
  managed?: {
  domains?: string[]
  state?: string
  [key: string]: any
  }
  [key: string]: any
}
```

**CollectionInput** = `Omit<Collection, 'id' | 'shortId'>`

**DomainTarget** = `"links" | "site"`

**CollectionAccessLevel** = `'Owner' | 'Admin' | 'Assigner' | 'Reporter' | 'User' | 'None'`

**RegisterDomainResult** = `Partial<CustomHostnameStatus> & { other?: DomainOtherHalf }`

**DomainStatus** = `CustomHostnameStatus | GoogleManagedCertificate`

**SerialAssignment** = `string | { productId: string`

### common

**Deleted** (interface)
```typescript
interface Deleted {
  id: string
  deleted: true
}
```

**IdField** = `'userId' | 'contactId'`

### comms

**CommunicationEvent** (interface)
```typescript
interface CommunicationEvent {
  broadcastId?: string
  journeyId?: string
  userId?: string
  contactId?: string
  channel?: string
  timestamp: string
  eventType: string
  outcome?: string | null
  templateId?: string | null
  [k: string]: any
}
```

**RecipientWithOutcome** (interface)
```typescript
interface RecipientWithOutcome {
  id: string; outcome: string
}
```

**CommsRecipientsWithoutInteractionOptions** (interface)
```typescript
interface CommsRecipientsWithoutInteractionOptions {
  broadcastId?: string
  journeyId?: string
  interactionId?: string
  appId?: string
  idField?: IdField
  from?: string
  to?: string
  limit?: number
  cursor?: string
}
```

**CommsRecipientsWithInteractionOptions** (interface)
```typescript
interface CommsRecipientsWithInteractionOptions {
  broadcastId?: string
  journeyId?: string
  interactionId?: string
  appId?: string
  outcome?: string
  idField?: IdField
  includeOutcome?: boolean
  from?: string
  to?: string
  limit?: number
  cursor?: string
}
```

**AppendResult** (interface)
```typescript
interface AppendResult {
  success: true
}
```

**AppendBulkResult** (interface)
```typescript
interface AppendBulkResult {
  success: true; count: number
}
```

**PushVapidResult** (interface)
```typescript
interface PushVapidResult {
  publicKey: string
}
```

**PushSubscribeResult** (interface)
```typescript
interface PushSubscribeResult {
  ok: true; id: string
}
```

**RegisterPushMethodInput** (interface)
```typescript
interface RegisterPushMethodInput {
  contactId?: string
  endpoint: string
  keys: { p256dh: string; auth: string }
  meta?: Record<string, any>
}
```

**CommsSettings** (interface)
```typescript
interface CommsSettings {
  unsub?: {
  requireToken?: boolean
  secret?: string
  hasSecret?: boolean
  }
  topics?: Record<string, TopicConfig>
  [k: string]: any
}
```

**TopicConfig** (interface)
```typescript
interface TopicConfig {
  label?: string
  description?: string
  labels?: string[]
  classification?: 'transactional' | 'marketing'
  defaults?: {
  channels?: Partial<Record<BroadcastChannel, boolean>>
  topics?: Record<string, boolean | undefined>
  policy?: 'opt-in' | 'opt-out'
  byChannel?: Partial<Record<BroadcastChannel, 'opt-in' | 'opt-out'>>
  }
  rules?: {
  allowChannels?: BroadcastChannel[]
  allowUnsubscribe?: boolean
  required?: boolean
  }
  [k: string]: any
}
```

**CommsSettingsGetResult** (interface)
```typescript
interface CommsSettingsGetResult {
  ok: true
  settings: CommsSettings
}
```

**CommsPublicTopicsResult** (interface)
```typescript
interface CommsPublicTopicsResult {
  ok: true; topics: Record<string, TopicConfig>
}
```

**UnsubscribeOptions** (interface)
```typescript
interface UnsubscribeOptions {
  contactId?: string
  topic?: string
  channel?: BroadcastChannel
  token?: string
}
```

**UnsubscribeResult** (interface)
```typescript
interface UnsubscribeResult {
  ok: true; applied?: { channels?: Record<string, boolean>; topics?: Record<string, boolean> }
}
```

**CommsSignupInput** (interface)
```typescript
interface CommsSignupInput {
  email: string
  templateId: string
  topics?: string[]
  firstName?: string
  fields?: { firstName?: string; lastName?: string; displayName?: string; company?: string; locale?: string; timezone?: string; customFields?: Record<string, string | number | boolean> }
  appId?: string
}
```

**CommsSignupResult** (interface)
```typescript
interface CommsSignupResult {
  ok: true; pending: true
}
```

**CommsConsentUpsertInput** (interface)
```typescript
interface CommsConsentUpsertInput {
  contactId?: string
  channels?: ConsentChannels
  topics?: Record<string, boolean>
  topicsByChannel?: Partial<Record<BroadcastChannel, Record<string, boolean>>>
}
```

**CommsPreferencesUpsertInput** (interface)
```typescript
interface CommsPreferencesUpsertInput {
  contactId?: string
  subject?: { type: SubjectType; id: string; productId?: string }
  channels?: ConsentChannels
  topics?: Record<string, boolean>
  topicsByChannel?: Partial<Record<BroadcastChannel, Record<string, boolean>>>
}
```

**CommsSubscribeInput** (interface)
```typescript
interface CommsSubscribeInput {
  contactId?: string
  subject: { type: SubjectType; id: string; productId?: string }
  subscribe: boolean
  source?: string
}
```

**CommsSubscribeResult** (interface)
```typescript
interface CommsSubscribeResult {
  ok: true; subscriptionId: string
}
```

**CommsSubscriptionCheckOptions** (interface)
```typescript
interface CommsSubscriptionCheckOptions {
  contactId?: string
  subjectType: SubjectType
  subjectId: string
  productId?: string
}
```

**CommsSubscriptionCheckResult** (interface)
```typescript
interface CommsSubscriptionCheckResult {
  ok: true; subscribed: boolean
}
```

**CommsListMethodsOptions** (interface)
```typescript
interface CommsListMethodsOptions {
  contactId?: string
  type?: BroadcastChannel
}
```

**RegisterEmailMethodInput** (interface)
```typescript
interface RegisterEmailMethodInput {
  contactId?: string; email?: string; userId?: string
}
```

**RegisterSmsMethodInput** (interface)
```typescript
interface RegisterSmsMethodInput {
  contactId?: string; phone?: string; userId?: string
}
```

**RegisterMethodResult** (interface)
```typescript
interface RegisterMethodResult {
  ok: true; contactId: string
}
```

**SubscriptionsResolveInput** (interface)
```typescript
interface SubscriptionsResolveInput {
  subject: { type: SubjectType; id: string; productId?: string }
  hints: { userId?: string; pushEndpoint?: string; email?: string }
}
```

**SubscriptionsResolveResult** (interface)
```typescript
interface SubscriptionsResolveResult {
  ok: true
  subject: { type: SubjectType; id: string; productId?: string }
  contacts: Array<{
  contactId: string
  subscribed: boolean
  channels?: Partial<Record<BroadcastChannel, boolean>>
  }>
  anySubscribed: boolean
  anyMethods: boolean
}
```

**TransactionalSendInput** (interface)
```typescript
interface TransactionalSendInput {
  contactId: string
  templateId?: string
  message?: TypedMessage
  language?: string
  channel?: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet' | 'preferred'
  props?: Record<string, unknown>
  include?: {
  collection?: boolean
  productId?: string
  proofId?: string
  user?: boolean
  appCase?: string
  appThread?: string
  appRecord?: string
  }
  ref?: string
  appId?: string
  about?: AboutTarget
  category?: 'service'
  attach?: EmailAttachmentSpec[]
}
```

**TransactionalSendSuccess** (interface)
```typescript
interface TransactionalSendSuccess {
  ok: true
  channel: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet'
  messageId?: string
  attachmentsLeftOut?: string[]
}
```

**TypedMessage** (interface)
```typescript
interface TypedMessage {
  subject?: string
  body: string
  sms?: string
  languages?: Record<string, { subject?: string; body?: string; sms?: string }>
  language?: string
}
```

**AboutTarget** (interface)
```typescript
interface AboutTarget {
  appId?: string
  type: string
  id: string
  view?: string
  params?: Record<string, string>
  label?: string
}
```

**TransactionalSendError** (interface)
```typescript
interface TransactionalSendError {
  ok: false
  error: string
}
```

**RecipientId** = `string`

**ConsentChannels** = `Partial<Record<BroadcastChannel, boolean>>`

**CommsListMethodsResult** = `ListResult<import('./contact').CommMethod>`

**EmailAttachmentSpec** = ``

**TransactionalSendResult** = `// src/types/comms.ts
// Communication and notification types for the Smartlinks API
import type { IdField } from './common'
import type { BroadcastChannel } from './broadcasts'
import type { ListResult, ListOptions } from './list'


// Analytics & logging (communication events)

export interface CommunicationEvent {
  broadcastId?: string
  journeyId?: string
  userId?: string
  contactId?: string
  channel?: string
  timestamp: string
  eventType: string
  outcome?: string | null
  templateId?: string | null
  [k: string]: any
}

/** `comms.admin.listByUser` options: who, the time window (`from` / `to`), plus `limit` and `cursor`. */
export interface CommsQueryByUser extends ListOptions {
  userId?: string
  contactId?: string
  from?: string
  to?: string
}

export type RecipientId = string
export interface RecipientWithOutcome { id: string; outcome: string }

/** `comms.admin.listRecipientIds` options: the source, the time window (`from` / `to`), plus `limit` and `cursor`. */
export interface CommsRecipientIdsOptions extends ListOptions {
  broadcastId?: string
  journeyId?: string
  idField?: IdField
  from?: string
  to?: string
}

/** Who a broadcast or journey reached that did NOT then do an interaction. */
export interface CommsRecipientsWithoutInteractionOptions {
  broadcastId?: string
  journeyId?: string
  /** The interaction to look for (its id). */
  interactionId?: string
  appId?: string
  idField?: IdField
  from?: string
  to?: string
  limit?: number
  /** A `nextCursor` from the previous page. */
  cursor?: string
}

/** Who a broadcast or journey reached that then did an interaction. */
export interface CommsRecipientsWithInteractionOptions {
  broadcastId?: string
  journeyId?: string
  /** The interaction to look for (its id). */
  interactionId?: string
  appId?: string
  outcome?: string
  idField?: IdField
  includeOutcome?: boolean
  from?: string
  to?: string
  limit?: number
  /** A `nextCursor` from the previous page. */
  cursor?: string
}

export interface AppendResult { success: true }
export interface AppendBulkResult { success: true; count: number }

export interface PushVapidResult { publicKey: string }
export interface PushSubscribeResult { ok: true; id: string }

// Public: register a push contact method
export interface RegisterPushMethodInput {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  endpoint: string
  keys: { p256dh: string; auth: string }
  meta?: Record<string, any>
}

// Admin Comms Settings

export interface CommsSettings {
  unsub?: {
    requireToken?: boolean
    /** Secret for token generation; omitted unless includeSecret=true */
    secret?: string
    /** Convenience flag indicating a secret is set (masked responses) */
    hasSecret?: boolean
  }
  /** Map of topic keys to topic config */
  topics?: Record<string, TopicConfig>
  [k: string]: any
}

export interface TopicConfig {
  label?: string
  description?: string
  /** Optional UI-only grouping labels */
  labels?: string[]
  /** Classification for UI and default policy guidance */
  classification?: 'transactional' | 'marketing'
  defaults?: {
    channels?: Partial<Record<BroadcastChannel, boolean>>
    topics?: Record<string, boolean | undefined>
    /** Default consent policy when explicit preferences are absent */
    policy?: 'opt-in' | 'opt-out'
    /** Per-channel default policy (overrides policy when present) */
    byChannel?: Partial<Record<BroadcastChannel, 'opt-in' | 'opt-out'>>
  }
  rules?: {
    allowChannels?: BroadcastChannel[]
    allowUnsubscribe?: boolean
    required?: boolean
  }
  [k: string]: any
}

export interface CommsSettingsGetResult {
  ok: true
  settings: CommsSettings
}

// Public types listing (array form for public API)
export interface CommsPublicTopicsResult { ok: true; topics: Record<string, TopicConfig> }

export interface UnsubscribeOptions {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  topic?: string
  channel?: BroadcastChannel
  token?: string
}

export interface UnsubscribeResult { ok: true; applied?: { channels?: Record<string, boolean>; topics?: Record<string, boolean> } }

// Public sign-up (double opt-in)
export interface CommsSignupInput {
  email: string
  /**
   * Required: YOUR app's confirmation email — a template in this collection (SL.template) whose body
   * uses `{{ action_url }}` for the confirm link (`{{ topics }}` lists what they signed up for). The
   * platform sends no default sign-up email.
   */
  templateId: string
  /** Topic ids from the collection's comm settings (e.g. ["newsletter"]). */
  topics?: string[]
  firstName?: string
  /**
   * The form's other answers — firstName/lastName/displayName/company/locale/timezone and
   * `customFields`. Applied to the contact when the address is confirmed, and only where the contact
   * has no value yet (never overwritten). Small: ~2 KB.
   */
  fields?: { firstName?: string; lastName?: string; displayName?: string; company?: string; locale?: string; timezone?: string; customFields?: Record<string, string | number | boolean> }
  /** Your app id, recorded with the sent email. */
  appId?: string
}
export interface CommsSignupResult { ok: true; pending: true }

// Public consent/preferences/subscribe
export type ConsentChannels = Partial<Record<BroadcastChannel, boolean>>
type SubjectType = import('./contact').SubjectType

export interface CommsConsentUpsertInput {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  channels?: ConsentChannels
  topics?: Record<string, boolean>
  topicsByChannel?: Partial<Record<BroadcastChannel, Record<string, boolean>>>
}

export interface CommsPreferencesUpsertInput {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  subject?: { type: SubjectType; id: string; productId?: string }
  channels?: ConsentChannels
  topics?: Record<string, boolean>
  topicsByChannel?: Partial<Record<BroadcastChannel, Record<string, boolean>>>
}

export interface CommsSubscribeInput {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  subject: { type: SubjectType; id: string; productId?: string }
  subscribe: boolean
  source?: string
}
export interface CommsSubscribeResult { ok: true; subscriptionId: string }

export interface CommsSubscriptionCheckOptions {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  subjectType: SubjectType
  subjectId: string
  productId?: string
}
export interface CommsSubscriptionCheckResult { ok: true; subscribed: boolean }

export interface CommsListMethodsOptions {
  /** Optional: defaults to the signed-in user's own contact. Only collection admins may name another contact. */
  contactId?: string
  type?: BroadcastChannel
}
/** What `comms.listMethods` returns: the contact's registered methods in `items` (all of them; `nextCursor` is always null). */
export type CommsListMethodsResult = ListResult<import('./contact').CommMethod>

export interface RegisterEmailMethodInput { contactId?: string; email?: string; userId?: string }
export interface RegisterSmsMethodInput { contactId?: string; phone?: string; userId?: string }
export interface RegisterMethodResult { ok: true; contactId: string }

export interface SubscriptionsResolveInput {
  subject: { type: SubjectType; id: string; productId?: string }
  hints: { userId?: string; pushEndpoint?: string; email?: string }
}
export interface SubscriptionsResolveResult {
  ok: true
  subject: { type: SubjectType; id: string; productId?: string }
  contacts: Array<{
    contactId: string
    subscribed: boolean
    channels?: Partial<Record<BroadcastChannel, boolean>>
  }>
  anySubscribed: boolean
  anyMethods: boolean
}

// Transactional send (single-contact, single-message)

/**
 * Send a single message to one contact using a template.
 * No broadcast record is created; the send is logged directly to the
 * contact's communication history with sourceType: 'transactional'.
 *
 * POST /admin/collection/:collectionId/comm/send
 */
export interface TransactionalSendInput {
  /** CRM contact UUID */
  contactId: string
  /** A saved template's id. Give this or `message`. */
  templateId?: string
  /**
   * A typed message instead of a template: plain text, Liquid allowed (`{{ contact.firstName }}`).
   * `sms` is the shorter text for SMS and WhatsApp (defaults to `body`).
   */
  message?: TypedMessage
  /**
   * Send the words written in this language, whatever the contact's own. For a test, or when the person has
   * just told you. Leave it out otherwise: the platform picks (docs/comms.md, "More than one language").
   */
  language?: string
  /**
   * Channel to send on. Defaults to 'preferred', which auto-selects the
   * contact's best available channel respecting consent, suppression, and
    * template availability.
   */
    channel?: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet' | 'preferred'
  /** Extra Liquid variables merged into the top-level render context */
  props?: Record<string, unknown>
  /** Context objects to hydrate into the Liquid template */
  include?: {
    /** Hydrate {{ collection }}. Default: true */
    collection?: boolean
    /** Hydrate {{ product }} from this product ID */
    productId?: string
    /** Hydrate {{ proof }} (requires productId) */
    proofId?: string
    /** Hydrate {{ user }} from contact.userId */
    user?: boolean
    /** Hydrate {{ appCase }} from this case UUID */
    appCase?: string
    /** Hydrate {{ appThread }} from this thread UUID */
    appThread?: string
    /** Hydrate {{ appRecord }} from this record UUID */
    appRecord?: string
  }
  /** Arbitrary label stored on the comms-events row (e.g. 'warranty-step-2') */
  ref?: string
  /** App context stored on the comms-events row */
  appId?: string
  /**
   * What the message is about: the record it was sent for and the admin screen that shows it, so it is a
   * link in Messages, on the contact's Activity, and on the conversation a reply opens. `appId` defaults
   * to the sending app.
   */
  about?: AboutTarget
  /**
   * `'service'` (a confirmation, a reminder, an update): an asked-for channel the person turned off, or a
   * suppressed email, is refused (`transactional.opted_out`). Marketing goes out as a campaign.
   */
  category?: 'service'
  /**
   * Files to attach (email only; at most 5, 10 MB in all). What can't be made is left out and listed in
   * `attachmentsLeftOut` — the email still goes.
   */
  attach?: EmailAttachmentSpec[]
}

/**
 * One file for an email:
 * - `'calendar'` — the booking's `.ics` calendar invite (needs `include.booking` and `appId`)
 * - `{ asset }` — a file uploaded to this collection's assets
 * - `{ function }` — the app's (`appId`) own server function makes it (see server-functions.md, "Making an email attachment")
 * - `{ filename, contentType, content }` — a file you made, base64 (PDF, Office documents, images, text, CSV, calendar)
 * - `{ filename, file }` — a private file you made (e.g. `pdf.create` with `return: 'signedUrl'`)
 */
export type EmailAttachmentSpec =
  | 'calendar'
  | { asset: string }
  | { function: string }
  | { filename: string; contentType: string; content: string }
  | { filename: string; contentType?: string; file: string }

export interface TransactionalSendSuccess {
  ok: true
  /** The channel the message was actually sent on */
  channel: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet'
  /** Provider message ID (email/SMS/WhatsApp); absent for push/wallet */
  messageId?: string
  /** Attachments that couldn't be made, and why (the email went without them) */
  attachmentsLeftOut?: string[]
}

/** A message written there and then rather than a saved template. */
export interface TypedMessage {
  subject?: string
  body: string
  /** The shorter text for SMS and WhatsApp (defaults to `body`). */
  sms?: string
  /**
   * The same words in other languages, by code (`de`, `fr-CA`, `zh-Hans`): `{ de: { subject, body } }`. Each
   * person gets the one they read; anyone else gets the main words. See "More than one language" in docs/comms.md.
   */
  languages?: Record<string, { subject?: string; body?: string; sms?: string }>
  /** What `subject` and `body` are written in. Default: the business's main language. */
  language?: string
}

/**
 * What a message is about (docs/comms.md, "What a message is about"). Ids only, never content.
 * `view` and `params` name one of the app's admin views (manifest `adminViews`, docs/admin-views.md).
 */
export interface AboutTarget {
  appId?: string
  /** What kind of record: `'booking'`, `'entry'`, `'case'`. */
  type: string
  id: string
  view?: string
  params?: Record<string, string>
  /** A short label to show without looking the record up: `'Sat 3pm, table for 4'`. */
  label?: string
}

export interface TransactionalSendError {
  ok: false
  /**
   * Error code. Known values:
   * - `transactional.contact_not_found`
   * - `transactional.template_not_found`
   * - `transactional.no_channel_available`
   * - `transactional.email_missing`
   * - `transactional.phone_missing`
   * - `transactional.whatsapp_missing`
   * - `transactional.no_push_methods`
   * - `transactional.no_wallet_passes` (`channel: 'wallet'`: the person has no wallet passes from this app)
   * - `transactional.opted_out` (category `'service'`: the person turned that channel off, or the email is suppressed)
   * - `transactional.template_or_message` / `transactional.message_invalid` / `transactional.about_invalid`
   */
  error: string
}

export type TransactionalSendResult =`

### companies

**CompanyInput** (interface)
```typescript
interface CompanyInput {
  name: string
  domains?: string[]
  assignedTo?: string | null
  tags?: string[]
  externalIds?: Record<string, string | number>
  customFields?: Record<string, any>
  notes?: string | null
}
```

**Company** (interface)
```typescript
interface Company {
  id: string
  name: string
  domains: string[]
  assignedTo: string | null
  tags: string[]
  externalIds: Record<string, string | number>
  customFields: Record<string, any>
  notes: string | null
  people?: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}
```

**CompanyContact** (interface)
```typescript
interface CompanyContact {
  companyId: string
  contactId: string
  role: string | null
  isPrimary: boolean
  canSeeCompany: boolean
  source: CompanyLinkSource
  createdAt: string
  updatedAt: string
  endedAt: string | null
}
```

**CompanyContactInput** (interface)
```typescript
interface CompanyContactInput {
  contactId: string
  role?: string | null
  isPrimary?: boolean
  canSeeCompany?: boolean
}
```

**CompanyContactUpdate** (interface)
```typescript
interface CompanyContactUpdate {
  role?: string | null
  isPrimary?: boolean
  canSeeCompany?: boolean
  ended?: boolean
}
```

**CompanySuggestion** (interface)
```typescript
interface CompanySuggestion {
  key: string
  kind: "domain" | "name"
  domain?: string
  name: string
  people: number
  sample: string[]
  company?: Pick<Company, "id" | "name">
}
```

**CompanySuggestionChoice** (interface)
```typescript
interface CompanySuggestionChoice {
  key: string
  name?: string
  companyId?: string
}
```

**CompanySuggestionOutcome** (interface)
```typescript
interface CompanySuggestionOutcome {
  key: string | null
  companyId?: string
  name?: string
  created?: boolean
  linked?: number
  error?: { code: string; message: string; details?: Record<string, any> }
}
```

**CompanyMergeResult** (interface)
```typescript
interface CompanyMergeResult {
  companyId: string
  mergedFrom: string
  moved: { domains: number; people: number; facts: number }
  company: Company
}
```

**CompaniesApi** (interface)
```typescript
interface CompaniesApi {
  list(params?: Omit<CompanyListOptions, "orderBy">): Promise<{ items: Company[]; nextCursor: string | null }>
  get(companyId: string): Promise<Company | null>
  byDomain(domain: string): Promise<Company | null>
  forContact(contactId: string, opts?: { includeEnded?: boolean }): Promise<{ items: ContactCompany[]; nextCursor: null }>
  create(input: CompanyInput): Promise<CompanySaved>
  update(companyId: string, patch: Partial<CompanyInput>): Promise<CompanySaved | null>
  contacts: {
  list(companyId: string, params?: { limit?: number; cursor?: string; includeEnded?: boolean }): Promise<{ items: CompanyPerson[]; nextCursor: string | null } | null>
  add(companyId: string, input: CompanyContactInput): Promise<CompanyContact>
  update(companyId: string, contactId: string, patch: CompanyContactUpdate): Promise<CompanyContact | null>
  remove(companyId: string, contactId: string): Promise<boolean>
  }
}
```

**CompanyLinkSource** = `"staff" | "domain" | "suggestion" | (string & {})`

### config

**FieldOption** (interface)
```typescript
interface FieldOption {
  label: string
  value: string
}
```

**FieldDefinition** (interface)
```typescript
interface FieldDefinition {
  id: string
  label: string
  storageKey?: string
  type: FieldType
  options?: FieldOption[]
  required?: boolean
  col?: number
  placeholder?: string
  help?: string
  min?: number
  max?: number
  step?: number
  rows?: number
  autoGrow?: boolean
  accept?: string
  clearable?: boolean
  disabled?: boolean
  showIf?: { field: string; equals: unknown }
}
```

**ProofTypeDefinition** (interface)
```typescript
interface ProofTypeDefinition {
  id: string
  name: string
  description?: string
  category?: string
  active?: boolean
  group: boolean
  proofTypes?: ProofMechanism[]
  proofType?: ProofMechanism
  groupFields?: string[]
  proofFields?: string[]
  listFields?: Record<string, boolean>
  freeApps?: string[]
  apps?: string[]
  collection?: string
  action?: string
  bound?: 'soul'
  translations?: Record<string, string>
  hideProductTools?: boolean
}
```

**FieldType** = ``

**ProofMechanism** = ``

### contact

**Contact** (interface)
```typescript
interface Contact {
  id: string
  orgId: string
  userId: string | null
  firstName: string | null
  lastName: string | null
  displayName: string | null
  company: string | null
  companyId?: string | null
  email: string | null
  phone: string | null
  emails?: string[]
  phones?: string[]
  tags?: string[]
  source?: string | null
  notes?: string | null
  avatarUrl?: string | null
  locale?: string | null
  timezone?: string | null
  externalIds?: Record<string, any>
  comms?: CommsState
  customFields: ContactCustomFields
  createdAt: string
  updatedAt: string
  lastActivityAt?: string | null
  deletedAt: string | null
  erasedAt: string | null
}
```

**ContactDuplicatePair** (interface)
```typescript
interface ContactDuplicatePair {
  keep: Contact
  merge: Contact
  matchedOn: "email" | "phone"
}
```

**ContactMergeResult** (interface)
```typescript
interface ContactMergeResult {
  contactId: string
  mergedFrom: string
  moved: {
  login: boolean
  identities: number
  records?: number
  cases?: number
  threads?: number
  bookings?: number
  loyaltyMembers?: number
  assets?: number
  uploadTokens?: number
  aiSessions?: number
  messages?: number
  conversations?: number
  }
  contact: Contact
}
```

**ContactLinkLoginResult** (interface)
```typescript
interface ContactLinkLoginResult {
  contactId: string
  linked: boolean
  contact: Contact
}
```

**ContactsSettings** (interface)
```typescript
interface ContactsSettings {
  publicVisibleFields?: string[]
  publicEditableFields?: string[]
  publicCreate?: { rateLimit?: PublicCreateRateLimit; botCheck?: boolean }
  [key: string]: unknown
}
```

**ContactSet** (interface)
```typescript
interface ContactSet {
  where?: import('./query').QueryWhere
  q?: string
  ids?: string[]
  segmentId?: string
}
```

**ContactExportResult** (interface)
```typescript
interface ContactExportResult {
  filename: string
  contentType: string
  csv: string
  count: number
  truncated: boolean
}
```

**ContactBulkResult** (interface)
```typescript
interface ContactBulkResult {
  action: 'delete'
  matched: number
  done: number
  failed: number
}
```

**PublicContactUpsertResult** (interface)
```typescript
interface PublicContactUpsertResult {
  ok: boolean
  contactId: string
}
```

**UserSearchResult** (interface)
```typescript
interface UserSearchResult {
  user: {
  uid: string,
  displayName: string | null,
  email: string | null,
  phoneNumber: string | null,
  photoURL: string | null
  },
  contact: Contact | null
  existsAsContact: boolean
}
```

**ContactPublic** (interface)
```typescript
interface ContactPublic {
  id: string
  firstName?: string | null
  lastName?: string | null
  displayName?: string | null
  company?: string | null
  avatarUrl?: string | null
  locale?: string | null
  timezone?: string | null
  email?: string | null
  phone?: string | null
  externalIds?: Record<string, any>
  customFields?: ContactCustomFields
}
```

**PublicGetMyContactResult** (interface)
```typescript
interface PublicGetMyContactResult {
  ok: boolean; contact: ContactPublic | null
}
```

**PublicUpdateMyContactResult** (interface)
```typescript
interface PublicUpdateMyContactResult {
  ok: boolean; contact: ContactPublic
}
```

**CommMethodMeta** (interface)
```typescript
interface CommMethodMeta {
  pushEndpoint?: string
  p256dh?: string
  auth?: string
  phone?: string
  email?: string
  subjectType?: SubjectType
  subjectId?: string
  productId?: string
}
```

**CommMethod** (interface)
```typescript
interface CommMethod {
  id?: string
  type: ChannelName
  meta?: CommMethodMeta
  verified?: boolean
  suppressed?: boolean
  createdAt?: string
}
```

**Subscription** (interface)
```typescript
interface Subscription {
  id: string // canonical key derived from subject (opaque to clients)
  subjectType: SubjectType
  subjectId: string
  productId?: string | null
  contactId: string
  source?: string // e.g., 'api'
  createdAt?: string
  deletedAt?: string | null
}
```

**PreferenceEntry** (interface)
```typescript
interface PreferenceEntry {
  subjectType?: SubjectType | null
  subjectId?: string | null
  channels?: Partial<Record<ChannelName, boolean>>
  topics?: Record<string, boolean>
  topicsByChannel?: Partial<Record<ChannelName, Record<string, boolean>>>
  updatedAt?: string
}
```

**CommsState** (interface)
```typescript
interface CommsState {
  methods?: CommMethod[]
  subscriptions?: Subscription[]
  preferences?: Record<string, PreferenceEntry>
}
```

**FieldCondition** (interface)
```typescript
interface FieldCondition {
  targetFieldId: string   // The field whose value is tested
  operator: ConditionOperator
  value?: unknown         // Required for equals / not_equals / contains / not_contains / greater_than / less_than
}
```

**ContactSchemaProperty** (interface)
```typescript
interface ContactSchemaProperty {
  type: 'string' | 'number' | 'boolean' | 'array'
  title?: string
  description?: string
  format?: string
  enum?: string[]
  enumNames?: string[]
  default?: unknown
  minLength?: number
  maxLength?: number
  pattern?: string
  minimum?: number
  maximum?: number
  conditions?: FieldCondition[]
  showWhen?: 'all' | 'any'
}
```

**ContactUiSchemaEntry** (interface)
```typescript
interface ContactUiSchemaEntry {
  'ui:disabled'?: true
  'ui:placeholder'?: string
  'ui:help'?: string
  'ui:widget'?: string
  'ui:options'?: {
  rows?: number        // textarea: number of visible rows
  accept?: string      // file: accepted MIME types
  label?: boolean      // checkbox: show inline label
  [key: string]: unknown
  }
  [key: string]: unknown
}
```

**ContactSchemaResult** (interface)
```typescript
interface ContactSchemaResult {
  schema: {
  type: 'object'
  required?: string[]
  properties: Record<string, ContactSchemaProperty>
  }
  uiSchema: Record<string, ContactUiSchemaEntry>
  fieldOrder: string[]
  settings: Record<string, unknown>
  styling: Record<string, unknown>
}
```

**ContactCustomFields** = `Record<string, any>`

**ContactInput** = `Partial<Omit<`

**ContactMergeErrorCode** = ``

**ContactExportColumn** = `string | { field: string`

**PublicContactUpsertInput** = `Partial<`

**ContactPatch** = `Partial<`

**ChannelName** = `import('./broadcasts').BroadcastChannel`

**SubjectType** = `'product' | 'proof' | 'batch'`

**ConditionOperator** = ``

### containers

**Container** (interface)
```typescript
interface Container {
  id: string
  collectionId: string
  containerType: string
  ref?: string
  name?: string
  description?: string
  status: ContainerStatus
  metadata?: Record<string, any>
  parentContainerId?: string
  fixed?: boolean
  children?: Container[]
  items?: ContainerItem[]
  createdAt: string
  updatedAt: string
}
```

**ContainerItem** (interface)
```typescript
interface ContainerItem {
  id: string
  containerId: string
  collectionId?: string
  itemType: ContainerItemType
  itemId: string
  productId?: string
  proofId?: string
  itemUid?: string | null
  addedAt: string
  removedAt?: string
  metadata?: Record<string, any>
}
```

**ContainerInput** (interface)
```typescript
interface ContainerInput {
  containerType: string
  ref?: string
  name?: string
  description?: string
  status?: ContainerStatus
  metadata?: Record<string, any>
  parentContainerId?: string
  fixed?: boolean
}
```

**ContainerUpdateInput** (interface)
```typescript
interface ContainerUpdateInput {
  containerType?: string
  ref?: string
  name?: string
  description?: string
  status?: ContainerStatus
  metadata?: Record<string, any>
  parentContainerId?: string | null
  fixed?: boolean
}
```

**AddContainerItemsInput** (interface)
```typescript
interface AddContainerItemsInput {
  items: Array<{
  itemType: ContainerItemType
  itemId: string
  productId?: string
  proofId?: string
  metadata?: Record<string, any>
  }>
}
```

**RemoveContainerItemsInput** (interface)
```typescript
interface RemoveContainerItemsInput {
  ids: string[]
}
```

**AddContainerItemsResult** (interface)
```typescript
interface AddContainerItemsResult {
  items: ContainerItem[]
}
```

**RemoveContainerItemsResult** (interface)
```typescript
interface RemoveContainerItemsResult {
  success: true
  removedCount: number
}
```

**ContainerGetOptions** (interface)
```typescript
interface ContainerGetOptions {
  tree?: boolean
  treeDepth?: number
  includeContents?: boolean
}
```

**ContainerStatus** = `'active' | 'archived' | string`

**ContainerItemType** = `'tag' | 'proof'`

**PublicListContainersOptions** = `Omit<ContainerListOptions, 'status' | 'ref'>`

### conversationExtensions

**ConversationExtensionWhen** (interface)
```typescript
interface ConversationExtensionWhen {
  channels?: ConversationExtensionChannel[]
  contact?: boolean
  about?: string[]
}
```

**ConversationPanelDeclaration** (interface)
```typescript
interface ConversationPanelDeclaration {
  id: string
  title: string
  function: string
  when?: ConversationExtensionWhen
}
```

**ConversationActionDeclaration** (interface)
```typescript
interface ConversationActionDeclaration {
  id: string
  label: string
  view?: string
  path?: string
  icon?: string
  when?: ConversationExtensionWhen
}
```

**ConversationActionOptions** (interface)
```typescript
interface ConversationActionOptions {
  conversationId: string
  contactId?: string
  aboutType?: string
  aboutId?: string
}
```

**ConversationReplySuggester** (interface)
```typescript
interface ConversationReplySuggester {
  function: string
  label?: string
  when?: ConversationExtensionWhen
}
```

**AppManifestConversations** (interface)
```typescript
interface AppManifestConversations {
  panels?: ConversationPanelDeclaration[]
  actions?: ConversationActionDeclaration[]
  suggestReply?: ConversationReplySuggester
}
```

**ConversationForApp** (interface)
```typescript
interface ConversationForApp {
  id: string
  contactId: string | null
  address: string | null
  inboxId: string | null
  channel: ConversationExtensionChannel | null
  subject: string | null
  status: 'open' | 'snoozed' | 'closed' | 'spam'
  about: { type: string; id: string; appId?: string } | null
  links: Array<{ type: string; id: string; appId?: string }>
}
```

**ConversationPanelInput** (interface)
```typescript
interface ConversationPanelInput {
  panel: string
  conversation: ConversationForApp
  action?: AdminCardActionInput
}
```

**ConversationTurn** (interface)
```typescript
interface ConversationTurn {
  direction: 'in' | 'out'
  from: 'customer' | 'business' | 'assistant'
  channel: string
  subject?: string
  text: string
  at: string | null
}
```

**ConversationSuggestInput** (interface)
```typescript
interface ConversationSuggestInput {
  conversation: ConversationForApp
  thread: ConversationTurn[]
}
```

**ConversationSuggestion** (interface)
```typescript
interface ConversationSuggestion {
  text: string
  sources?: Array<{ title: string; url?: string }>
  why?: string
  needsPerson?: boolean
}
```

**PersonPanelDeclaration** (interface)
```typescript
interface PersonPanelDeclaration {
  id: string
  title: string
  on: 'contact' | 'contact'[]
  function: string
  tab?: boolean | string
}
```

**PersonPanelInput** (interface)
```typescript
interface PersonPanelInput {
  panel: string
  contact: { id: string; userId: string | null }
  conversation: ConversationForApp | null
  action?: AdminCardActionInput
  list?: { limit: number; cursor: string | null }
}
```

**PersonPanelListPage** (interface)
```typescript
interface PersonPanelListPage {
  items: AdminCardItem[]
  nextCursor?: string | null
}
```

**PersonPanel** (interface)
```typescript
interface PersonPanel {
  appId: string
  id: string
  title: string
  tab?: string
  payload?: AdminCardPayload
  problem?: 'slow' | 'failed'
}
```

**ConversationExtensionChannel** = `'email' | 'sms' | 'whatsapp' | 'chat'`

### crate

**CrateItem** (interface)
```typescript
interface CrateItem {
  id: string                      // Item ID (tag ID)
  codeId: string                  // Code identifier
  batchId?: string                // Batch identifier
  productId?: string              // Product identifier
  claimId?: string                // Claim identifier
  productName?: string            // Product name
  productGtin?: string            // Product GTIN
  productImage?: string           // Product image URL
  data?: Record<string, any>      // Additional item data
}
```

**Crate** (interface)
```typescript
interface Crate {
  id: string                      // Crate ID
  items?: CrateItem[]             // Array of items in the crate
  deleted?: boolean               // Whether the crate is soft-deleted
  deletedAt?: string | null       // ISO 8601 timestamp when deleted
}
```

**CrateInput** (interface)
```typescript
interface CrateInput {
  items?: CrateItem[]             // Initial items for the crate
  [key: string]: any              // Additional fields
}
```

**CrateUpdateInput** (interface)
```typescript
interface CrateUpdateInput {
  items?: CrateItem[]             // Updated items
  [key: string]: any              // Additional fields
}
```

### dpp

**DppRegistry** (interface)
```typescript
interface DppRegistry {
  environment: DppEnvironment
  label: string
  practice: boolean
  portal: string | null
  clientId: string | null
  kid: string | null
  alg: string | null
  orgIdentifier: string | null
  hasKey: boolean
  publicPem: string | null
  publicJwk: { kty: string; crv: string; x: string; y: string } | null
  thumbprint: string | null
  keyCreatedAt: string | null
  lastCheck: { ok: boolean; at: string; message: string; status?: number | null } | null
  ready: boolean
  nextStep: DppRegistryNextStep
}
```

**SetDppRegistryInput** (interface)
```typescript
interface SetDppRegistryInput {
  clientId?: string | null
  kid?: string | null
  orgIdentifier?: string | null
}
```

**DppRegistryProductGroup** (interface)
```typescript
interface DppRegistryProductGroup {
  code: string
  label: string
  productSubGroups: { code: string; label: string }[]
}
```

**DppRegistryCheckResult** (interface)
```typescript
interface DppRegistryCheckResult {
  registry: DppRegistry
  productGroups: DppRegistryProductGroup[]
}
```

**DppViewFields** (interface)
```typescript
interface DppViewFields {
  pub: string[]
  res1: string[]
  res2: string[]
  res3: string[]
}
```

**DppGroup** (interface)
```typescript
interface DppGroup {
  productGroup: string
  label: string
  subGroups: {
  productSubGroup: string
  label: string
  fields: DppViewFields
  required: DppViewFields
  }[]
}
```

**DppPassportCheck** (interface)
```typescript
interface DppPassportCheck {
  ready: boolean
  missing: Partial<DppViewFields>
  problem?: string
}
```

**DppRegistration** (interface)
```typescript
interface DppRegistration {
  status: "processing" | "registered" | "rejected" | "not-sent" | "error"
  taskId?: string
  submittedAt?: string
  correlationId?: string | null
  registryId?: string | null
  registeredAt?: string
  problems?: { code: string; message: string }[] | null
  checkedAt?: string
}
```

**DppPassport** (interface)
```typescript
interface DppPassport {
  id: string
  url: string
  status: "active" | "withdrawn"
  productGroup: string
  productSubGroup: string | null
  granularity: DppGranularity
  modelIdentifier: string | null
  batchIdentifier: string | null
  productId: string | null
  batchId: string | null
  proofId: string | null
  public: DppFields
  restricted: DppFields
  version: number
  contentUpdatedAt: string | null
  registration: Partial<Record<DppEnvironment, DppRegistration>>
  check: DppPassportCheck
  createdAt: string
  updatedAt: string
}
```

**DppPassportInput** (interface)
```typescript
interface DppPassportInput {
  productGroup?: string
  productSubGroup?: string | null
  granularity?: DppGranularity
  modelIdentifier?: string | null
  batchIdentifier?: string | null
  productId?: string | null
  batchId?: string | null
  proofId?: string | null
  public?: DppFields | null
  restricted?: DppFields | null
}
```

**DppPassportSaveResult** (interface)
```typescript
interface DppPassportSaveResult {
  passport: DppPassport
  changed: boolean
}
```

**DppPassportBulkResult** (interface)
```typescript
interface DppPassportBulkResult {
  results: (
  | { index: number; ok: true; id: string; url: string; created: boolean; changed: boolean; version: number; check: DppPassportCheck }
  | { index: number; ok: false; errorCode: string; errorText: string }
  )[]
  created: number
  changed: number
  unchanged: number
  failed: number
}
```

**DppPassportVersion** (interface)
```typescript
interface DppPassportVersion {
  version: number
  savedAt: string
  savedBy: string | null
}
```

**DppRegisterResult** (interface)
```typescript
interface DppRegisterResult {
  tasks: {
  taskId: string
  environment: DppEnvironment
  productGroup: string
  productSubGroup: string | null
  passportIds: string[]
  estimated: string | null
  status?: string
  outcome?: DppTaskOutcome | null
  passports?: ({ id: string } & Partial<DppRegistration>)[]
  }[]
  skipped: { id: string; reason: string; missing?: Partial<DppViewFields>; registryId?: string }[]
}
```

**DppTaskOutcome** (interface)
```typescript
interface DppTaskOutcome {
  outcomeResult: "SUCCEEDED" | "FAILED"
  outcomeMessage?: { code: string; message: string }
}
```

**DppTask** (interface)
```typescript
interface DppTask {
  taskId: string
  environment: DppEnvironment
  status: string | null
  outcome: DppTaskOutcome | null
  passportIds: string[]
  createdAt: string
  checkedAt: string | null
}
```

**DppTaskRefreshResult** (interface)
```typescript
interface DppTaskRefreshResult {
  taskId: string
  status: string | null
  outcome: DppTaskOutcome | null
  processingInfo: { submittedItems: number; compliantItems: number; nonCompliantItems: number } | null
  passports: ({ id: string } & Partial<DppRegistration>)[]
}
```

**DppDocument** (interface)
```typescript
interface DppDocument {
  digitalProductPassportId: string
  uniqueProductIdentifier: string
  granularity: string
  dppStatus: string
  lastUpdate: string
  contentSpecificationIds: string[]
  [field: string]: unknown
}
```

**DppEnvironment** = `"acc" | "prod" | "practice" | "local" | (string & {})`

**DppGranularity** = `"item" | "batch" | "model"`

**DppRegistryNextStep** = `"make-key" | "enter-service-account" | "enter-organisation-id" | "check" | "enrol-practice" | null`

**DppFields** = `Record<string, unknown>`

### error

**ErrorResponse** (interface)
```typescript
interface ErrorResponse {
  code: number
  errorCode?: string
  message: string
  details?: Record<string, any>
}
```

### facets

**FacetDefinition** (interface)
```typescript
interface FacetDefinition {
  id?: string
  collectionId?: string | null
  key: string
  name: string
  description?: string | null
  namespace?: string | null
  cardinality?: "single" | "multi"
  kind?: "system" | "custom"
  hierarchical?: boolean
  reserved?: boolean
  enabled?: boolean
  sortOrder?: number | null
  config?: Record<string, JsonValue>
  createdAt?: string
  updatedAt?: string
  deletedAt?: string | null
  values?: FacetValue[]
}
```

**FacetValue** (interface)
```typescript
interface FacetValue {
  id?: string
  collectionId?: string | null
  facetDefinitionId?: string
  facetKey: string
  key: string
  slug?: string | null
  name: string
  shortName?: string | null
  description?: string | null
  color?: string | null
  icon?: string | null
  image?: Record<string, JsonValue> | null
  metadata?: Record<string, JsonValue>
  sortOrder?: number | null
  parentValueId?: string | null
  parentValueKey?: string | null
  enabled?: boolean
  createdAt?: string
  updatedAt?: string
  deletedAt?: string | null
  count?: number
}
```

**FacetDefinitionWriteInput** (interface)
```typescript
interface FacetDefinitionWriteInput {
  key?: string
  name: string
  description?: string | null
  namespace?: string | null
  cardinality?: "single" | "multi"
  kind?: "system" | "custom"
  hierarchical?: boolean
  reserved?: boolean
  enabled?: boolean
  sortOrder?: number | null
  config?: Record<string, JsonValue>
}
```

**FacetValueWriteInput** (interface)
```typescript
interface FacetValueWriteInput {
  key?: string
  slug?: string | null
  name: string
  shortName?: string | null
  description?: string | null
  color?: string | null
  icon?: string | null
  image?: Record<string, JsonValue> | null
  metadata?: Record<string, JsonValue>
  sortOrder?: number | null
  parentValueKey?: string | null
  enabled?: boolean
}
```

**FacetValueResult** (interface)
```typescript
interface FacetValueResult {
  facet: FacetDefinition
  item: FacetValue
}
```

**FacetCountsInput** (interface)
```typescript
interface FacetCountsInput {
  facetKeys?: string[]
  includeEmpty?: boolean
  includeDeleted?: boolean
  namespace?: string | null
  q?: string
  createdAt?: DateRange
  updatedAt?: DateRange
  filter?: ProductSearchOptions["filter"] & {
  facetEquals?: Record<string, JsonValue | JsonValue[]>
  }
}
```

**FacetBucket** (interface)
```typescript
interface FacetBucket {
  facetKey: string
  valueKey: string
  name?: string
  count: number
}
```

**FacetListOptions** (interface)
```typescript
interface FacetListOptions {
  includeDeleted?: boolean
  kind?: "system" | "custom"
  reserved?: boolean
  namespace?: string
}
```

**PublicFacetListOptions** (interface)
```typescript
interface PublicFacetListOptions {
  namespace?: string
}
```

**FacetGetOptions** (interface)
```typescript
interface FacetGetOptions {
  includeValues?: boolean
  includeDeleted?: boolean
}
```

**FacetValueGetOptions** (interface)
```typescript
interface FacetValueGetOptions {
  includeDeleted?: boolean
}
```

**FacetListResult** = `ListResult<FacetDefinition>`

**FacetNamespaceListResult** = `ListResult<string>`

### files

**PutFileInput** (interface)
```typescript
interface PutFileInput {
  name: string
  text?: string
  base64?: string
  json?: unknown
  contentType?: string
  ttl?: FileTtl
  appId?: string
}
```

**FetchFileInput** (interface)
```typescript
interface FetchFileInput {
  url: string
  ttl?: FileTtl
  maxAge?: FileTtl
  force?: boolean
  appId?: string
}
```

**ExtractFileInput** (interface)
```typescript
interface ExtractFileInput {
  variant: FileExtractVariant
  schema?: Record<string, any>
  prompt?: string
  force?: boolean
}
```

**ExtractFileResult** (interface)
```typescript
interface ExtractFileResult {
  ok: true
  file: AdminAsset
  text?: string
  data?: any
  cached: boolean
}
```

**ReadFileResult** (interface)
```typescript
interface ReadFileResult {
  ok: true
  text?: string
  base64?: string
  contentType: string | null
  size: number
}
```

**FileLinkResult** (interface)
```typescript
interface FileLinkResult {
  ok: true
  url: string
  expiresAt?: string
  permanent?: boolean
}
```

**FileTtl** = ``${number}h` | `${number}d` | number`

**FileExtractVariant** = `"text" | "markdown" | "ocr" | "json"`

### form

**FormEnvelope** (interface)
```typescript
interface FormEnvelope {
  id: string
  collectionId: string
  createdAt: string
  updatedAt: string
  deleted?: true
  deletedAt?: string
}
```

### functionCalls

**ServerFunctionPage<T>** (interface)
```typescript
interface ServerFunctionPage<T> {
  items: T[]
  nextCursor: string | null
}
```

**ServerFunctionContactInput** (interface)
```typescript
interface ServerFunctionContactInput {
  email?: string
  phone?: string
  firstName?: string | null
  lastName?: string | null
  displayName?: string | null
  company?: string | null
  locale?: string | null
  timezone?: string | null
  avatarUrl?: string | null
  notes?: string | null
  tags?: string[]
  customFields?: Record<string, unknown>
  externalIds?: Record<string, unknown>
}
```

**ServerFunctionContactSearch** (interface)
```typescript
interface ServerFunctionContactSearch {
  q?: string
  email?: string
  phone?: string
  userId?: string
  tags?: string[]
  tagsAll?: string[]
  source?: string
  limit?: number
  cursor?: string
}
```

**ServerFunctionAllContacts** (interface)
```typescript
interface ServerFunctionAllContacts {
  get(contactId: string): Promise<ServerFunctionContact | null>
  list(params?: { limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionContact>>
  search(params?: ServerFunctionContactSearch): Promise<ServerFunctionPage<ServerFunctionContact>>
  lookup(by: { email: string } | { phone: string }): Promise<ServerFunctionContact | null>
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  create(input: ServerFunctionContactInput): Promise<ServerFunctionContact>
  update(contactId: string, patch: ServerFunctionContactInput): Promise<ServerFunctionContact | null>
  remove(contactId: string): Promise<boolean>
}
```

**ServerFunctionCompanyReads** (interface)
```typescript
interface ServerFunctionCompanyReads {
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  suggestions(params?: { limit?: number; cursor?: string; minPeople?: number }): Promise<ServerFunctionPage<CompanySuggestion>>
}
```

**ServerFunctionAssetShares** (interface)
```typescript
interface ServerFunctionAssetShares {
  mine(): Promise<ServerFunctionPage<AssetShareSummary> & { count: number }>
  open(token: string): Promise<AssetShareView>
  download(token: string, opts: { assetId: string }): Promise<{ url: string; name: string }>
  list(params?: Omit<AssetShareListOptions, 'collectionId'>): Promise<ServerFunctionPage<AssetShare> & { count: number }>
  get(shareId: string): Promise<AssetShare>
  create(input: AssetShareInput): Promise<AssetShare>
  update(shareId: string, patch: Partial<AssetShareInput>): Promise<AssetShare>
  revoke(shareId: string): Promise<AssetShare>
}
```

**ServerFunctionUserGroup** (interface)
```typescript
interface ServerFunctionUserGroup {
  id: string
  key: string | null
  name: string | null
  members: string[]
  createdAt?: string
  updatedAt?: string
}
```

**ServerFunctionUserGroups** (interface)
```typescript
interface ServerFunctionUserGroups {
  members(keys?: string[]): Promise<Array<{ userId: string; name: string | null; email: string | null; userGroups: string[] }>>
  list(params?: { limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionUserGroup>>
  get(idOrKey: string): Promise<ServerFunctionUserGroup | null>
  ofUser(userId: string): Promise<UserGroupRef[]>
  history(params?: Omit<UserGroupHistoryOptions, 'cursor'>): Promise<UserGroupChange[]>
  addMember(idOrKey: string, userId: string): Promise<ServerFunctionUserGroup | null>
  removeMember(idOrKey: string, userId: string): Promise<ServerFunctionUserGroup | null>
}
```

**ServerFunctionChannel** (interface)
```typescript
interface ServerFunctionChannel {
  channel: 'email' | 'sms' | 'whatsapp'
  to: string | null
  ok: boolean
  why: 'no_address' | 'opted_out' | 'blocked' | 'not_set_up' | 'no_opt_in' | null
  templateOnly?: boolean
  window?: { open: boolean; until: string | null }
}
```

**ServerFunctionComms** (interface)
```typescript
interface ServerFunctionComms {
  preferences(contactId: string): Promise<{
  channels: Record<string, boolean>
  topics: Record<string, boolean>
  topicsByChannel?: Record<string, Record<string, boolean>>
  updatedAt: string | null
  } | null>
  channels(contactId: string): Promise<{ channels: ServerFunctionChannel[]; pick: 'email' | 'sms' | 'whatsapp' | null } | null>
}
```

**ServerFunctionTeamMessage** (interface)
```typescript
interface ServerFunctionTeamMessage {
  to?: 'team' | { userGroup: string } | { userId: string }
  message?: { subject: string; body: string }
  templateId?: string
  props?: Record<string, unknown>
  ref?: string
}
```

**ServerFunctionTeam** (interface)
```typescript
interface ServerFunctionTeam {
  notify(input: ServerFunctionTeamMessage): Promise<ServerFunctionTeamResult>
}
```

**ServerFunctionCaseEntry** (interface)
```typescript
interface ServerFunctionCaseEntry {
  id: string
  caseId: string
  kind: 'change' | 'note' | 'update'
  visibility: 'staff' | 'customer'
  byType: 'staff' | 'customer' | 'app' | 'system' | null
  by?: string | null
  appId?: string
  key?: string
  createdAt: string
  data: Record<string, unknown>
  existing?: true
}
```

**ServerFunctionCaseFilters** (interface)
```typescript
interface ServerFunctionCaseFilters {
  status?: string
  category?: string
  priority?: string | number
  assignedTo?: string
  contactId?: string
  companyId?: string
  productId?: string
  proofId?: string
  ref?: string
  customId?: string
  sourceSystem?: string
  createdAt?: CaseDates
  updatedAt?: CaseDates
  closedAt?: CaseDates
  dueAt?: CaseDates
  overdue?: boolean | 'true'
  dataFilter?: Record<string, string | string[]>
  ownerFilter?: Record<string, string | string[]>
  adminFilter?: Record<string, string | string[]>
  q?: string
  qFields?: string
  orderBy?: string
  limit?: number
  cursor?: string
  [filter: string]: unknown
}
```

**ServerFunctionCases** (interface)
```typescript
interface ServerFunctionCases {
  create(input: CaseInput): Promise<ServerFunctionCase>
  get(caseId: string): Promise<ServerFunctionCase | null>
  update(
  caseId: string,
  patch: Omit<CaseUpdateInput, 'ifRev' | 'entries'> & { ifRev?: never; entries?: never },
  opts?: { ifRev?: number; entries?: ServerFunctionCaseEntryInput[] },
  ): Promise<ServerFunctionCase | null>
  query(params?: ServerFunctionCaseFilters): Promise<ServerFunctionPage<ServerFunctionCase> & { count: number }>
  entries(caseId: string, params?: CaseEntryListOptions): Promise<ServerFunctionPage<ServerFunctionCaseEntry> | null>
  addEntry(caseId: string, entry: ServerFunctionCaseEntryInput): Promise<ServerFunctionCaseEntry | null>
  aggregate(params?: AggregateInput): Promise<AggregateResult>
  summary(params?: CaseSummaryInput): Promise<CaseSummaryResult>
  erase(caseId: string, opts?: EraseCaseInput): Promise<ServerFunctionCase | null>
}
```

**ServerFunctionThreadFilters** (interface)
```typescript
interface ServerFunctionThreadFilters {
  visibility?: 'public' | 'owner' | 'admin'
  status?: string
  slug?: string
  authorId?: string
  productId?: string
  proofId?: string
  parentType?: string
  parentId?: string
  parentIds?: string[]
  tag?: string
  contactId?: string
  companyId?: string
  includeDeleted?: boolean
  sort?: string
  limit?: number
  cursor?: string
}
```

**ServerFunctionThreads** (interface)
```typescript
interface ServerFunctionThreads {
  create(input: ThreadInput): Promise<ServerFunctionThread>
  get(threadId: string): Promise<ServerFunctionThread | null>
  list(params?: ServerFunctionThreadFilters): Promise<ServerFunctionPage<ServerFunctionThread> & { count: number }>
  update(threadId: string, patch: ThreadUpdateInput): Promise<ServerFunctionThread | null>
  reply(threadId: string, reply: ReplyInput): Promise<ServerFunctionThread | null>
  removeReply(threadId: string, replyId: string): Promise<ServerFunctionThread | null>
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  aggregate(params?: AggregateInput): Promise<AggregateResult>
  remove(threadId: string): Promise<boolean>
}
```

**ServerFunctionConversationMessage** (interface)
```typescript
interface ServerFunctionConversationMessage {
  id: string
  conversationId: string | null
  contactId: string | null
  direction: 'in' | 'out'
  channel: string
  author: { type: string; id: string | null }
  appId: string | null
  subject: string | null
  snippet: string | null
  text: string | null
  attachments: Array<{ filename: string; contentType: string; size: number | null }>
  status: string | null
  createdAt: string | Date
  [field: string]: unknown
}
```

**ServerFunctionConversations** (interface)
```typescript
interface ServerFunctionConversations {
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  about(record: { type: string; id: string; limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionConversationMessage>>
}
```

**ServerFunctionReplies** (interface)
```typescript
interface ServerFunctionReplies {
  get(messageId: string): Promise<ServerFunctionReply | null>
  list(record: { type: string; id: string; limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionReply>>
  file(messageId: string, index: number, opts?: { ttl?: string | number }): Promise<({ id: string } & Record<string, any>) | null>
}
```

**ServerFunctionContact** = `Omit<Contact, 'comms'> & { id: string`

**ServerFunctionTeamResult** = ``

**ServerFunctionCase** = `AdminAppCase & {`

**ServerFunctionThread** = `Omit<AdminAppThread, 'admin' | 'owner' | 'authorId'> & Partial<Pick<AdminAppThread, 'admin' | 'owner' | 'authorId'>>`

### headless

**AppDataField** (interface)
```typescript
interface AppDataField {
  type: AppDataFieldType;
  label?: string;
  description?: string;
  required?: boolean;
  localized?: boolean;
  zone?: 'data' | 'owner' | 'admin';
  public?: boolean;
  to?: string;
  options?: string[];
  list?: string;
  unit?: 'money' | 'minutes' | 'hours' | 'days' | 'percent';
  currencyField?: string;
  personal?: boolean;
  report?: boolean;
}
```

**AppValueListValue** (interface)
```typescript
interface AppValueListValue {
  code: string;
  label?: string;
  active?: boolean;
}
```

**AppValueList** (interface)
```typescript
interface AppValueList {
  label: string;
  description?: string;
  values: AppValueListValue[];
  editable?: boolean;
  public?: boolean;
}
```

**AppDataType** (interface)
```typescript
interface AppDataType {
  description: string;
  storage: AppDataStorage;
  visibility?: 'public' | 'owner' | 'admin';
  anchors?: Array<'product' | 'variant' | 'batch' | 'proof' | 'contact'>;
  fields: Record<string, AppDataField>;
  listing?: { sort?: string[]; filters?: string[] };
  examples?: Array<Record<string, unknown>>;
  read?: { list?: string; get?: string; notes?: string };
  since?: string;
  title?: string;
  label?: string;
  sublabel?: string;
  activeField?: string;
  orderField?: string;
  small?: boolean;
  setup?: boolean;
  checked?: boolean;
}
```

**AppDataAction** (interface)
```typescript
interface AppDataAction {
  description: string;
  function: string;
  body?: Record<string, any>;
  input?: Record<string, any>;
  output?: Record<string, any>;
  signIn: AppActionSignIn;
  refusals?: Record<string, string>;
  since?: string;
}
```

**AppDataDeclaration** (interface)
```typescript
interface AppDataDeclaration {
  schemaVersion: string;
  types: Record<string, AppDataType>;
  actions?: Record<string, AppDataAction>;
  lists?: Record<string, AppValueList>;
}
```

**AppHeadlessDeclaration** (interface)
```typescript
interface AppHeadlessDeclaration {
  purpose: string;
  categories: HeadlessCategory[];
  primaryTypes: string[];
  editedIn: { label: string; adminPath?: string; notes?: string };
  render?: { guidance?: string; seo?: HeadlessSeoHelper[] };
}
```

**AppDataFieldType** = ``

**AppDataStorage** = ``

**AppActionSignIn** = `'required' | 'optional' | 'none'`

**HeadlessCategory** = ``

**HeadlessSeoHelper** = ``

### iframeResponder

**CachedData** (interface)
```typescript
interface CachedData {
  collection?: Collection;
  product?: Product;
  proof?: Proof;
  user?: {
  uid: string;
  email?: string;
  displayName?: string;
  accountData?: Record<string, any>;
  } | null;
  apps?: AppConfig[];
}
```

**IframeResponderOptions** (interface)
```typescript
interface IframeResponderOptions {
  collectionId: string;
  appId: string;
  productId?: string;
  proofId?: string;
  version?: string;
  appUrl?: string;
  initialPath?: string;
  params?: Record<string, string>;
  isAdmin?: boolean;
  cache?: CachedData;
  onAuthLogin?: (
  token: string,
  user: any,
  accountData?: Record<string, any>
  ) => Promise<void>;
  onAuthLogout?: () => Promise<void>;
  onRouteChange?: (path: string, state: Record<string, string>) => void;
  onNavigable?: (info: { views: string[]; chrome: 'none' | 'full' }) => void;
  onNavigateResult?: (result: { ok: boolean; view: string | null; path: string | null; reason?: string }) => void;
  autoHeight?: boolean | { minHeight?: number };
  onResize?: (height: number) => void;
  onError?: (error: Error) => void;
  onReady?: () => void;
}
```

**RouteChangeMessage** (interface)
```typescript
interface RouteChangeMessage {
  type: 'smartlinks-route-change';
  path: string;
  context: Record<string, string>;
  state: Record<string, string> & {
  parentPath?: string;
  };
  appId?: string;
}
```

**SmartlinksIframeMessage** (interface)
```typescript
interface SmartlinksIframeMessage {
  _smartlinksIframeMessage: true;
  type:
  | 'smartlinks:resize'
  | 'smartlinks:redirect'
  | 'smartlinks:authkit:login'
  | 'smartlinks:authkit:logout'
  | 'smartlinks:authkit:redirect'
  | 'smartlinks:navigable'
  | 'smartlinks:navigate-result'
  | 'smartlinks:open-app';
  payload: Record<string, any>;
  messageId?: string;
}
```

**ProxyRequest** (interface)
```typescript
interface ProxyRequest {
  _smartlinksProxyRequest: true;
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: any;
  headers?: Record<string, string>;
}
```

**CustomProxyRequest** (interface)
```typescript
interface CustomProxyRequest {
  _smartlinksProxyRequest: true;
  _smartlinksCustomProxyRequest: true;
  id: string;
  request: 'REDIRECT' | string;
  params: Record<string, any>;
}
```

**ProxyResponse** (interface)
```typescript
interface ProxyResponse {
  _smartlinksProxyResponse: true;
  id: string;
  data?: any;
  error?: string;
  statusCode?: number;
  errorBody?: any;
}
```

**ProxyStreamRequest** (interface)
```typescript
interface ProxyStreamRequest {
  _smartlinksProxyStreamRequest: true;
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: any;
  headers?: Record<string, string>;
}
```

**ProxyStreamAbortMessage** (interface)
```typescript
interface ProxyStreamAbortMessage {
  _smartlinksProxyStreamAbort: true;
  id: string;
}
```

**ProxyStreamMessage** (interface)
```typescript
interface ProxyStreamMessage {
  _smartlinksProxyStream: true;
  id: string;
  phase: 'open' | 'event' | 'end' | 'error';
  data?: any;
  error?: string;
  status?: number;
}
```

**UploadStartMessage** (interface)
```typescript
interface UploadStartMessage {
  _smartlinksProxyUpload: true;
  phase: 'start';
  id: string;
  fields: [string, string][];
  fileInfo: { type?: string; name?: string; key?: string };
  path: string;
  headers?: Record<string, string>;
}
```

**UploadChunkMessage** (interface)
```typescript
interface UploadChunkMessage {
  _smartlinksProxyUpload: true;
  phase: 'chunk';
  id: string;
  seq: number;
  chunk: ArrayBuffer;
}
```

**UploadEndMessage** (interface)
```typescript
interface UploadEndMessage {
  _smartlinksProxyUpload: true;
  phase: 'end';
  id: string;
}
```

**UploadAckMessage** (interface)
```typescript
interface UploadAckMessage {
  _smartlinksProxyUpload: true;
  phase: 'ack';
  id: string;
  seq: number;
}
```

**UploadDoneMessage** (interface)
```typescript
interface UploadDoneMessage {
  _smartlinksProxyUpload: true;
  phase: 'done';
  id: string;
  ok: boolean;
  data?: any;
  error?: string;
}
```

**UploadMessage** = ``

### integrations

**FieldMapping** (interface)
```typescript
interface FieldMapping {
  targetPath: string
  sourcePath?: string
  transformType: TransformType
  transformExpression?: string
}
```

**FlowConnectionAuth** (interface)
```typescript
interface FlowConnectionAuth {
  method: FlowAuthMethod
  headerName?: string
  credentialRef?: string
}
```

**FlowConnection** (interface)
```typescript
interface FlowConnection {
  baseUrl?: string
  sendEndpoint?: string
  fetchEndpoint?: string
  defaultHeaders?: Record<string, string>
  auth?: FlowConnectionAuth
}
```

**FlowConnectorRef** (interface)
```typescript
interface FlowConnectorRef {
  appId: string
  preset?: string
  settings?: Record<string, unknown>
}
```

**EventMappingRule** (interface)
```typescript
interface EventMappingRule {
  id?: string
  match?: { types?: string[]; interactionIds?: string[]; outcomes?: string[]; appIds?: string[] }
  event: string
  attributes?: Record<string, string | number | boolean | { path: string; default?: unknown } | { value: unknown }>
}
```

**EventMapping** (interface)
```typescript
interface EventMapping {
  rules: EventMappingRule[]
  unmatched?: 'skip' | 'passthrough'
}
```

**IntegrationFlowConfig** (interface)
```typescript
interface IntegrationFlowConfig {
  signing?: { credentialRef: string; previousCredentialRef?: string }
  identity?: { policy?: IdentityPolicy; hashKeyCredentialRef?: string }
  eventMapping?: EventMapping
  envelopeFormat?: 'cloudevents'
  connection?: FlowConnection
  fieldMappings?: FieldMapping[]
  connector?: FlowConnectorRef
  [key: string]: any
}
```

**IntegrationFlow** (interface)
```typescript
interface IntegrationFlow {
  id: string
  collectionId: string
  appId: string
  direction: FlowDirection
  name: string
  status: FlowStatus
  eventTypes: string[]
  schedule: string | null
  sourceEntity: FlowSourceEntity | string | null
  targetEntity: FlowTargetEntity | string | null
  config: IntegrationFlowConfig
  createdBy: string | null
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
  lastRunAt?: string | null
  lastRunStatus?: string | null
  lastRunError?: string | null
  lastRunCount?: number | null
  lastPollAt?: string | null
  lastCursor?: string | null
  totalSynced?: number | null
  circuitOpenedAt?: string | null
  circuitProbeAt?: string | null
  circuitReason?: string | null
}
```

**FailedRecord** (interface)
```typescript
interface FailedRecord {
  id: string
  entityId?: string | null
  externalId?: string
  status: 'failed' | 'dead'
  attempts: number
  nextAttemptAt?: string | null
  lastError?: string | null
  updatedAt?: string
}
```

**FlowHealth** (interface)
```typescript
interface FlowHealth {
  flowId: string
  name: string
  direction: FlowDirection
  status: FlowStatus
  paused: { since: string; nextCheckAt: string | null; reason: string | null } | null
  running: { runId: string; startedAt: string; heartbeatAt: string | null; trigger: string; progress: Record<string, number | string> } | null
  lastRun: { at: string | null; status: string | null; error: string | null }
  last24h: {
  runs: number
  byStatus: Record<string, number>
  records: number
  delivered: number
  failed: number
  failureRate: number
  avgRunMs: number | null
  recordsPerSecond: number | null
  }
  backlog: {
  landed?: number
  waiting?: number
  oldestWaitingSince?: string | null
  delivered?: number
  retrying: number
  retriesDue: number
  gaveUp: number
  }
}
```

**ProductLineage** (interface)
```typescript
interface ProductLineage {
  productId: string
  sources: Array<{
  source: string
  externalId: string
  flow: { id: string; name: string }
  fetchedAt: string
  processedAt: string | null
  processedRunId: string | null
  status: string
  lastError: string | null
  currentMapping: boolean
  mapping: FieldMapping[]
  payload?: unknown
  }>
  deliveries: Array<{
  flow: { id: string; name: string }
  status: 'sent' | 'failed' | 'dead'
  lastSentAt: string | null
  attempts: number
  nextAttemptAt: string | null
  lastError: string | null
  lastRunId: string | null
  }>
  recentRuns: FlowRun[]
}
```

**FlowInput** (interface)
```typescript
interface FlowInput {
  appId: string
  direction: FlowDirection
  name: string
  status?: FlowStatus
  eventTypes?: string[]
  schedule?: string | null
  sourceEntity?: string | null
  targetEntity?: string | null
  config?: IntegrationFlowConfig
}
```

**RunFlowInput** (interface)
```typescript
interface RunFlowInput {
  entityId?: string
  trigger?: RunTrigger
}
```

**RunFlowSummary** (interface)
```typescript
interface RunFlowSummary {
  flowId: string
  direction: FlowDirection
  records: number
  sent?: number
  failed: number
  created?: number
  updated?: number
  skipped?: number
  held?: number
  status: RunStatus
  runId?: string
}
```

**InstalledConnector** (interface)
```typescript
interface InstalledConnector {
  appId: string
  name: string
  channel: string
  version: string | null
  connector: import('./appManifest').AppConnectorDeclaration
  installation: {
  connection: Record<string, unknown>
  settings: Record<string, unknown>
  oauth: import('./appManifest').ConnectorOAuthStatus
  }
  secrets: Record<string, { set: boolean; hint?: string | null }>
  oauthApp?: ConnectorOAuthApp
  library?: LibraryConnectorInfo
}
```

**LibraryConnectorInfo** (interface)
```typescript
interface LibraryConnectorInfo {
  slug: string
  version: string
  signIn: LibrarySignIn
  logoUrl: string | null
  categories: string[]
}
```

**LibraryPiece** (interface)
```typescript
interface LibraryPiece {
  id: string
  slug: string
  name: string
  description: string | null
  logoUrl: string | null
  categories: string[]
  signIn: LibrarySignIn
  actions: number
  triggers: number
  version: string
  added: boolean
}
```

**LibraryActionField** (interface)
```typescript
interface LibraryActionField {
  name: string
  type: 'text' | 'longText' | 'number' | 'boolean' | 'date' | 'choice' | 'choices' | 'fields' | 'object' | 'list' | 'file' | 'note' | 'secret'
  title: string
  description?: string
  required?: boolean
  default?: unknown
  options?: Array<{ label: string; value: unknown }>
  dynamic?: boolean
  refreshers?: string[]
  items?: LibraryActionField[]
  text?: string
}
```

**ConnectorOAuthApp** (interface)
```typescript
interface ConnectorOAuthApp {
  source: 'own' | 'platform' | 'none'
  provider: string
  redirectUrl: string | null
  scopes: string[]
  clientIdHint?: string | null
  savedAt?: string | null
  savedBy?: string | null
}
```

**SaveConnectorOAuthAppInput** (interface)
```typescript
interface SaveConnectorOAuthAppInput {
  clientId: string
  clientSecret?: string
  scopes?: string[] | string
}
```

**ConnectorConnectSession** (interface)
```typescript
interface ConnectorConnectSession {
  sessionToken: string
  expiresAt: string | null
  integration: string
  host: string
}
```

**SaveConnectorInstallationInput** (interface)
```typescript
interface SaveConnectorInstallationInput {
  connection?: Record<string, unknown>
  settings?: Record<string, unknown>
}
```

**ConnectorEventsSchema** (interface)
```typescript
interface ConnectorEventsSchema {
  events: Array<{ name: string; title?: string; attributes?: Array<{ name: string; type?: string; required?: boolean }> }>
  limits?: { maxEvents?: number; maxAttributes?: number }
}
```

**ConnectorLookupInput** (interface)
```typescript
interface ConnectorLookupInput {
  installation: ConnectorInstallation
  identity: { externalId?: string | null; email?: string | null; phone?: string | null; emailHash?: string | null; phoneHash?: string | null; contactId?: string | null }
  want?: string[]
}
```

**ConnectorLookupResult** (interface)
```typescript
interface ConnectorLookupResult {
  found: boolean
  memberId?: string | null
  tier?: string | null
  points?: number | null
  status?: string | null
  attributes?: Record<string, unknown>
  asOf?: string | null
}
```

**EventEnvelope** (interface)
```typescript
interface EventEnvelope {
  specVersion: number
  id: string
  type: string
  entityType: string | null
  entityId: string | null
  occurredAt: string
  collectionId: string
  appId: string | null
  identity: {
  contactId: string | null
  userId: string | null
  externalIds: Record<string, string>
  anonymousId: string | null
  sessionId: string | null
  emailHash?: string | null
  phoneHash?: string | null
  hashAlgorithm?: 'hmac-sha256' | null
  email?: string | null
  phone?: string | null
  }
  identityPolicy: IdentityPolicy
  product: { id: string; name?: string | null; sku?: string | null; gtin?: string | null; variantId?: string | null; batchId?: string | null } | null
  proof: { id: string } | null
  consent: { channels: Record<'email' | 'sms' | 'push' | 'whatsapp', 'opted_in' | 'opted_out' | 'suppressed' | 'unknown'>; topics: Record<string, boolean>; updatedAt: string | null } | null
  subject: Record<string, unknown>
  event?: { name: string; attributes: Record<string, unknown>; rule: string | null }
  attributes: Record<string, unknown>
}
```

**CapturedRequest** (interface)
```typescript
interface CapturedRequest {
  transport: string
  method: string
  url: string
  headers: Record<string, string>
  partitionKey?: string
  body: unknown
  bodyBytes: number
  truncated: boolean
}
```

**CapturedResponse** (interface)
```typescript
interface CapturedResponse {
  status: number | null
  ok: boolean | null
  headers: Record<string, string>
  body: unknown
  bodyBytes: number
  truncated: boolean
  error: string | null
}
```

**FlowRun** (interface)
```typescript
interface FlowRun {
  id: string
  flowId: string
  connectionId?: string | null
  trigger: RunTrigger
  triggerEvent?: string | null
  triggerEntityId?: string | null
  status: FlowRunStatus
  records: number
  sent: number
  failed: number
  error?: string | null
  correlationId?: string | null
  captureLevel: CaptureLevel
  bodiesPurged: boolean
  startedAt: string
  completedAt?: string | null
  durationMs?: number | null
}
```

**FlowRunItem** (interface)
```typescript
interface FlowRunItem {
  id: string
  runId: string
  entityType: string
  entityId?: string | null
  entityLabel?: string | null
  status: FlowRunItemStatus
  skipReason?: string | null
  request?: CapturedRequest | null
  response?: CapturedResponse | null
  attempt: number
  durationMs?: number | null
  createdAt: string
}
```

**LoggingWindow** (interface)
```typescript
interface LoggingWindow {
  id: string
  connectionId: string
  level: CaptureLevel
  enabledBy?: string | null
  enabledAt: string
  expiresAt?: string | null
  canceledAt?: string | null
}
```

**SetLoggingInput** (interface)
```typescript
interface SetLoggingInput {
  ttlMinutes?: number
  level?: 'full' | 'errors_only'
}
```

**RunFlowEnqueued** (interface)
```typescript
interface RunFlowEnqueued {
  enqueued: true
  flowId: string
  entityId: string | null
}
```

**SecretMeta** (interface)
```typescript
interface SecretMeta {
  ref: string
  name: string | null
  purpose: string
  hint: string
  keyVersion: number
  createdBy: string | null
  createdAt: string
  updatedAt: string
  rotatedAt?: string | null
}
```

**SetSecretInput** (interface)
```typescript
interface SetSecretInput {
  value: string
  name?: string
  purpose?: string
}
```

**SetSecretResult** (interface)
```typescript
interface SetSecretResult {
  ref: string
  hint: string
}
```

**SecretListOptions** (interface)
```typescript
interface SecretListOptions {
  purpose?: string
}
```

**RecordTypeInfo** (interface)
```typescript
interface RecordTypeInfo {
  appId: string
  recordType: string
  count: number
}
```

**FlowDirection** = `'inbound' | 'outbound'`

**FlowStatus** = `'draft' | 'active' | 'paused' | 'error'`

**RunStatus** = `'success' | 'partial' | 'error'`

**TransformType** = `'direct' | 'static' | 'template' | 'jsonata' | 'ai'`

**FlowAuthMethod** = `'api_key' | 'bearer' | 'basic' | 'webhook' | 'oauth2' | 'none'`

**IdentityPolicy** = `'externalIds' | 'hashed' | 'raw'`

**FlowSourceEntity** = `'product' | 'interaction' | 'contact' | 'event'`

**FlowTargetEntity** = `'product' | 'contact'`

**FlowUpdateInput** = `Partial<Omit<FlowInput, 'direction'>> & {`

**LibrarySignIn** = `'oauth2' | 'key' | 'login' | 'form' | 'none'`

**LibraryFieldOptions** = ``

**ConnectorConsoleStep** = `'testConnection' | 'describeTarget' | 'sample' | 'shape' | 'serialize' | 'describeEvents' | 'lookup'`

**RunTrigger** = `'manual' | 'event' | 'schedule' | 'test'`

**FlowRunStatus** = `'running' | 'success' | 'partial' | 'failed' | 'skipped'`

**FlowRunItemStatus** = `'sent' | 'failed' | 'skipped'`

**CaptureLevel** = `'metadata' | 'errors_only' | 'full'`

**RunFlowResult** = `RunFlowSummary | RunFlowEnqueued`

### interaction

**AdminInteractionsCountsByOutcomeInput** (interface)
```typescript
interface AdminInteractionsCountsByOutcomeInput {
  appId?: string
  interactionId?: string
  scope?: string
  from?: string
  to?: string
  limit?: number
  dedupeLatest?: boolean
  idField?: IdField
}
```

**AdminInteractionsAggregateInput** (interface)
```typescript
interface AdminInteractionsAggregateInput {
  appId?: string
  interactionId?: string
  interactionIds?: string[]
  scope?: string
  outcome?: string | null
  from?: string
  to?: string
  limit?: number
  dedupeLatest?: boolean
  groupBy: string
  aggregate: {
  field: string
  ops: Array<'count' | 'sum' | 'avg' | 'min' | 'max'>
  }
}
```

**AdminInteractionsAggregateResult** (interface)
```typescript
interface AdminInteractionsAggregateResult {
  groupBy: string
  aggregate: {
  field: string
  ops: Array<'count' | 'sum' | 'avg' | 'min' | 'max'>
  dedupeLatest?: boolean
  }
  rows: AdminInteractionsAggregateRow[]
}
```

**AdminInteractionsAggregateRow** (interface)
```typescript
interface AdminInteractionsAggregateRow {
  groupValue: string | null
  eventCount: number
  count?: number
  sum?: number
  avg?: number
  min?: number
  max?: number
}
```

**PublicInteractionsCountsByOutcomeInput** (interface)
```typescript
interface PublicInteractionsCountsByOutcomeInput {
  appId: string
  interactionId: string
  scope?: string
  from?: string
  to?: string
  limit?: number
}
```

**InteractionEventRow** (interface)
```typescript
interface InteractionEventRow {
  collectionId: string
  timestamp: string
  appId?: string
  interactionId?: string  // a link to a Interaction Object
  scope?: string       // a customizable string to segment interactions
  broadcastId?: string
  userId?: string
  contactId?: string
  outcome?: string | null
  metadata?: Record<string, unknown>
  [k: string]: unknown
}
```

**OutcomeCount** (interface)
```typescript
interface OutcomeCount {
  outcome: string | null; count: number
}
```

**InteractionEventBase** (interface)
```typescript
interface InteractionEventBase {
  collectionId: string,
  userId?: string
  contactId?: string
  interactionId: string
  scope?: string
  appId?: string
  broadcastId?: string
  journeyId?: string
  productId?: string
  proofId?: string
  variantId?: string
  batchId?: string
  source?: string,
  eventType?: string
  outcome?: string
  timestamp?: string
  metadata?: Record<string, unknown>
  [k: string]: any
}
```

**InteractionPermissions** (interface)
```typescript
interface InteractionPermissions {
  enabled?: boolean
  requireAuth?: boolean
  allowPublicSubmit?: boolean
  allowAnonymousSubmit?: boolean
  allowedOrigins?: string[]
  startAt?: string
  endAt?: string
  uniquePerUser?: boolean
  uniquePerUserWindowSeconds?: number
  uniqueOutcome?: string
  allowPublicSummary?: boolean
  allowAuthenticatedSummary?: boolean
  allowOwnRead?: boolean
  uniquePerAnonId?: boolean
  uniquePerAnonIdWindowSeconds?: number
}
```

**InteractionDisplay** (interface)
```typescript
interface InteractionDisplay {
  title?: string
  description?: string
  icon?: string
  color?: string
}
```

**InteractionType** (interface)
```typescript
interface InteractionType {
  id?: string
  collectionId: string
  appId: string
  permissions?: PublicInteractionPermissions
  data?: {
  display?: InteractionDisplay
  scopes?: Record<string, InteractionDisplay>
  interactionType?: string
  }
  createdAt: string
}
```

**InteractionTypeInput** (interface)
```typescript
interface InteractionTypeInput {
  id?: string
  appId: string
  permissions?: InteractionPermissions
  data?: Record<string, unknown>
}
```

**EnsureInteractionTypeInput** (interface)
```typescript
interface EnsureInteractionTypeInput {
  appId: string
  key: string
  permissions?: InteractionPermissions
  display?: InteractionDisplay
  data?: Record<string, unknown>
}
```

**InteractionTypeUpdateInput** (interface)
```typescript
interface InteractionTypeUpdateInput {
  appId?: string
  permissions?: InteractionPermissions
  data?: Record<string, unknown>
}
```

**SubmitInteractionResult** (interface)
```typescript
interface SubmitInteractionResult {
  success: true
  eventId: string
}
```

**SubmitInteractionError** (interface)
```typescript
interface SubmitInteractionError {
  reason:
  | 'not_public'
  | 'auth_required'
  | 'duplicate'
  | 'duplicate_anon'
  | 'disabled'
  | 'before_start'
  | 'after_end'
  | 'origin_forbidden'
  | 'entitlement_denied'
  | 'entitlement_misconfigured'
}
```

**InteractionEffect** (interface)
```typescript
interface InteractionEffect {
  type: EffectType
  config?: EffectConfig
  requires?: 'confirmed'
}
```

**LoyaltyEffectConfig** (interface)
```typescript
interface LoyaltyEffectConfig {
  [key: string]: never
}
```

**TransactionalEffectConfig** (interface)
```typescript
interface TransactionalEffectConfig {
  templateId: string
  channel?: 'email' | 'sms' | 'push' | 'whatsapp' | 'wallet' | 'preferred'
  props?: Record<string, unknown>
  include?: {
  productId?: string
  proofId?:   string
  user?:      boolean
  appCase?:   string
  appThread?: string
  appRecord?: string
  }
  appId?: string
}
```

**WebhookEffectConfig** (interface)
```typescript
interface WebhookEffectConfig {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  headers?: Record<string, string>
  body?: Record<string, unknown>
  timeout?: number
}
```

**TagEffectConfig** (interface)
```typescript
interface TagEffectConfig {
  tags: string[]
  action?: 'add' | 'remove'
}
```

**AppRecordEffectConfig** (interface)
```typescript
interface AppRecordEffectConfig {
  appId?: string
  recordType?: string
  singletonPer?: string
  data?: Record<string, unknown>
  anchors?: {
  productId?: string
  proofId?:   string
  variantId?: string
  batchId?:   string
  }
}
```

**SegmentEffectConfig** (interface)
```typescript
interface SegmentEffectConfig {
  segmentId: string
  action?: 'add' | 'remove'
}
```

**InteractionEventContext** (interface)
```typescript
interface InteractionEventContext {
  eventId:       string | null
  collectionId:  string
  appId:         string | null
  interactionId: string | null
  contactId:     string | null
  userId:        string | null
  productId:     string | null
  proofId:       string | null
  variantId:     string | null
  batchId:       string | null
  outcome:       string | null
  eventType:     string | null
  source:        string | null
  timestamp:     string | null
  metadata:      Record<string, unknown>
  broadcastId:   string | null
  journeyId:     string | null
}
```

**PublicInteractionPermissions** = `Pick<InteractionPermissions,`

**EffectType** = ``

**EffectConfig** = ``

### itemContext

**ItemContext** (interface)
```typescript
interface ItemContext {
  isAuthentic: boolean
  status: ItemContextStatus
  source: 'nfc' | 'serial'
  errorMessage?: string
  isRescan?: boolean
  tag?: TagContext
  checkedAt: number
}
```

**ItemContextStatus** = ``

### jobs

**Job** (interface)
```typescript
interface Job {
  id: number
  task: string
  payload: any
  priority: number
  runAt: string | null
  createdAt: string
  attempts: number
  lastError: string | null
  lockedAt: string | null
  key: string | null
  queueName: string | null
  status: JobStatus
}
```

**EnqueueAsyncJobInput** (interface)
```typescript
interface EnqueueAsyncJobInput {
  task: string
  payload?: Record<string, any>
  runAt?: string | Date
  priority?: number
  key?: string
  queueName?: string
}
```

**EnqueueAsyncJobResult** (interface)
```typescript
interface EnqueueAsyncJobResult {
  id: number
  task: string
  runAt?: string
  key?: string
}
```

**JobStatus** = `'queued' | 'running' | 'errored'`

### journeys

**JourneyRecord** (interface)
```typescript
interface JourneyRecord {
  id: string
  collectionId: string
  appId?: string
  name: string
  active: boolean
  journeyType: 'event_triggered' | 'scheduled'
  data?: {
  display?: {
  title?: string
  description?: string
  icon?: string
  color?: string
  }
  steps?: Array<{ id: string; type: string; config?: Record<string, unknown> }>
  triggers?: Array<{ type: string; config?: Record<string, unknown> }>
  entryRules?: any[]
  exitRules?: any[]
  metadata?: Record<string, unknown>
  [key: string]: unknown
  }
  createdAt: string
  updatedAt: string
}
```

**JourneyInput** (interface)
```typescript
interface JourneyInput {
  appId?: string
  name: string
  active?: boolean
  journeyType: 'event_triggered' | 'scheduled'
  data?: Record<string, unknown>
}
```

**JourneyUpdateInput** (interface)
```typescript
interface JourneyUpdateInput {
  appId?: string
  name?: string
  active?: boolean
  journeyType?: 'event_triggered' | 'scheduled'
  data?: Record<string, unknown>
}
```

### journeysAnalytics

**JourneyStatsInput** (interface)
```typescript
interface JourneyStatsInput {
  idField?: IdField // 'userId' | 'contactId'
  from?: string
  to?: string
  finalStepId?: string
  stepMappings?: Array<{ stepId: string; interactionId?: string; outcome?: string }>
}
```

**JourneyStatsResult** (interface)
```typescript
interface JourneyStatsResult {
  journeyId: string
  totalEntered: number
  currentlyActive?: number
  completed?: number
  exitedViaGoal?: number
  lastUpdated: string
  stepStats: Array<{ stepId: string; entered: number; completed: number; pending: number }>
}
```

**JourneyFunnelReportInput** (interface)
```typescript
interface JourneyFunnelReportInput {
  idField?: IdField
  periodStart?: string
  periodEnd?: string
  stepMappings: Array<{ stepId: string; interactionId?: string; outcome?: string }>
}
```

**JourneyFunnelReportResult** (interface)
```typescript
interface JourneyFunnelReportResult {
  journeyId: string
  periodStart: string | null
  periodEnd: string | null
  steps: Array<{
  stepId: string
  enteredCount: number
  completedCount: number
  conversionRate: number
  avgTimeToComplete: number | null
  }>
}
```

### knowledge

**KnowledgeSet** (interface)
```typescript
interface KnowledgeSet {
  id: string
  key: string
  name: string
  description: string | null
  visibility: KnowledgeVisibility
  ownerAppId: string | null
  embedModel: string | null
  createdAt: string
  updatedAt: string
  sourceCount?: number
  passageCount?: number
}
```

**SaveKnowledgeSetInput** (interface)
```typescript
interface SaveKnowledgeSetInput {
  key: string
  name: string
  description?: string | null
  visibility?: KnowledgeVisibility
}
```

**KnowledgeSetUpdateInput** (interface)
```typescript
interface KnowledgeSetUpdateInput {
  name?: string
  description?: string | null
  visibility?: KnowledgeVisibility
}
```

**KnowledgeSource** (interface)
```typescript
interface KnowledgeSource {
  id: string
  setId: string
  kind: KnowledgeSourceKind
  name: string | null
  config: Record<string, any>
  refreshHours: number | null
  status: 'pending' | 'indexing' | 'ready' | 'failed'
  error: string | null
  passageCount: number
  lastIndexedAt: string | null
  createdAt: string
  updatedAt: string
}
```

**AddKnowledgeSourceInput** (interface)
```typescript
interface AddKnowledgeSourceInput {
  kind: KnowledgeSourceKind
  config?: { url?: string; [key: string]: any }
  name?: string
  refreshHours?: number | null
}
```

**KnowledgeSourceUpdateInput** (interface)
```typescript
interface KnowledgeSourceUpdateInput {
  config?: { url?: string; [key: string]: any }
  name?: string
  refreshHours?: number | null
}
```

**KnowledgeDocument** (interface)
```typescript
interface KnowledgeDocument {
  ref: string
  title: string
  body: string
  url?: string
  meta?: Record<string, any>
}
```

**KnowledgeSearchResult** (interface)
```typescript
interface KnowledgeSearchResult {
  id: string
  title: string
  heading: string | null
  url: string | null
  snippet: string
  text: string
  score: number
  set: { id: string; key: string; name: string }
  sourceId: string
  meta: Record<string, any>
}
```

**KnowledgeSearchResponse** (interface)
```typescript
interface KnowledgeSearchResponse {
  query: string
  results: KnowledgeSearchResult[]
  mode: 'hybrid' | 'keywords' | 'none'
}
```

**KnowledgeVisibility** = `'public' | 'customer' | 'staff'`

**KnowledgeSourceKind** = ``

### list

**ListResult<T>** (interface)
```typescript
interface ListResult<T> {
  items: T[]
  nextCursor: string | null
  count?: number
}
```

**ListOptions** (interface)
```typescript
interface ListOptions {
  limit?: number
  cursor?: string
}
```

**DateRange** (interface)
```typescript
interface DateRange {
  gte?: string | Date
  lte?: string | Date
}
```

**SortDirection** = `'asc' | 'desc'`

### location

**Location** (interface)
```typescript
interface Location {
  id: string
  collectionId: string | null
  scope: 'global' | 'collection'
  name: string
  category?: string
  description?: string
  countryName?: string
  countryCode?: string
  websiteUrl?: string
  logoUrl?: string
  phone?: string
  email?: string
  geofence?: Geofence | {}
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}
```

**Geofence** = ``

**LocationInput** = `Omit<`

### lots

**LotData** (interface)
```typescript
interface LotData {
  manufacturedAt?: string | null
  expiresAt?: string | null
  location?: string | null
  custom?: Record<string, any>
  admin?: Record<string, any>
  [key: string]: any
}
```

**Lot** (interface)
```typescript
interface Lot {
  id: string
  collectionId: string
  lotNumber: string
  name?: string | null
  description?: string | null
  status: LotStatus
  payload?: LotData
  destination?: Record<string, any> | null
  productCount: number
  productIds?: string[]
  resolvedAt?: string | null
  createdAt: string
  updatedAt: string
}
```

**LotInput** (interface)
```typescript
interface LotInput {
  lotNumber: string
  name?: string
  description?: string
  selector?: LotSelector
  payload?: LotData
  destination?: Record<string, any> | null
  status?: LotStatus
  id?: string
}
```

**LotMemberDiff** (interface)
```typescript
interface LotMemberDiff {
  added: string[]; removed: string[]
}
```

**ResolveLotResult** (interface)
```typescript
interface ResolveLotResult {
  lot: AdminLot; diff: LotMemberDiff
}
```

**LotProductSummary** (interface)
```typescript
interface LotProductSummary {
  id: string; name?: string; gtin?: string | null
}
```

**LotResolutionResult** (interface)
```typescript
interface LotResolutionResult {
  match: 'batch' | 'lot' | 'product' | 'none'
  productId: string
  batchId: string | null
  lotId: string | null
  ai10: string | null
  destination?: any
}
```

**LotStatus** = `'open' | 'closed' | 'recalled' | 'archived'`

**LotSelector** = ``

**LotUpdateInput** = `Partial<LotInput>`

### loyalty

**LoyaltyScheme** (interface)
```typescript
interface LoyaltyScheme {
  id: string
  collectionId: string
  name: string
  type: string
  active: boolean
  createdAt: string // ISO
  updatedAt: string // ISO
  deletedAt: string | null // ISO
  data: DataBlock
}
```

**LoyaltyMember** (interface)
```typescript
interface LoyaltyMember {
  id: string
  collectionId: string
  schemeId: string
  contactId: string
  userId: string | null
  balance: number
  lifetimePoints: number
  createdAt: string // ISO
  updatedAt: string // ISO
  data: DataBlock
  owner?: DataBlock
  admin?: DataBlock
}
```

**LoyaltyTransaction** (interface)
```typescript
interface LoyaltyTransaction {
  id: string
  collectionId: string
  schemeId: string
  memberId: string
  points: number
  reason: string | null
  idempotencyKey: string | null
  metadata: DataBlock
  createdAt: string // ISO
}
```

**LoyaltyEarningRule** (interface)
```typescript
interface LoyaltyEarningRule {
  id: string
  collectionId: string
  schemeId: string
  interactionId: string
  points: number
  conditions: Record<string, string>
  maxPerContact: number | null
  cooldownHours: number | null
  active: boolean
  createdAt: string // ISO
  updatedAt: string // ISO
}
```

**LoyaltyTransactionResult** (interface)
```typescript
interface LoyaltyTransactionResult {
  member: LoyaltyMember
  transaction: LoyaltyTransaction
}
```

**LoyaltySchemeInput** (interface)
```typescript
interface LoyaltySchemeInput {
  name: string
  type: string
  active?: boolean
  data?: DataBlock
  owner?: DataBlock
  admin?: DataBlock
}
```

**LoyaltySchemeUpdateInput** (interface)
```typescript
interface LoyaltySchemeUpdateInput {
  name?: string
  type?: string
  active?: boolean
  data?: DataBlock
  owner?: DataBlock
  admin?: DataBlock
}
```

**LoyaltyEarningRuleInput** (interface)
```typescript
interface LoyaltyEarningRuleInput {
  interactionId: string
  points: number
  conditions?: Record<string, string>
  maxPerContact?: number | null
  cooldownHours?: number | null
  active?: boolean
  data?: DataBlock
}
```

**LoyaltyEarningRuleUpdateInput** (interface)
```typescript
interface LoyaltyEarningRuleUpdateInput {
  points?: number
  conditions?: Record<string, string>
  maxPerContact?: number | null
  cooldownHours?: number | null
  active?: boolean
  data?: DataBlock
}
```

**RecordLoyaltyTransactionInput** (interface)
```typescript
interface RecordLoyaltyTransactionInput {
  points: number
  reason?: string
  idempotencyKey?: string
  metadata?: DataBlock
  userId?: string
}
```

**DataBlock** = `Record<string, unknown>`

### memberships

**PlanLength** (interface)
```typescript
interface PlanLength {
  unit: 'month' | 'year'
  count: number
}
```

**PlanGrants** (interface)
```typescript
interface PlanGrants {
  level?: string
  groups?: string[]
  rank?: number
}
```

**PlanIncludes** (interface)
```typescript
interface PlanIncludes {
  items?: Array<{ productId: string; variantId?: string; quantity: number }>
}
```

**PlanRenewal** (interface)
```typescript
interface PlanRenewal {
  mode: 'auto' | 'invite' | 'none'
  renewsOn: { month: number; day: number } | null
  remindDays?: number[]
  graceDays?: number
  firstTerm?: 'part' | 'full'
  lateJoinMonths?: number
}
```

**PlanRenewalInput** (interface)
```typescript
interface PlanRenewalInput {
  mode?: 'invite' | 'none'
  renewsOn?: { month: number; day: number } | null
  remindDays?: number[]
  graceDays?: number
  firstTerm?: 'part' | 'full'
  lateJoinMonths?: number
}
```

**Plan** (interface)
```typescript
interface Plan {
  id: string
  collectionId: string
  name: string
  description: string | null
  image: string | null
  term: PlanTerm
  length: PlanLength | null
  grants: PlanGrants
  includes: PlanIncludes
  renewal: PlanRenewal
  active: boolean
  sort: number
  metadata: Record<string, any>
  createdAt: string
  updatedAt: string
}
```

**PlanInput** (interface)
```typescript
interface PlanInput {
  name: string
  description?: string | null
  image?: string | null
  term?: PlanTerm
  length?: PlanLength
  grants?: PlanGrants
  includes?: PlanIncludes
  renewal?: PlanRenewalInput | null
  active?: boolean
  sort?: number
  metadata?: Record<string, any>
}
```

**PlanPrice** (interface)
```typescript
interface PlanPrice {
  id: string
  planId: string
  currency: string
  amount: number
  compareAtAmount: number | null
  interval: 'month' | 'year' | null
  intervalCount: number
  trialDays: number | null
  active: boolean
  sort: number
}
```

**PlanPriceInput** (interface)
```typescript
interface PlanPriceInput {
  currency?: string
  amount: number
  compareAtAmount?: number | null
  interval?: 'month' | 'year'
  intervalCount?: number
  trialDays?: number | null
  active?: boolean
  sort?: number
}
```

**PlanFirstTerm** (interface)
```typescript
interface PlanFirstTerm {
  amount?: number
  endsAt?: string
  billedFrom?: string
  prorated?: boolean
}
```

**PublicPlan** (interface)
```typescript
interface PublicPlan {
  id: string
  name: string
  description: string | null
  image: string | null
  term: PlanTerm
  length: PlanLength | null
  level: string | null
  renewal: Pick<PlanRenewal, 'mode' | 'renewsOn'> | null
  prices: Array<Pick<PlanPrice, 'id' | 'currency' | 'amount' | 'compareAtAmount' | 'interval' | 'intervalCount' | 'trialDays'> & { firstTerm?: PlanFirstTerm }>
}
```

**PlanSubscription** (interface)
```typescript
interface PlanSubscription {
  id: string
  collectionId: string
  contactId: string | null
  companyId: string | null
  userId: string | null
  planId: string
  priceId: string | null
  source: SubscriptionSource
  status: SubscriptionStatus
  live: boolean
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  endsAt: string | null
  endedAt: string | null
  cancelReason: 'member' | 'staff' | 'payment_failed' | 'expired' | string | null
  cancelledBy: string | null
  pendingPriceId: string | null
  metadata: Record<string, any>
  createdAt: string
  updatedAt: string
  plan?: { id: string; name: string; grants: PlanGrants; term: PlanTerm }
}
```

**MySubscription** (interface)
```typescript
interface MySubscription {
  id: string
  planId: string
  priceId: string | null
  status: SubscriptionStatus
  live: boolean
  source: SubscriptionSource
  currentPeriodEnd: string | null
  endsAt: string | null
  pendingPriceId: string | null
  plan: { id: string; name: string; level: string | null; term: PlanTerm } | null
}
```

**RenewalOffer** (interface)
```typescript
interface RenewalOffer {
  price: { id: string; amount: number; currency: string; display: string }
  endsAt: string
}
```

**SubscriptionRenewInput** (interface)
```typescript
interface SubscriptionRenewInput {
  priceId?: string
  successUrl?: string
  cancelUrl?: string
}
```

**SubscriptionExtendInput** (interface)
```typescript
interface SubscriptionExtendInput {
  endsAt?: string
  note?: string
}
```

**SubscriptionStartInput** (interface)
```typescript
interface SubscriptionStartInput {
  priceId: string
  successUrl?: string
  cancelUrl?: string
}
```

**SubscriptionStartResult** (interface)
```typescript
interface SubscriptionStartResult {
  checkoutUrl: string
  sessionId: string
}
```

**SubscriptionListFilters** (interface)
```typescript
interface SubscriptionListFilters {
  status?: SubscriptionStatus
  live?: boolean
  planId?: string
  contactId?: string
  companyId?: string
  userId?: string
  endsAfter?: string
  endsBefore?: string
  limit?: number
  offset?: number
}
```

**SubscriptionUpdate** (interface)
```typescript
interface SubscriptionUpdate {
  companyId: string | null
}
```

**SubscriptionGrantInput** (interface)
```typescript
interface SubscriptionGrantInput {
  planId: string
  contactId?: string
  companyId?: string
  userId?: string
  endsAt?: string
  note?: string
}
```

**SubscriptionPage<T>** (interface)
```typescript
interface SubscriptionPage<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}
```

**MembershipStatus** (interface)
```typescript
interface MembershipStatus {
  member: boolean
  level: string | null
  subscriptions: PlanSubscription[]
}
```

**PlanTerm** = `'recurring' | 'fixed'`

**PlanUpdate** = `Partial<PlanInput>`

**SubscriptionStatus** = `'trialing' | 'active' | 'past_due' | 'unpaid' | 'cancelling' | 'ended'`

**SubscriptionSource** = `'stripe' | 'manual'`

### navigation

**ResolveLinkContext** (interface)
```typescript
interface ResolveLinkContext {
  embedded?: boolean;
  postTarget?: Window | null;
  win?: Window;
  track?: LinkTrackingContext;
}
```

**ResolvedLink** (interface)
```typescript
interface ResolvedLink {
  navigate(): void;
  describe(): string;
}
```

**LinkOpenTarget** = `'_self' | '_blank'`

**LinkTarget** = ``

**LinkTrackingContext** (type)
```typescript
type LinkTrackingContext = { collectionId: string }
```

### nfc

**NfcTagInfo** (interface)
```typescript
interface NfcTagInfo {
  id: string
  tagId: string
  claimSetId: string
  collectionId?: string
  productId?: string
  batchId?: string
  variantId?: string
  proofId?: string
  index?: number
  data?: Record<string, any>
}
```

**NfcValidateInput** (interface)
```typescript
interface NfcValidateInput {
  claimSetId: string
  codeId: string
  mirror?: string
  d?: string
  c?: string
  userId?: string
}
```

**NfcValidateResult** (interface)
```typescript
interface NfcValidateResult {
  claimSetId: string
  codeId: string
  tagId: string
  index?: number
  isAdmin: boolean
  path?: string
  collectionId?:  string
  collection?:  Collection
  count: number,
  previousCount: number
  data?: Record<string, any>
  productId?:  string
  product?:  Product
  batchId?:  string
  variantId?:  string
  proofId?:  string
  access?: import("./publicAccess").ScanAccess
}
```

**NfcClaimTagInput** (interface)
```typescript
interface NfcClaimTagInput {
  claimSetId: string
  codeId: string
  data: Record<string, any>
}
```

**TagContext** (interface)
```typescript
interface TagContext {
  status: TagStatus
  tagId?: string
  claimSetId?: string
  codeId?: string
  count?: number
  previousCount?: number
  data?: Record<string, unknown>
  source: 'nfc-validate' | 'nfc-lookup' | 'tag-index' | 'none'
  validatedAt: number
  errorMessage?: string
}
```

**TagStatus** = `'valid' | 'rescan' | 'invalid' | 'error'`

### operations

**WorkOrderStage** (interface)
```typescript
interface WorkOrderStage {
  key: string
  position: number
  status: WorkOrderStageStatus
  plannedStart: string | null
  plannedEnd: string | null
  startedAt: string | null
  doneAt: string | null
  quantityDone: number
  quantityScrapped: number
  data: Record<string, any>
}
```

**WorkOrder** (interface)
```typescript
interface WorkOrder {
  id: string
  collectionId: string
  appId: string
  ref: string
  kind: string | null
  productId: string | null
  variantId: string | null
  quantity: number
  unit: string
  dueAt: string | null
  priority: number
  status: WorkOrderStatus
  statusReason: string | null
  orderId: string | null
  orderItemId: string | null
  parentId: string | null
  outputBatchId: string | null
  stages: WorkOrderStage[]
  currentStage: string | null
  late: boolean
  data: Record<string, any>
  createdBy: string | null
  createdAt: string
  updatedAt: string
  closedAt: string | null
}
```

**WorkOrderInput** (interface)
```typescript
interface WorkOrderInput {
  ref: string
  kind?: string
  productId?: string
  variantId?: string
  quantity?: number
  unit?: string
  dueAt?: string | null
  priority?: number
  orderId?: string
  orderItemId?: string
  parentId?: string
  outputBatchId?: string
  data?: Record<string, any>
  stages?: WorkOrderStageInput[]
}
```

**WorkOrderListOptions** (interface)
```typescript
interface WorkOrderListOptions {
  status?: WorkOrderStatus | WorkOrderStatus[]
  appId?: string
  productId?: string
  orderId?: string
  parentId?: string
  kind?: string
  late?: boolean
  dueFrom?: string
  dueTo?: string
  q?: string
  sort?: 'due' | 'priority' | 'created' | 'ref'
  limit?: number
  offset?: number
}
```

**WorkOrdersApi** (interface)
```typescript
interface WorkOrdersApi {
  get(idOrRef: string): Promise<WorkOrder | null>
  list(params?: WorkOrderListOptions): Promise<{ items: WorkOrder[]; total: number; limit: number; offset: number }>
  create(input: WorkOrderInput): Promise<WorkOrder>
  update(idOrRef: string, patch: WorkOrderUpdateInput, opts?: { reason?: string }): Promise<WorkOrder>
  setStatus(idOrRef: string, status: WorkOrderStatus, opts?: { reason?: string }): Promise<WorkOrder>
  remove(idOrRef: string): Promise<{ id: string; deleted: true }>
  startStage(idOrRef: string, stage: string): Promise<WorkOrder>
  progress(idOrRef: string, stage: string, by: { done?: number; scrapped?: number }, opts?: { reason?: string; note?: string }): Promise<WorkOrder>
  completeStage(idOrRef: string, stage: string, opts?: { closeWorkOrder?: boolean }): Promise<WorkOrder>
  skipStage(idOrRef: string, stage: string, opts: { reason: string }): Promise<WorkOrder>
  reopenStage(idOrRef: string, stage: string, opts: { reason: string; to?: 'active' | 'pending' }): Promise<WorkOrder>
  planStage(idOrRef: string, stage: string, plan: { plannedStart?: string | null; plannedEnd?: string | null; data?: Record<string, any> }): Promise<WorkOrder>
  setStages(idOrRef: string, stages: WorkOrderStageInput[]): Promise<WorkOrder>
}
```

**StockTarget** (interface)
```typescript
interface StockTarget {
  type: string; id: string
}
```

**StockLine** (interface)
```typescript
interface StockLine {
  id: string
  containerId: string
  productId: string
  variantId: string | null
  batchId: string | null
  state: StockState
  allocatedTo: StockTarget | null
  quantity: number
  unit: string
  updatedAt: string
}
```

**StockTotals** (interface)
```typescript
interface StockTotals {
  available: number; allocated: number; held: number; quarantine: number; total: number; unit: string | null
}
```

**StockItem** (interface)
```typescript
interface StockItem {
  productId: string; variantId?: string; batchId?: string; quantity: number; unit?: string
}
```

**StockMovementExtras** (interface)
```typescript
interface StockMovementExtras {
  workOrderId?: string; reason?: string; note?: string
}
```

**StockMovementOptions** (interface)
```typescript
interface StockMovementOptions {
  idempotencyKey?: string
}
```

**StockMovement** (interface)
```typescript
interface StockMovement {
  movementId: string
  kind: 'receive' | 'produce' | 'consume' | 'move' | 'allocate' | 'release' | 'hold' | 'unhold' | 'adjust'
  productId: string
  quantity: number
  unit: string
  from?: (StockLine & { emptied?: boolean }) | null
  to?: StockLine | null
  replayed: boolean
}
```

**StockPosition** (interface)
```typescript
interface StockPosition {
  product: { id: string; variantId: string | null; name: string | null; unit: string | null }
  onHand: StockTotals
  where: Array<{ containerId: string; container: StockWhereLine['container']; path: string; place: StockWhereLine['place']; quantity: number; batchId: string | null; state: StockState; allocatedTo: StockTarget | null }>
  onOrder: { total: number; lines: Array<{ orderId: string; orderRef: string | null; supplier: string | null; quantity: number; dueAt: string | null }> }
  beingMade: { total: number; lines: Array<{ workOrderId: string; ref: string; quantity: number; stage: string | null; status: WorkOrderStatus; dueAt: string | null }> }
  needed: { total: number; lines: Array<{ orderId?: string; orderRef?: string | null; workOrderId?: string; ref?: string; forProductId: string; quantity: number; neededBy: string | null; why: 'ordered' | 'work order' | 'order, not yet in production' }> }
  projected: Array<{ date: string; balance: number }>
  shortfall: { quantity: number; firstShortOn: string } | null
  horizonDays: number
  undatedLines?: number
  asOf: string
  sources: { stock: string; orders: string; workOrders: string }
}
```

**StockMovementSide** (interface)
```typescript
interface StockMovementSide {
  containerId: string; state: StockState; allocatedTo?: StockTarget
}
```

**StockMovementRecord** (interface)
```typescript
interface StockMovementRecord {
  id: string
  at: string
  kind: StockMovement['kind']
  productId: string
  variantId: string | null
  batchId: string | null
  quantity: number
  unit: string | null
  by: number | null
  from: StockMovementSide | null
  to: StockMovementSide | null
  reason: string | null
  note: string | null
  byApp: string | null
  actor: { type: string | null; id: string } | null
}
```

**StockMinimums** (interface)
```typescript
interface StockMinimums {
  minimums: Record<string, number>
  notify: boolean
  appId: string
}
```

**StockLowItem** (interface)
```typescript
interface StockLowItem {
  productId: string
  variantId: string | null
  name: string | null
  option: string | null
  available: number
  minimum: number
  short: number
  soldOut: boolean
  unit: string | null
}
```

**StockApi** (interface)
```typescript
interface StockApi {
  lines(params?: { containerId?: string; productId?: string; variantId?: string; batchId?: string; state?: StockState; allocatedTo?: StockTarget; limit?: number; offset?: number }): Promise<{ items: StockLine[]; total: number; limit: number; offset: number }>
  totals(params: { productId: string; variantId?: string; batchId?: string }): Promise<StockTotals>
  where(params: { productId: string; variantId?: string; batchId?: string; state?: StockState }): Promise<StockWhereLine[]>
  position(params: { productId: string; variantId?: string; horizonDays?: number; includeWhere?: boolean }): Promise<StockPosition>
  short(params?: { horizonDays?: number; limit?: number }): Promise<{ horizonDays: number; items: Array<{ product: StockPosition['product']; shortfall: NonNullable<StockPosition['shortfall']>; onHand: StockTotals; onOrder: number; beingMade: number; needed: number }>; checked: number; asOf: string }>
  movements(params?: { productId?: string; variantId?: string; containerId?: string; kinds?: Array<StockMovement['kind']>; from?: string; to?: string; limit?: number }): Promise<{ items: StockMovementRecord[]; limit: number }>
  minimums(): Promise<StockMinimums>
  low(params?: { limit?: number }): Promise<{ items: StockLowItem[]; minimums: number; notify: boolean; asOf: string }>
  receive(input: StockItem & StockMovementExtras & { containerId: string; state?: 'available' | 'held' | 'quarantine' }, opts?: StockMovementOptions): Promise<StockMovement>
  produce(input: StockItem & StockMovementExtras & { containerId: string; state?: 'available' | 'held' | 'quarantine' }, opts?: StockMovementOptions): Promise<StockMovement>
  consume(input: StockItem & StockMovementExtras & { containerId: string; allocatedTo?: StockTarget }, opts?: StockMovementOptions): Promise<StockMovement>
  move(input: StockItem & StockMovementExtras & { from: string; to: string; state?: StockState; allocatedTo?: StockTarget }, opts?: StockMovementOptions): Promise<StockMovement>
  allocate(input: StockItem & StockMovementExtras & { containerId: string; to: StockTarget }, opts?: StockMovementOptions): Promise<StockMovement>
  release(input: StockItem & StockMovementExtras & { containerId: string; from: StockTarget }, opts?: StockMovementOptions): Promise<StockMovement>
  hold(input: StockItem & StockMovementExtras & { containerId: string; state?: 'held' | 'quarantine'; reason: string }, opts?: StockMovementOptions): Promise<StockMovement>
  unhold(input: StockItem & StockMovementExtras & { containerId: string; state?: 'held' | 'quarantine'; reason: string }, opts?: StockMovementOptions): Promise<StockMovement>
  adjust(input: Omit<StockItem, 'quantity'> & StockMovementExtras & { containerId: string; by: number; state?: 'available' | 'held' | 'quarantine'; reason: string }, opts?: StockMovementOptions): Promise<StockMovement>
  setMinimums(input: { minimums?: Record<string, number | null>; notify?: boolean; appId?: string }): Promise<StockMinimums>
}
```

**BomLine** (interface)
```typescript
interface BomLine {
  componentProductId: string; componentVariantId?: string | null; quantity: number; unit?: string; optional?: boolean; note?: string | null
}
```

**Bom** (interface)
```typescript
interface Bom {
  id: string
  productId: string
  variantId: string | null
  version: number
  validFrom: string
  validTo: string | null
  yields: number
  note: string | null
  lines: Array<{ componentProductId: string; componentVariantId: string | null; quantity: number; unit: string; optional: boolean; note: string | null }>
  data: Record<string, any>
  createdBy: string | null
  createdAt: string
}
```

**BomTreeNode** (interface)
```typescript
interface BomTreeNode {
  productId: string; variantId: string | null; quantity: number; unit: string; optional: boolean; components: BomTreeNode[]
}
```

**BomExplosion** (interface)
```typescript
interface BomExplosion {
  productId: string
  variantId: string | null
  quantity: number
  hasBom: boolean
  tree: BomTreeNode[]
  materials: Array<{ productId: string; variantId: string | null; quantity: number; unit: string }>
}
```

**BomsApi** (interface)
```typescript
interface BomsApi {
  current(params: { productId: string; variantId?: string; at?: string }): Promise<Bom | null>
  versions(params: { productId: string; variantId?: string }): Promise<Bom[]>
  whereUsed(params: { componentProductId: string }): Promise<Array<{ productId: string; variantId: string | null; quantity: number; unit: string; yields: number; optional: boolean }>>
  explode(params: { productId: string; variantId?: string; quantity?: number; at?: string; includeOptional?: boolean }): Promise<BomExplosion>
  set(input: { productId: string; variantId?: string; lines: BomLine[]; yields?: number; note?: string; validFrom?: string; data?: Record<string, any> }): Promise<Bom>
  end(params: { productId: string; variantId?: string }): Promise<Bom | null>
}
```

**MadeFromSubject** (interface)
```typescript
interface MadeFromSubject {
  type: 'batch' | 'proof'; id: string
}
```

**MadeFromSource** (interface)
```typescript
interface MadeFromSource {
  type: 'batch' | 'proof' | 'product'; id: string
}
```

**MadeFromEntry** (interface)
```typescript
interface MadeFromEntry {
  id: string
  subject: MadeFromSubject
  source: MadeFromSource
  productId: string | null
  quantity: number | null
  unit: string | null
  workOrderId: string | null
  at: string
  by: string | null
  endedAt: string | null
  data: Record<string, any>
}
```

**MadeFromTraceNode** (interface)
```typescript
interface MadeFromTraceNode {
  source: MadeFromSource; productId: string | null; quantity: number | null; unit: string | null; at: string; workOrderId: string | null; madeFrom: MadeFromTraceNode[]
}
```

**MadeFromApi** (interface)
```typescript
interface MadeFromApi {
  of(subject: MadeFromSubject, opts?: { at?: string; includeEnded?: boolean }): Promise<MadeFromEntry[]>
  usedIn(source: MadeFromSource, opts?: { includeEnded?: boolean }): Promise<MadeFromEntry[]>
  trace(subject: MadeFromSubject, opts?: { depth?: number }): Promise<{ subject: MadeFromSubject; madeFrom: MadeFromTraceNode[] }>
  record(input: { subject: MadeFromSubject; sources: Array<MadeFromSource & { productId?: string; quantity?: number; unit?: string; data?: Record<string, any> }>; workOrderId?: string; at?: string }): Promise<MadeFromEntry[]>
  end(id: string, opts: { reason: string }): Promise<MadeFromEntry>
}
```

**OperationStep** (interface)
```typescript
interface OperationStep {
  op: string; args: any[]
}
```

**OperationsApi** (interface)
```typescript
interface OperationsApi {
  transaction(steps: OperationStep[]): Promise<{ results: any[] }>
}
```

**OperationsAdmin** (interface)
```typescript
interface OperationsAdmin {
  workOrders: WorkOrdersApi
  stock: StockApi
  boms: BomsApi
  madeFrom: MadeFromApi
  transaction: OperationsApi['transaction']
}
```

**WorkOrderStatus** = `'open' | 'on-hold' | 'blocked' | 'done' | 'cancelled'`

**WorkOrderStageStatus** = `'pending' | 'active' | 'done' | 'skipped'`

**WorkOrderStageInput** = `string | { key: string`

**WorkOrderUpdateInput** = `Partial<Omit<WorkOrderInput, 'ref' | 'stages' | 'parentId'>>`

**StockState** = `'available' | 'allocated' | 'held' | 'quarantine'`

### order

**OrderItem** (interface)
```typescript
interface OrderItem {
  id: string                        // UUID
  orderId: string                   // Parent order ID
  itemType: 'tag' | 'proof' | 'serial' | 'product' // Type of item ('product' = a quantity line)
  itemId: string                    // The tag ID, proof ID, or serial number (the product ID on a quantity line)
  collectionId?: string             // Collection ID
  productId?: string                // Product ID
  variantId?: string | null         // Variant ID
  batchId?: string | null           // Batch ID
  quantity: number                  // How many (1 for an identified thing)
  unit?: string | null              // The unit the quantity is in
  quantityDone: number              // Shipped (sales) or received (purchase) so far
  dueAt?: string | null             // When this line is wanted or expected, if different from the order's
  metadata: Record<string, any>     // Item-specific metadata
  createdAt: string                 // ISO 8601 timestamp
  priceId?: string | null
  unitAmount?: number | null
  lineTotal?: number | null
  delivery?: string | null
  quantityRefunded?: number
  order?: OrderSummary              // Optional order summary (when includeOrder=true)
}
```

**OrderItemInput** (interface)
```typescript
interface OrderItemInput {
  itemType: 'tag' | 'proof' | 'serial' // Required: Type of item
  itemId: string                        // Required: Item identifier
  metadata?: Record<string, any>        // Optional: Item-specific data
}
```

**OrderQuantityLineInput** (interface)
```typescript
interface OrderQuantityLineInput {
  itemType?: 'product'
  productId: string                     // Required: The product
  variantId?: string
  quantity: number                      // Required: How many
  unit?: string
  dueAt?: string                        // Optional: When this line is wanted or expected
  metadata?: Record<string, any>
}
```

**OrderSummary** (interface)
```typescript
interface OrderSummary {
  id: string                        // Order ID
  orderRef?: string                 // Order reference
  status: string                    // Order status
  customerId?: string               // Customer ID
  createdAt: string                 // ISO 8601 timestamp
}
```

**Order** (interface)
```typescript
interface Order {
  id: string                        // UUID
  collectionId: string              // Collection ID
  orderRef?: string                 // Customer's own order reference/ID (e.g., "ORD-12345")
  customerId?: string               // Customer's own customer ID (can map to CRM/contacts)
  status: string                    // e.g., "pending", "processing", "shipped", "completed"
  direction: OrderDirection         // 'sales' (someone wants it from us) or 'purchase' (we want it from a supplier)
  partyId?: string | null           // The supplier, on a purchase order
  companyId?: string | null
  dueAt?: string | null             // When it is wanted or expected
  itemCount: number                 // Cached count of items (maintained automatically)
  metadata: {
  productSummary?: Record<string, number>  // productId -> count (auto-maintained)
  [key: string]: any              // Flexible additional data
  }
  items?: OrderItem[]               // Array of items (only when includeItems=true)
  createdAt: string                 // ISO 8601 timestamp
  updatedAt: string                 // ISO 8601 timestamp
  source?: string | null
  contactId?: string | null
  currency?: string | null
  subtotal?: number | null
  shipping?: number | null
  tax?: number | null
  total?: number | null
  refunded?: number
  paidAt?: string | null
  expiresAt?: string | null
}
```

**OrderInput** (interface)
```typescript
interface OrderInput {
  items: Array<OrderItemInput | OrderQuantityLineInput>
  direction?: OrderDirection              // Optional: 'sales' (default) or 'purchase'
  partyId?: string                        // Optional: The supplier, on a purchase order
  companyId?: string                      // Optional: The company it is for (a company's id)
  dueAt?: string                          // Optional: When it is wanted or expected
  orderRef?: string                       // Optional: Your own order reference/ID
  customerId?: string                     // Optional: Your customer ID
  status?: string                         // Optional: Order status (default: "pending")
  metadata?: Record<string, any>          // Optional: Order-level metadata
}
```

**OrderGetOptions** (interface)
```typescript
interface OrderGetOptions {
  includeItems?: boolean            // Optional: Include items array (default: false)
}
```

**OrderUpdateInput** (interface)
```typescript
interface OrderUpdateInput {
  direction?: OrderDirection        // Optional: 'sales' or 'purchase'
  partyId?: string | null           // Optional: The supplier
  companyId?: string | null         // Optional: The company it is for (a company's id), or null for none
  dueAt?: string | null             // Optional: When it is wanted or expected
  orderRef?: string                 // Optional: Update order reference
  customerId?: string               // Optional: Update customer ID
  status?: string                   // Optional: Update status
  metadata?: Record<string, any>    // Optional: Merge with existing metadata
}
```

**AddItemsInput** (interface)
```typescript
interface AddItemsInput {
  items: Array<{
  itemType: 'tag' | 'proof' | 'serial' // Required: Type of item
  itemId: string                        // Required: Item identifier
  metadata?: Record<string, any>        // Optional: Item-specific data
  }>
}
```

**RemoveItemsInput** (interface)
```typescript
interface RemoveItemsInput {
  itemIds: string[]                 // Array of OrderItem IDs to remove
}
```

**ReportsOptions** (interface)
```typescript
interface ReportsOptions {
  groupByStatus?: boolean
  groupByCollection?: boolean
  groupByCustomer?: boolean
  groupByDate?: boolean
  groupByItemType?: boolean
  groupByProduct?: boolean
  includeItemStats?: boolean
  includeCount?: boolean            // default: true
  topN?: number                     // for customer/product grouping (default: 10)
  status?: string
  createdAfter?: string             // ISO 8601 date
  createdBefore?: string            // ISO 8601 date
}
```

**ReportsResult** (interface)
```typescript
interface ReportsResult {
  totalOrders?: number
  ordersByStatus?: Record<string, number>
  ordersByCollection?: Record<string, number>
  ordersByCustomer?: Record<string, number>
  ordersByDate?: Record<string, number>
  itemsByType?: Record<string, number>
  itemsByProduct?: Record<string, number>
  itemStats?: {
  totalItems: number
  avgItemsPerOrder: number
  maxItemsInOrder: number
  minItemsInOrder: number
  }
}
```

**TagScanSummary** (interface)
```typescript
interface TagScanSummary {
  tagId: string
  totalScans: number
  adminScans: number
  customerScans: number
  earliestScanAt: string | null
  earliestAdminScanAt: string | null
}
```

**OrderAnalyticsResult** (interface)
```typescript
interface OrderAnalyticsResult {
  orderRef: string
  orderId: string
  itemCount: number
  tagCount: number
  analytics: {
  totalScans: number
  adminScans: number
  customerScans: number
  earliestScanAt: string              // ISO 8601
  latestScanAt: string                // ISO 8601
  earliestAdminScanAt: string | null  // ISO 8601
  earliestCustomerScanAt: string | null // ISO 8601
  estimatedCreatedAt: string          // ISO 8601 - earliest admin scan or earliest scan
  uniqueLocations: number
  locations: string[]                 // Array of location strings
  uniqueDevices: number
  devices: string[]                   // Array of device types
  eventTypes: string[]                // e.g., ["scan_tag", "verify_tag"]
  tagSummaries: TagScanSummary[]
  } | null                              // null if no tags found
  message?: string                      // Only present if no tags found
}
```

**TagScanEvent** (interface)
```typescript
interface TagScanEvent {
  codeId: string
  claimId: string
  proofId: string | null
  productId: string | null
  variantId: string | null
  batchId: string | null
  collectionId: string
  timestamp: string                     // ISO 8601
  isAdmin: boolean
  eventType: string | null              // e.g., "scan_tag"
  location: string | null               // GPS coordinates or location string
  location_accuracy: number | null
  deviceType: string | null
  ip: string | null
  country: string | null
  sessionId: string | null
  metadata: Record<string, any> | null
}
```

**BulkAnalyticsInput** (interface)
```typescript
interface BulkAnalyticsInput {
  orderIds: string[]                    // Array of order IDs
  from?: string                         // ISO 8601 start date filter
  to?: string                           // ISO 8601 end date filter
}
```

**OrderAnalyticsSummary** (interface)
```typescript
interface OrderAnalyticsSummary {
  orderId: string
  orderRef: string
  analytics: {
  totalScans: number
  adminScans: number
  customerScans: number
  earliestScanAt: string | null
  earliestAdminScanAt: string | null
  estimatedCreatedAt: string | null
  tagCount: number
  tagSummaries: TagScanSummary[]
  } | null
}
```

**BulkAnalyticsResult** (interface)
```typescript
interface BulkAnalyticsResult {
  results: OrderAnalyticsSummary[]
}
```

**DailyScanCount** (interface)
```typescript
interface DailyScanCount {
  date: string                          // YYYY-MM-DD
  scanCount: number
}
```

**AdminActivityEvent** (interface)
```typescript
interface AdminActivityEvent {
  timestamp: string                     // ISO 8601
  eventType: string
  codeId: string
}
```

**SummaryInput** (interface)
```typescript
interface SummaryInput {
  from?: string                         // ISO 8601 start date filter
  to?: string                           // ISO 8601 end date filter
}
```

**CollectionSummaryResult** (interface)
```typescript
interface CollectionSummaryResult {
  adminActivity: {
  count: number
  recent: AdminActivityEvent[]        // Last 100 events
  }
  scansByDay: DailyScanCount[]
  adminScansByDay: DailyScanCount[]
  customerScansByDay: DailyScanCount[]
}
```

**OrderDirection** = `'sales' | 'purchase'`

### payments

**PaymentsPublicConfig** (interface)
```typescript
interface PaymentsPublicConfig {
  ready: boolean
  publishableKey: string | null
  accountId: string | null
}
```

**PaymentIntentInput** (interface)
```typescript
interface PaymentIntentInput {
  appId: string
  amount: number
  currency: string
  email?: string
  description?: string
  reference?: string
  metadata?: Record<string, string | number | boolean>
  cardOnly?: boolean
  idempotencyKey?: string
}
```

**PaymentIntentResult** (interface)
```typescript
interface PaymentIntentResult {
  paymentIntentId: string
  clientSecret: string
  publishableKey: string
  accountId: string
  amount: number
  currency: string
  fee: number
}
```

**PaymentsStatus** (interface)
```typescript
interface PaymentsStatus {
  connected: boolean
  accountId?: string
  name?: string | null
  chargesEnabled?: boolean | null
  detailsSubmitted?: boolean | null
  payoutsEnabled?: boolean | null
  platformReady: boolean
  publishableKeySet: boolean
  fees: Array<{ appId: string; bps: number; percent: number }>
  apps?: PaymentsApp[]
  setupRequest?: PaymentSetupInput | null
  wallets?: { applePay: PaymentWalletSetting | null; googlePay: PaymentWalletSetting | null; link: PaymentWalletSetting | null } | null
  methods?: PaymentMethodSetting[] | null
  walletDomains?: PaymentWalletDomain[]
}
```

**PaymentWalletSetting** (interface)
```typescript
interface PaymentWalletSetting {
  state: 'on' | 'off' | 'pending'
  canChange: boolean
}
```

**PaymentMethodSetting** (interface)
```typescript
interface PaymentMethodSetting {
  id: string
  name: string
  state: 'on' | 'off' | 'pending'
  canChange: boolean
  choice: 'on' | 'off' | 'default'
  needs?: 'card'
}
```

**PaymentMethodsResult** (interface)
```typescript
interface PaymentMethodsResult {
  configurationId: string | null
  methods: PaymentMethodSetting[]
}
```

**PaymentsApp** (interface)
```typescript
interface PaymentsApp {
  appId: string
  name: string
  optional: boolean
  why?: string
  core?: boolean
  bps: number
  percent: number
}
```

**PaymentWalletDomain** (interface)
```typescript
interface PaymentWalletDomain {
  host: string
  applePay: string
  googlePay: string
  error?: string
  at: string
  byHand?: boolean
}
```

**PaymentSetupInput** (interface)
```typescript
interface PaymentSetupInput {
  id: string
  email: string
  name: string | null
  note: string | null
  sentByEmail: string | null
  sentByName: string | null
  sentAt: string
  expiresAt: string
  status: 'pending' | 'expired' | 'done' | 'cancelled' | 'reported'
  startedAt: string | null
  finishedAt: string | null
  stripeAccountName: string | null
}
```

**PaymentSetupRequestInput** (interface)
```typescript
interface PaymentSetupRequestInput {
  email: string
  name?: string
  note?: string
}
```

**PaymentsConnectInput** (interface)
```typescript
interface PaymentsConnectInput {
  returnUrl: string
  refreshUrl: string
  country?: string
}
```

**PaymentRecord** (interface)
```typescript
interface PaymentRecord {
  id: string
  amount: number
  amountReceived: number
  currency: string
  status: string
  created: string
  email: string | null
  metadata: Record<string, string>
}
```

**PaymentSyncInput** (interface)
```typescript
interface PaymentSyncInput {
  appId?: string
  since?: string
  after?: string
}
```

**PaymentSyncResult** (interface)
```typescript
interface PaymentSyncResult {
  checked: number
  saved: number
  hasMore: boolean
  next: string | null
}
```

**AppPaymentRecordData** (interface)
```typescript
interface AppPaymentRecordData {
  paymentIntentId: string
  amount: number
  currency: string
  amountRefunded: number
  fee: number
  email: string | null
  reference: string | null
  metadata: Record<string, string>
  paidAt: string
  refundedAt: string | null
  dispute?: { status: string; reason: string | null; amount: number | null; at: string }
}
```

**PaymentDomainResult** (interface)
```typescript
interface PaymentDomainResult {
  domain: string
  applePay: string
  googlePay: string
}
```

**PaymentMethodChoices** = `Record<string, 'on' | 'off' | 'default'>`

**AppPaymentStatus** = `'paid' | 'partially_refunded' | 'refunded' | 'disputed' | 'dispute_lost'`

### product

**ProductKey** (interface)
```typescript
interface ProductKey {
  collectionId: string
  id: string
}
```

**ProductImageUrlInput** (interface)
```typescript
interface ProductImageUrlInput {
  url: string
}
```

**AdditionalGtin** (interface)
```typescript
interface AdditionalGtin {
  gtin: string
  owner?: boolean | null
}
```

**ProductInput** (interface)
```typescript
interface ProductInput {
  id?: string
  name: string
  description?: string | null
  gtin?: string | null
  ownGtin?: string | null
  additionalGtins?: AdditionalGtin[]
  sku?: string | null
  schemaType?: string | null
  label?: string | null
  status?: string | null
  sortOrder?: number | null
  heroImage?: AssetRef | ProductImageUrlInput | string | null
  additionalImages?: Array<AssetRef | ProductImageUrlInput | string>
  facets?: ProductFacetMap
  tags?: Record<string, boolean>
  data?: Record<string, JsonValue>
  admin?: Record<string, JsonValue>
  extra?: Record<string, JsonValue>
  validCollections?: string[]
}
```

**ProductSearchMeta** (interface)
```typescript
interface ProductSearchMeta {
  apiVersion?: 'v1'
  mode?: 'canonical-products' | 'legacy-product-compatibility'
  source?: 'postgres' | 'firestore' | 'compatibility-layer'
  queryMode?: 'canonical' | 'compatibility'
  unsupportedFilters?: string[]
  supportedSortFields?: string[]
}
```

**ScopedFieldDef** (interface)
```typescript
interface ScopedFieldDef {
  key: string
  label: string
  type: ScopedFieldType
  required?: boolean
  placeholder?: string
  help?: string
  options?: FieldOption[]
  defaultValue?: JsonValue
  showInTable?: boolean
  showInDetail?: boolean
}
```

**ProductFieldsConfig** (interface)
```typescript
interface ProductFieldsConfig {
  fields: ProductFieldDef[]
}
```

**JsonPrimitive** = `string | number | boolean | null`

**JsonValue** = ``

**ISODateString** = `string`

**ProductFacetMap** = `Record<string, string[]>`

**ProductUpdateInput** = `Partial<Omit<ProductInput, 'id'>>`

**ScopedFieldType** = ``

**ProductFieldScope** = `'public' | 'admin'`

**ProductFieldDef** = `ScopedFieldDef & { scope?: ProductFieldScope }`

### proof

**ProofValues** (interface)
```typescript
interface ProofValues {
  [key: string]: JsonValue | Record<string, JsonValue> | Record<string, Record<string, JsonValue>> | undefined
  owner?: Record<string, JsonValue>
  personal?: Record<string, Record<string, JsonValue>>
}
```

**Proof** (interface)
```typescript
interface Proof {
  collectionId: string
  createdAt?: string
  id: string
  uid?: string | null
  productId: string
  tokenId?: string
  userId?: string
  batchId?: string | null
  variantId?: string | null
  lotId?: string | null
  claimable?: boolean
  virtual?: boolean
  transient?: boolean
  data?: Record<string, JsonValue>
  values?: ProofValues
}
```

**ProofWrite** (interface)
```typescript
interface ProofWrite {
  id?: string
  values?: ProofValues
  data?: Record<string, JsonValue>
  admin?: Record<string, JsonValue>
  owner?: Record<string, JsonValue>
  claimable?: boolean
  [key: string]: JsonValue | Record<string, JsonValue> | ProofValues | undefined
}
```

**ProofInput** (interface)
```typescript
interface ProofInput {
  proof?: ProofWrite
  values?: ProofValues
  claimable?: boolean
  assign?: ProofAssign
  comms?: CommsTriggerMap
  notify?: boolean
  core?: ProofWrite
  data?: Record<string, JsonValue>
  admin?: Record<string, JsonValue>
}
```

**ProofValuesUpdateInput** (interface)
```typescript
interface ProofValuesUpdateInput {
  [key: string]: JsonValue | Record<string, JsonValue> | undefined
  owner?: Record<string, JsonValue>
  personal?: Record<string, JsonValue>
}
```

**ProofClaimInput** (interface)
```typescript
interface ProofClaimInput {
  data?: Record<string, any>
  comms?: CommsTriggerMap
}
```

**ProofFieldsConfig** (interface)
```typescript
interface ProofFieldsConfig {
  fields: ProofFieldDef[]
}
```

**GrantAudience** (interface)
```typescript
interface GrantAudience {
  kind: 'public_link' | 'named'
  email?: string
  userId?: string
}
```

**ProofGrant** (interface)
```typescript
interface ProofGrant {
  grantId: string
  proofId: string
  productId?: string | null
  scope: GrantScope[]
  moderate?: boolean
  audience: GrantAudience
  createdBy: string
  expiresAt?: string | null
  revokedAt?: string | null
  redeemedBy?: { userId?: string; guestName?: string; redeemedAt: string }
  redeemCount: number
  createdAt: string
  updatedAt: string
  token?: string
}
```

**GrantCreateOptions** (interface)
```typescript
interface GrantCreateOptions {
  scope: GrantScope[]
  audience?: GrantAudience
  expiresAt?: Date | string
  moderate?: boolean
}
```

**RedeemGrantOptions** (interface)
```typescript
interface RedeemGrantOptions {
  guestName?: string
}
```

**ProofTransfer** (interface)
```typescript
interface ProofTransfer {
  id: string
  proofId: string
  productId?: string | null
  type: ProofTransferType
  state: ProofTransferState
  fromUserId?: string | null
  toUserId?: string | null
  toEmail?: string | null
  waitingForAddress?: boolean
  toAddressType?: 'email' | 'phone' | null
  toContactId?: string | null
  expiresAt?: string | null
  initiatedByUserId?: string | null
  initiatedByRole?: 'owner' | 'claimant' | 'admin' | null
  disputeReason?: string | null
  disputeDeadline?: string | null
  completedAt?: string | null
  createdAt: string
  updatedAt: string
}
```

**CommsTrigger** (interface)
```typescript
interface CommsTrigger {
  templateId: string
  channel?: 'preferred' | 'email' | 'sms' | 'push' | 'wallet' | 'whatsapp'
  props?: Record<string, any>
  notify?: boolean
  appId?: string
}
```

**TransferProofOptions** (interface)
```typescript
interface TransferProofOptions {
  comms?: CommsTriggerMap
  toEmail?: string
  toPhone?: string
  keepAddress?: boolean
  toUserId?: string
  toName?: string
  release?: boolean
  message?: string
  notify?: boolean
}
```

**WaitingTransfer** (interface)
```typescript
interface WaitingTransfer {
  id: string
  productId: string | null
  proofId: string
  createdAt: string
  expiresAt: string | null
}
```

**ProofAssign** (interface)
```typescript
interface ProofAssign {
  email?: string
  phone?: string
  name?: string
  keepAddress?: boolean
}
```

**TransferProofResult** (interface)
```typescript
interface TransferProofResult {
  ok: boolean
  mode: 'directed' | 'open_release'
  transfer: ProofTransfer
}
```

**TransferOptions** (interface)
```typescript
interface TransferOptions {
  comms?: CommsTriggerMap
  notify?: boolean
}
```

**ProofUpdateInput** = `Partial<ProofWrite> & { proof?: ProofWrite }`

**ProofFieldScope** = `'public' | 'owner' | 'personal' | 'admin'`

**ProofFieldDef** = `ScopedFieldDef & { scope?: ProofFieldScope }`

**GrantScope** = `'read' | 'comment' | 'contribute' | 'admin' | 'verify_owner'`

**RedeemGrantResult** = ``

**ProofTransferType** = `'directed' | 'open_release' | 'contested'`

**ProofTransferState** = ``

**CommsTriggerMap** = `Record<string, CommsTrigger>`

### publicAccess

**PublicAccessView** (interface)
```typescript
interface PublicAccessView {
  levels: PublicAccessLevels
}
```

**PublicAccessSetting** (interface)
```typescript
interface PublicAccessSetting {
  preset: PublicAccessPreset
  groups: PublicAccessLevels
  teamUserGroups: string[]
  start?: PublicAccessStart | null
}
```

**PublicAccessInput** (interface)
```typescript
interface PublicAccessInput {
  preset?: PublicAccessPreset
  groups?: Partial<PublicAccessLevels>
  teamUserGroups?: string[]
  start?: PublicAccessStart
}
```

**PublicAccessLevel** = `'anyone' | 'link' | 'signedIn' | 'team' | 'none'`

**PublicAccessGroup** = ``

**PublicAccessLevels** = `Record<PublicAccessGroup, PublicAccessLevel>`

**PublicAccessPreset** = `'publicBrand' | 'customersOnly' | 'internal' | 'custom'`

**PublicAccessStart** = `'products' | 'website' | 'internal'`

**ScanAccess** = `'signedIn' | 'team' | 'none'`

### qr

**QrShortCodeLookupResult** (interface)
```typescript
interface QrShortCodeLookupResult {
  collectionId?: string
  productId?: string
  proofId?: string
  code: string
  access?: ScanAccess
}
```

### query

**QueryFieldTest** (interface)
```typescript
interface QueryFieldTest {
  eq?: QueryValue
  ne?: QueryValue
  gt?: QueryValue
  gte?: QueryValue
  lt?: QueryValue
  lte?: QueryValue
  in?: QueryValue[]
  nin?: QueryValue[]
  contains?: string
  startsWith?: string
  isNull?: boolean
  has?: string
  hasAny?: string[]
  hasAll?: string[]
}
```

**QueryWhere** (interface)
```typescript
interface QueryWhere {
  and?: QueryWhere[]
  or?: QueryWhere[]
  not?: QueryWhere
  [field: string]: QueryValue | QueryFieldTest | QueryKeyedTest | QueryWhere | QueryWhere[] | undefined
}
```

**QueryPeriodGroup** (interface)
```typescript
interface QueryPeriodGroup {
  field: string
  by: 'day' | 'week' | 'month' | 'year'
}
```

**StandardQuery** (interface)
```typescript
interface StandardQuery {
  where?: QueryWhere
  orderBy?: Array<Record<string, 'asc' | 'desc'>>
  limit?: number
  cursor?: string | null
  select?: string[]
  count?: boolean
  groupBy?: Array<string | QueryPeriodGroup>
  aggregates?: Record<string, QueryAggregate>
  expand?: string[] | Record<string, string[] | true>
  q?: string
  timeZone?: string
}
```

**QueryDeclaredField** (interface)
```typescript
interface QueryDeclaredField {
  type: string
  label?: string
  options?: Array<string | number>
  list?: string
  to?: string
  unit?: 'money' | 'minutes' | 'hours' | 'days' | 'percent'
  currencyField?: string
  personal?: boolean
  can: string[]
}
```

**QueryDeclaredType** (interface)
```typescript
interface QueryDeclaredType {
  type: string
  recordType?: string
  label: string
  about?: string
  fields: Record<string, QueryDeclaredField>
}
```

**QueryDescription** (interface)
```typescript
interface QueryDescription {
  name: string
  fields: Record<string, { type: 'string' | 'number' | 'boolean' | 'date' | 'list' | 'keyed' | 'json'; about?: string; can: string[] }>
  count: boolean
  aggregates: boolean
  search?: string
  links: Record<string, { to: string; by: string; about?: string }>
  limits: { limit: number; groups: number }
  shape: string
  declared?: QueryDeclaredType[]
}
```

**QueryValue** = `string | number | boolean`

**QueryKeyedTest** = `Record<string, QueryValue | { eq?: QueryValue`

**QueryAggregateKind** = ``

**QueryAggregate** = `QueryAggregateKind & { where?: QueryWhere }`

### realtime

**RealtimeScope** (interface)
```typescript
interface RealtimeScope {
  collectionId: string
  appId?: string
}
```

**RealtimeMessage** (interface)
```typescript
interface RealtimeMessage {
  channel: string
  event: string
  data: unknown
  at?: number
}
```

**RealtimeChangeEvent** (interface)
```typescript
interface RealtimeChangeEvent {
  type: string
  id?: string
  appId?: string
  recordType?: string
  productId?: string
  proofId?: string
  status?: string
  kind?: string
  at: number
}
```

**RealtimeChangeFilter** (interface)
```typescript
interface RealtimeChangeFilter {
  type?: string
  id?: string
  appId?: string
  recordType?: string
  productId?: string
  proofId?: string
  kind?: string
}
```

**RealtimeChannelDeclaration** (interface)
```typescript
interface RealtimeChannelDeclaration {
  name: string
  subscribe?: "public" | "signedIn" | "admin"
  publish?: "public" | "signedIn" | "admin" | "server"
}
```

### reportAnswer

**ReportQuestion** (interface)
```typescript
interface ReportQuestion {
  report: string
  conditions: ReportConditions
}
```

**ReportFormat** (interface)
```typescript
interface ReportFormat {
  format?: 'number' | 'money' | 'percent' | 'date' | 'text'
  currency?: string
  minor?: boolean
}
```

**ReportTable** (interface)
```typescript
interface ReportTable {
  type: 'table'
  title: string
  columns: ReportColumn[]
  rows: Array<Record<string, number | string | boolean | null>>
  total?: Record<string, number | string | null>
}
```

**ReportList** (interface)
```typescript
interface ReportList {
  type: 'list'
  title: string
  columns: ReportColumn[]
  rows: Array<Record<string, number | string | boolean | null>>
  count?: number
}
```

**ReportText** (interface)
```typescript
interface ReportText {
  type: 'text'
  title?: string
  text: string
}
```

**ReportAnswer** (interface)
```typescript
interface ReportAnswer {
  parts: ReportPart[]
}
```

**ReportPart** = `ReportFigure | ReportLine | ReportBars | ReportTable | ReportList | ReportText`

**QueryableObject** = ``

**ServerFunctionQueries** = `Record<QueryableObject, (body?: StandardQuery) => Promise<QueryResult>>`

### research

**ResearchFetchInput** (interface)
```typescript
interface ResearchFetchInput {
  url: string
  type?: string
  schemaType?: string
  forceRefresh?: boolean
}
```

**ResearchFetchResult** (interface)
```typescript
interface ResearchFetchResult {
  provider: 'firecrawl' | 'web'
  status: number | null
  markdown?: string | null
  html?: string | null
  metadata?: Record<string, any> | null
  schemas: any[]
  url: string
  cached: boolean
  fetchedAt?: string
}
```

### roles

**AppRole** = `keyof typeof APP_ROLE_INFO`

### segments

**InteractionFilterValue** (interface)
```typescript
interface InteractionFilterValue {
  interactionId: string
  scope?: string  // ← NEW: Scope filtering
  outcome?: string
  from?: string  // ISO date string
  to?: string    // ISO date string
}
```

**OwnershipAttributePredicate** (interface)
```typescript
interface OwnershipAttributePredicate {
  path: string
  operator: OwnershipAttributeOperator
  value?: string | number
}
```

**OwnershipFacetSelector** (interface)
```typescript
interface OwnershipFacetSelector {
  key: string
  value: string
}
```

**SegmentRecord** (interface)
```typescript
interface SegmentRecord {
  id: string
  collectionId: string
  appId?: string
  name: string
  filterType: 'dynamic' | 'static'
  estimatedCount?: number
  lastCalculatedAt?: string
  createdAt: string
  data?: {
  filterRules: SegmentFilterRule[]
  description?: string
  staticContactIds?: string[]
  [key: string]: unknown
  }
}
```

**SegmentCalculateResult** (interface)
```typescript
interface SegmentCalculateResult {
  scheduled: boolean
  lastCalculatedAt?: string
  estimatedCount?: number | null
  note?: string
}
```

**CustomFieldOperator** = ``

**OwnershipAttributeOperator** = `'equals' | 'exists' | 'gt' | 'gte' | 'lt' | 'lte'`

**SegmentFilterRule** = ``

### serviceAccounts

**ServiceAccount** (interface)
```typescript
interface ServiceAccount {
  id: string
  name: string
  access: ServiceAccountAccess | null
  active: boolean
  home: boolean
  alsoOn?: ServiceAccountCollection[]
  homeCollection?: { collectionId: string; title: string }
  createdAt: string
  createdBy: string | null
  lastUsedAt: string | null
  keyCreatedAt: string
  keyHint: string
}
```

**ServiceAccountCollection** (interface)
```typescript
interface ServiceAccountCollection {
  collectionId: string
  title: string
  access: ServiceAccountAccess | null
}
```

**ServiceAccountInput** (interface)
```typescript
interface ServiceAccountInput {
  name: string
  access: ServiceAccountAccess
}
```

**ServiceAccountUpdateInput** (interface)
```typescript
interface ServiceAccountUpdateInput {
  name?: string
  access?: ServiceAccountAccess
}
```

**ServiceAccountCreateResult** (interface)
```typescript
interface ServiceAccountCreateResult {
  serviceAccount: ServiceAccount
  key: string
}
```

**ServiceAccountKeyResult** (interface)
```typescript
interface ServiceAccountKeyResult {
  key: string
}
```

**ServiceAccountAccess** = `"User" | "Reporter" | "Assigner" | "Admin"`

### shop

**ShopPostedConfig** (interface)
```typescript
interface ShopPostedConfig {
  weight?: number
}
```

**ShopPrice** (interface)
```typescript
interface ShopPrice {
  id: string
  collectionId: string
  productId: string
  variantId: string | null
  appId: string
  currency: string
  amount: number
  compareAtAmount: number | null
  delivery: ShopDelivery
  deliveryConfig: ShopDeliveryConfig | Record<string, never>
  trackStock: boolean
  active: boolean
  sort: number
  metadata: ShopPriceMetadata
  createdAt: string
  updatedAt: string
}
```

**ShopPriceInput** (interface)
```typescript
interface ShopPriceInput {
  productId: string
  variantId?: string | null
  appId?: string
  currency?: string
  amount: number
  compareAtAmount?: number | null
  delivery?: ShopDelivery
  deliveryConfig?: ShopDeliveryConfig | ShopPostedConfig
  trackStock?: boolean
  active?: boolean
  sort?: number
  metadata?: ShopPriceMetadata
}
```

**ShopShippingRate** (interface)
```typescript
interface ShopShippingRate {
  id: string
  label: string
  amount: number
  days?: string
  perItem?: number
  bands?: ShopWeightBand[]
}
```

**ShopWeightBand** (interface)
```typescript
interface ShopWeightBand {
  upTo: number
  amount: number
}
```

**ShopShippingZone** (interface)
```typescript
interface ShopShippingZone {
  id: string
  name: string
  countries: string[]
  rates: ShopShippingRate[]
  freeOver: number | null
}
```

**ShopSettings** (interface)
```typescript
interface ShopSettings {
  currency: string
  appId: string
  seller: { name?: string; address?: string; email?: string; phone?: string; vatNumber?: string }
  vat: { registered: boolean; rate: number }
  shipping: {
  rates: ShopShippingRate[]
  freeOver: number | null
  collection: { label: string } | null
  zones?: ShopShippingZone[]
  }
  policies: { returns?: string; terms?: string; privacy?: string }
  stripe: { accountId: string | null }
  stockContainerId: string | null
  stockAlerts: { at: number | null }
  returns: { days: number }
  checkout: {
  successUrl: string | null
  cancelUrl: string | null
  expiresMinutes: number
  allowedHosts: string[]
  }
  digital: { euBuyers: boolean }
  browse: { categories: string | null }
  reminders: { checkout: boolean }
  feed: { productUrl: string | null }
  interaction: { interactionId: string | null }
}
```

**ShopReadiness** (interface)
```typescript
interface ShopReadiness {
  ready: boolean
  missing: { key: string; text: string }[]
}
```

**ShopConnectStatus** (interface)
```typescript
interface ShopConnectStatus {
  connected: boolean
  chargesEnabled?: boolean
  detailsSubmitted?: boolean
  payoutsEnabled?: boolean
  id?: string
}
```

**ShopPublicConfig** (interface)
```typescript
interface ShopPublicConfig {
  currency: string
  seller: { name: string | null; address: string | null; email: string | null; vatNumber?: string }
  vat: { registered: boolean; rate: number }
  shipping: ShopSettings['shipping']
  policies: ShopSettings['policies']
  returns: ShopSettings['returns']
  digital: { euBuyers: boolean }
  browse: ShopSettings['browse']
  reminders: ShopSettings['reminders']
  ready: boolean
}
```

**ShopProduct** (interface)
```typescript
interface ShopProduct {
  priceId: string
  productId: string
  variantId: string | null
  variantName: string | null
  name: string
  description: string | null
  heroImage: any
  amount: number
  compareAtAmount: number | null
  currency: string
  delivery: ShopDelivery
  deliveryKind: ShopDigitalKind | null
  needsSignIn: boolean
  available: number | null
  inStock: boolean
  categories?: string[]
  weight?: number
}
```

**ShopCategory** (interface)
```typescript
interface ShopCategory {
  key: string
  name: string
  count: number
}
```

**ShopImage** (interface)
```typescript
interface ShopImage {
  url: string
  thumbnail: string
  width?: number
  height?: number
}
```

**ShopProductPage** (interface)
```typescript
interface ShopProductPage {
  currency: string
  product: {
  id: string
  name: string
  description: string | null
  images: ShopImage[]
  }
  options: ShopProduct[]
}
```

**ShopPriceMetadata** (interface)
```typescript
interface ShopPriceMetadata {
  options?: string[]
  lowStockAt?: number
  [key: string]: any
}
```

**ShopCheckoutLine** (interface)
```typescript
interface ShopCheckoutLine {
  productId: string
  variantId?: string | null
  quantity?: number
}
```

**ShopCheckoutInput** (interface)
```typescript
interface ShopCheckoutInput {
  lines: ShopCheckoutLine[]
  shippingRateId?: string
  shipTo?: string
  email?: string
  successUrl?: string
  cancelUrl?: string
  orderPageUrl?: string
  acceptances?: { digitalImmediate?: boolean }
  discountCode?: string
  shippingAddress?: ShopAddress
  note?: string
  remind?: boolean
  basketUrl?: string
}
```

**ShopAddress** (interface)
```typescript
interface ShopAddress {
  name?: string
  line1: string
  line2?: string
  city: string
  postal_code: string
  country?: string
}
```

**ShopCheckoutResult** (interface)
```typescript
interface ShopCheckoutResult {
  orderId: string
  checkoutUrl: string
  expiresAt: string | null
  total: number
  discount?: number
  currency: string
  free?: boolean
}
```

**ShopDiscountQuote** (interface)
```typescript
interface ShopDiscountQuote {
  code: string
  percentOff?: number
  amountOff?: number
  freeDelivery: boolean
  currency: string
  subtotal: number
  discount: number
  delivery: number
  shipping: number
  total: number
  free: boolean
  needsAddress: boolean
  lines: { productId: string; variantId: string | null; discount: number }[]
}
```

**ShopDiscountCode** (interface)
```typescript
interface ShopDiscountCode {
  id: string
  code: string
  description: string | null
  percentOff: number | null
  amountOff: number | null
  currency: string | null
  freeDelivery: boolean
  minSpend: number | null
  startsAt: string | null
  endsAt: string | null
  usageLimit: number | null
  oncePerCustomer: boolean
  productIds: string[]
  active: boolean
  showPublicly: boolean
  createdAt: string
  updatedAt: string
  uses?: number
  paying?: number
}
```

**ShopDiscountCodeInput** (interface)
```typescript
interface ShopDiscountCodeInput {
  code: string
  description?: string | null
  percentOff?: number | null
  amountOff?: number | null
  freeDelivery?: boolean
  minSpend?: number | null
  startsAt?: string | null
  endsAt?: string | null
  usageLimit?: number | null
  oncePerCustomer?: boolean
  productIds?: string[]
  active?: boolean
  showPublicly?: boolean
}
```

**ShopOrderDiscount** (interface)
```typescript
interface ShopOrderDiscount {
  code: string
  percentOff?: number
  amountOff?: number
  freeDelivery: boolean
  amount: number
  delivery: number
}
```

**ShopOrderLine** (interface)
```typescript
interface ShopOrderLine {
  id: string
  productId: string
  variantId: string | null
  name: string | null
  quantity: number
  unitAmount: number | null
  lineTotal: number | null
  discount: number
  delivery: ShopDelivery | null
  deliveryKind: ShopDigitalKind | null
  quantityDone: number
  quantityRefunded: number
  priceId: string | null
  appId: string
  files?: string[]
  fee?: { bps: number; amount: number }
}
```

**ShopShipment** (interface)
```typescript
interface ShopShipment {
  id: string
  at: string
  lines: { itemId: string; quantity: number }[]
  carrier?: string
  trackingNumber?: string
  trackingUrl?: string
}
```

**ShopOrder** (interface)
```typescript
interface ShopOrder {
  id: string
  collectionId: string
  orderRef: string | null
  status: ShopOrderStatus
  source: 'shop'
  contactId: string | null
  currency: string
  subtotal: number | null
  discount: number
  shipping: number | null
  tax: number | null
  total: number | null
  refunded: number
  paidAt: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
  email: string | null
  shippingChoice: ShopShippingChoice | null
  shippingAddress: Record<string, any> | null
  note?: string | null
  shipments: ShopShipment[]
  discountCode: ShopOrderDiscount | null
  lines: ShopOrderLine[]
  pageUrl: string | null
  basketUrl?: string | null
  remind?: boolean
  remindedAt?: string | null
}
```

**ShopRestoredBasket** (interface)
```typescript
interface ShopRestoredBasket {
  lines: { productId: string; variantId: string | null; quantity: number }[]
  shipTo: string | null
  discountCode: string | null
}
```

**ShopAttention** (interface)
```typescript
interface ShopAttention {
  code: string
  text: string
  at?: string
  itemId?: string
  lines?: { itemId: string; name: string | null; quantity: number }[]
  reason?: string
  resolvedAt?: string
  resolvedBy?: string
}
```

**ShopOrderAftercare** (interface)
```typescript
interface ShopOrderAftercare {
  canCancel: boolean
  canReturn: boolean
  returnUntil: string | null
  requests: { kind: 'cancel' | 'return'; at: string | null; lines?: { itemId: string; name: string | null; quantity: number }[]; reason?: string; resolved: boolean }[]
}
```

**ShopOrderRequestInput** (interface)
```typescript
interface ShopOrderRequestInput {
  kind: 'cancel' | 'return'
  lines?: { itemId: string; quantity?: number }[]
  reason?: string
  key?: string
}
```

**ShopReceipt** (interface)
```typescript
interface ShopReceipt {
  number: string
  kind: 'vat' | 'receipt'
  orderId: string
  reference: string
  issuedAt: string
  paidAt: string | null
  currency: string
  seller: { name: string | null; address: string | null; email: string | null; phone: string | null; vatNumber: string | null }
  buyer: { name: string | null; address: string[]; email: string | null; vatNumber: string | null; business: boolean }
  vatRate: number | null
  lines: { name: string; quantity: number; unitAmount: number; discount: number; total: number; vat: number; net: number }[]
  delivery: { label: string; total: number; vat: number; net: number } | null
  discountCode: string | null
  totals: { net: number; vat: number; total: number }
  paidWith: string
  refunded: number
  refunds: { at: string | null; amount: number }[]
}
```

**ShopReceiptDetailsInput** (interface)
```typescript
interface ShopReceiptDetailsInput {
  name: string
  address: string
  vatNumber?: string
  key?: string
}
```

**ShopOrderExportOptions** (interface)
```typescript
interface ShopOrderExportOptions {
  from?: string
  to?: string
  status?: string
}
```

**ShopOrderExport** (interface)
```typescript
interface ShopOrderExport {
  filename: string
  contentType: 'text/csv'
  csv: string
  count: number
  truncated: boolean
}
```

**ShopImportOption** (interface)
```typescript
interface ShopImportOption {
  name: string
  sku?: string
  gtin?: string
  amount?: number
  compareAtAmount?: number
  weight?: number
  stock?: number
}
```

**ShopImportItem** (interface)
```typescript
interface ShopImportItem {
  productId: string
  amount?: number
  compareAtAmount?: number
  weight?: number
  stock?: number
  options?: ShopImportOption[]
}
```

**ShopImportSaleInput** (interface)
```typescript
interface ShopImportSaleInput {
  currency?: string
  items: ShopImportItem[]
}
```

**ShopImportSaleResult** (interface)
```typescript
interface ShopImportSaleResult {
  currency: string
  results: Array<{ productId: string; prices: number; optionsAdded: number; stock: boolean; problems: string[] }>
  counts: { products: number; prices: number; optionsAdded: number; failed: number }
}
```

**ShopStockLevel** (interface)
```typescript
interface ShopStockLevel {
  priceId: string
  productId: string
  variantId: string | null
  left: number
  level: number | null
  low: boolean
  waiting?: number
}
```

**ShopNotifyResult** (interface)
```typescript
interface ShopNotifyResult {
  waiting?: boolean
  inStock?: boolean
}
```

**ShopFeedCheck** (interface)
```typescript
interface ShopFeedCheck {
  ready: boolean
  count: number
  products: number
  ownAddress: boolean
  problems: Array<{
  key: 'image' | 'smallImage' | 'wrongBarcode' | 'barcode' | 'optionBarcode' | 'description' | 'options' | 'clothing' | 'specs' | (string & {})
  needed: boolean
  total: number
  products: Array<{ id: string; name: string }>
  }>
}
```

**ShopSummary** (interface)
```typescript
interface ShopSummary {
  currency: string
  from: string
  to: string
  orders: number
  sales: number
  refunded: number
  net: number
  averageOrder: number
  discounts: number
  delivery: number
  itemsSold: number
  byDay: { day: string; orders: number; sales: number }[]
  bestSellers: { productId: string; variantId: string | null; name: string; quantity: number; sales: number }[]
  toSend: number
}
```

**ShopShipInput** (interface)
```typescript
interface ShopShipInput {
  lines?: { itemId: string; quantity?: number }[]
  carrier?: string
  trackingNumber?: string
  trackingUrl?: string
}
```

**ShopRefundInput** (interface)
```typescript
interface ShopRefundInput {
  lines?: { itemId: string; quantity?: number }[]
  shipping?: boolean
  amount?: number
  restock?: boolean
  returned?: boolean
  reason?: string
}
```

**ShopDelivery** = `'physical' | 'digital'`

**ShopDigitalKind** = `'proof' | 'download' | 'access' | 'app'`

**ShopDeliveryConfig** = ``

**ShopPriceUpdate** = `Partial<Omit<ShopPriceInput, 'productId' | 'variantId' | 'currency'>>`

**ShopSettingsPatch** = `Partial<Omit<ShopSettings, 'stripe' | 'shipping' | 'checkout' | 'vat' | 'seller' | 'digital' | 'interaction'>> & {`

**ShopDiscountCodeUpdate** = `Partial<ShopDiscountCodeInput>`

**ShopOrderStatus** = `'pending-payment' | 'paid' | 'fulfilled' | 'partly-refunded' | 'refunded' | 'expired'`

### shortLinks

**ShortLinkUtm** (interface)
```typescript
interface ShortLinkUtm {
  source?: string
  medium?: string
  campaign?: string
  term?: string
  content?: string
}
```

**ShortLink** (interface)
```typescript
interface ShortLink {
  id: string
  host: string
  code: string
  shortUrl: string
  name: string | null
  campaign: string | null
  target: ShortLinkTarget
  url: string | null
  utm: ShortLinkUtm
  allowParams: boolean
  status: "active" | "paused" | "blocked"
  endsAt: string | null
  afterEndUrl: string | null
  safety: "ok" | "unsafe" | "unchecked"
  opensTotal: number
  lastOpenedAt: string | null
  moved: boolean
  importedDays?: { from: string; to: string }
  createdAt: string
  updatedAt: string
}
```

**ShortLinkInput** (interface)
```typescript
interface ShortLinkInput {
  target: ShortLinkTarget
  host?: string
  code?: string
  name?: string
  campaign?: string
  utm?: ShortLinkUtm
  allowParams?: boolean
  endsAt?: string | null
  afterEndUrl?: string | null
}
```

**ShortLinkUpdateInput** (interface)
```typescript
interface ShortLinkUpdateInput {
  target?: ShortLinkTarget
  name?: string | null
  campaign?: string | null
  utm?: ShortLinkUtm
  allowParams?: boolean
  status?: "active" | "paused"
  endsAt?: string | null
  afterEndUrl?: string | null
}
```

**ShortDomain** (interface)
```typescript
interface ShortDomain {
  host: string
  kind: "platform" | "business"
  isDefault: boolean
  active: boolean
  takesLinks: boolean
  choosesNames: boolean
}
```

**ShortLinkCodeCheck** (interface)
```typescript
interface ShortLinkCodeCheck {
  host: string
  code: string
  available: boolean
  reason: "shape" | "reserved" | "taken" | null
}
```

**ShortLinkOpensOptions** (interface)
```typescript
interface ShortLinkOpensOptions {
  by?: ShortLinkOpensBy
  from?: string
  to?: string
  days?: number
  limit?: number
}
```

**ShortLinkOpensDay** (interface)
```typescript
interface ShortLinkOpensDay {
  day: string
  opens: number
  qrOpens: number
  nfcOpens: number
  uniqueVisitors: number | null
}
```

**ShortLinkOpensRow** (interface)
```typescript
interface ShortLinkOpensRow {
  key: string | null
  opens: number
  uniqueVisitors: number
}
```

**ShortLinkOpens<T = ShortLinkOpensDay | ShortLinkOpensRow>** (interface)
```typescript
interface ShortLinkOpens<T = ShortLinkOpensDay | ShortLinkOpensRow> {
  by: ShortLinkOpensBy
  from: string
  to: string
  items: T[]
}
```

**ShortLinkTarget** = ``

**ShortLinkOpensBy** = `"day" | "country" | "region" | "city" | "device" | "os" | "browser" | "channel" | "referrer" | "language"`

### signInHistory

**SignInEntry** (interface)
```typescript
interface SignInEntry {
  id: string
  at: string
  outcome: SignInOutcome
  method: SignInMethod
  methodLabel: string
  detail: string | null
  reason: string | null
  reasonLabel: string | null
  site: string | null
  device: string | null
  ip: string | null
  country: string | null
  city: string | null
  network: 'tor' | 'relay' | 'hosting' | null
  newDevice: boolean | null
  newPlace: boolean | null
  person?: SignInPerson | null
}
```

**SignInPerson** (interface)
```typescript
interface SignInPerson {
  uid: string
  name: string | null
  email: string | null
  access: string
}
```

**SignInOutcome** = `'success' | 'failed' | 'second_step' | 'signed_out'`

**SignInMethod** = ``

### tags

**Tag** (interface)
```typescript
interface Tag {
  id:           string                // Internal UUID
  tagId:        string                // Physical tag identifier (NFC UID, QR code, etc.)
  collectionId: string                // Owning collection
  productId:    string | null         // Linked product
  variantId:    string | null         // Product variant
  batchId:      string | null         // Production batch
  proofId:      string | null         // Proof / serial number
  refType:      string | null
  refId:        string | null
  containerId?: string | null
  itemUid?:     string | null
  metadata:     Record<string, any>
  createdAt:    string                // ISO 8601
  updatedAt:    string                // ISO 8601
}
```

**TagIndexEntry** (interface)
```typescript
interface TagIndexEntry {
  tagId:        string
  collectionId: string
  access?:      import("./publicAccess").ScanAccess
}
```

**TagEmbedded** (interface)
```typescript
interface TagEmbedded {
  products?:   Record<string, Product>
  proofs?:     Record<string, Proof>
  containers?: Record<string, Container>
  refs?:       Record<string, any>
  places?:     Record<string, string>
}
```

**TagInput** (interface)
```typescript
interface TagInput {
  tagId:            string           // Required
  productId?:       string
  variantId?:       string
  batchId?:         string
  proofId?:         string           // Required if productId set, unless useSerialNumber=true
  useSerialNumber?: boolean          // Auto-generate a serial number as proofId
  refType?:         string           // Must be paired with refId
  refId?:           string           // Must be paired with refType
  containerId?:     string           // The label on this container (not with proofId)
  metadata?:        Record<string, any>
  force?:           boolean          // Overwrite if tag already exists in this collection
}
```

**BatchCreateTagInput** (interface)
```typescript
interface BatchCreateTagInput {
  tags:  Omit<TagInput, 'force'>[]
  force?: boolean
}
```

**TagUpdateInput** (interface)
```typescript
interface TagUpdateInput {
  productId?:  string
  variantId?:  string
  batchId?:    string
  proofId?:    string
  refType?:    string | null
  refId?:      string | null
  containerId?: string | null
  metadata?:   Record<string, any>   // Merged with existing metadata
}
```

**BatchCreateResult** (interface)
```typescript
interface BatchCreateResult {
  summary: {
  total:     number
  created:   number
  updated:   number
  failed:    number
  conflicts: number
  }
  results: {
  created:   Tag[]
  updated:   Tag[]
  failed:    Array<{ tagId: string; reason: string; message: string }>
  conflicts: Array<{ tagId: string; reason: string; message: string; existingTag: Tag }>
  }
}
```

**LookupTagsInput** (interface)
```typescript
interface LookupTagsInput {
  tagIds: string[]
  expand?: TagExpand[]
}
```

**PublicGetTagResult** (interface)
```typescript
interface PublicGetTagResult {
  tag:      Tag
  embedded: TagEmbedded
}
```

**TagExpand** = `'product' | 'proof' | 'container' | 'ref' | 'place'`

### template

**TemplateLanguages<Words>** (interface)
```typescript
interface TemplateLanguages<Words> {
  language?: string
  languages?: Record<string, Partial<Words>>
}
```

**TemplateBase** (interface)
```typescript
interface TemplateBase {
  id: string
  collectionId: string
  name: string
  description?: string
  type: 'pdf' | 'email' | 'multichannel' | 'label'
  resizeMode?: string
  pdf?: {
  base: { url: string }
  orientation: 'portrait' | 'landscape'
  }
  channels?: {
  email?: {subject: string; body: string} & TemplateLanguages<{ subject: string; body: string }>,
  sms?: { body: string } & TemplateLanguages<{ body: string }>,
  push: { title: string; body: string, url?: string, iconUrl?: string } & TemplateLanguages<{ title: string; body: string; url: string }>,
  wallet?: { header: string; body: string; imageUri?: string }
  }
  parameters: TemplateParameterSchema[]
  subject?: string
  body?: string
  css?: string
  public?: boolean
  engine?: string
  component?: string
  defaultProps?: Record<string, any>
  collections?: string[]
  [k: string]: any
}
```

**TemplateRenderInput** (interface)
```typescript
interface TemplateRenderInput {
  props: Record<string, any>
  channel?: 'email' | 'sms' | 'push' | 'whatsapp'
  language?: string
  contactId?: string
}
```

**TemplateRenderResult** (interface)
```typescript
interface TemplateRenderResult {
  ok: boolean; html: string
}
```

**TemplateRenderSourceInput** (interface)
```typescript
interface TemplateRenderSourceInput {
  engine: 'liquid'
  source: string
  props?: Record<string, any>
  component?: string
}
```

**TemplateInput** = `Omit<TemplateBase, 'id' | 'collectionId'>`

**TemplateUpdate** = `Partial<Omit<TemplateBase, 'id' | 'collectionId'>>`

### translations

**TranslationContext** (interface)
```typescript
interface TranslationContext {
  surface?: string
  field?: string
  [key: string]: TranslationContextValue | undefined
}
```

**TranslationLookupRequestBase** (interface)
```typescript
interface TranslationLookupRequestBase {
  targetLanguage: string
  sourceLanguage?: string
  mode?: TranslationLookupMode
  contentType?: TranslationContentType
  context?: TranslationContext
  returnMeta?: boolean
}
```

**TranslationLookupItem** (interface)
```typescript
interface TranslationLookupItem {
  index: number
  hash: string
  sourceText: string
  translatedText?: string
  status?: TranslationItemStatus
  provider?: string
  model?: string
  isOverride?: boolean
  quality?: TranslationQuality
  createdAt?: string
  updatedAt?: string
}
```

**ResolvedTranslationResult** (interface)
```typescript
interface ResolvedTranslationResult {
  targetLanguage: string
  sourceLanguage?: string
  mode?: TranslationLookupMode
  items: ResolvedTranslationItem[]
}
```

**TranslationHashOptions** (interface)
```typescript
interface TranslationHashOptions {
  trim?: boolean
  collapseWhitespace?: boolean
  unicodeNormalization?: 'NFC' | 'NFKC' | false
}
```

**TranslationResolveOptions** (interface)
```typescript
interface TranslationResolveOptions {
  useLocalCache?: boolean
  refreshLocalCache?: boolean
  localCacheTtlMs?: number
  hashOptions?: TranslationHashOptions
}
```

**TranslationRecord** (interface)
```typescript
interface TranslationRecord {
  id: string
  collectionId: string
  sourceHash: string
  sourceText: string
  sourceLanguage?: string
  targetLanguage: string
  contentType: string
  contextKey?: string | null
  translatedText: string
  provider?: string | null
  model?: string | null
  quality: TranslationQuality
  isOverride: boolean
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}
```

**TranslationUpdateInput** (interface)
```typescript
interface TranslationUpdateInput {
  translatedText?: string
  isOverride?: boolean
  quality?: TranslationQuality
  metadata?: Record<string, any>
}
```

**TranslationTerm** (interface)
```typescript
interface TranslationTerm {
  source: string
  keep?: boolean
  translations?: Record<string, string>
  note?: string
}
```

**TranslationRules** (interface)
```typescript
interface TranslationRules {
  guidance: string
  languages: Record<string, { guidance: string }>
  terms: TranslationTerm[]
  version?: string | null
  updatedAt?: string | null
  limits?: { guidance: number; languageGuidance: number; terms: number; term: number; note: number }
}
```

**TranslationLookupMode** = `'cache-fill' | 'cache-only'`

**TranslationContentType** = `'text/plain' | 'text/html' | 'text/x-liquid' | (string & {})`

**TranslationQuality** = `'machine' | 'human' | 'passthrough' | (string & {})`

**TranslationItemStatus** = `'cached' | 'generated' | 'miss' | 'passthrough' | 'local-cache' | (string & {})`

**TranslationContextValue** = `string | number | boolean | null`

**TranslationLookupInput** = `TranslationLookupSingleInput | TranslationLookupBatchInput`

### userGroups

**UserGroup** (interface)
```typescript
interface UserGroup {
  id: string
  collectionId?: string
  key?: string
  name: string
  description?: string
  members?: string[]
  createdAt?: string
  updatedAt?: string
  deleted?: boolean
  deletedAt?: string | null
  [extra: string]: any
}
```

**UserGroupInput** (interface)
```typescript
interface UserGroupInput {
  name: string
  key?: string
  description?: string
  members?: string[]
  [extra: string]: any
}
```

**UserGroupUpdateInput** (interface)
```typescript
interface UserGroupUpdateInput {
  name?: string
  description?: string
  members?: string[]
  [extra: string]: any
}
```

**UserGroupMember** (interface)
```typescript
interface UserGroupMember {
  uid: string
  name?: string | null
  email?: string | null
}
```

**UserGroupRef** (interface)
```typescript
interface UserGroupRef {
  id: string
  key: string | null
  name: string | null
}
```

**MyUserGroups** (interface)
```typescript
interface MyUserGroups {
  userGroups: string[]
  userGroupIds: string[]
}
```

**UserGroupChange** (interface)
```typescript
interface UserGroupChange {
  id: string
  at: string
  type: UserGroupChangeType
  entityId: string | null
  data: {
  userGroupId: string
  key: string | null
  name: string | null
  userId?: string
  previousName?: string | null
  members?: string[]
  }
  actorType: string | null
  actorId: string | null
}
```

**AddUserGroupMemberInput** = ``

**UserGroupChangeType** = ``

### variant

**Variant** (interface)
```typescript
interface Variant {
  id: string
  name?: string | null
  productId?: string
  collectionId?: string
  createdAt?: string              // ISO 8601
  updatedAt?: string              // ISO 8601
  deleted?: boolean
  deletedAt?: string              // ISO 8601
  [key: string]: any              // Additional (schemaless) variant fields
}
```

**VariantInput** (interface)
```typescript
interface VariantInput {
  name?: string
  [key: string]: any
}
```

**VariantUpdateInput** (interface)
```typescript
interface VariantUpdateInput {
  name?: string
  [key: string]: any
}
```

### wallet

**WalletPassRef** (interface)
```typescript
interface WalletPassRef {
  type: 'booking' | 'contact' | string
  id: string
}
```

**WalletPassContent** (interface)
```typescript
interface WalletPassContent {
  kind: WalletPassKind
  title: string
  subtitle?: string
  start?: string
  end?: string
  timezone?: string
  venue?: { name?: string; address?: string; lat?: number; lng?: number }
  holder?: string
  number?: string
  level?: string
  points?: number
  validUntil?: string
  fields?: Array<{ label: string; value: string }>
  back?: Array<{ label: string; value: string }>
  image?: string
  url?: string
  barcode?: string
}
```

**WalletInWallet** (interface)
```typescript
interface WalletInWallet {
  saved: boolean
  savedAt?: string | null
  removedAt?: string
}
```

**WalletPassLinks** (interface)
```typescript
interface WalletPassLinks {
  google?: string
  apple?: string
}
```

**WalletPassSummary** (interface)
```typescript
interface WalletPassSummary {
  id: string
  kind: WalletPassKind
  ref: WalletPassRef
  title?: string
  start?: string
  links: WalletPassLinks
}
```

**WalletPass** (interface)
```typescript
interface WalletPass {
  id: string
  collectionId: string
  kind: WalletPassKind
  ref: WalletPassRef
  contactId?: string | null
  status: 'active' | 'voided'
  issuedBy?: string | null
  model: WalletPassContent
  code: string
  version: number
  notice?: { header: string; body: string; at: string }
  inWallet?: { apple?: WalletInWallet; google?: WalletInWallet }
  voidReason?: string | null
  links?: WalletPassLinks
  createdAt?: string
  updatedAt?: string
}
```

**IssueWalletPassInput** (interface)
```typescript
interface IssueWalletPassInput {
  ref: WalletPassRef
  contactId?: string
  appId?: string
  pass: WalletPassContent
}
```

**WalletPassKind** = `'event' | 'booking' | 'membership' | 'loyalty'`

### widgets

**NavigationRequest** (interface)
```typescript
interface NavigationRequest {
  appId: string
  deepLink?: string
  params?: Record<string, string>
  productId?: string
  proofId?: string
}
```

**SmartLinksWidgetProps** (interface)
```typescript
interface SmartLinksWidgetProps {
  collectionId: string
  appId: string
  productId?: string
  proofId?: string
  variantId?: string
  batchId?: string
  user?: {
  id?: string
  email?: string
  name?: string
  admin?: boolean
  }
  SL: Record<string, unknown>
  onNavigate?: (request: NavigationRequest | string) => void
  publicPortalUrl?: string
  itemContext?: ItemContext
  tag?: TagContext
  size?: 'compact' | 'standard' | 'large'
  lang?: string
  translations?: Record<string, string>
  EmbeddedWidget?: EmbeddedWidgetComponent
}
```

**EmbeddedWidgetProps** (interface)
```typescript
interface EmbeddedWidgetProps {
  appId?: string
  role?: AppRole
  component?: string
  size?: 'compact' | 'standard' | 'large'
  widgetId?: string
  props?: Record<string, unknown>
  className?: string
  fallback?: unknown
  loading?: unknown
}
```

**EmbeddedWidgetComponent** = `(props: EmbeddedWidgetProps) => any`

### aiGuide (api)

**GuideInfo** (interface)
```typescript
interface GuideInfo {
  enabled: boolean
  name?: string
  modes?: { voice: boolean; text: boolean; start: 'voice' | 'text' }
  suggestions?: string[]
  handoff?: { kind: 'email' | 'phone' | 'url'; value: string } | null
}
```

**ScreenContent** (interface)
```typescript
interface ScreenContent {
  appId?: string | null
  title?: string | null
  content?: string | null
}
```

**GuideWhere** (interface)
```typescript
interface GuideWhere {
  appId?: string | null
  path?: string | null
  params?: Record<string, string>
}
```

**GuideNavigate** (interface)
```typescript
interface GuideNavigate {
  appId: string
  path: string
  params?: Record<string, string>
}
```

**GuideConfirm** (interface)
```typescript
interface GuideConfirm {
  title: string
}
```

**GuideHandOver** (interface)
```typescript
interface GuideHandOver {
  summary: string
  needEmail: boolean
}
```

**GuideCardResult** (interface)
```typescript
interface GuideCardResult {
  ok: boolean
  message?: string
  chat?: boolean
}
```

**GuideTurn** (interface)
```typescript
interface GuideTurn {
  who: 'visitor' | 'guide'
  text: string
}
```

**GuideTeamMessage** (interface)
```typescript
interface GuideTeamMessage {
  id: string
  who: 'you' | 'team' | 'guide'
  text: string
  by?: string
  cut?: boolean
  earlier?: boolean
  at: string
}
```

**GuideTeamChatOptions** (interface)
```typescript
interface GuideTeamChatOptions {
  collectionId: string
  onMessages: (messages: GuideTeamMessage[]) => void
  pollMs?: number
}
```

**GuideTeamChat** (interface)
```typescript
interface GuideTeamChat {
  sessionId: string
  messages: () => GuideTeamMessage[]
  send: (text: string) => Promise<GuideCardResult>
  close: () => void
}
```

**GuideCard** (interface)
```typescript
interface GuideCard {
  title: string
  rows: Array<{ title: string; detail?: string | null; goTo?: string }>
  more?: number
}
```

**GuideStartOptions** (interface)
```typescript
interface GuideStartOptions {
  surface: GuideSurface
  mode?: 'voice' | 'text'
  productId?: string | null
  proofId?: string | null
  apps?: Array<{ id: string; title: string; kind?: 'core' | 'app'; channel?: string }>
  where?: GuideWhere
  language?: string
  screen?: ScreenContent
  readScreen?: () => Promise<ScreenContent | null> | ScreenContent | null
  showApp?: (appId: string) => Promise<void> | void
  openPage?: (to: GuideNavigate) => Promise<void> | void
  goTo?: (productId: string) => Promise<void> | void
  onShow?: (card: GuideCard) => void
  offerPerson?: (handoff: GuideInfo['handoff']) => Promise<void> | void
  onConfirm?: (card: GuideConfirm, answer: { yes: () => Promise<GuideCardResult>; no: () => void }) => void
  onHandOver?: (form: GuideHandOver, send: (input: { message: string; email?: string; name?: string; transcript?: GuideTurn[] }) => Promise<GuideCardResult>) => void
  onState?: (s: LiveState) => void
  onCaption?: (text: string) => void
  onReply?: (text: string) => void
  onError?: (message: string) => void
  onMuted?: (muted: boolean) => void
}
```

**GuideSurface** = `'portal' | 'hub'`

**ContentHandler** = `(ctx: { reason?: string }) => Promise<ScreenContent | null> | ScreenContent | null`

### appConfiguration (api)

**AppConfigOptions** (type)
```typescript
type AppConfigOptions = {
  /** The app ID */
  appId: string
  
  /** Collection ID (required for most operations) */
  collectionId?: string
  /** Product ID (optional - for product-scoped config) */
  productId?: string
  /** Variant ID (optional - for variant-scoped config) */
  variantId?: string
  /** Batch ID (optional - for batch-scoped config) */
  batchId?: string
  
  /** Item ID - required for getDataItem/removeDataItem */
  itemId?: string
  
  /**
   * Configuration object for setConfig.
   * For admin-only values in app config, store them under a top-level `admin` object.
   * Public reads return the root config but omit `config.admin`.
   */
  config?: any
  /** Data object for setDataItem. Best for small keyed scoped documents rather than richer app domain objects. */
  data?: any
}
```

### auth (api)

**LoginResult** (type)
```typescript
type LoginResult = {
  id: string
  name: string
  email: string
  bearerToken: string
  account: Record<string, any>
}
```

**VerifyTokenResult** (type)
```typescript
type VerifyTokenResult = {
  valid: boolean
  id?: string
  name?: string
  email?: string
  account?: Record<string, any>
}
```

### conditions (api)

**SaveConditionInput** = `Omit<SavedCondition, "id" | "deleted">`

### functions (api)

**FunctionListEntry** (interface)
```typescript
interface FunctionListEntry {
  name: string; visibility?: string; trigger?: string
}
```

**FunctionCallOptions** (interface)
```typescript
interface FunctionCallOptions {
  appId?: string
  channel?: string | null
  stepIn?: string
}
```

**FunctionSiteUrlOptions** (interface)
```typescript
interface FunctionSiteUrlOptions {
  channel?: string
  path?: string
  query?: Record<string, string>
}
```

**FunctionCallResult** = `any`

**FunctionListResult** = `ListResult<FunctionListEntry>`

### secrets (api)

**AppSecretOptions** (interface)
```typescript
interface AppSecretOptions {
  appId?: string
}
```

### conditions (utils)

**BaseCondition** (interface)
```typescript
interface BaseCondition {
  type: string
  contains?: boolean
  passes?: boolean
}
```

**ConditionSet** (interface)
```typescript
interface ConditionSet {
  id?: string
  type?: 'and' | 'or'
  conditions?: Condition[]
}
```

**UserLocation** (interface)
```typescript
interface UserLocation {
  country?: string
  latitude?: number
  longitude?: number
}
```

**PlatformInfo** (interface)
```typescript
interface PlatformInfo {
  android?: boolean
  ios?: boolean
  win?: boolean
  mac?: boolean
}
```

**StatsInfo** (interface)
```typescript
interface StatsInfo {
  version?: string | null
  platform?: PlatformInfo
  mobile?: boolean
}
```

**UserInfo** (interface)
```typescript
interface UserInfo {
  valid: boolean
  uid?: string
  location?: UserLocation
  groups?: string[]
}
```

**ProductInfo** (interface)
```typescript
interface ProductInfo {
  id: string
  tags?: Record<string, any>
  facets?: Record<string, string[]>
}
```

**ProofInfo** (interface)
```typescript
interface ProofInfo {
  id?: string
  userId?: string
  claimable?: boolean
  virtual?: boolean
}
```

**CollectionInfo** (interface)
```typescript
interface CollectionInfo {
  id: string
  roles?: Record<string, any>
}
```

**ConditionOptions** (interface)
```typescript
interface ConditionOptions {
  condition?: ConditionSet
  conditionId?: string
  conditionStack?: string[]
  user?: UserInfo
  product?: ProductInfo
  proof?: ProofInfo
  collection?: CollectionInfo
  itemContext?: ItemContext
  stats?: StatsInfo
  fetchCondition?: (collectionId: string, conditionId: string) => Promise<ConditionSet | null>
  getLocation?: () => Promise<{ latitude: number; longitude: number }>
  debugConditions?: boolean | ConditionDebugOptions
  [key: string]: any
}
```

**ConditionDebugOptions** (interface)
```typescript
interface ConditionDebugOptions {
  enabled?: boolean
  logger?: ConditionDebugLogger
  label?: string
}
```

**RegionKey** = `keyof typeof REGION_COUNTRIES`

**Condition** = ``

**ConditionDebugLogger** = `(...args: any[]) => void`

### freeTimes (utils)

**TimeInterval** (interface)
```typescript
interface TimeInterval {
  start: number
  end: number
}
```

**FreeTimesOptions** (interface)
```typescript
interface FreeTimesOptions {
  hours: StandardSchedule | TimeInterval[]
  busy?: Array<FreeBusyInterval | TimeInterval>
  from: string | number | Date
  to: string | number | Date
  duration: number
  step?: number
  bufferBefore?: number
  bufferAfter?: number
  minNotice?: number
  now?: number
  buffersWithinHours?: boolean
}
```

**FreeTimeSlot** (interface)
```typescript
interface FreeTimeSlot {
  start: string
  end: string
}
```

### paths (utils)

**PortalPathOptions** (interface)
```typescript
interface PortalPathOptions {
  collection: Collection | { shortId: string; portalUrl?: string; shortCodeUrl?: string }
  product?: Product
  productId?: string
  batch?: Batch
  batchId?: string
  variant?: { id: string } | string
  lot?: Pick<Lot, 'lotNumber'> | string
  proof?: Proof | string
  queryParams?: Record<string, string>
  version?: string | null
  pathOnly?: boolean
  customDomain?: boolean
}
```

**Gs1DigitalLinkOptions** (interface)
```typescript
interface Gs1DigitalLinkOptions {
  collection?: Collection | { shortId?: string; portalUrl?: string; shortCodeUrl?: string; redirectUrl?: string }
  domain?: string
  gtin?: string
  product?: Product
  ownGtin?: boolean
  cpv?: string | { id: string }
  variant?: string | { id: string }
  lot?: string | { id: string }
  batch?: Batch | string
  serial?: string | { id?: string; serialNumber?: string }
  expiry?: string | Date
  ais?: Record<string, string | number | Date>
  linkType?: string
  queryParams?: Record<string, string>
  version?: string | null
  customDomain?: boolean
  pathOnly?: boolean
}
```

## API Functions

### address

**page**(appId: string, params: { collectionId: string }) → `Promise<AppPageLink | null>`
Where an app's public page is, on the business's own address. Public: use it from the app's admin ("Open the game") and from share buttons, instead of building the CDN address by hand. Add the app's own route to it: `${link.url}#/play`. The page carries no collectionId or appId: the address says it. Resolves null when the app has no page on that collection (not installed, or a connector). const link = await SL.address.page(appId, { collectionId }) window.open(`${link?.url ?? fallback}#/play`, '_blank')

### address.admin

**get**(params: { collectionId: string }) → `Promise<AddressResult>`
Everything about the business's address: name, own domain, front page, websites that can take it, app pages.

**checkName**(params: { collectionId: string; name: string }) → `Promise<AddressNameAvailability>`
Is this name free? (lower-case letters, numbers and hyphens)

**setName**(params: { collectionId: string; name: string }) → `Promise<`
Choose (or change) the business's name: `<name>.smartlinks.host`. The previous name is released.

**setFront**(params: { collectionId: string } & AddressFront) → `Promise<`
What the front page shows. Applies to the business's name, its automatic address and its own domain together. A website must be installed and live; a redirect must be https and not one of its own addresses.

**setPage**(appId: string, params: { collectionId: string } & { name?: string; listed?: boolean }) → `Promise<`
Rename an app's page (old names keep redirecting) and/or show it on the holding page.

### adminCards.admin

**list**(params: { collectionId: string }) → `Promise<AdminCardsResult>`
The collection's dashboard: every card, in display order, with its cached payload and how fresh it is (`state`). Never waits on slow cards — those come back `stale` / `pending` and arrive later as a realtime `cards` change. Returns `{ items, nextCursor, hidden, layout }`: the cards to show are in `items`; `hidden` are the cards the layout hides. The dashboard is not paged, so `nextCursor` is always `null`. ```typescript const { items: cards, hidden, layout } = await adminCards.admin.list({ collectionId }) ```

**refresh**(cardId: string, params: { collectionId: string; appId: string }) → `Promise<AdminCard>`
Recompute one card now (the card's "refresh" button). Rate-limited per card.

**runAction**(cardId: string, params: { collectionId: string; appId: string; action: string; input?: Record<string, unknown> }) → `Promise<AdminCardActionResult>`
Run one of a card's actions (a button that has `run`): the app does it, and answers with the card as it now stands. Ask the person first; the SDK's card view does. An app that says no throws with its own words. POST /admin/collection/:collectionId/cards/:appId/:cardId/action

**setLayout**(params: { collectionId: string } & StudioHomeLayout) → `Promise<StudioHomeLayout>`
Save the collection's dashboard layout (order, sizes, hidden cards) — every admin sees it.

### agent

**run**(params: { collectionId: string } & AgentRunInput) → `Promise<AgentRunResult>`
Run the server-side AI agent loop once: assembles the tool set, runs the model, executes tool calls, and returns the final text + the tool trace. POST /admin/collection/:collectionId/ai/agent/run

**listTools**(params: { collectionId: string } & AgentToolsOptions) → `Promise<ListResult<AgentToolDefinition>>`
List the tools the agent can use (optionally scoped by capability / name). Returns `{ items, nextCursor }`: the tools are in `items`. The list is not paged, so `nextCursor` is always `null`. GET /admin/collection/:collectionId/ai/agent/tools ```typescript const { items: tools } = await ai.agent.admin.listTools({ collectionId: 'coll_123', allowCapabilities: 'read' }) ```

### analytics.admin

**summary**(params: { collectionId: string } & AnalyticsSummaryInput) → `Promise<AnalyticsSummaryResult>`
Totals for a period, with the filters given (admin only).

**timeseries**(params: { collectionId: string } & AnalyticsTimeseriesInput) → `Promise<AnalyticsTimeseriesResult>`
A count for each day, week or month of a period (admin only).

**breakdown**(params: { collectionId: string } & AnalyticsBreakdownInput) → `Promise<AnalyticsBreakdownResult>`
A count for each value of one field, such as page, country or device (admin only).

**events**(params: { collectionId: string } & AnalyticsEventsInput) → `Promise<AnalyticsEventsResult>`
The raw events behind the reports, newest first unless `orderBy` says otherwise. Returns `{ items, nextCursor, source, sort }`: the event rows are in `items`; `nextCursor` is `null` on the last page. Page with `limit` and `cursor`; the time window is `from` / `to`. ```typescript const query = { source: 'events' as const, eventType: 'page_view', from: '2026-11-01T00:00:00Z', limit: 100 } let page = await analytics.admin.events({ collectionId, ...query, orderBy: [{ timestamp: 'asc' }] }) while (page.nextCursor) { page = await analytics.admin.events({ collectionId, ...query, orderBy: [{ timestamp: 'asc' }], cursor: page.nextCursor }) } ```

**web**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsDashboardResult>`
The older web dashboard report (admin only). New code uses `summary`, `timeseries` and `breakdown`.

**clicks**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsDashboardResult>`
The older link-clicks dashboard report (admin only). New code uses `summary`, `timeseries` and `breakdown`.

**tagScans**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsDashboardResult>`
The older tag-scans dashboard report (admin only). New code uses `summary`, `timeseries` and `breakdown`.

**products**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsProductsResult>`
The older per-product report (admin only).

**qrCodes**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsQrCodesResult>`
The older per-QR-code report (admin only).

**tags**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsTagsResult>`
The older per-tag report (admin only).

**weekly**(params: { collectionId: string } & AnalyticsWeeklyInput) → `Promise<AnalyticsTimeseriesResult>`
A count for each week of a period (admin only).

**country**(params: { collectionId: string } & LegacyAnalyticsInput) → `Promise<AnalyticsBreakdownResult>`
A count for each country (admin only).

**topPages**(params: { collectionId: string } & AnalyticsClassicReportInput) → `Promise<AnalyticsBreakdownResult>`
The most-viewed pages in a period (admin only).

**topReferrers**(params: { collectionId: string } & AnalyticsClassicReportInput) → `Promise<AnalyticsBreakdownResult>`
The sites that sent the most visitors in a period (admin only).

**topCampaigns**(params: { collectionId: string } & AnalyticsClassicReportInput) → `Promise<AnalyticsBreakdownResult>`
The campaigns that brought the most visitors in a period (admin only).

**topSources**(params: { collectionId: string } & AnalyticsClassicReportInput) → `Promise<AnalyticsBreakdownResult>`
The campaign sources that brought the most visitors in a period (admin only).

**topDestinations**(params: { collectionId: string } & AnalyticsClassicReportInput) → `Promise<AnalyticsBreakdownResult>`
The outside sites visitors clicked through to most in a period (admin only).

### analytics.browser

**configure**(config: AnalyticsBrowserConfig) → `void`
Set defaults for every event the browser helpers send: fixed fields, a function that supplies fields at send time, and whether campaign parameters are read from the address.

**getSessionId**() → `AnalyticsSessionId | undefined`
This visit's session id; made on first use.

**getVisitorId**() → `string | undefined`
This browser's visitor id; made and remembered on first use.

**setVisitorId**(visitorId: string,
      options?: AnalyticsVisitorIdOptions) → `string`
Use your own visitor id from now on, and remember it.

**clearVisitorId**(options?: Pick<AnalyticsVisitorIdOptions, 'storage' | 'storageKey'>) → `void`
Forget the remembered visitor id.

**captureCampaignParams**(search?: string) → `Partial<CollectionAnalyticsEvent>`
The campaign fields (utm and the like) read from the page's address, or from the query string given.

**setLocation**(location: TagAnalyticsEvent['location'] | null) → `void`
Set the location that later tag events carry; null clears it.

**clearLocation**() → `void`
Stop adding a location to later events.

**getLocation**() → `TagAnalyticsEvent['location'] | undefined`
The location later events will carry, if one is set.

**detectDevice**() → `CollectionAnalyticsEvent['deviceType']`
The kind of device this browser is on.

**captureLocation**(options: AnalyticsGeolocationCaptureOptions = {}) → `Promise<TagAnalyticsEvent['location'] | null>`
Ask the browser where the device is (the visitor is asked to allow it) and keep the answer for later events. Null when refused or unavailable.

**trackCollection**(event: Partial<CollectionAnalyticsEvent> & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Send a web event after filling in what the browser knows: session, visitor, device, page, referrer and campaign. Nothing to await: the event is queued. Use this, not `analytics.collection.track`, from a page.

**trackTag**(event: Partial<TagAnalyticsEvent> & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Send a tag event after filling in what the browser knows (session, visitor, device, location). Nothing to await: the event is queued.

**trackPageView**(event: Partial<CollectionAnalyticsEvent> & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Record that the visitor saw a page: `trackCollection` with `eventType` already `'page_view'`. Pass `collectionId` and whatever the page is about (`productId`, `appId`).

**trackLinkClick**(event: AnalyticsLinkClickInput & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Record a click on a link: `trackCollection` with `eventType` `'click_link'`, the page it was on, and whether the link leaves the site.

**trackTagScan**(event: Partial<TagAnalyticsEvent> & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Record a tag scan: `trackTag` with `eventType` already `'scan_tag'`.

**bindPageViews**(binding: AnalyticsPageViewBindingOptions = {}) → `() => void`
Record a page view on load and on every later change of address in a single-page app. Returns the function that stops it.

**bindLinkTracking**(binding: AnalyticsLinkBindingOptions = {}) → `() => void`
Record every click on a link inside `root` (the whole page by default). Returns the function that stops it.

### analytics.collection

**track**(event: CollectionAnalyticsEvent & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Fire-and-forget collection analytics event. Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.

### analytics.tag

**track**(event: TagAnalyticsEvent & AnalyticsTrackOptions) → `AnalyticsTrackResult`
Fire-and-forget tag analytics event. Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.

### app.cases

Workflow-oriented app objects for issues, requests, claims, and tasks that move through statuses and often need assignment or history.

**create**(params: { collectionId: string; appId: string } & CaseInput & BotCheckOptions) → `Promise<AppCase>`
Create a new case POST /cases

**list**(named: { collectionId: string; appId: string } & CaseListOptions) → `Promise<ListResult<AppCase>>`
List cases with optional query parameters GET /cases Returns `{ items, nextCursor, count }`: the cases are in `items`, `count` is how many match in all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`. Sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `closedAt`) takes a range: `{ gte, lte }`. `includeDeleted`, `contactId`, `companyId` and `assignedTo` are for admin calls (`app.cases.admin.list`) only: the public list refuses a parameter it does not read. ```typescript let page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50 }) console.log(page.items, page.count) while (page.nextCursor) { page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50, cursor: page.nextCursor }) } // This month's cases, most urgent first await app.cases.list({ collectionId, appId, createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' }, orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }], }) ```

**get**(caseId: string, params: { collectionId: string; appId: string }) → `Promise<AppCase>`
Get a single case by ID GET /cases/:caseId

**update**(caseId: string, params: { collectionId: string; appId: string } & CaseUpdateInput) → `Promise<AppCase>`
Update a case PATCH /cases/:caseId Admin can update any field, public (owner) can only update data and owner zones

**entries**(caseId: string, params: { collectionId: string; appId: string } & CaseEntryListOptions) → `Promise<ListResult<CaseEntry>>`
A case's timeline, oldest first: `{ items, nextCursor }`. The case's own customer gets the entries written for them (`update`), without who wrote each; the team gets every entry through `app.cases.admin.entries`. GET /cases/:caseId/entries

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof cases
  export function adminIf(isAdmin: boolean): typeof admin | typeof cases
  export function adminIf(isAdmin: boolean): typeof admin | typeof cases`
The admin functions or the public ones, by the `isAdmin` the host passed in: `app.cases.adminIf(isAdmin).get(…)`. Always admin is `app.cases.admin.get(…)`; always public is `app.cases.get(…)`. Only functions both have can be called through it. It makes no request.

### app.cases.admin

**create**(params: { collectionId: string; appId: string } & CaseInput) → `Promise<AdminAppCase>`
{@link cases.create} through the admin route.

**list**(named: { collectionId: string; appId: string } & CaseListOptions) → `Promise<ListResult<AdminAppCase>>`
{@link cases.list} through the admin route.

**get**(caseId: string, params: { collectionId: string; appId: string }) → `Promise<AdminAppCase>`
{@link cases.get} through the admin route.

**update**(caseId: string, params: { collectionId: string; appId: string } & CaseUpdateInput) → `Promise<AdminAppCase>`
{@link cases.update} through the admin route.

**listAll**(named: { collectionId: string } & AllCasesListOptions) → `Promise<ListResult<AdminAppCase>>`
Every case in the collection, whichever app raised it, for the people who run the collection: what a staff queue reads. Each case names its `appId`. Takes the filters of `app.cases.admin.list`, and `appId` to narrow it to one app. GET /admin/collection/:collectionId/cases ```ts // What is overdue across the business, the most urgent first await app.cases.admin.listAll({ collectionId, overdue: true, orderBy: [{ priority: 'asc' }, { dueAt: 'asc' }] }) ```

**entries**(caseId: string, params: { collectionId: string; appId: string } & CaseEntryListOptions) → `Promise<ListResult<AdminCaseEntry>>`
{@link cases.entries} through the admin route: every entry, with who did it.

**addEntry**(caseId: string, params: { collectionId: string; appId: string } & CaseEntryInput) → `Promise<AdminCaseEntry>`
Add a note for the team or an update for the customer to a case's timeline. An `update` from staff is the case's first response when it has had none. A `change` cannot be written by hand (`INVALID_ENTRY`): the platform writes those as the case changes. POST /cases/:caseId/entries

**erase**(caseId: string, params: { collectionId: string; appId: string } & EraseCaseInput) → `Promise<AdminAppCase>`
Erase the customer from a case, for good. It clears the links to the person (contact, signed-in user, company, and the exact item unless the case is marked `evidence`), replaces the three zones with `keep`, and empties every note and update on the timeline. The case, its status history and its dates stay, so reports still add up. It cannot be undone, and it is safe to repeat. Files an entry pointed at are yours to remove first. Answers the case as it now is. POST /cases/:caseId/erase

**query**(params: { collectionId: string; appId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on an app's cases (admin only): filter, sort, page, count and total in one call, reaching into a case's own fields by path (docs/standard-query.md). POST /admin/collection/:collectionId/app/:appId/cases/query Fields: id, ref, customId, status, priority, category, assignedTo, visibility, productId, proofId, contactId, companyId, createdAt, updatedAt, closedAt, and the documents data, owner and admin, reached by path: `"data.reason"`. Follows a case to its `contact`, its `company` and its `product`. ```typescript // The open cases, by kind await app.cases.admin.query({ collectionId, appId, where: { status: 'open' }, groupBy: ['category'], aggregates: { cases: { count: true } }, }) // The longest-open cases nobody has picked up, with who they are for await app.cases.admin.query({ collectionId, appId, where: { closedAt: { isNull: true }, assignedTo: { isNull: true } }, orderBy: [{ createdAt: 'asc' }], limit: 20, select: ['ref', 'category', 'createdAt', 'data.reason'], expand: { contact: ['firstName', 'email'] }, }) ```

**queryFields**(params: { collectionId: string; appId: string }) → `Promise<QueryDescription>`
What a cases query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/app/:appId/cases/query

**remove**(caseId: string, params: { collectionId: string; appId: string }) → `Promise<Deleted>`
Soft delete a case DELETE /cases/:caseId

**aggregate**(params: { collectionId: string; appId: string } & AggregateInput) → `Promise<AggregateResult>`
Get aggregate statistics for cases POST /cases/aggregate

**summary**(params: { collectionId: string; appId: string } & CaseSummaryInput) → `Promise<CaseSummaryResult>`
Get case summary (admin only) POST /cases/summary

**appendHistory**(caseId: string, params: { collectionId: string; appId: string } & AppendHistoryInput) → `Promise<AppCase>`
Append an entry to case history (admin only) POST /cases/:caseId/history

**related**(caseId: string, params: { collectionId: string; appId: string }) → `Promise<RelatedResult>`
Get related threads and records for a case (admin only), both whole in one answer. For a page of either: `threads.list` or `records.list` with `parentType: 'case'` and `parentId`. GET /cases/:caseId/related

### app.options

**list**(params: { collectionId: string; appId: string; source: string } & (ListOptions & { q?: string; version?: string }) → `void`
`source` = `type:<record type or declared type id>` | `list:<list id>`. Admins (`app.options.admin.list`) see every entry; the public API lists public records and lists the app declares public. Hold on to `version` and pass it back to get `{ unchanged: true }` when nothing changed. Returns `{ items, nextCursor, count?, version, mode }`: the entries are in `items`, already sorted, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. `q` searches the entries. ```typescript const res = await app.options.admin.list({ collectionId, appId, source: 'type:machine', limit: 200 }) if (!res.unchanged) { options = res.items; version = res.version } // A type too large to send whole: search it const found = await app.options.list({ collectionId, appId, source: 'type:machine', q: 'mix', limit: 20 }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof options
  export function adminIf(isAdmin: boolean): typeof admin | typeof options
  export function adminIf(isAdmin: boolean): typeof admin | typeof options`
The admin functions or the public ones, by the `isAdmin` the host passed in: `app.options.adminIf(isAdmin).get(…)`. Always admin is `app.options.admin.get(…)`; always public is `app.options.get(…)`. Only functions both have can be called through it. It makes no request.

### app.options.admin

**list**(params: { collectionId: string; appId: string; source: string } & (ListOptions & { q?: string; version?: string }) → `void`
A value list as the business sees it. Takes what {@link list} takes.

**setList**(listId: string, params: { collectionId: string; appId: string; values: import('../types/appOptions') → `void`
Save a value list's values, in order (admins). Codes never change and are never lost: a value left out stays, switched off, at the end. → the list as saved.

### app.records

General-purpose structured app objects. Use these when a simple scoped data item grows into something queryable, lifecycle-aware, or access-controlled.

**create**(params: { collectionId: string; appId: string } & RecordInput & BotCheckOptions) → `Promise<RecordCreateResult>`
Create a new record POST /records When called on the public endpoint (not `app.records.admin.create`) with an anonymous caller, and the app's `publicCreate.records.anonymous.edit.editToken` policy is enabled, the response includes a one-time `editToken` string. Store it immediately — it is never returned again.

**list**(named: { collectionId: string; appId: string } & PublicRecordListOptions) → `Promise<ListResult<AppRecord>>`
List records with optional query parameters GET /records Returns `{ items, nextCursor, count }`: the records are in `items`, `count` is how many match in all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`. Search with `q`, sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `startsAt`, `expiresAt`) takes a range: `{ gte, lte }`. Only active records that are live now are returned. To list by `status` (`draft`, `archived`), as the business, use `app.records.admin.list`. `status`, `includeScheduled`, `includeExpired`, `includeDeleted`, `qFields`, `dataFilter`, `contactId` and `companyId` are for that call only: the public list refuses an option it does not read (400 UNKNOWN_PARAMETER). ```typescript let page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100 }) console.log(page.items, page.count) while (page.nextCursor) { page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100, cursor: page.nextCursor }) } // Tips about watering, changed this month, newest change first await app.records.list({ collectionId, appId, recordType: 'tip', q: 'watering', updatedAt: { gte: '2026-11-01T00:00:00Z' }, orderBy: [{ updatedAt: 'desc' }], }) ```

**get**(recordId: string, params: { collectionId: string; appId: string }) → `Promise<AppRecord>`
Get a single record by ID GET /records/:recordId

**update**(recordId: string, params: { collectionId: string; appId: string } & RecordUpdateInput) → `Promise<AppRecord>`
Change a record: only the top-level fields given. `data` is one field, so giving `data` REPLACES the whole document: to change one key, read the record and send all of `data` back. This is the route a record's owner uses, and they may change only `data` and `owner`; `app.records.admin.update` may change any field. PATCH /records/:recordId **Replaces:** `data` is replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.

**updateWithToken**(recordId: string, params: { collectionId: string; appId: string; data: Record<string, unknown>; editToken: string }) → `Promise<AppRecord>`
Amend the `data` zone of a record using an anonymous edit token. PATCH /records/:recordId  (public endpoint, no auth) This is the follow-up call after an anonymous `create()` that returned an `editToken`.  Present the token via `X-Edit-Token` — the server validates it with a constant-time comparison and, if `windowMinutes` is configured in the policy, checks that the token has not expired. **Scope:** only the `data` zone may be modified via this path. `owner`, `admin`, `status`, `visibility`, and indexed fields are immutable to anonymous token holders. ```ts const record = await app.records.create({ collectionId, appId, recordType: 'payment', visibility: 'public', data: { amount: 9900, currency: 'USD' }, }) const { editToken } = record  // store this immediately! // Later, once the payment gateway confirms: const updated = await app.records.updateWithToken( record.id, { collectionId, appId, data: { amount: 9900, currency: 'USD', transactionId: 'txn_abc123' }, editToken, }, ) ``` ### Error codes | HTTP | `errorCode`           | Meaning                                           | |------|-----------------------|---------------------------------------------------| | 401  | `NOT_SIGNED_IN`       | No auth token and no `X-Edit-Token` header        | | 403  | `FORBIDDEN`           | Policy not enabled, or token does not match       | | 403  | `EDIT_WINDOW_EXPIRED` | `windowMinutes` elapsed since record creation     | | 404  | `NOT_FOUND`           | Record does not exist                             |

**match**(params: { collectionId: string; appId: string } & MatchRecordsInput) → `Promise<MatchResult>`
Match records against a runtime target scope. Returns `{ items, nextCursor, count, strategy }`: `items` are the records whose scope is satisfied by the target, most specific first, and `count` is how many matched. Without a `limit` it answers up to 100. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as `cursor`. POST /records/match ```ts const { items } = await app.records.admin.match({ collectionId, appId, target: { productId: 'prod_abc', facets: { tier: ['gold'] } }, strategy: 'best', recordType: 'nutrition', }); const best = items[0] // the single highest-specificity nutrition record // 50 at a time const target = { productId: 'prod_abc' } let page = await app.records.match({ collectionId, appId, target, limit: 50 }) while (page.nextCursor) { page = await app.records.match({ collectionId, appId, target, limit: 50, cursor: page.nextCursor }) } ```

**resolveAll**(params: { collectionId: string; appId: string } & ResolveAllOptions) → `Promise<ResolveAllResult>`
Resolve every applicable record for a product context in one call. Returns `{ items, nextCursor, count, context, truncated }`: `items` are the records across all tiers, deduplicated and in the order proof, batch, variant, product, rule, collection (within one tier, highest `specificity` first), each as `{ record, matchedAt, specificity }`. Without a `limit` it answers up to 500. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as `cursor`. POST /records/resolve-all ```ts const { items } = await app.records.resolveAll({ collectionId, appId, context: { productId: 'prod_abc' }, recordType: 'nutrition', }) for (const { record, matchedAt } of items) console.log(matchedAt, record.data) // 100 at a time const context = { productId: 'prod_abc' } let page = await app.records.resolveAll({ collectionId, appId, context, limit: 100 }) while (page.nextCursor) { page = await app.records.resolveAll({ collectionId, appId, context, limit: 100, cursor: page.nextCursor }) } ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof records
  export function adminIf(isAdmin: boolean): typeof admin | typeof records
  export function adminIf(isAdmin: boolean): typeof admin | typeof records`
The admin functions or the public ones, by the `isAdmin` the host passed in: `app.records.adminIf(isAdmin).get(…)`. Always admin is `app.records.admin.get(…)`; always public is `app.records.get(…)`. Only functions both have can be called through it. It makes no request.

### app.records.admin

**create**(params: { collectionId: string; appId: string } & RecordInput) → `Promise<AdminAppRecord>`
{@link records.create} through the admin route.

**list**(named: { collectionId: string; appId: string } & RecordListOptions) → `Promise<ListResult<AdminAppRecord>>`
{@link records.list} through the admin route.

**get**(recordId: string, params: { collectionId: string; appId: string }) → `Promise<AdminAppRecord>`
{@link records.get} through the admin route.

**update**(recordId: string, params: { collectionId: string; appId: string } & RecordUpdateInput) → `Promise<AdminAppRecord>`
`records.update` through the admin route: any field may change. `data`, if given, replaces the whole document. **Replaces:** `data`, `owner` and `admin` are each replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.

**match**(params: { collectionId: string; appId: string } & MatchRecordsInput) → `Promise<AdminMatchResult>`
{@link records.match} through the admin route.

**resolveAll**(params: { collectionId: string; appId: string } & ResolveAllOptions) → `Promise<AdminResolveAllResult>`
{@link records.resolveAll} through the admin route.

**query**(params: { collectionId: string; appId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on an app's records (admin only): filter, sort, page, count and total in one call, reaching into a record's own fields by path, and following a record to its `product` and its `contact`. POST /admin/collection/:collectionId/app/:appId/records/query Fields: id, recordType, ref, status, visibility, customId, productId, variantId, batchId, proofId, contactId, companyId, authorId, parentType, parentId, createdAt, updatedAt, startsAt, expiresAt, and the documents data, owner and admin, reached by path: `"data.status"`, `"data.line.name"`. Follows a record to its `contact`, its `company` and its `product`. A CRM's deals are records with a `companyId`: `where: { recordType: 'deal', companyId }` (docs/companies.md). ```typescript // How many work orders by status, and how many units on each await app.records.admin.query({ collectionId, appId, where: { recordType: 'work_order' }, groupBy: ['data.status'], aggregates: { orders: { count: true }, units: { sum: 'data.qty' } }, }) ```

**queryFields**(params: { collectionId: string; appId: string }) → `Promise<QueryDescription>`
What a records query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/app/:appId/records/query

**remove**(recordId: string, params: { collectionId: string; appId: string }) → `Promise<Deleted>`
Soft delete a record DELETE /records/:recordId

**aggregate**(params: { collectionId: string; appId: string } & AggregateInput) → `Promise<AggregateResult>`
Get aggregate statistics for records POST /records/aggregate

**restore**(recordId: string, params: { collectionId: string; appId: string }) → `Promise<AppRecord>`
Restore a soft-deleted record. POST /records/:recordId/restore (admin only)

**upsert**(params: { collectionId: string; appId: string } & RecordUpsertInput) → `Promise<RecordUpsertResult>`
Upsert a record: updates the one already there, otherwise creates it. The one already there is found by `ref` (within its `recordType`), or, when `singletonPer` is given, by that: the one record of this `recordType` for the collection, product, variant, batch or proof named. The answer's `created` says which happened. Scope, specificity, and ref are canonicalized on write. POST /records/upsert (admin only) ```ts // One settings record per product, whatever its ref await app.records.admin.upsert({ collectionId, appId, recordType: 'care', singletonPer: 'product', productId, data: { wash: '30' }, }) ```

**bulkUpsert**(params: { collectionId: string; appId: string; records: BulkUpsertItem[] }) → `Promise<BulkUpsertResult>`
Upsert up to 500 records in a single transaction. Each row is individually error-isolated — a failure on one row does not abort the others. POST /records/bulk-upsert (admin only)

**bulkDelete**(params: { collectionId: string; appId: string } & BulkDeleteInput) → `Promise<BulkDeleteResult>`
Soft-delete records in bulk. Supports two modes: - **refs mode**: explicit list of refs (max 1000) - **scope mode**: delete by scope anchor (productId / variantId / etc.) POST /records/bulk-delete (admin only) ```ts // Refs mode await app.records.admin.bulkDelete({ collectionId, appId, refs: ['product:prod_abc', 'product:prod_xyz'], recordType: 'nutrition', }); // Scope mode await app.records.admin.bulkDelete({ collectionId, appId, scope: { productId: 'prod_abc' }, }); ```

**previewRule**(params: { collectionId: string; appId: string } & PreviewRuleOptions) → `Promise<PreviewRuleResult>`
Preview which products in the collection match a given facetRule. Admin only. Use for live "matches N products" feedback while authoring a rule. POST /records/preview-rule

### app.threads

Conversation-oriented app objects for comments, discussions, Q&A, and reply-driven experiences.

**create**(params: { collectionId: string; appId: string } & ThreadInput & BotCheckOptions) → `Promise<AppThread>`
Create a new thread POST /threads

**list**(named: { collectionId: string; appId: string } & ThreadListOptions) → `Promise<ListResult<AppThread>>`
List threads with optional query parameters GET /threads Returns `{ items, nextCursor, count }`: the threads are in `items`, `count` is how many match in all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`. Sort with `orderBy`. A date field (`createdAt`, `updatedAt`) takes a range: `{ gte, lte }`. `includeDeleted`, `contactId` and `companyId` are for admin calls (`app.threads.admin.list`) only: the public list refuses a parameter it does not read. ```typescript let page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50 }) console.log(page.items, page.count) while (page.nextCursor) { page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50, cursor: page.nextCursor }) } // The threads with the newest replies, started this month await app.threads.list({ collectionId, appId, createdAt: { gte: '2026-11-01T00:00:00Z' }, orderBy: [{ lastReplyAt: 'desc' }], }) ```

**get**(threadId: string, params: { collectionId: string; appId: string }) → `Promise<AppThread>`
Get a single thread by ID GET /threads/:threadId

**update**(threadId: string, params: { collectionId: string; appId: string } & ThreadUpdateInput) → `Promise<AppThread>`
Update a thread PATCH /threads/:threadId Admin can update any field, public (owner) can only update body, tags, data, owner

**reply**(threadId: string, params: { collectionId: string; appId: string } & ReplyInput & BotCheckOptions) → `Promise<AppThread>`
Add a reply to a thread POST /threads/:threadId/reply Atomically appends to replies array, increments replyCount, updates lastReplyAt

**removeReply**(replyId: string, params: { collectionId: string; appId: string; threadId: string }) → `Promise<AppThread>`
Delete a single reply from a thread by its reply id (moderation). DELETE /threads/:threadId/reply/:replyId Authorised for the reply's author, the proof owner, or a collection admin.

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof threads
  export function adminIf(isAdmin: boolean): typeof admin | typeof threads
  export function adminIf(isAdmin: boolean): typeof admin | typeof threads`
The admin functions or the public ones, by the `isAdmin` the host passed in: `app.threads.adminIf(isAdmin).get(…)`. Always admin is `app.threads.admin.get(…)`; always public is `app.threads.get(…)`. Only functions both have can be called through it. It makes no request.

### app.threads.admin

**create**(params: { collectionId: string; appId: string } & ThreadInput) → `Promise<AdminAppThread>`
{@link threads.create} through the admin route.

**list**(named: { collectionId: string; appId: string } & ThreadListOptions) → `Promise<ListResult<AdminAppThread>>`
{@link threads.list} through the admin route.

**get**(threadId: string, params: { collectionId: string; appId: string }) → `Promise<AdminAppThread>`
{@link threads.get} through the admin route.

**update**(threadId: string, params: { collectionId: string; appId: string } & ThreadUpdateInput) → `Promise<AdminAppThread>`
{@link threads.update} through the admin route.

**reply**(threadId: string, params: { collectionId: string; appId: string } & ReplyInput) → `Promise<AdminAppThread>`
{@link threads.reply} through the admin route.

**query**(params: { collectionId: string; appId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on an app's threads (admin only): filter, sort, page, count and total in one call, reaching into a thread's own fields by path (docs/standard-query.md). POST /admin/collection/:collectionId/app/:appId/threads/query Fields: id, slug, title, status, authorId, authorType, visibility, productId, proofId, contactId, companyId, parentType, parentId, tags, replyCount, lastReplyAt, createdAt, updatedAt, `body` by path, the `replies` (only when selected), and the documents data, owner and admin, reached by path. `tags` is a list: match it with `has`, `hasAny` or `hasAll`. Follows a thread to its `contact`, its `company` and its `product`. ```typescript // Questions nobody has answered yet, oldest first await app.threads.admin.query({ collectionId, appId, where: { tags: { has: 'question' }, replyCount: 0 }, orderBy: [{ createdAt: 'asc' }], select: ['title', 'createdAt'], expand: { product: ['name'] }, }) // Which products are talked about most await app.threads.admin.query({ collectionId, appId, groupBy: ['productId'], aggregates: { threads: { count: true }, answers: { sum: 'replyCount' } }, }) ```

**queryFields**(params: { collectionId: string; appId: string }) → `Promise<QueryDescription>`
What a threads query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/app/:appId/threads/query

**remove**(threadId: string, params: { collectionId: string; appId: string }) → `Promise<Deleted>`
Soft delete a thread DELETE /threads/:threadId

**aggregate**(params: { collectionId: string; appId: string } & AggregateInput) → `Promise<AggregateResult>`
Get aggregate statistics for threads POST /threads/aggregate

### appConfiguration

Scoped config and keyed data items for collections, products, variants, or batches. Best for settings and small standalone documents, not as the default answer for every app-owned entity.

**getConfig**(opts: AppConfigOptions) → `Promise<Public<T>>`
An app's saved config for a collection (or a product, variant or batch), as a visitor may see it (public): `{}` when nothing was ever saved, never an error. The config's top-level `admin` and `owner` blocks are left out; `appConfiguration.admin.getConfig` returns them. ```typescript const config = await appConfiguration.getConfig({ appId: 'warranty-portal', collectionId: 'my-collection' }); ```

**getWidgetInstance**(opts: WidgetInstanceGetOptions) → `Promise<WidgetInstance<TWidget>>`
Resolve a configured widget instance by ID from an app's stored config. This is a thin convenience wrapper over `getConfig()` that reads `config.widgets[widgetId]`. ```typescript const widget = await appConfiguration.getWidgetInstance({ collectionId: 'my-collection', appId: 'widget-toolkit', widgetId: 'launch-countdown' }) ```

**listWidgetInstances**(opts: Omit<WidgetInstanceGetOptions, 'widgetId'>) → `Promise<WidgetInstanceSummary[]>`
List configured widget instances for an app. Useful for picker UIs, setup schemas, and widget-to-widget references. ```typescript const widgets = await appConfiguration.listWidgetInstances({ collectionId: 'my-collection', appId: 'widget-toolkit' }) ```

**listData**(opts: AppConfigOptions & ListOptions) → `Promise<ListResult<any>>`
Get all keyed data items for an app within a scope. Best for a small set of standalone documents such as FAQs, menus, lookup tables, or content fragments where the caller typically knows the item IDs. If you are modelling richer app entities that need filtering, lifecycle fields, visibility, ownership, or relationships, prefer `app.records`, `app.cases`, or `app.threads` instead. `limit` and `cursor` give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const scope = { appId: 'product-docs', collectionId: 'my-collection', productId: 'product-123' } let page = await appConfiguration.listData({ ...scope, limit: 100 }); while (page.nextCursor) { page = await appConfiguration.listData({ ...scope, limit: 100, cursor: page.nextCursor }); } ```

**getDataItem**(opts: AppConfigOptions) → `Promise<Public<T>>`
Get a single keyed data item by ID within a scope. This is ideal when you already know the exact ID of a simple scoped document. For richer domain objects that users browse or query, prefer `app.records`, `app.cases`, or `app.threads`. ```typescript const item = await appConfiguration.getDataItem({ appId: 'product-docs', collectionId: 'my-collection', productId: 'product-123', itemId: 'manual-1' }); ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof appConfiguration
  export function adminIf(isAdmin: boolean): typeof admin | typeof appConfiguration
  export function adminIf(isAdmin: boolean): typeof admin | typeof appConfiguration`
The admin functions or the public ones, by the `isAdmin` the host passed in: `appConfiguration.adminIf(isAdmin).get(…)`. Always admin is `appConfiguration.admin.get(…)`; always public is `appConfiguration.get(…)`. Only functions both have can be called through it. It makes no request.

**listWidgets**(params: { collectionId: string } & CollectionWidgetsGetOptions) → `Promise<CollectionWidgetsResult>`
Fetches ALL widget data (manifests + bundle files) for a collection in one call. Returns everything needed to render widgets with zero additional requests. This solves N+1 query problems by fetching manifests, JavaScript bundles, and CSS files in parallel on the server. and bundle files. It always comes back whole: there is no `limit` or `cursor`, and `nextCursor` is always `null`. ```typescript // Fetch all widget data for a collection const { items: apps } = await appConfiguration.listWidgets({ collectionId }); // apps: [{ appId, manifest, widget, container, admin }, ...] //   widget / container: { js: { umd?, esm? }, css?, source?, styles? } //     source / styles - the bundle inlined (when small enough); js / css - URLs otherwise. //   admin - URL of the app's app.admin.json (setup / tunable options), or null. // Bundles don't ship React: they resolve shared libraries from the HOST's globals // (host-dependency-contract.md), so loading one is a host's job. // // Inside a host (Portal / Hub), an app showing ANOTHER app's widget should not load // bundles itself - use the host-provided EmbeddedWidget prop: //   <EmbeddedWidget appId="raffle" size="standard" />   (docs/widgets.md) // Force refresh all widgets const { items: fresh } = await appConfiguration.listWidgets({ collectionId, force: true }); ```

**resolveFeature**(system: SystemBlock | undefined, flag: string) → `boolean`
Resolve whether a feature flag is on, applying the `accountType` default: `enterprise` accounts default every flag to **on** unless `features[flag]` is explicitly `false`; `standard` accounts (or missing `accountType`) default every flag to **off** unless `features[flag]` is explicitly `true`. An explicit value always wins over the default either way. This is the same logic `isFeatureEnabled()` / `isFeatureEnabledSync()` use internally — call those instead in normal code. `system.features` and `accountType` are public data (no admin-only feature-check path exists), so there's no reason to fetch differently for an admin surface. This is exposed separately only for the rare case where you already have a `system` block in hand from somewhere other than `getAppConfig()` (e.g. server-rendered props) and want to resolve a flag from it directly. ```typescript const enabled = appConfiguration.resolveFeature(someSystemBlock, 'custom_domain'); ```

**getAppConfig**(params: { collectionId: string } & { force?: boolean }) → `Promise<AppsConfigResult>`
Fetch the collection's app catalog + `appConfig` entitlements data in one call — installed modules (`apps`), resolved entitlements (`system.features`, `system.meters`, etc.), and item-handling settings. This is `/public/collection/:id/app/config` (`collections.getAppsConfig()`), which now carries both; there's no need to separately read the `appConfig` settings group (`collections.getSettings(collectionId, { settingGroup: 'appConfig' })`) for public reads. Cached in-memory (and sessionStorage) for `ttl` so repeated calls across a page/session are cheap; pass `force` to bypass the cache after a mutation (e.g. after `entitlements-reconcile`). For admin-only data (`systemPrivate`), read the settings group as the business: `collections.admin.getSettings(collectionId, { settingGroup: 'appConfig' })`. It is a settings group, not an app's config, so `appConfiguration.admin.getConfig` does not hold it; and this endpoint is public-only and never returns it. See docs/appConfig.md for the full contract. ```typescript const cfg = await appConfiguration.getAppConfig({ collectionId }); console.log(cfg.system?.features); ```

**isFeatureEnabled**(flag: string, params: { collectionId: string } & { force?: boolean }) → `Promise<boolean>`
Check whether a feature flag is enabled for a collection, per `appConfig.system.features` — applying the `accountType` default (see `resolveFeature()`): enterprise accounts default every flag to on unless explicitly set to `false`. This is the standard way for subapps to gate features — it reads through the same cache as `getAppConfig`, so calling it repeatedly (e.g. once per component) does not re-fetch on every call. This is always async because the very first call for a collection has nothing to read yet. If you need a synchronous check (e.g. inside a render function), call this once during app init to warm the cache, then use `isFeatureEnabledSync()` afterwards. ```typescript if (await appConfiguration.isFeatureEnabled('custom_domain', { collectionId })) { enableCustomDomainUI(); } ```

**isFeatureEnabledSync**(flag: string, params: { collectionId: string }) → `boolean | undefined`
Synchronous, cache-only check for a feature flag. Returns `undefined` if `getAppConfig()` / `isFeatureEnabled()` hasn't been called yet for this collection this page load (i.e. nothing to read without an await) — treat `undefined` as "not yet known", not as "disabled". ```typescript // Warm the cache once, e.g. in a top-level effect: useEffect(() => { appConfiguration.isFeatureEnabled('custom_domain', { collectionId }) }, [collectionId]); // Elsewhere, read synchronously without an await: const enabled = appConfiguration.isFeatureEnabledSync('custom_domain', { collectionId }); if (enabled === undefined) { // not warmed yet — fall back to a loading state or the async version } ```

**resolveEnabled**(cfg: { enabled?: Record<string, boolean>; system?: { features?: Record<string, any> | null } | null } | null | undefined, key: string) → `boolean`
Has the collection SWITCHED ON this part of the platform (`appConfig.enabled[key]`)? A missing key is on — only an explicit `false` is off — except the parts in `OFF_UNTIL_SWITCHED`, which need an explicit `true`. This is "does this business use it", not "does the plan allow it": for something a plan gates, check `resolveFeature()` as well. docs/appConfig.md §8a. `gs1` answers for the plan too, given `system`: a plan with it on counts until the business switches it off, and a plan that rules it out always wins. Don't check `resolveFeature()` for it: that is on for every enterprise account, and GS1 is shown only to a business that asked.

**isEnabled**(key: string, params: { collectionId: string } & { force?: boolean }) → `Promise<boolean>`
Has the collection switched on `key` (`products`, `crm`, `analytics`, `hub`, `portal`, `printStudio`, or an app's own key)? Hide what's off: a website-only business switches off products and the CRM, so menus, cards and setup steps for them shouldn't appear. ```typescript if (await appConfiguration.isEnabled('products', { collectionId })) showProductsMenu(); ```

**isEnabledSync**(key: string, params: { collectionId: string }) → `boolean | undefined`
Cache-only `isEnabled` — `undefined` until `getAppConfig()` has been read this page load.

### appConfiguration.admin

**getConfig**(opts: AppConfigOptions) → `Promise<T>`
The config as the business sees it, `admin` block included. Takes what {@link getConfig} takes. Where nothing has been saved yet the answer is `{}`, as it is for the public read.

**getWidgetInstance**(opts: WidgetInstanceGetOptions) → `Promise<WidgetInstance<TWidget>>`
One widget instance from the business's view of the config. Takes what the public call takes.

**listWidgetInstances**(opts: Omit<WidgetInstanceGetOptions, 'widgetId'>) → `Promise<WidgetInstanceSummary[]>`
Every widget instance in the business's view of the config.

**listData**(opts: AppConfigOptions & ListOptions) → `Promise<ListResult<any>>`
The app's data items as the business sees them. Takes what {@link listData} takes.

**getDataItem**(opts: AppConfigOptions) → `Promise<T>`
One data item as the business sees it. Takes what {@link getDataItem} takes.

**setConfig**(opts: AppConfigOptions) → `Promise<T>`
Save an app's config for a collection or a narrower scope (admin only). It MERGES into what is saved: keys you leave out are kept, objects merge key by key, and arrays and plain values are replaced. So there is no need to read first, and sending one key changes one key. Returns the whole config. Only the top-level `admin` and `owner` blocks are kept from visitors: `getConfig` returns every other key. ```typescript await appConfiguration.admin.setConfig({ appId: 'warranty-portal', collectionId: 'my-collection', config: { warrantyPeriod: 24, supportEmail: 'support@example.com' } }); ```

**removeConfig**(opts: AppConfigOptions) → `Promise<Deleted>`
Delete app configuration for a collection/product scope. Requires admin authentication. ```typescript await appConfiguration.admin.removeConfig({ appId: 'warranty-portal', collectionId: 'my-collection', }); ```

**setDataItem**(opts: AppConfigOptions) → `Promise<T>`
Set/create a keyed data item within a scope. Requires admin authentication. Use this for simple scoped documents attached to a collection/product/variant/batch, especially when you want a small number of items with stable IDs. Do not treat this as the default write path for every app-owned entity. If the data starts behaving like a real object with lifecycle, filtering, visibility, ownership, history, or relationships, prefer `app.records`, `app.cases`, or `app.threads`. ```typescript await appConfiguration.admin.setDataItem({ appId: 'product-docs', collectionId: 'my-collection', productId: 'product-123', data: { id: 'manual-1', title: 'User Manual', url: 'https://...' } }); ```

**removeDataItem**(opts: AppConfigOptions) → `Promise<Deleted>`
Delete a keyed data item by ID within a scope. Requires admin authentication. ```typescript await appConfiguration.admin.removeDataItem({ appId: 'product-docs', collectionId: 'my-collection', productId: 'product-123', itemId: 'manual-1' }); ```

### assets

**upload**(options: UploadAssetOptions) → `Promise<Asset>`
Upload an asset file ```typescript // A customer's photo on their own proof, kept private (docs/private-assets.md) const photo = await assets.upload({ collectionId, productId, proofId, file, appId, private: true }) show(photo.link!.url)                                 // works for about an hour await app.records.create(…, { data: { photo: assetRef(photo) } })   // store { $asset: id }, never the link ```

**uploadFromUrl**(options: UploadFromUrlOptions) → `Promise<Asset>`
Upload an asset from a URL The server will fetch the file from the provided URL and store it permanently in your CDN. This solves CORS issues and ensures files are permanently stored. ```typescript // Upload AI-generated image const asset = await assets.uploadFromUrl({ url: 'https://oaidalleapiprodscus.blob.core.windows.net/...', collectionId: 'my-collection', metadata: { name: 'AI Generated Image', app: 'gallery' } }); // Upload stock photo const asset = await assets.uploadFromUrl({ url: 'https://images.unsplash.com/photo-...', collectionId: 'my-collection', productId: 'wine-bottle', folder: 'images', metadata: { name: 'Product Photo' } }); ```

**link**(assetId: string, params: AssetLinkOptions) → `Promise<AssetLink>`
A fresh link to a private asset's files: `{ url, thumbnail?, poster?, expiresAt }` (docs/private-assets.md). Given to the proof's owner or an editor, the person who uploaded it, a business admin, or anyone who may read a record on the same proof that points at it (a share grant set with `setGrantToken` is sent along). Anyone else, and any id that isn't a private asset of the collection, gets a 404, so nobody can find out which files exist. Most apps never call this: records bring their links with them (`{ $asset }` references). Call it when a link shown on a page has passed its `expiresAt`, or an image stops loading. ```typescript if (assetLinkExpired(memory.data.photo)) { const fresh = await assets.link(memory.data.photo.$asset, { collectionId }) img.src = fresh.url } ```

**listForCollection**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<Asset>>`
The collection's own assets (public). Returns `{ items, nextCursor, count }`: the assets are in `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await assets.listForCollection({ collectionId: 'my-collection', limit: 100 }) while (page.nextCursor) page = await assets.listForCollection({ collectionId: 'my-collection', limit: 100, cursor: page.nextCursor }) ```

**listForProduct**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<Asset>>`
A product's assets (public). Returns `{ items, nextCursor, count }`: the assets are in `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const { items, nextCursor } = await assets.listForProduct({ collectionId: 'my-collection', productId: 'wine-bottle', limit: 100 }) ```

**listForProof**(params: { collectionId: string; productId: string; proofId: string; appId?: string } & ListOptions) → `Promise<ListResult<Asset>>`
A proof's assets (public), optionally only one app's. Returns `{ items, nextCursor, count }`: the assets are in `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const { items, nextCursor } = await assets.listForProof({ collectionId: 'my-collection', productId: 'wine-bottle', proofId, appId: 'gallery', limit: 100 }) ```

**list**(options: AssetListOptions) → `Promise<ListResult<Asset>>`
List assets for a given scope (a collection, a product or a proof). Returns `{ items, nextCursor, count }`: the assets are in `items`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const scope = { type: 'product', collectionId: 'my-collection', productId: 'wine-bottle' } as const let page = await assets.list({ scope, appId: 'gallery', limit: 100 }) while (page.nextCursor) page = await assets.list({ scope, appId: 'gallery', limit: 100, cursor: page.nextCursor }) ```

**requestUploadToken**(options: RequestUploadTokenOptions) → `Promise<UploadTokenResult>`
Request a single-use upload token for a public (unauthenticated) upload. The token encodes the upload policy (allowed types, max size, review requirement). The policy is the `uploadPolicy` key of the app's config for this collection (`appConfiguration.setConfig({ collectionId, appId, config: { uploadPolicy } })`, see `UploadPolicyConfig`). Config saved on a product, and the app's own defaults, are not read. ```typescript const { tokenId, policy } = await assets.requestUploadToken({ collectionId: 'my-collection', appId: 'user-gallery', // an app that needs a contact uses the signed-in person's own }) const uploaded = await assets.uploadWithToken({ collectionId: 'my-collection', tokenId, file: selectedFile, }) ```

**uploadWithToken**(options: PublicTokenUploadOptions) → `Promise<Asset>`
Upload a file using a single-use upload token (no admin auth required). Assets are created with `status: 'pending_review'` when the token policy has `reviewRequired: true`.

**createResumableUpload**(options: ResumableUploadCreateOptions) → `Promise<ResumableUploadHandle>`
Open a resumable upload for a large file (e.g. video). The bytes are chunked directly to storage and can be paused/resumed — including after a page reload or app restart, by persisting `handle.id` and calling {@link resumeUpload}. ```ts const handle = await assets.createResumableUpload({ file, scope, appId }) localStorage.setItem('pendingUpload', handle.id)   // survives reload const uploaded = await handle.start({ onProgress: p => setPct(p) }) ```

**resumeUpload**(handleId: string, file: File) → `Promise<ResumableUploadHandle>`
Resume a previously-created resumable upload after a reload/app restart. Pass the persisted `handle.id` and the same `File`; the transfer continues from the offset storage already holds rather than restarting.

**sizedUrl**(address: string | null | undefined, width: number, options?: SizedUrlOptions) → `string | undefined`
The address of a library picture at one width, as WebP, for anyone to load: `width` is 320, 640, 1280 or 1920 (anything else is rounded up to the next), and a picture is never enlarged. It makes no request and runs the same on a server and in a browser. `address` is the picture's file address (`url`) or its lasting one (`assetUrl`). Only a library picture has sizes (`https://…/sites/{collectionId}/…`; the business is read from the address). For any other address, and for a GIF or an SVG, it answers `undefined`: use the address as it is. ```typescript const small = assets.sizedUrl(picture.url, 640) ?? picture.url ``` The address answers 404 for a picture that is not public now (private, withdrawn, deleted), so a page that uses it must fall back to the plain address when it fails to load.

**srcSet**(address: string | null | undefined, options?: SizedUrlOptions) → `string | undefined`
A `srcset` for a library picture: every width the API makes, so the browser loads the smallest that fits. `undefined` for an address that is not a library picture, so it can be handed straight to an image. ```tsx <img src={url} srcSet={assets.srcSet(url)} sizes="(max-width: 640px) 100vw, 50vw" onError={(e) => { e.currentTarget.removeAttribute('srcset'); e.currentTarget.removeAttribute('sizes') }} /> ``` Keep the plain address as `src`, give `sizes` a true value for the place the picture is drawn, and take `srcset` off when the picture fails to load: a browser does not go back to `src` by itself.

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof assets
  export function adminIf(isAdmin: boolean): typeof admin | typeof assets
  export function adminIf(isAdmin: boolean): typeof admin | typeof assets`
The admin functions or the public ones, by the `isAdmin` the host passed in: `assets.adminIf(isAdmin).list(…)`. Always admin is `assets.admin.list(…)`; always public is `assets.list(…)`. Only functions both have can be called through it. It makes no request.

### assets.admin

**upload**(options: UploadAssetOptions) → `Promise<AdminAsset>`
Upload a file as the business (the admin route). Takes what {@link upload} takes.

**uploadFromUrl**(options: UploadFromUrlOptions) → `Promise<AdminAsset>`
Fetch a file from a URL into the business's assets (the admin route). Takes what {@link uploadFromUrl} takes.

**createResumableUpload**(options: ResumableUploadCreateOptions) → `Promise<ResumableUploadHandle>`
Open a resumable upload as the business (the admin route). Takes what {@link createResumableUpload} takes.

**list**(options: AdminListAssetsOptions) → `Promise<ListResult<AdminAsset>>`
List assets for a collection with full filtering options (admin). Returns `{ items, nextCursor }`: the assets are in `items`, 50 at a time unless you give a `limit` (at most 200). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. `count` (how many match in all) is there when you gave a `limit` or a `cursor`. Sort with `orderBy` (`createdAt`, `name`, `size` or `assetType`). `q` searches the whole library: every word must be in a file's name, a tag, its description, or a suggested tag or description. ```typescript let page = await assets.admin.list({ collectionId: 'my-collection', assetType: 'Image', orderBy: [{ name: 'asc' }], limit: 20 }) console.log(`${page.count} images`) while (page.nextCursor) { page = await assets.admin.list({ collectionId: 'my-collection', assetType: 'Image', orderBy: [{ name: 'asc' }], limit: 20, cursor: page.nextCursor }) } ```

**get**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Get a single asset by ID (admin).

**update**(assetId: string, params: AssetUpdateOptions) → `Promise<AdminAsset>`
Update asset metadata (admin): its name, tags (`labels`), `description` and `metadata`. Use `replaceFile` to swap the file. A `description` saved here is the person's own (a picture's default alt text) and deals with a suggested one.

**remove**(assetId: string, options: AssetDeleteOptions) → `Promise<Deleted>`
Soft-delete an asset. Schedules CDN purge after `graceDays` (default 30). Recoverable via `assets.admin.restore` until purge runs.

**approve**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Approve a public upload that is waiting for review: it shows in public lists from now on, and its asset address works again. A decision can be changed later. An asset that was never under review answers 422 `NOT_UNDER_REVIEW`. Find what is waiting with `assets.admin.list({ collectionId, status: 'pending_review' })`.

**reject**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Reject a public upload that is waiting for review: it stays out of public lists and its asset address is withdrawn. Its file's versioned `url` still works for anyone who has it.

**link**(assetId: string, params: AssetLinkOptions) → `Promise<AdminAssetLink>`
A link to any of the business's assets (docs/private-assets.md). For a private asset: `{ url, thumbnail?, poster?, expiresAt }`, 15 minutes unless `purpose: 'view'` (about an hour); every admin link is logged, so the customer can be told who looked. For a public asset: its lasting address, with `permanent: true` and no `expiresAt`.

**restore**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Restore a soft-deleted asset (clears `deletedAt`).

**removeScoped**(assetId: string, params: AssetPlace) → `Promise<Deleted>`
Remove an asset from where it belongs: a collection, a product or a proof (admin).

**replaceFile**(assetId: string, options: ReplaceAssetFileOptions) → `Promise<AdminAsset>`
Replace the file of an existing asset. The previous file URL is snapshotted into `versions[]` on the asset.

**ensureAssetUrl**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Give an existing asset its own address (`assetUrl`). New and replaced assets get one automatically; this is for assets made before asset addresses existed. Safe to call again. → the asset, with `assetUrl`.

**suggest**(assetId: string, params: { collectionId: string }) → `Promise<AdminAsset>`
Have an AI model look at one library picture now and suggest tags and a one-line description, also when it was looked at before. The person's own tags and description are never changed: the answer is the asset with `suggested`. It costs a little of the business's AI allowance. (409: private, on a proof, a customer's upload, an SVG), 402 when the AI allowance is used up, `NO_ANSWER` (502)

**decideSuggestions**(assetId: string, params: { collectionId: string } & DecideSuggestionsInput) → `Promise<AdminAsset>`
Accept or dismiss what was suggested for a file. Accepted tags join `labels`; an accepted description becomes `description`; a dismissed tag is not suggested for that file again. Answers the asset. ```typescript await assets.admin.decideSuggestions(assetId, { collectionId, accept: { tags: ['trainers'], description: true } }) await assets.admin.decideSuggestions(assetId, { collectionId, dismiss: { tags: 'all' } }) // A person's own words instead: assets.admin.update(assetId, { collectionId, description }) ```

**bulkDelete**(options: BulkDeleteAssetsOptions) → `Promise<`
Soft-delete multiple assets in one request.

### assets.library.admin

**getSettings**(params: { collectionId: string }) → `Promise<MediaLibraryStatus>`
The switch and the language, how many pictures wait (`counts`), the run under way or the last one (`run`), and what a run costs (`estimate`). ```typescript const { settings, counts, estimate } = await assets.library.admin.getSettings({ collectionId }) const mostItCosts = Math.min(counts.waiting, estimate.maxPerRun) * estimate.usdPerPicture ```

**updateSettings**(params: { collectionId: string } & Partial<MediaLibrarySettings>) → `Promise<MediaLibraryStatus>`
Switch suggestions on or off, or set the language they are written in. Only what you give changes. Off: no picture of this business is shown to an AI model, on upload or in a run.

**suggest**(params: { collectionId: string; limit?: number }) → `Promise<MediaLibraryStatus>`
Start a run over the pictures never looked at, newest first, in the background: at most `limit` of them (500 unless you say, at most 5,000). Read how far it is with `getSettings` (`run`). A run that meets the end of the AI allowance stops with `reason: 'allowance'`.

**stop**(params: { collectionId: string }) → `Promise<MediaLibraryStatus>`
Stop the run under way. Pictures already looked at keep their suggestions.

### assets.management.admin

**getSettings**(params: { collectionId: string }) → `Promise<`
Whether the add-on is on (and in the plan), and the business's settings. Readable while it's off. ```typescript const { state, settings } = await assets.management.admin.getSettings({ collectionId }) if (state.on && settings.approvalRequired) { // offer only usable files const page = await assets.admin.list({ collectionId, reviewState: ['none', 'approved'] }) } ```

**updateSettings**(params: { collectionId: string; approvalRequired?: boolean; steps?: AssetApprovalStep[]; fields?: AssetField[]; shareInteraction?: { appId: string; interactionId: string } | null }) → `Promise<`
Change the settings: whether files need approval, the approval steps (in order, at most 6, each decided by a user group or any admin) and the business's own fields (at most 40). Only what you give changes. Answers the saved settings.

**submit**(assetId: string, params: { collectionId: string; note?: string }) → `Promise<AdminAsset>`
Send a file for approval: it goes to the first step and `asset.review_requested` fires.

**decide**(assetId: string, params: { collectionId: string; decision: 'approve' | 'changes'; comment?: string }) → `Promise<AdminAsset>`
Decide the current step: `approve` moves it to the next step (or approves the file after the last, giving it its asset address), `changes` sends it back and needs a `comment`. Only someone in the step's user group may decide it. `FIELDS_MISSING` (409, with `fields`: the labels of required fields still empty)

**setFields**(assetId: string, params: { collectionId: string; values: Record<string, string | number | null> }) → `Promise<AdminAsset>`
Set the business's own fields on a file, by key. `''` or `null` clears one; keys you leave out stay.

**setRights**(assetId: string, params: { collectionId: string } & AssetRightsInput) → `Promise<AdminAsset>`
Set a file's usage rights: when they end (`until`) and the licence details. Past the end date the asset address is withdrawn (checked hourly, and at once for a date already past); `asset.rights_ending` fires 7 days before. Rights end dates are kept even if the add-on is switched off later.

**withdraw**(assetId: string, params: { collectionId: string; reason?: string }) → `Promise<AdminAsset>`
Take a file out of use: its asset address stops working; nothing is deleted.

**reinstate**(assetId: string, params: { collectionId: string; reason?: string }) → `Promise<AdminAsset>`
Bring a withdrawn file back to the state it had, with its asset address (unless its rights have ended).

**history**(assetId: string, params: { collectionId: string } & ListOptions) → `Promise<ListResult<AssetHistoryEntry>>`
Everything that happened to a file, oldest first: submits, decisions, rights changes, withdraws. Pages like every list: pass `nextCursor` back as `cursor`.

### assets.shares

**mine**(params: { collectionId: string }) → `Promise<ListResult<AssetShareSummary>>`
The signed-in shares the signed-in person may open now, newest first (at most 100): a site's "Shared files" page lists these, so a share made later in Studio appears with no code change. ```typescript const { items } = await assets.shares.mine({ collectionId }) const view = items.length ? await assets.shares.open(items[0].token, { collectionId }) : null ```

**open**(token: string, params: { collectionId: string }) → `Promise<AssetShareView>`
Open a share by its token (the last part of its link, or `mine()`'s `token`): what it is and its files now. Counted as a view; a signed-in person's view is logged in their history once a day when the business names an interaction type.

**download**(token: string, params: { collectionId: string; assetId: string }) → `Promise<`
Download one of a share's files: a link to it (`url`, which saves under `name` where it can). Counted, `asset.share_downloaded` fires, and a signed-in person's download is logged in their history. Use this rather than the file's `download` link for a signed-in share, which needs the person's session.

### assets.shares.admin

**list**(params: AssetShareListOptions) → `Promise<ListResult<AssetShare>>`
Shares, newest first. `state`: `active` (default `all`), `ended` (ended or revoked); `assetId`: only shares that list that file. Pages like every list.

**get**(shareId: string, params: { collectionId: string }) → `Promise<AssetShare>`
One share, ended and revoked ones included.

**create**(params: { collectionId: string } & AssetShareInput) → `Promise<AssetShare>`
Make a share. Listed files that can't be shared (withdrawn, out of rights, not approved, a customer's file) are all named and nothing is made. Each listed file gets a record of it. or a link over 90 days), `INVALID_RULE`, `GROUPS_REQUIRED`, `UNKNOWN_GROUP`, `TOO_MANY_FILES`

**update**(shareId: string, params: { collectionId: string } & Partial<AssetShareInput>) → `Promise<AssetShare>`
Change a share; only what you give changes. Newly listed files are checked as in `create`.

**revoke**(shareId: string, params: { collectionId: string }) → `Promise<AssetShare>`
End a share now: its link stops working at once. Kept as a record.

### attestation

**list**(collectionId: string,
    productId: string,
    proofId: string,
    options: ListOptions = {}) → `Promise<ListResult<AttestationResponse>>`
List the attestations for a proof: `{ items, nextCursor, count }`, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await attestation.list('coll_123', 'prod_abc', 'proof_1', { limit: 100 }) while (page.nextCursor) page = await attestation.list('coll_123', 'prod_abc', 'proof_1', { limit: 100, cursor: page.nextCursor }) ```

**get**(collectionId: string,
    productId: string,
    proofId: string,
    attestationId: string) → `Promise<AttestationResponse>`
Get a single attestation by ID.

**create**(collectionId: string,
    productId: string,
    proofId: string,
    data: AttestationCreateRequest) → `Promise<AttestationResponse>`
Create a new attestation for a proof.

**update**(collectionId: string,
    productId: string,
    proofId: string,
    attestationId: string,
    data: AttestationUpdateRequest) → `Promise<AttestationResponse>`
Update an attestation. via `attestations.admin.create()` with a note in `metadata` instead.

**remove**(collectionId: string,
    productId: string,
    proofId: string,
    attestationId: string) → `Promise<Deleted>`
Delete an attestation. Use `attestations.admin.create()` to append a corrective/superseding record instead.

### attestations

**list**(named: { collectionId: string } & AttestationListOptions & AttestationItemOptions) → `Promise<PublicListAttestationsResult>`
List attestations for a subject (public). Records with `visibility='admin'` are always excluded. Records with `visibility='owner'` are included only when the caller provides a valid Firebase ID token that resolves to the subject owner. The `audience` field in the response indicates the tier that was served. `limit` and `cursor`; filter by when it was recorded with `recordedAt: { gte, lte }` `null` on the last page ```typescript const { items: records, nextCursor, audience } = await attestations.list({ collectionId: 'coll_123', subjectType: 'proof', subjectId:   'proof-uuid', productId:   'prod_abc', // item ids repeat between products recordedAt:  { gte: '2025-01-01T00:00:00Z', lte: '2025-12-31T23:59:59Z' }, limit: 50, }) ```

**create**(params: { collectionId: string } & OwnerAttestationInput) → `Promise<OwnerAttestationCreateResult>`
Create a public attestation — the counterpart to the admin {@link create}. Authorised two ways, same call (the server decides from the request): 1. the proof OWNER (identity, via `Authorization: Bearer <Firebase ID token>`) adds an attestation to their own item; or 2. a holder of a `contribute`-scope grant adds one — call {@link setGrantToken} with the grant token first; for a public-link (anonymous) grant, pass `guestName` for attribution. Guardrails (server-enforced): `value` + `ownerData` only (`adminData` dropped), `visibility` clamped to `'public' | 'owner'`, `authorId`/`grantId` server-stamped. If the contribute grant was issued with `moderate: true`, the returned record has `moderationStatus: 'pending'` — held to the owner until {@link moderate}. The record joins the same tamper-evident hash chain. POST /public/collection/:collectionId/attestations ```ts // Owner: await attestations.create({ collectionId: 'coll_123', subjectType: 'proof', subjectId: 'proof_1', productId: 'prod_abc', attestationType: 'condition-report', value: { grade: 'excellent' }, visibility: 'public', }) // Contributor on a shared link: setGrantToken(shareToken) await attestations.create({ collectionId: 'coll_123', subjectType: 'proof', subjectId: 'proof_1', productId: 'prod_abc', attestationType: 'photo', value: { url }, visibility: 'public', guestName: 'Sam', }) ```

**moderate**(attestationId: string, params: { collectionId: string } & ModerateAttestationInput) → `Promise<ModerateAttestationResult>`
Moderate a contributed attestation (proof OWNER by identity, or collection admin). `'approve'` releases it to its declared visibility; `'reject'` keeps it author + admin only. Only the `moderationStatus` changes — the hashed fact and its chain are untouched. Find pending items with {@link publicList} + `moderationStatus: 'pending'`. POST /public/collection/:collectionId/attestations/:attestationId/moderate ```ts await attestations.moderate('att_uuid', { collectionId: 'coll_123', decision: 'approve' }) ```

**summary**(named: { collectionId: string } & AttestationSummaryOptions & AttestationItemOptions) → `Promise<PublicAttestationSummaryResult>`
Time-series summary (public). Always served at `audience='public'`.  Same parameters as the admin version. `attestationType` are required

**latest**(named: { collectionId: string } & AttestationLatestOptions & AttestationItemOptions) → `Promise<PublicAttestationLatestResult>`
Latest snapshot per `attestationType` (public). Owner elevation applies — provide a Firebase ID token for owner-tier data.

**treeSummary**(named: { collectionId: string } & AttestationTreeSummaryOptions) → `Promise<PublicAttestationTreeSummaryResult>`
Tree time-series summary (public). Always served at `audience='public'`.  Performs the same BFS traversal as the admin version but only includes publicly visible attestations.

**treeLatest**(named: { collectionId: string } & AttestationTreeLatestOptions) → `Promise<PublicAttestationTreeLatestResult>`
Tree latest snapshot (public).

**containerList**(named: { collectionId: string; containerId: string } & (Omit<AttestationListOptions, 'subjectType' | 'subjectId'>) → `void`
List attestations for a specific container (public shortcut). Equivalent to `publicList` with `subjectType='container'` and `subjectId=containerId` pre-filled. ```typescript const { items: records, nextCursor } = await attestations.containerList({ collectionId: 'coll_123', containerId, attestationType: 'temperature', recordedAt: { gte: '2025-01-01T00:00:00Z' }, limit: 50, }) ```

**containerSummary**(containerId: string, named: { collectionId: string } & (Omit<AttestationSummaryOptions, 'subjectType' | 'subjectId'>) → `void`
Time-series summary for a specific container (public shortcut).

**containerLatest**(containerId: string, params: { collectionId: string }) → `Promise<PublicAttestationLatestResult>`
Latest snapshot for a specific container (public shortcut).

**containerTreeSummary**(containerId: string, named: { collectionId: string } & Omit<AttestationTreeSummaryOptions, 'subjectId'>) → `Promise<PublicAttestationTreeSummaryResult>`
Tree time-series summary rooted at a specific container (public shortcut).

**containerTreeLatest**(containerId: string, named: { collectionId: string } & Pick<AttestationTreeLatestOptions, 'includeItems'>) → `Promise<PublicAttestationTreeLatestResult>`
Tree latest snapshot rooted at a specific container (public shortcut).

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof attestations
  export function adminIf(isAdmin: boolean): typeof admin | typeof attestations
  export function adminIf(isAdmin: boolean): typeof admin | typeof attestations`
The admin functions or the public ones, by the `isAdmin` the host passed in: `attestations.adminIf(isAdmin).list(…)`. Always admin is `attestations.admin.list(…)`; always public is `attestations.list(…)`. Only functions both have can be called through it. It makes no request.

### attestations.admin

**create**(params: { collectionId: string } & AttestationInput) → `Promise<Attestation>`
Create a single attestation (admin). `attestationType` are required ```typescript const a = await attestations.admin.create({ collectionId: 'coll_123', subjectType:     'container', subjectId:       'uuid-of-cask', attestationType: 'temperature', recordedAt:      '2025-04-15T14:30:00Z', value:           { celsius: 12.4 }, ownerData:       { sensorId: 'TEMP-7' }, unit:            '°C', visibility:      'public', }) ```

**createBatch**(params: { collectionId: string; items: AttestationInput[] }) → `Promise<Attestation[]>`
Batch-create attestations (admin). Sends an array of `AttestationInput` objects in a single request. The server processes them atomically and returns the created records. ```typescript const records = await attestations.admin.createBatch({ collectionId: 'coll_123', items: [ { subjectType: 'container', subjectId: 'uuid1', attestationType: 'temperature', value: { celsius: 12.4 } }, { subjectType: 'container', subjectId: 'uuid1', attestationType: 'humidity',    value: { rh: 68 } }, ], }) ```

**list**(named: { collectionId: string } & AdminAttestationListOptions) → `Promise<AttestationListResult>`
List attestations for a subject (admin). Returns all three data zones. Supports filtering by type and by when it was recorded (`recordedAt: { gte, lte }`). `limit` and `cursor` ```typescript const filters = { subjectType: 'container', subjectId:   'uuid-of-cask', attestationType: 'temperature', recordedAt:  { gte: '2025-01-01T00:00:00Z' }, } as const let page = await attestations.admin.list({ collectionId: 'coll_123', ...filters, limit: 50 }) const records = page.items // next page: pass the cursor back with the same filters if (page.nextCursor) page = await attestations.admin.list({ collectionId: 'coll_123', ...filters, limit: 50, cursor: page.nextCursor }) ```

**summary**(named: { collectionId: string } & AttestationSummaryOptions) → `Promise<AttestationSummaryResult>`
Time-series summary of attestations (admin). Aggregates attestation counts (and optionally a numeric `value` field) into time buckets.  Useful for charting trends. `attestationType` are required ```typescript const { summary } = await attestations.admin.summary({ collectionId: 'coll_123', subjectType:     'container', subjectId:       'uuid-of-cask', attestationType: 'temperature', valueField:      'celsius', groupBy:         'day', recordedAt:      { gte: '2025-01-01T00:00:00Z' }, }) ```

**latest**(named: { collectionId: string } & AttestationLatestOptions) → `Promise<AttestationLatestResult>`
Latest snapshot — one record per `attestationType` (admin). Returns the most-recent attestation for each type recorded against this subject.  Ideal for dashboards that show the current state of a container. ```typescript const { latest } = await attestations.admin.latest({ collectionId: 'coll_123', subjectType: 'container', subjectId:   'uuid-of-fridge', }) // latest[0].attestationType === 'temperature' // latest[0].latest.value === { celsius: 4.1 } ```

**verify**(named: { collectionId: string } & AttestationVerifyOptions) → `Promise<ChainVerifyResult>`
Verify the hash chain for a `(subjectType, subjectId, attestationType)` tuple (admin). Re-computes each `contentHash` and confirms it matches the stored value and correctly references the previous record's hash.  A `valid: false` result with `failedAt` indicates the first broken link. ```typescript const result = await attestations.admin.verify({ collectionId: 'coll_123', subjectType:     'container', subjectId:       'uuid-of-cask', attestationType: 'temperature', }) if (!result.valid) { console.warn('Chain broken at', result.failedAt) } ```

**treeSummary**(named: { collectionId: string } & AttestationTreeSummaryOptions) → `Promise<AttestationTreeSummaryResult>`
Tree time-series summary — aggregates across an entire container subtree (admin). Performs a BFS traversal of the container hierarchy rooted at `subjectId`, collects all descendant container IDs (and optionally their items), then aggregates attestations across all of them. `subjectType` is implicitly `'container'` ```typescript const { summary, subjectCount } = await attestations.admin.treeSummary({ collectionId: 'coll_123', subjectId:       'root-warehouse-uuid', attestationType: 'temperature', valueField:      'celsius', groupBy:         'hour', includeItems:    true, }) console.log(`Aggregated over ${subjectCount} subjects`) ```

**treeLatest**(named: { collectionId: string } & AttestationTreeLatestOptions) → `Promise<AttestationTreeLatestResult>`
Tree latest snapshot — most-recent record per type across a container subtree (admin). Same BFS traversal as `treeSummary`, but returns the most-recent record per `attestationType` aggregated across the entire subtree.

### auth

**logout**() → `void`
Logout (clears bearerToken for future API calls).

**verifyToken**(token?: string) → `Promise<VerifyTokenResult>`
Verifies the current bearerToken (or a provided token). Returns user/account info if valid.

**registerUser**(user: UserAccountRegistrationInput) → `Promise<LoginResult>`
Tries to register a new user account. Can return a bearer token, or a Firebase token

**getLocation**(options: AuthLocationCacheOptions = {}) → `Promise<GeoLocation>`
Gets a best-effort coarse location for the current anonymous caller. This endpoint is typically IP-derived and is useful when the user is not logged in but you still want country/location context for content rules, analytics enrichment, or regional defaults. Returns fields such as `country`, `latitude`, `longitude`, and `area` when available. By default the result is cached in session storage for 30 minutes so apps can reuse coarse location context without repeatedly hitting the endpoint.

**clearCachedLocation**(storageKey: string = DEFAULT_AUTH_LOCATION_CACHE_KEY) → `void`
Clears the cached anonymous auth location, if present.

**getAccount**() → `Promise<AccountInfoResult>`
Gets current account information for the logged in user. Returns user, owner, account, and location objects. When the caller is authenticated, prefer `account.location` from this response. For anonymous callers, use `auth.getLocation()` instead. Short-circuits immediately (no network request) when the SDK has no bearer token or API key set — the server would return 401 anyway. Throws a `SmartlinksApiError` with `statusCode 401` and `details.local = true` so callers can distinguish "never authenticated" from an actual server-side token rejection. This short-circuit is skipped when proxy mode is enabled, because in that case credentials are held by the parent frame and the local SDK may have no token set yet — the request must be forwarded to the parent to determine whether the user is authenticated.

### auth.admin

**requestAdminJWT**(params: { collectionId: string }) → `Promise<string>`
Requests an admin JWT for the current user and a specific collection Returns JWT if valid.

**getUserToken**(opts?: {
      email?: string
      collectionId?: string
      userId?: string
      expiry?: string
    }) → `Promise<`
Admin: Get a user bearer token (impersonation/automation). POST /admin/auth/userToken All fields are optional; at least one identifier should be provided.

### authKit

**login**(clientId: string, params: { email: string; password: string; trustedDeviceToken?: string }) → `Promise<AuthLoginResult>`
Login with email + password (public). When the client's MFA policy requires a step-up, the server returns **403 `MFA_REQUIRED`** instead of a session — `login()` throws a `SmartlinksApiError` with `err.errorResponse?.errorCode === 'MFA_REQUIRED'` and the challenge details in `err.details` (see {@link MfaRequiredDetails}). Route the caller to {@link mfaChallengeSend} on that error; this method's return type is unchanged. returned one (via {@link mfaChallengeVerify}/{@link mfaRecoveryCode} with `trustDevice: true`), pass it here to skip the challenge entirely as long as it's still valid. If it's revoked/expired, the server silently falls back to requiring a fresh challenge — `login()` just returns `MFA_REQUIRED` again, no special handling. Security errors (thrown as `SmartlinksApiError`, see {@link LoginSecurityErrorCode}): - `ACCOUNT_TEMPORARILY_LOCKED` (429) — `err.details.retryAfterSeconds` says how long to wait. - `PASSWORD_EXPIRED` (403) — `err.details.resetToken` is short-lived; route into {@link completePasswordReset} to change the password in place.

**register**(clientId: string, data: { email: string; password: string; displayName?: string; accountData?: Record<string, any> }) → `Promise<AuthLoginResult>`
Register a new user (public). Not gated by step-up MFA — a brand-new user has no enrolled factors yet, so there's nothing to challenge against. The new password is validated against the collection's `passwordPolicy` — may throw a {@link PasswordPolicyErrorCode} (400). The same validation applies to {@link completePasswordReset} and {@link changePassword}. Read the policy for a live checklist from `authKit.get(clientId)` → `config.security.passwordPolicy`.

**googleLogin**(clientId: string, params: { idToken: string; trustedDeviceToken?: string }) → `Promise<AuthLoginResult>`
Google OAuth login via ID token (public). Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. {@link mfaChallengeVerify}/{@link mfaRecoveryCode} (with `trustDevice: true`) to skip the challenge on this device, same as {@link login}.

**linkedInLogin**(clientId: string, params: { code: string; redirectUri: string; trustedDeviceToken?: string }) → `Promise<AuthLoginResult>`
Sign in with LinkedIn (OpenID Connect) via a server-side authorization code (public). LinkedIn has no client-side ID-token SDK, so this is always the authorization-code flow: redirect the browser to LinkedIn's authorize endpoint, then pass the returned one-time `code` (and the exact `redirectUri` used) here — the server exchanges it (with the app's client secret) and verifies the id_token. On success the bearer token is stored and the cache invalidated. Notable error codes (thrown as `SmartlinksApiError`, read via `err.errorCode`): - `MISSING_LINKEDIN_CODE` (400), `LINKEDIN_AUTH_NOT_CONFIGURED` (400), `INVALID_LINKEDIN_TOKEN` (400), `LINKEDIN_AUTH_FAILED` (500) - `ACCOUNT_EXISTS_UNVERIFIED` (409) — same shared verified-to-verified linking policy as {@link googleLogin}/{@link appleLogin}. Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.

**appleLogin**(clientId: string, params: { identityToken: string } & AppleLoginOptions) → `Promise<AuthLoginResult>`
Sign in with Apple via an Apple identity token (public). Mirrors {@link googleLogin}. On success the returned bearer token is stored automatically and the cache is invalidated. Notable error codes (thrown as `SmartlinksApiError`, read via `err.errorCode`): - `MISSING_APPLE_TOKEN` (400), `APPLE_AUTH_NOT_CONFIGURED` (400), `INVALID_APPLE_TOKEN` (401), `APPLE_AUTH_FAILED` (500) - `ACCOUNT_EXISTS_UNVERIFIED` (409) — an unverified account already owns this email; the server refuses to silently link. `err.details.requiresEmailVerification` is `true`. Recoverable: the user should sign in with their password (or reset it), then link Apple from settings. **The same 409 can now come back from {@link googleLogin}** under the shared verified-to-verified linking policy. Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. Pass `opts.trustedDeviceToken` to skip the challenge on a recognized device.

**microsoftLogin**(clientId: string, params: { idToken: string } & MicrosoftLoginOptions) → `Promise<AuthLoginResult>`
Sign in with Microsoft — work or school accounts from any organisation, and personal Microsoft accounts — via a Microsoft ID token (public). Mirrors {@link appleLogin}: on success the bearer token is stored and the cache invalidated. Get the ID token from Microsoft's sign-in (response_type `id_token`, scope `openid profile email`) against the app in the public config's `microsoftClientId`. A site on its own domain can't be a registered address of that app, so the SmartLinks sign-in UI opens SmartLinks' Microsoft sign-in page in a popup, which calls this with `opts.returnOrigin` and hands the result back. Notable error codes: `MISSING_MICROSOFT_TOKEN` (400), `MICROSOFT_AUTH_NOT_CONFIGURED` (400), `INVALID_MICROSOFT_TOKEN` (401), `MICROSOFT_ORIGIN_NOT_ALLOWED` (403), `NOT_IN_ORGANISATION` (403 — the login setup's {@link AuthKitAccess} rule), `ACCOUNT_EXISTS_UNVERIFIED` (409), `MICROSOFT_AUTH_FAILED` (500). Gated by step-up MFA like every sign-in.

**refreshToken**(clientId: string, params: { refreshToken: string }) → `Promise<RefreshResult>`
Exchange a refresh token for a fresh access token (public — the refresh token IS the credential). **Native sessions only**; refresh tokens are issued only when the host opted in via `initializeApi({ platform: 'native' })`. On success the new access token is stored automatically (`setBearerToken`). The returned `refreshToken` is **rotated** — the caller must persist it and discard the old one before refreshing again. ⚠️ **Single-use, no retry, serialize calls.** This method issues exactly one request and never retries: replaying a consumed refresh token triggers `REFRESH_TOKEN_REUSE_DETECTED` (the whole session family is revoked). The caller is responsible for ensuring only one refresh is in flight at a time (e.g. across tabs or resume events). Errors (thrown as `SmartlinksApiError`, read via `err.errorCode`): `MISSING_REFRESH_TOKEN` (400), `INVALID_REFRESH_TOKEN` (401), `REFRESH_TOKEN_REUSE_DETECTED` (401) — the last two mean a hard logout.

**logout**(clientId: string, params: { refreshToken: string }) → `Promise<LogoutResult>`
Revoke a refresh token's entire family server-side (that device's whole rotation chain) and clear the in-memory bearer token. Idempotent — always resolves to `{ success: true }`, never revealing whether the token existed. Call on explicit sign-out. Persisted tokens in the host's own storage must be cleared separately.

**sendMagicLink**(clientId: string, data: { email: string; redirectUrl: string; accountData?: Record<string, any> }) → `Promise<AuthKitActionResult>`
Send a magic link email to the user (public).

**verifyMagicLink**(clientId: string, params: { token: string; trustedDeviceToken?: string }) → `Promise<AuthLoginResult>`
Verify a magic link token and authenticate/create the user (public). Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.

**sendPhoneCode**(clientId: string, params: { phoneNumber: string }) → `Promise<PhoneSendCodeResult>`
Send phone verification code (public).

**verifyPhoneCode**(clientId: string, params: { phoneNumber: string; code: string; trustedDeviceToken?: string }) → `Promise<PhoneVerifyResult>`
Verify phone verification code (public). Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.

**sendWhatsApp**(clientId: string, body: SendWhatsAppInput = {}) → `Promise<SendWhatsAppResult>`
Send a WhatsApp verification deep-link (public).

**verifyWhatsApp**(clientId: string, params: { token: string; phoneNumber: string }) → `Promise<VerifyWhatsAppResult>`
Manually verify WhatsApp token if inbound webhook path is unavailable (legacy/public fallback). Not gated by step-up MFA — this endpoint only confirms the code, it never issues a session/bearer token, so there is nothing to challenge. {@link exchangeWhatsAppSession} is the WhatsApp method that's gated.

**getWhatsAppStatus**(clientId: string, params: { token: string }) → `Promise<WhatsAppStatusResult>`
Poll WhatsApp verification status for a token (public).

**exchangeWhatsAppSession**(clientId: string, params: { token: string; sessionKey: string; trustedDeviceToken?: string }) → `Promise<ExchangeWhatsAppSessionResult>`
Exchange a verified WhatsApp token for an Auth Kit session (public). Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. This is the WhatsApp method that needs `trustedDeviceToken`, not {@link verifyWhatsApp} (which never issues a session).

**sendSmsVerify**(clientId: string, body: SendSmsVerifyInput) → `Promise<SendSmsVerifyResult>`
Send an SMS click-to-verify link (public).

**verifySms**(clientId: string, params: { token: string; phoneNumber?: string }) → `Promise<VerifySmsResult>`
Verify an SMS click-to-verify token via API (public).

**upsertContact**(params: { clientId: string } & ContactUpsertInput) → `Promise<ContactUpsertResult>`
Upsert contact identity after lightweight verification (public).

**requestPasswordReset**(clientId: string, data: { email: string; redirectUrl?: string; clientName?: string }) → `Promise<AuthKitActionResult>`
Email a password-reset link to a person who signs in with this kit.

**verifyResetToken**(clientId: string, params: { token: string }) → `Promise<VerifyResetTokenResult>`
Check that a password-reset token is still good, before asking for the new password.

**completePasswordReset**(clientId: string, params: { token: string; newPassword: string }) → `Promise<PasswordResetCompleteResult>`
Complete a password reset / invite acceptance. On invite acceptance under `verify-auto-login` the server returns a session — adopt it so the caller is logged straight in (plain resets return no token and leave the bearer untouched).

**sendEmailVerification**(clientId: string, data: { userId: string; email: string; redirectUrl?: string; clientName?: string }) → `Promise<AuthKitActionResult>`
Email a person the link that verifies their address.

**verifyEmail**(clientId: string, params: { token: string }) → `Promise<EmailVerifyTokenResult>`
Verify an email token; under `verify-auto-login` the server returns a session — adopt it.

**resendEmailVerification**(clientId: string, data: { userId: string; email: string; redirectUrl?: string; clientName?: string }) → `Promise<AuthKitActionResult>`
Send the address-verification email again.

**getProfile**(clientId: string) → `Promise<AuthKitUser>`
The signed-in person's own profile on this kit.

**updateProfile**(clientId: string, data: ProfileUpdateData) → `Promise<ProfileUpdateResult>`
Update the authenticated user's profile and replace the bearer token when refreshed claims are returned. **Merges:** `accountData` is merged into the stored one, key by key (one level).

**changePassword**(clientId: string, params: { currentPassword: string; newPassword: string }) → `Promise<SuccessResult>`
Change the signed-in person's password; they give the current one.

**changeEmail**(clientId: string, params: { newEmail: string; password: string; redirectUrl: string }) → `Promise<SuccessResult>`
Start changing the signed-in person's email address: a link is sent to the new address, and `verifyEmailChange` completes it.

**verifyEmailChange**(clientId: string, params: { token: string }) → `Promise<SuccessResult>`
Complete an email-address change with the token from the link.

**updatePhone**(clientId: string, params: { phoneNumber: string; verificationCode: string }) → `Promise<SuccessResult>`
Set the signed-in person's phone number, with the code that was sent to it.

**removeAccount**(clientId: string, params: { password: string; confirmText: string }) → `Promise<Deleted>`
Delete the signed-in person's own account, for good. Needs their password and the word "DELETE" as `confirmText`. Answers `{ id, deleted: true }`, where `id` is the account's user id.

**mfaChallengeSend**(clientId: string, params: { mfaSessionToken: string; factor: MfaFactor }) → `Promise<MfaChallengeSendResult>`
Send (or resend) an MFA challenge code to the given factor (public). For `totp` nothing is sent — it tells the server the code will come from their authenticator app; then {@link mfaChallengeVerify}.

**mfaChallengeVerify**(clientId: string, params: { mfaSessionToken: string; code: string; trustDevice?: boolean; deviceLabel?: string }) → `Promise<MfaFinalizeResult>`
Verify an MFA challenge code and finalize the login (public). On success this behaves like {@link login} — the bearer token is adopted and the cache invalidated. it and pass it to future {@link login} calls to skip the challenge on this device.

**mfaRecoveryCode**(clientId: string, params: { mfaSessionToken: string; code: string; trustDevice?: boolean; deviceLabel?: string }) → `Promise<MfaFinalizeResult>`
Finalize a challenged login using a single-use recovery code instead of a sent code (public). Same finalize-session behaviour as {@link mfaChallengeVerify}.

**getMfaFactors**(clientId: string) → `Promise<MfaFactorsResult>`
List enrolled factors and recovery-code count for the current user (authenticated).

**enrollEmailMfa**(clientId: string) → `Promise<MfaEnrollSendResult>`
Begin email-factor enrollment; sends a code to the account's existing email (authenticated).

**confirmEmailMfa**(clientId: string, params: { mfaSessionToken: string; code: string }) → `Promise<MfaEnrolledResult>`
Confirm email-factor enrollment with the code sent by {@link enrollEmailMfa} (authenticated).

**enrollSmsMfa**(clientId: string, params: { phoneNumber: string }) → `Promise<MfaEnrollSendResult>`
Begin SMS-factor enrollment; sends a code to the given phone number (authenticated).

**confirmSmsMfa**(clientId: string, params: { mfaSessionToken: string; code: string }) → `Promise<MfaEnrolledResult>`
Confirm SMS-factor enrollment with the code sent by {@link enrollSmsMfa} (authenticated).

**enrollTotpMfa**(clientId: string) → `Promise<MfaTotpEnrollResult>`
Begin authenticator-app enrollment (authenticated): a new secret for Google Authenticator, Microsoft Authenticator, 1Password and the like. Show `otpauthUri` as a QR code (and `secret` for typing in), then {@link confirmTotpMfa} with the code the app shows. Nothing is kept until then; setting up again replaces the previous app once confirmed.

**confirmTotpMfa**(clientId: string, params: { mfaSessionToken: string; code: string }) → `Promise<MfaEnrolledResult>`
Confirm authenticator-app enrollment with the 6-digit code the app shows (authenticated).

**generateMfaRecoveryCodes**(clientId: string, params: { password: string }) → `Promise<`
Generate a fresh set of recovery codes, invalidating any previous set (authenticated). Returned **in plaintext, exactly once** — nothing else in the API ever returns them again, so the caller must display/export them immediately.

**removeMfaFactor**(clientId: string, params: { factor: MfaFactor; password: string }) → `Promise<Deleted>`
Remove an enrolled MFA factor (authenticated). Server route is DELETE with a body.

**listTrustedDevices**(params: { clientId: string } & ListOptions) → `Promise<ListResult<TrustedDevice>>`
List devices trusted to skip MFA challenges for the current user (authenticated), a page at a time. Returns `{ items, nextCursor }`: the devices are in `items`. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await authKit.listTrustedDevices({ clientId, limit: 50 }) page.items // TrustedDevice[] while (page.nextCursor) page = await authKit.listTrustedDevices({ clientId, limit: 50, cursor: page.nextCursor }) ```

**revokeTrustedDevice**(id: string, params: { clientId: string }) → `Promise<Deleted>`
Revoke a single trusted device by id (authenticated).

**get**(authKitId: string) → `Promise<AuthKitConfig>`
Load the **public** AuthKit config for a client (no auth). Returns branding + the public security subset (`security.passwordPolicy` + `security.session`); `security.lockout` is admin-only and never included here. Use this in the login UI to render password checklists and drive idle sign-out.

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof authKit
  export function adminIf(isAdmin: boolean): typeof admin | typeof authKit
  export function adminIf(isAdmin: boolean): typeof admin | typeof authKit`
The admin functions or the public ones, by the `isAdmin` the host passed in: `authKit.adminIf(isAdmin).get(…)`. Always admin is `authKit.admin.get(…)`; always public is `authKit.get(…)`. Only functions both have can be called through it. It makes no request.

### authKit.admin

**get**(authKitId: string, params: { collectionId: string }) → `Promise<AuthKitConfig>`
Get the full AuthKit config, including admin-only fields like `security.lockout` (admin auth).

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<AuthKitConfig>>`
List a collection's AuthKit configs (admin), a page at a time. Returns `{ items, nextCursor }`: the configs are in `items`. Page with `limit` (50 unless you say) and `cursor`. There is no public list. ```typescript let page = await authKit.admin.list({ collectionId: 'coll_123', limit: 50 }) page.items // AuthKitConfig[] while (page.nextCursor) page = await authKit.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**create**(params: { collectionId: string } & AuthKitConfigInput) → `Promise<AuthKitConfig>`
Create an AuthKit client config (admin). Accepts the account `security` policy — see {@link AuthKitConfigInput}.

**update**(authKitId: string, params: { collectionId: string } & AuthKitConfigInput) → `Promise<AuthKitConfig>`
Update an AuthKit client config (admin). This is how the account **security policy** is written — pass a `security` block ({@link AuthKitSecurityConfig}). The server validates it and enforces it; the login UI reads the public subset back via {@link publicGet}.

**setIdentity**(authKitId: string, params: { collectionId: string } & { mode: 'own' }) → `Promise<AuthKitSetIdentityResult>`
Give this AuthKit its **own logins** (admin): its members become accounts of this site only — the same email can be a separate account, with its own password, on another site — rather than SmartLinks accounts shared across sites. One way: a site with its own members can't go back to the shared pool. Members who signed up before keep their SmartLinks account until moved across. Errors: `MEMBER_POOL_CONFLICT` (409) when another AuthKit already gives one of its collections its own logins (one per collection); `PERMISSION_DENIED` (403) unless you administer every collection it serves.

**invite**(authKitId: string, params: { collectionId: string } & AuthKitInviteInput) → `Promise<AuthKitInviteResult>`
Invite someone to be a member of a site with its own logins (admin). Makes their account if they have none (the only way in when the site is invitation only — `signUp: 'invite'`), finds or creates their contact in this collection with the `customFields` you pass (their level), links the two, and emails them a sign-in link to the site (`redirectUrl`, default the kit's) that works once for 7 days. The page it opens handles it like any magic link: `mode=magicLink&token=…` → {@link verifyMagicLink}. Inviting someone again sends a fresh link. Errors: `OWN_LOGINS_REQUIRED` (409), `INVALID_EMAIL` (400), `INVALID_REDIRECT_URL` (400, not one of this site's addresses), `TOO_MANY_INVITES` (429, 5 an hour per address).

**schema**(params: { collectionId: string }) → `Promise<AuthKitSchema>`
Every sign-in setting: its path, default, what reads it (`screens` / `server` / `both`), in plain words.

**setup**(params: { collectionId: string } & AuthKitSetupInput) → `Promise<AuthKitSetupResult>`
Set up the collection's sign-in in one call, safe to repeat: finds its sign-in (or makes one, with email + Google and confirm-then-signed-in, and makes it the collection's default), optionally gives it its own logins (ONE WAY — members of this site only; needed for invite-only) and saves a first settings patch. Errors: `INVALID_CONFIG` (400, `problems`), `OWN_LOGINS_REQUIRED` (409), `MEMBER_POOL_CONFLICT` (409), `SECRET_IN_SETTINGS` (400).

**settings**(authKitId: string, params: { collectionId: string }) → `Promise<AuthKitSettingsResult>`
What sign-in does now: the stored config, every default filled in, which secrets are set (masked), and checks.

**redirectDomains**(authKitId: string, params: { collectionId: string }) → `Promise<AuthKitRedirectDomainsResult>`
Where this sign-in may send emailed links (password reset, magic link, verification): the domains that are automatic (connected to its own collections), the extra ones in its settings, and the connected domains of the caller's other collections it could also allow (offered only to an Owner of both). A page on a domain that isn't allowed still gets its link, via the same page on smartlinks.app.

**secretEntryLink**(authKitId: string, params: { collectionId: string; name: string } & { label?: string }) → `Promise<AuthKitSecretLink>`
A one-time SmartLinks page where the PERSON types a secret (e.g. `linkedInClientSecret`) — so it never passes through a chat or your code. Give them the `url`; it works once, for 30 minutes. Asking again replaces the link. Check it landed with {@link settings} (`secrets.<name>.set`).

**setSecret**(authKitId: string, params: { collectionId: string; name: string; value: string }) → `Promise<`
Store a secret you already hold (server-side code only — never ask a person to paste one to you). Returns the masked hint.

**removeSecret**(authKitId: string, params: { collectionId: string; name: string }) → `Promise<Deleted>`
Remove a secret (that provider then uses SmartLinks' own app).

**previewEmail**(authKitId: string, params: { collectionId: string; kind: AuthKitEmailKind; draft?: Pick<AuthKitConfigInput, 'emailTemplates' | 'emailBranding' | 'branding'> }) → `Promise<AuthKitEmailPreview>`
An account email as it would be sent now — or with draft settings (`emailTemplates`, `emailBranding`, `branding`; checked like a save, nothing stored). Sample values stand in for the person and the link.

**remove**(authKitId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a sign-in kit from a collection (admin only).

### badges

**stepIn**(params: { collectionId: string } & StepInInput) → `Promise<StepIn>`
Step in on this device with what it read. The device must be paired here, or signed in by someone in one of the site's device user groups. ```typescript // A printed QR badge, where the site allows `named`: const s = await badges.stepIn({ collectionId, level: 'named', code: scanned }) await functions.call('clockIn', { collectionId, stepIn: s.token }) // A signed NFC tap (the d and c from the badge's URL): const t = await badges.stepIn({ collectionId, level: 'tap', badgeId, d, c }) ```

**challenge**(params: { collectionId: string; chipUid: string; block: string }) → `Promise<StepInChallenge>`
The first half of the strongest level, `present` (our native app talks to the chip): send the chip's first answer, get the command to send back to it. Then `stepIn({ collectionId, level: 'present', challengeId, block })` with the chip's second answer. Good for 60 seconds.

**stepOut**(params: { collectionId: string; token: string }) → `Promise<`
Step out: end a step-in now.

### badges.admin

**list**(params: { collectionId: string } & BadgeListOptions) → `Promise<ListResult<Badge>>`
The business's badges (admin), a page at a time. `userId` for one person's.

**get**(badgeId: string, params: { collectionId: string }) → `Promise<Badge>`
One badge (admin).

**issue**(params: { collectionId: string } & BadgeIssueInput) → `Promise<BadgeIssued>`
Give someone a badge (admin). A `qr` badge's code comes back this once, to print.

**revoke**(badgeId: string, params: { collectionId: string; reason?: 'lost' | 'returned' | 'revoked' }) → `Promise<Badge>`
End a badge (admin): lost, returned or revoked. The person's step-ins end with it.

### badges.operatives.admin

**create**(params: { collectionId: string } & OperativeInput) → `Promise<Operative>`
Add someone who only steps in (admin): a user with no way to sign in, their contact, their user groups. ```typescript const jane = await badges.operatives.admin.create({ collectionId, firstName: 'Jane', lastName: 'Smith', userGroups: ['pickers'] }) await badges.admin.issue({ collectionId, userId: jane.userId, kind: 'qr' }) ```

**disable**(userId: string, params: { collectionId: string }) → `Promise<`
Switch someone off (admin): their step-ins end and no badge of theirs works.

**enable**(userId: string, params: { collectionId: string }) → `Promise<`
Switch someone back on (admin).

### batches

**get**(batchId: string, params: { collectionId: string; productId: string }) → `Promise<Batch>`
Get a single batch by ID for a collection and product (public endpoint).

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof batches
  export function adminIf(isAdmin: boolean): typeof admin | typeof batches
  export function adminIf(isAdmin: boolean): typeof admin | typeof batches`
The admin functions or the public ones, by the `isAdmin` the host passed in: `batches.adminIf(isAdmin).get(…)`. Always admin is `batches.admin.get(…)`; always public is `batches.get(…)`. Only functions both have can be called through it. It makes no request.

### batches.admin

**get**(batchId: string, params: { collectionId: string; productId: string }) → `Promise<AdminBatch>`
Get a single batch by ID for a collection and product (admin only).

**list**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<AdminBatch>>`
List the batches for a collection and product (admin only), 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await batches.admin.list({ collectionId: 'coll_123', productId: 'prod_abc', limit: 100 }) console.log(`${page.count} batches`) while (page.nextCursor) page = await batches.admin.list({ collectionId: 'coll_123', productId: 'prod_abc', limit: 100, cursor: page.nextCursor }) ```

**create**(params: { collectionId: string; productId: string } & BatchInput) → `Promise<AdminBatch>`
Create a new batch for a collection and product (admin only).

**update**(batchId: string, params: { collectionId: string; productId: string } & BatchInput) → `Promise<AdminBatch>`
Update a batch for a collection and product (admin only). **Merges:** `admin` is merged into the stored one, key by key (one level), and so is any key the batch has no field of its own for. Every other field you send replaces what was there.

**remove**(batchId: string, params: { collectionId: string; productId: string }) → `Promise<Deleted>`
Delete a batch for a collection and product (admin only).

**listSerials**(params: { collectionId: string; productId: string; batchId: string; startIndex?: number; count?: number }) → `Promise<string[]>`
Get serial numbers for a batch (admin only).

**getBySerial**(codeId: string, params: { collectionId: string; productId: string; batchId: string }) → `Promise<number | null>`
Look up a serial number by code for a batch (admin only). null when it is not one of this batch's codes

**searchInCollection**(named: { collectionId: string } & BatchesSearchOptions) → `Promise<ListResult<AdminBatch>>`
Search for batches across all products in a collection. Allows searching by batch ID or name (`q`), with optional product filtering. `limit` is how many it returns (100 unless you say). When there are more, pass `nextCursor` back as `cursor` for the next ones; `null` means there are no more. ```typescript // Search for batches containing "2024", 50 at a time let page = await batches.admin.searchInCollection({ collectionId: 'coll_123', q: 'BATCH-2024', limit: 50 }) const batches = [...page.items] while (page.nextCursor) { page = await batches.admin.searchInCollection({ collectionId: 'coll_123', q: 'BATCH-2024', limit: 50, cursor: page.nextCursor }) batches.push(...page.items) } // Filter batches for a specific product const productBatches = await batches.admin.searchInCollection({ collectionId: 'coll_123', productId: 'prod_abc', limit: 100 }) // The first batches in the collection const firstBatches = await batches.admin.searchInCollection({ collectionId: 'coll_123' }) // Check for expired batches (expiryDate is an ISO 8601 string) batches.forEach(batch => { if (batch.expiryDate && new Date(batch.expiryDate) < new Date()) { console.log(`Batch ${batch.id} is expired`) } }) ```

**resolve**(params: { collectionId: string; batchId: string }) → `Promise<AdminBatch>`
Find a specific batch by ID across all products in a collection. Returns the batch along with the productId it belongs to. ```typescript // Find which product contains a specific batch const batch = await batches.admin.resolve({ collectionId: 'coll_123', batchId: 'BATCH-2024-001' }) console.log(`Batch found in product: ${batch.productId}`) console.log(`Expires: ${batch.expiryDate}`) ```

**listTags**(params: { collectionId: string; batchId: string; claimSetId?: string } & ListOptions) → `Promise<ListResult<BatchTag>>`
Get all tags/codes assigned to a specific batch. Shows which claim set codes have been assigned to this batch, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. `count` is how many there are in all. ```typescript // The tags assigned to a batch, 200 at a time let page = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', limit: 200 }) console.log(`Batch has ${page.count} tags assigned`) page.items.forEach(tag => { console.log(`Code: ${tag.code}, ClaimSet: ${tag.claimSetId}, TagID: ${tag.tagId}`) }) while (page.nextCursor) { page = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', limit: 200, cursor: page.nextCursor }) } // Get tags from a specific claim set const claimSetTags = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', claimSetId: '000001' }) ```

### bookings

**create**(params: { collectionId: string; appId: string } & BookingInput & BotCheckOptions) → `Promise<Booking>`
Book. All claims succeed together or nothing is written; a clash fails with 409 (`SLOT_FULL`, `RESOURCE_TAKEN`, `PER_CONTACT_LIMIT`, …). Pass `idempotencyKey` so a retry never books twice. Public (`bookings.create`; `bookings.admin.create` books as the business): the app's `publicCreate.bookings` rules decide the status and limits; an anonymous guest may get `editToken` back (once) to manage the booking later. POST /bookings

**mine**(named: { collectionId: string; appId: string } & Omit<BookingListOptions, 'contactId' | 'companyId'>) → `Promise<ListResult<Booking>>`
The signed-in caller's own bookings (public), a page at a time. Takes the same options as {@link list}, except `contactId` and `companyId`. GET /bookings/mine ```typescript const { items, nextCursor, count } = await bookings.mine({ collectionId, appId, from: new Date(), orderBy: [{ startsAt: 'asc' }], limit: 20 }) ```

**get**(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions) → `Promise<Booking>`
Get one booking. Public: the signed-in booker, or a guest passing `{ editToken }`. GET /bookings/:bookingId

**confirm**(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { payment?: 'waive' }) → `void`
held / pending / waitlisted → confirmed (idempotent). A held booking whose hold has run out fails with HOLD_EXPIRED. Public: only the booker's own hold, when `ownerActions.bookings.confirm` allows. Paid bookings: a booking waiting for its payment is confirmed by the payment (PAYMENT_REQUIRED otherwise). Admin confirming a REQUEST that has a price turns it into a hold with a pay link for the booker (`payment.link`, emailed through `booking.payment_requested`); `{ payment: 'waive' }` confirms without payment (paid in cash, a free place). POST /bookings/:bookingId/confirm

**cancel**(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number }) → `void`
Cancel and give the places back (idempotent). Public: per `ownerActions.bookings.cancel` and its cutoff. `reason` is admin-only (public cancels record 'owner'). Paid bookings are refunded: the booker's cancel follows the app's `bookingPayments.ownerCancelRefund` (full by default); staff choose with `refund`: 'full' (default) | 'none' | an amount in minor units. POST /bookings/:bookingId/cancel

**checkout**(params: { collectionId: string; appId: string } & BookingCheckoutInput & BotCheckOptions) → `Promise<BookingCheckoutResult>`
Book and pay. The same rules as `create` (public), then the app's `bookingPayments` decide: - pay now (the rules book as held / confirmed): the booking is held while the person pays on Stripe's page → go to `checkoutUrl`; Stripe's webhook confirms it. - a request (the rules book as pending): priced, nothing paid, `checkoutUrl: null`; staff approving it sends the booker a pay link. - free (no prices): booked the normal way, `checkoutUrl: null`. Name prices by id (`lines` for ticket types on a slot, `priceId` for an appointment's service); the server sets every amount. POST /bookings/checkout

**bySession**(sessionId: string, params: { collectionId: string; appId: string }) → `Promise<Booking &`
The thank-you page: the booking a Checkout Session paid for (`session_id` in the success address). `confirming: true` while Stripe's webhook is still on its way: show "confirming your payment…" and read again in a moment. GET /bookings/by-session/:sessionId

**pay**(bookingId: string, params: { collectionId: string; appId: string; token: string }) → `Promise<BookingPayLinkResult>`
An approved request's pay link, for an app with its own pay page (the link in the email goes straight to Stripe). `token` is the `t` of `payment.link`. → `{ checkoutUrl }`, or `{ done: 'paid' | 'closed', url }`. POST /bookings/:bookingId/pay

**move**(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions & MoveBookingInput) → `Promise<Booking>`
Move to a new slot / time, all-or-nothing (a failed move leaves the booking as it was). Public: per `ownerActions.bookings.move`; the create rules are re-checked for the new time. POST /bookings/:bookingId/move

**tickets**(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions) → `Promise<BookingTickets>`
A booking's tickets: the party's code and one for each place. Public: the signed-in booker, or a guest passing `{ editToken }`, each ticket with a `link` to send to a friend; NOT_CONFIRMED (409) until the place is theirs. GET /bookings/:bookingId/tickets

**freebusy**(params: { collectionId: string; appId: string } & FreeBusyOptions) → `Promise<FreeBusyResult>`
Busy intervals per resource (bookings, blocks, slots' own blocks) — never booking details. Public only when the app sets `publicRead.bookings.freebusy: true`. GET /bookings/freebusy

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof bookings
  export function adminIf(isAdmin: boolean): typeof admin | typeof bookings
  export function adminIf(isAdmin: boolean): typeof admin | typeof bookings`
The admin functions or the public ones, by the `isAdmin` the host passed in: `bookings.adminIf(isAdmin).get(…)`. Always admin is `bookings.admin.get(…)`; always public is `bookings.get(…)`. Only functions both have can be called through it. It makes no request.

### bookings.admin

**create**(params: { collectionId: string; appId: string } & BookingInput) → `Promise<AdminBooking>`
{@link bookings.create} through the admin route.

**get**(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions) → `Promise<AdminBooking>`
{@link bookings.get} through the admin route.

**confirm**(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { payment?: 'waive' }) → `void`
{@link bookings.confirm} through the admin route.

**cancel**(bookingId: string, params: { collectionId: string; appId: string } & (BookingAccessOptions & { reason?: string; refund?: 'full' | 'none' | number }) → `void`
{@link bookings.cancel} through the admin route.

**move**(bookingId: string, params: { collectionId: string; appId: string } & BookingAccessOptions & MoveBookingInput) → `Promise<AdminBooking>`
{@link bookings.move} through the admin route.

**freebusy**(params: { collectionId: string; appId: string } & FreeBusyOptions) → `Promise<FreeBusyResult>`
{@link bookings.freebusy} through the admin route.

**query**(params: { collectionId: string; appId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on an app's bookings (admin only): filter, sort, page, count and total in one call, reaching into a booking's own fields by path (docs/standard-query.md). To page through bookings with their allocations, use `bookings.admin.list`. POST /admin/collection/:collectionId/app/:appId/bookings/query Fields: id, status, contactId, companyId, startsAt, endsAt, timezone, quantity, flags, cancelReason, seriesId, ref, customId, visibility, productId, proofId, parentType, parentId, holdExpiresAt, cancelledAt, createdAt, updatedAt, and the documents data, owner and admin, reached by path: `"data.room"`. Follows a booking to its `contact`, its `company` and its `product`. ```typescript // How many places are booked next week, by day's status await bookings.admin.query({ collectionId, appId, where: { startsAt: { gte: '2026-12-21', lt: '2026-12-28' } }, groupBy: ['status'], aggregates: { bookings: { count: true }, places: { sum: 'quantity' } }, }) // Who is coming tomorrow await bookings.admin.query({ collectionId, appId, where: { status: 'confirmed', startsAt: { gte: '2026-12-16', lt: '2026-12-17' } }, orderBy: [{ startsAt: 'asc' }], select: ['ref', 'startsAt', 'quantity'], expand: { contact: ['firstName', 'lastName', 'email'] }, }) ```

**queryFields**(params: { collectionId: string; appId: string }) → `Promise<QueryDescription>`
What a bookings query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/app/:appId/bookings/query

**list**(named: { collectionId: string; appId: string } & BookingListOptions) → `Promise<ListResult<Booking>>`
List bookings (admin), a page at a time. `count` is how many match in all. `from` / `to` pick the bookings overlapping that time; `orderBy` sorts (earliest start first unless you say). There is no public list: a signed-in booker uses {@link mine}. GET /bookings ```typescript const from = new Date() let page = await bookings.admin.list({ collectionId, appId, status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50 }) page.items      // Booking[] page.count      // how many match in all while (page.nextCursor) { page = await bookings.admin.list({ collectionId, appId, status: 'confirmed', from, orderBy: [{ startsAt: 'desc' }], limit: 50, cursor: page.nextCursor }) } ```

**update**(bookingId: string, params: { collectionId: string; appId: string } & BookingUpdateInput) → `Promise<Booking>`
Update zones and descriptive fields (admin). PATCH /bookings/:bookingId

**refund**(bookingId: string, params: { collectionId: string; appId: string } & { amount?: number; reason?: string }) → `Promise<BookingRefundResult>`
Refund a paid booking without cancelling it (admin): all that's left, or `amount` (minor units). A refund Stripe can't take now is retried by the platform (`refundPending: true`). POST /bookings/:bookingId/refund

**extendHold**(bookingId: string, params: { collectionId: string; appId: string; holdMinutes: number }) → `Promise<Booking>`
Extend a hold by `holdMinutes` from now (admin; capped at 24h after the booking was made).

**complete**(bookingId: string, params: { collectionId: string; appId: string }) → `Promise<Booking>`
confirmed → completed (admin).

**noShow**(bookingId: string, params: { collectionId: string; appId: string }) → `Promise<Booking>`
confirmed → no_show (admin).

**reopen**(bookingId: string, params: { collectionId: string; appId: string }) → `Promise<Booking>`
Take a mistaken outcome back: completed / no_show → confirmed (admin). No confirmation goes again.

**tickets**(bookingId: string, params: { collectionId: string; appId: string }) → `Promise<BookingTickets>`
{@link bookings.tickets} through the admin route: any booking's codes, to print or send again. No links.

**door**(params: { collectionId: string; appId: string } & BookingDoorOptions) → `Promise<BookingDoorList>`
The door list a staff phone keeps (admin): the bookings on some slots, or in a time window, each with its ticket codes and who has arrived. Read it whole, then again with `since` for only what changed. Name the app's own fields it needs in `data`; without it none are sent. docs/bookings.md, "At the door". GET /bookings/door ```typescript const list = await bookings.admin.door({ collectionId, appId, slotIds: [slotId], data: ['notes'], limit: 500 }) const changes = await bookings.admin.door({ collectionId, appId, slotIds: [slotId], data: ['notes'], since: list.since }) ```

**arrivals**(params: { collectionId: string; appId: string } & BookingArrivalsInput) → `Promise<BookingArrivalsResult>`
What happened at the door (admin): people let in, marked absent, or a tap taken back. One item with signal, or up to 200 kept on the phone and sent later. Each has its own answer, and sending one again changes nothing. Keep and resend those that answer `try_again`; drop those that answer `invalid`. POST /bookings/arrivals ```typescript const { items: [r] } = await bookings.admin.arrivals({ collectionId, appId, device: 'Front door', items: [{ id: crypto.randomUUID(), type: 'in', code: scanned, slotId }], }) if (r.result === 'in') welcome(r.arrived, r.places) ```

**message**(params: { collectionId: string; appId: string } & MessageBookersInput) → `Promise<MessageBookersResult>`
Message the people booked (admin): a template to everyone on a slot, or everyone booked in a date range (optionally with one person / room), each send hydrated with their booking ({{ booking }}). No segment to make. POST /bookings/message

### bookings.blocks.admin

**create**(params: { collectionId: string; appId: string } & BlockInput) → `Promise<BookingAllocation>`
Block out time on a resource so nobody can book it: a holiday or maintenance, for example (admin only).

**list**(named: { collectionId: string; appId: string } & BlockListOptions) → `Promise<ListResult<BookingAllocation>>`
The blocks on a resource and/or in a date range (`from` / `to`), a page at a time (`limit`, `cursor`). GET /bookings/blocks ```typescript const { items, nextCursor } = await bookings.blocks.admin.list({ collectionId, appId, resourceType: 'record', resourceId: 'staff-1', from: '2026-12-01T00:00:00Z', to: '2027-01-01T00:00:00Z', limit: 50, }) ```

**remove**(blockId: string, params: { collectionId: string; appId: string }) → `Promise<Deleted>`
Remove a block, making the time bookable again (admin only).

### bookings.slots

**list**(named: { collectionId: string; appId: string } & SlotListOptions) → `Promise<ListResult<BookingSlot>>`
List slots, a page at a time. Public: open, public slots only, each with `remaining`. `from` / `to` pick the slots in that time; `orderBy` sorts them. GET /bookings/slots ```typescript const { items, nextCursor, count } = await bookings.slots.list({ collectionId, appId, from, to, available: true, orderBy: [{ startsAt: 'asc' }], limit: 50, }) ```

**get**(slotId: string, params: { collectionId: string; appId: string }) → `Promise<BookingSlot>`
GET /bookings/slots/:slotId

**adminIf**(isAdmin: true) → `typeof admin
    export function adminIf(isAdmin: false): typeof slots
    export function adminIf(isAdmin: boolean): typeof admin | typeof slots
    export function adminIf(isAdmin: boolean): typeof admin | typeof slots`
The admin functions or the public ones, by the `isAdmin` the host passed in: `bookings.slots.adminIf(isAdmin).get(…)`. Always admin is `bookings.slots.admin.get(…)`; always public is `bookings.slots.get(…)`. Only functions both have can be called through it. It makes no request.

### bookings.slots.admin

**list**(named: { collectionId: string; appId: string } & SlotListOptions) → `Promise<ListResult<BookingSlot>>`
{@link slots.list} through the admin route.

**get**(slotId: string, params: { collectionId: string; appId: string }) → `Promise<BookingSlot>`
{@link slots.get} through the admin route.

**create**(params: { collectionId: string; appId: string } & SlotInput) → `Promise<BookingSlot>`
Create a slot (admin). POST /bookings/slots

**createMany**(params: { collectionId: string; appId: string; slots: SlotInput[] } & { seriesId?: string }) → `Promise<`
Create many slots at once — a series — all-or-nothing (admin, max 500). POST /bookings/slots/batch

**update**(slotId: string, params: { collectionId: string; appId: string } & SlotUpdateInput) → `Promise<BookingSlot>`
Update a slot (admin). Capacity can't drop below what's booked (SLOT_OVERBOOKED); times can't change once anything is booked (SLOT_HAS_BOOKINGS) unless `moveBookings: true` moves the bookings with it.

**cancel**(slotId: string, params: { collectionId: string; appId: string } & CancelSlotInput) → `Promise<CancelSlotResult>`
Call a slot off (admin): it stops taking bookings, every booking on it is cancelled (cancelReason 'slot_cancelled') and refunded per `refund` ('full' by default), and `slot.cancelled` is said once. Safe to call again. POST /bookings/slots/:slotId/cancel

**remove**(slotId: string, params: { collectionId: string; appId: string }) → `Promise<Deleted>`
Delete a slot (admin; refused while places are booked).

### broadcasts.admin

**create**(params: { collectionId: string } & (Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>) → `void`
Create a broadcast: a message to send to many contacts (admin only).

**list**(params: { collectionId: string } & BroadcastListOptions) → `Promise<ListResult<BroadcastRecord>>`
The collection's broadcasts, a page at a time. Filter by the app that owns them (`appId`). ```typescript let page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50 }) page.items // BroadcastRecord[] while (page.nextCursor) page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50, cursor: page.nextCursor }) ```

**get**(id: string, params: { collectionId: string }) → `Promise<BroadcastRecord>`
One broadcast by id (admin only).

**update**(id: string, params: { collectionId: string } & (Partial<Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>>) → `void`
Change a broadcast: only the fields given (admin only).

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a broadcast (admin only).

**recipients**(params: { collectionId: string; id: string } & ListOptions) → `Promise<RecipientsResult>`
The contacts a broadcast goes to (its segment), a page at a time. `count` is how many there are in all. A broadcast with no segment answers an empty page with a `note`. ```typescript const page = await broadcasts.admin.recipients({ collectionId: 'coll_123', id: 'broadcast_1', limit: 50 }) page.items      // Contact[] page.count      // how many in all page.nextCursor // pass back as `cursor` for the next page; null on the last ```

**preview**(id: string, params: { collectionId: string } & BroadcastPreviewInput) → `Promise<BroadcastPreviewResult>`
Render a broadcast as one recipient would get it, without sending (admin only).

**send**(id: string, params: { collectionId: string } & BroadcastSendInput) → `Promise<BroadcastSendResult>`
Queue a broadcast to be sent to its recipients, now or at `scheduledAt` (admin only).

**sendTest**(id: string, params: { collectionId: string } & BroadcastPreviewInput) → `Promise<BroadcastSendTestResult>`
Send a broadcast to a test address only (admin only).

**sendManual**(id: string, params: { collectionId: string } & BroadcastSendManualInput) → `Promise<BroadcastSendManualResult>`
Send a broadcast in this request instead of queueing it, a slice of its recipients at a time (`limit`, `offset`); `dryRun` sends nothing (admin only).

**append**(params: { collectionId: string } & BroadcastAppendEventInput) → `Promise<AppendResult>`
Record one broadcast event (admin only).

**appendBulk**(params: { collectionId: string } & BroadcastAppendBulkInput) → `Promise<AppendBulkResult>`
Record many broadcast events in one call (admin only).

### chat.completions

**create**(params: { collectionId: string } & ChatCompletionRequest & { stream: true }) → `Promise<AsyncIterable<ChatCompletionChunk>>
      export async function create(params:`
Create a chat completion. `stream` is true.

**create**(params: { collectionId: string } & ChatCompletionRequest) → `Promise<ChatCompletionResponse | AsyncIterable<ChatCompletionChunk>>
      export async function create(params:`

### chat.responses

**create**(params: { collectionId: string } & ResponsesRequest & { stream: true }) → `Promise<AsyncIterable<AgentStreamEvent>>
      export async function create(params:`
Create a Responses API request. iterable of events when `stream` is true.

**create**(params: { collectionId: string } & ResponsesRequest) → `Promise<ResponsesResult | AsyncIterable<AgentStreamEvent>>
      export async function create(params:`

### claimSets.admin

**list**(params: { collectionId?: string } & ListOptions = {}) → `Promise<ListResult<any>>`
Get all claim sets, a page at a time. Returns `{ items, nextCursor }`: the claim sets are in `items`; pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one). When collectionId is provided, returns claim sets for that collection. When omitted, returns all claim sets owned by the authenticated user. ```typescript let page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50 }) while (page.nextCursor) page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) // Your own claim sets (no collection) const { items } = await claimSets.admin.list({ limit: 50 }) ```

**get**(claimSetId: string, params: { collectionId?: string } = {}) → `Promise<ClaimSet>`
Get a specific claim set by ID. A removed set is still returned, with `deleted: true`.

**create**(named: { collectionId?: string } & ClaimSetInput) → `Promise<ClaimSet>`
Create a new claim set. When collectionId is provided, creates it scoped to that collection. When omitted, creates a global user-owned claim set.

**update**(claimSetId: string, named: { collectionId?: string } & ClaimSetUpdateInput = {}) → `Promise<ClaimSet>`
Update a claim set. Send `written` back unchanged when you are not adding codes: the server works the new count out from the one you send.

**remove**(claimSetId: string, params: { collectionId?: string } = {}) → `Promise<Deleted>`
Delete (soft-delete) a claim set.

**listTags**(params: { claimSetId: string; collectionId?: string } & ListOptions) → `Promise<ListResult<any> & Record<string, any>>`
A claim set's tags: the tags are in `items`, with the claim set's own fields beside them. 50 a page unless you say (at most 1000); follow `nextCursor`, or use `all()`, for the rest. Without a collectionId (your own claim set) each item is the tag's record; with one, each item is `{ code }`, with the tag's `key` too for a secure set.

**listAssignedTags**(params: { claimSetId: string; collectionId?: string } & ListOptions) → `Promise<ListResult<any> & Record<string, any>>`
Get assigned tags for a claim set — tags soft-assigned to a collection or product. Returns `{ items, nextCursor }` with the claim set's own fields (`id`, `name`, …) beside them: the tags are in `items`, a page at a time. Pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one). ```typescript let page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50 }) console.log(`Assigned tags of ${page.name}:`, page.items) while (page.nextCursor) { page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) } ```

**createTag**(params: { claimSetId: string; collectionId?: string } & ClaimSetTagInput) → `Promise<ClaimSetTagCreateResult>`
Create a single tag inside a claim set.

**importTags**(claimSetId: string, params: { collectionId?: string } & ImportClaimSetTagsInput) → `Promise<ImportClaimSetTagsResult>`
Bulk import tags into a claim set.

**getReport**(claimSetId: string, params: { collectionId: string }) → `Promise<ClaimSetReport>`
How many times each code of a claim set has been tapped (collection-scoped): code id to its count. Codes never tapped are left out.

**getTagSummary**(params: { collectionId: string }) → `Promise<ClaimSetTagSummary>`
The claim sets a collection uses, and for each how many of its codes are assigned here and to what.

**getTagSummaryForProduct**(params: { collectionId: string } & { productId: string }) → `Promise<ClaimSetTagSummary>`
The tag summary (as `getTagSummary`), with the codes assigned to one product added as `tags` on each set that has some. For a secure set those codes include each tag's key.

**assignClaims**(params: { collectionId: string } & AssignClaimsInput) → `Promise<AssignClaimsResult>`
Assign a claim set's codes to a product (or clear them, with `clearClaim`): one code (`codeId`) or a run of them (`start` to `end`). Answers the codes as they are afterwards; for one code, a single item, which is null when there is no such code.

**updateClaimData**(params: { collectionId: string } & ClaimDataUpdateInput) → `Promise<ClaimDataUpdateResult>`
Save values on codes (collection-scoped). Answers one item per code asked for, in the same order; null where there is no such code. **Merges:** `data` is merged into the stored one, key by key (one level).

### claimSets.ranges.admin

**list**(params: ClaimSetRangeScope & ListOptions) → `Promise<ListResult<ClaimSetRange>>`
The ranges in a set, lowest index first, a page at a time (50 unless you give a `limit`). Returns `{ items, nextCursor }`: the ranges are in `items`; pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one). ```typescript let page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50 }) while (page.nextCursor) { page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50, cursor: page.nextCursor }) } ```

**create**(params: ClaimSetRangeScope & ClaimSetRangeInput) → `Promise<ClaimSetRange>`
Reserve the set's next indexes and mint a code (and, for NTAG 424, a key) for each.

**get**(rangeId: string, params: ClaimSetRangeScope) → `Promise<ClaimSetRange>`
One range, with its counts refreshed.

**update**(rangeId: string, params: ClaimSetRangeScope & ClaimSetRangeUpdateInput) → `Promise<ClaimSetRange>`
Name, notes, order details, or a stage move (sent to the printer, received).

**resume**(rangeId: string, params: ClaimSetRangeScope) → `Promise<ClaimSetRange>`
Finish minting a range that was interrupted.

**close**(rangeId: string, params: ClaimSetRangeScope) → `Promise<CloseClaimSetRangeResult>`
Close an open range: it becomes a range with the quantity it reached (removed if nothing was minted).

**addMember**(params: ClaimSetRangeScope & { groupId: string; toCollectionId?: string } & Omit<AddClaimSetRangeMemberInput, 'collectionId'>) → `Promise<AddClaimSetRangeMemberResult>`
Put an existing tag of the set into a group (by code or chip UID), assigning it if a collection is given. `toCollectionId` is the collection the tag is assigned to; `collectionId` (or `partnerId`) says whose set it is.

**removeMember**(code: string, params: ClaimSetRangeScope & { groupId: string }) → `Promise<`
Take a tag out of a group. Its assignment is left as it is.

**tags**(params: ClaimSetRangeScope & { rangeId: string; keys?: boolean } & ListOptions) → `Promise<ListResult<ClaimSetRangeTag>>`
The range's tags in index order, a page at a time (200 unless you give a `limit`, at most 1000). Returns `{ items, nextCursor }`: pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. `keys: true` includes each tag's key (owners and admins only). ```typescript let page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500 }) while (page.nextCursor) { page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500, cursor: page.nextCursor }) } ```

**next**(rangeId: string, params: ClaimSetRangeScope) → `Promise<ClaimSetRangeNextTag>`
The next tag to program on a phone (lowest index without a chip), with its URL and key.

**recordTag**(code: string,
        params: ClaimSetRangeScope & { rangeId: string; uid: string; data?: Record<string, unknown>; /** A plain (NTAG 21x) → `void`
Record the chip a phone just programmed with this code.

### collections

**get**(collectionId: string) → `Promise<Collection>`
Retrieves a single Collection by its ID.

**getShortId**(shortId: string) → `Promise<Collection>`
Retrieve a collection by its shortId (public endpoint).

**getByHub**() → `Promise<Collection>`
Resolve the collection for the current Hub domain (public endpoint). The server derives the requesting domain from the request headers (`X-Source-Domain` / `X-Forwarded-Host` / `Host`), so no identifier is passed — this is the call a Hub frontend makes on load to find out which collection it is serving, whether it's reached via `{brand}.smartlinks.host` or a bring-your-own custom domain (e.g. `hub.acme.com`).

**getByDomain**(domain: string) → `Promise<Collection>`
Resolve the collection for an explicit Hub domain (public endpoint). Unlike {@link getByHub}, the domain is passed explicitly rather than derived from request headers — use this for raw/cross-origin calls where the Hub frontend knows its own hostname (e.g. "erbauer.smartlinks.host").

**getSettings**(collectionId: string, params: { settingGroup: string }) → `Promise<SettingsGroup<T> | null>`
Retrieve a specific settings group for a collection. Public reads return the public view of the settings group. If the stored payload contains a top-level `admin` object, that block is omitted from public responses and included when `admin === true`. holds for typed fields: `collections.getSettings<MyGroup>(…)`. A group that does not exist answers `null` (the server answers nothing for it, and so does it for a group only the business may read), so allow for that where the group may be missing: `(await collections.getSettings(…)) ?? defaults`.

**getAppsConfig**(collectionId: string) → `Promise<AppsConfigResult>`
Retrieve all configured app module definitions for a collection (public endpoint), plus the collection's `appConfig` entitlements data (`system.features`, `system.meters`, `entitledAppGroups`, `itemRecordMode`, etc.) in the same response. See docs/appConfig.md. Prefer `appConfiguration.getAppConfig()` / `isFeatureEnabled()` for entitlement reads — they call this endpoint under the hood and cache the result.

**inviteUser**(collectionId: string,
    input: InviteUserInput) → `Promise<`
Invite a user to a collection by email (admin only). Creates or links their account in the login / auth-kit collection (`loginCollectionId`, default `'global'`) and emails them an invite (new account) or an added-to-collection notice (existing account); returns their `uid`. This does NOT grant access on its own — follow with {@link setUserAccess} to set their level (this mirrors the console flow). POST /user/inviteUser

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof collections
  export function adminIf(isAdmin: boolean): typeof admin | typeof collections
  export function adminIf(isAdmin: boolean): typeof admin | typeof collections`
The admin functions or the public ones, by the `isAdmin` the host passed in: `collections.adminIf(isAdmin).get(…)`. Always admin is `collections.admin.get(…)`; always public is `collections.get(…)`. Only functions both have can be called through it. It makes no request.

### collections.admin

**get**(collectionId: string) → `Promise<AdminCollection>`
{@link collections.get} through the admin route.

**getSettings**(collectionId: string, params: { settingGroup: string }) → `Promise<AdminSettingsGroup<T> | null>`
{@link collections.getSettings} through the admin route. `null` where the group does not exist.

**readiness**(collectionId: string) → `Promise<CollectionReadiness>`
What the collection's installed apps need and whether it's there (sign-in, customers, products, something to claim), in plain words, each with the screen that fixes it. Admin. Never fails on a part it can't read: that part is left out.

**list**(options: ListOptions = {}) → `Promise<ListResult<AdminCollection>>`
The collections the signed-in user can work on (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. There is no public list of collections: read one with `collections.get`. ```typescript let page = await collections.admin.list({ limit: 50 }) page.items.forEach(c => console.log(c.id, c.title)) while (page.nextCursor) page = await collections.admin.list({ limit: 50, cursor: page.nextCursor }) ```

**checkHubAvailability**(collectionId: string, params: { name: string }) → `Promise<HubAvailabilityResult>`
Check whether a Hub subdomain name is available to claim (admin only).

**claimHub**(collectionId: string, params: { hubName: string }) → `Promise<AdminCollection>`
Claim or rename the Hub subdomain for a collection (admin only). Maps `{hubName}.smartlinks.host` to the collection. If the collection already had a different hub name, the previous subdomain is released automatically.

**registerDomain**(collectionId: string, params: { domain: string; target?: DomainTarget }) → `Promise<RegisterDomainResult>`
Connect one of the collection's own domains and start its certificate (admin only). or `"site"` for the collection's Hub domain. `other` when the domain's other half (www.x.com and x.com) was connected with it; `{}` for a links domain

**getDomainStatus**(collectionId: string, params: { target?: DomainTarget } = {}) → `Promise<DomainStatus>`
Get the certificate status of the collection's own domain (admin only). or `"site"` (its Hub domain, `hubCustomDomain`) ("ACTIVE", "PROVISIONING" or "FAILED"): both kinds of answer carry it

**releaseDomain**(collectionId: string, params: { domain: string }) → `Promise<`
Remove the collection's links domain (admin only). It stops working straight away: QR codes, GS1 Digital Links and short links printed with it no longer open. Its certificate goes and `redirectUrl` is cleared. (Site domains are removed from the site's settings.)

**updateSettings**(collectionId: string, params: { settingGroup: string; settings: Partial<T> }) → `Promise<AdminSettingsGroup<T>>`
Update a specific settings group for a collection (admin endpoint). This writes through the admin endpoint, but root-level fields are still part of the public settings payload. Put confidential values under `settings.admin` if they should only be returned on admin reads. and plain values replace) **Merges:** the settings you send are merged into the stored group at every depth, so send only what changes. A list is replaced whole, and so is each group inside `publicAccess` (a group you leave out of `publicAccess` goes back to its default).

**create**(data: CollectionInput) → `Promise<AdminCollection>`
Create a new collection (admin only).

**update**(collectionId: string, data: CollectionUpdateInput) → `Promise<AdminCollection>`
Update a collection (admin only).

**remove**(collectionId: string) → `Promise<Deleted>`
Delete a collection (admin only).

**listSerials**(params: { collectionId: string; startIndex?: number; count?: number }) → `Promise<string[]>`
Hand out new serial codes for a collection (admin only). Every call gives codes never given before, carrying on from the collection's own counter: it is not a list to read twice.

**getBySerial**(codeId: string, params: { collectionId: string }) → `Promise<number | null>`
Look up a serial number by code for a collection (admin only). null when it is not one of this collection's codes

**assignSN**(codeId: string, params: { collectionId: string; value: SerialAssignment }) → `Promise<true | null>`
Assign a value to a serial number for a collection (admin only).

**listUsers**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<CollectionUser>>`
List the users with access to a collection, each with their access level (admin only). Access is stored in the collection's `roles` map (userId → level); this resolves each to name/email. A page at a time: page with `limit` (50 unless you say) and `cursor`. GET /admin/collection/:collectionId/getUsers ```typescript let page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50 }) page.items.forEach(u => console.log(u.email, u.access)) while (page.nextCursor) page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**setUserAccess**(userId: string, params: { collectionId: string; access: CollectionAccessLevel | null }) → `Promise<void>`
Grant, change, or remove a user's access level on a collection (admin only). Pass `null` or `'None'` to remove access. The server enforces privilege-escalation rules — you cannot grant an access level above your own, nor change a user whose level is above yours. POST /admin/collection/:collectionId/updateUserAccess

### comms

**getPushVapidPublicKey**(params: { collectionId: string }) → `Promise<import("../types/comms").PushVapidResult>`
Public: Get VAPID public key used for Web Push subscriptions. GET /public/collection/:collectionId/comm/push/vapidPublicKey Note: Key may be global; path is collection-scoped for consistency.

**registerPush**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Register a Web Push subscription under unified comms. POST /public/collection/:collectionId/comm/push/register

**getPublicTopics**(params: { collectionId: string }) → `Promise<import("../types/comms").CommsPublicTopicsResult>`
Public: Fetch configured topics for a collection. GET /public/collection/:collectionId/comm/topics

**unsubscribe**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Unsubscribe a contact from a category or channel. GET /public/collection/:collectionId/comm/unsubscribe

**signup**(params: { collectionId: string } & import("../types/comms") → `void`
Public: sign an email address up for topics (a newsletter, updates) — works signed out. Double opt-in: nothing is consented until the address's owner clicks the confirmation link SmartLinks emails them. Always answers `{ ok: true, pending: true }` (it never reveals whether the address is already known). Topics must be ones configured in the collection's comm settings. Set comm settings `signup.confirmedUrl` to send people to your own page after confirming. POST /public/collection/:collectionId/comm/signup

**upsertConsent**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Upsert default consent for a contact. POST /public/collection/:collectionId/comm/consent

**upsertPreferences**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Upsert preferences for a specific subject (or default if subject omitted). POST /public/collection/:collectionId/comm/preferences

**subscribe**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Subscribe/unsubscribe contact to a subject. POST /public/collection/:collectionId/comm/subscribe

**checkSubscription**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Check subscription status for a subject. GET /public/collection/:collectionId/comm/subscription/check

**listMethods**(params: { collectionId: string } & import("../types/comms") → `void`
Public: List registered contact methods. All of them come back in one answer: `nextCursor` is always null. GET /public/collection/:collectionId/comm/methods ```typescript const { items: methods } = await comms.listMethods({ collectionId, type: 'email' }) ```

**registerEmail**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Register email method for a contact. POST /public/collection/:collectionId/comm/email/register

**registerSms**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Register SMS method for a contact. POST /public/collection/:collectionId/comm/sms/register

**resolveSubscriptions**(params: { collectionId: string } & import("../types/comms") → `void`
Public: Resolve contacts for a subject with identity hints. POST /public/collection/:collectionId/comm/subscriptions/resolve

### comms.admin

**getSettings**(params: { collectionId: string } & { includeSecret?: boolean }) → `Promise<import("../types/comms").CommsSettingsGetResult>`
Admin: Get current comms settings for a collection. GET /admin/collection/:collectionId/comm.settings Optional query: includeSecret=true to include unsub.secret in response.

**updateSettings**(params: { collectionId: string } & Partial<import("../types/comms") → `void`
Admin: Patch comms settings for a collection. PATCH /admin/collection/:collectionId/comm.settings

**listByUser**(params: { collectionId: string } & CommsQueryByUser) → `Promise<ListResult<CommunicationEvent>>`
Analytics: Query communication events by user or contact, a page at a time (`limit` and `cursor` in the body). The time window is `from` / `to`. POST /admin/collection/:collectionId/comm/query/by-user ```typescript const query = { contactId, from: '2026-01-01T00:00:00Z', limit: 200 } let page = await comms.admin.listByUser({ ...query, collectionId }) page.items // CommunicationEvent[] while (page.nextCursor) page = await comms.admin.listByUser({ collectionId, ...query, cursor: page.nextCursor }) ```

**listRecipientIds**(params: { collectionId: string } & CommsRecipientIdsOptions) → `Promise<ListResult<RecipientId>>`
Analytics: Recipient IDs for a communication source, a page at a time (`limit` and `cursor` in the body). The time window is `from` / `to`. POST /admin/collection/:collectionId/comm/query/recipient-ids ```typescript const query = { broadcastId, idField: 'contactId' as const, limit: 500 } let page = await comms.admin.listRecipientIds({ ...query, collectionId }) page.items // the ids while (page.nextCursor) page = await comms.admin.listRecipientIds({ collectionId, ...query, cursor: page.nextCursor }) ```

**listRecipientsWithoutInteraction**(params: { collectionId: string } & CommsRecipientsWithoutInteractionOptions) → `Promise<ListResult<RecipientId>>`
Analytics: the recipients of a broadcast or journey who did NOT then do an interaction. The ids come back in one answer (`nextCursor` is always null); `limit` is the most it returns. POST /admin/collection/:collectionId/comm/query/recipients/without-interaction ```typescript const { items: ids } = await comms.admin.listRecipientsWithoutInteraction({ collectionId, broadcastId, interactionId: 'survey-done' }) ```

**listRecipientsWithInteraction**(params: { collectionId: string } & CommsRecipientsWithInteractionOptions) → `Promise<ListResult<RecipientId | RecipientWithOutcome>>`
Analytics: the recipients of a broadcast or journey who then did an interaction. With `includeOutcome: true` each item is `{ id, outcome }` instead of an id. One answer, no pages. POST /admin/collection/:collectionId/comm/query/recipients/with-interaction ```typescript const { items } = await comms.admin.listRecipientsWithInteraction({ collectionId, broadcastId, interactionId: 'survey-done', includeOutcome: true }) ```

**sendTransactional**(params: { collectionId: string } & TransactionalSendInput) → `Promise<TransactionalSendResult>`
Send a single transactional message to one contact using a template. No broadcast record is created. The send is logged to the contact's communication history with sourceType: 'transactional'. POST /admin/collection/:collectionId/comm/send ```typescript const result = await comms.admin.sendTransactional({ collectionId, contactId:  'e4f2a1b0-...', templateId: 'warranty-update', channel:    'preferred', props:      { claimRef: 'CLM-0042', decision: 'approved' }, include:    { productId: 'prod-abc123', appCase: 'c9d1e2f3-...' }, ref:        'warranty-decision-notification', appId:      'warrantyApp', }) if (result.ok) { console.log(`Sent via ${result.channel}`, result.messageId) } else { console.error('Send failed:', result.error) } ```

### companies.admin

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on companies: filter, sort, page, count and total in one call. POST /admin/collection/:collectionId/companies/query Fields: id, name, domains, assignedTo, tags, people, createdAt, updatedAt, and your own under `customFields.<name>` and `externalIds.<system>`. Deleted companies are never returned. `companies.admin.queryFields` gives the full list. ```typescript await companies.admin.query({ collectionId, where: { tags: { hasAny: ['trade'] }, people: { gte: 5 } }, orderBy: [{ name: 'asc' }], count: true }) await companies.admin.query({ collectionId, groupBy: ['assignedTo'], aggregates: { companies: { count: true } } }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a companies query can use: its fields and what each can filter, sort, group or total. GET /admin/collection/:collectionId/companies/query

**list**(named: { collectionId: string } & CompanyListOptions) → `Promise<ListResult<Company>>`
The collection's companies, newest first, a page at a time. Narrow it with `q` (part of the name or a domain), `tag`, `assignedTo` or `domain` (the company that owns an email domain: none or one). For anything more, use `companies.admin.query`. GET /admin/collection/:collectionId/companies ```typescript let page = await companies.admin.list({ collectionId, q: 'acme', limit: 50 }) page.items // Company[] while (page.nextCursor) page = await companies.admin.list({ collectionId, q: 'acme', limit: 50, cursor: page.nextCursor }) // Whose address is this? const [owner] = (await companies.admin.list({ collectionId, domain: 'jo@acme.com' })).items ```

**get**(companyId: string, named: { collectionId: string; includeDeleted?: boolean }) → `Promise<Company>`
One company. Rejects with a 404 `NOT_FOUND` when there is none; pass `includeDeleted: true` to read one that was deleted or merged (its `customFields.mergedInto` says where it went). GET /admin/collection/:collectionId/companies/:companyId

**create**(params: { collectionId: string } & CompanyInput) → `Promise<CompanySaved>`
Make a company. Give it `domains` and the contacts with an address there, and no company yet, are linked to it straight away: `linked` says how many. POST /admin/collection/:collectionId/companies Refused with `NAME_REQUIRED`, `BAD_DOMAIN`, `FREE_MAIL_DOMAIN` (gmail.com can't belong to a company) or, with a 409, `DOMAIN_TAKEN` (`details.companyId` is the company that has it). ```typescript const acme = await companies.admin.create({ collectionId, name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] }) acme.linked // 3: the contacts already known at acme.com ```

**update**(companyId: string, params: { collectionId: string } & Partial<CompanyInput>) → `Promise<CompanySaved>`
Change the fields given, and only those. `domains` replaces the whole list; a domain that is new links the contacts at it, and one taken away leaves the people who were already linked. `customFields` are merged with the ones it has: pass a field as `null` to take it off. PATCH /admin/collection/:collectionId/companies/:companyId **Merges:** `customFields` is merged into the stored one, key by key (one level), and a key sent as `null` is removed. `tags` and `externalIds` are replaced whole.

**remove**(companyId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a company. It gives up its domains and its people's links end; they stay as contacts, and whichever other company each is at becomes their primary one. To join two records of the same company, use `companies.admin.merge`. DELETE /admin/collection/:collectionId/companies/:companyId

**merge**(keepCompanyId: string, params: { collectionId: string; fromCompanyId: string }) → `Promise<CompanyMergeResult>`
Fold company `fromCompanyId` INTO company `keepCompanyId`. POST /admin/collection/:collectionId/companies/:keepCompanyId/merge The kept company's values win and its empty fields are filled; domains, tags and external ids are joined; everyone at the other company moves across (someone at both keeps one link). The other company is deleted and marked with `customFields.mergedInto`. Refused with a 409 `EXTERNAL_ID_CONFLICT` when the two carry different ids for the same outside system (`details.key`): correct one first. Also `SAME_COMPANY`, `KEEP_DELETED`, `NOT_FOUND`.

### companies.contacts.admin

**list**(named: { collectionId: string; companyId: string; includeEnded?: boolean } & ListOptions) → `Promise<ListResult<CompanyPerson>>`
The people at a company, newest link first, a page at a time. People who have left are left out unless you pass `includeEnded: true`. GET /admin/collection/:collectionId/companies/:companyId/contacts For a person's companies, see `contacts.admin.listCompanies`.

**add**(contactId: string, params: { collectionId: string; companyId: string } & Omit<CompanyContactInput, 'contactId'>) → `Promise<CompanyContact>`
Put a contact at a company. Their first company becomes their primary one; pass `isPrimary: true` to make this one primary instead. Adding someone who is already there changes that link. POST /admin/collection/:collectionId/companies/:companyId/contacts ```typescript await companies.contacts.admin.add(contactId, { collectionId, companyId, role: 'Buyer' }) ```

**update**(contactId: string, params: { collectionId: string; companyId: string } & CompanyContactUpdate) → `Promise<CompanyContact>`
Change a person's link to a company: their `role`, whether it is their primary company, or `ended: true` when they have left (the link is kept, and another of their companies becomes primary). PATCH /admin/collection/:collectionId/companies/:companyId/contacts/:contactId Refused with `PRIMARY_REQUIRED` for `isPrimary: false`: make another of their companies primary instead, and this one stops being it.

**remove**(contactId: string, params: { collectionId: string; companyId: string }) → `Promise<Deleted>`
Take a link away altogether, because it was a mistake. For someone who has left, keep the history: `companies.contacts.admin.update(contactId, { collectionId, companyId, ended: true })`. DELETE /admin/collection/:collectionId/companies/:companyId/contacts/:contactId

### companies.suggestions.admin

**list**(named: { collectionId: string; minPeople?: number } & ListOptions) → `Promise<ListResult<CompanySuggestion>>`
Groups of contacts with no company that look like one, biggest first: by work email domain, then by the company name they typed. A group needs `minPeople` contacts (2 unless you say). GET /admin/collection/:collectionId/companies/suggestions

**accept**(params: { collectionId: string; items: CompanySuggestionChoice[] }) → `Promise<`
Make the companies someone ticked, up to 100 at a time. Each item is a suggestion's `key`, with a `name` to call the company something else or a `companyId` to put the group in one that exists. Each stands alone: one that can't be done comes back with `error`, and the rest go ahead. POST /admin/collection/:collectionId/companies/suggestions/accept ```typescript const { items } = await companies.suggestions.admin.list({ collectionId }) const done = await companies.suggestions.admin.accept({ collectionId, items: items.map((s) => ({ key: s.key })) }) done.items.filter((d) => d.error) // the ones that could not be made, each with why ```

### conditions

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<SavedCondition>>`
The collection's saved conditions (removed ones left out), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await conditions.list({ collectionId: 'coll_123' }) page.items.map(c => c.title) // ["UK only", "In the stadium"] while (page.nextCursor) page = await conditions.list({ collectionId: 'coll_123', cursor: page.nextCursor }) ```

**get**(conditionId: string, params: { collectionId: string }) → `Promise<SavedCondition>`
One saved condition. Public reads 404 for a removed one; an admin read returns it with `deleted: true`. ```typescript const ukOnly = await conditions.get('nfCmuWDY', { collectionId: 'coll_123' }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof conditions
  export function adminIf(isAdmin: boolean): typeof admin | typeof conditions
  export function adminIf(isAdmin: boolean): typeof admin | typeof conditions`
The admin functions or the public ones, by the `isAdmin` the host passed in: `conditions.adminIf(isAdmin).get(…)`. Always admin is `conditions.admin.get(…)`; always public is `conditions.get(…)`. Only functions both have can be called through it. It makes no request.

### conditions.admin

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<SavedCondition>>`
{@link conditions.list} through the admin route.

**get**(conditionId: string, params: { collectionId: string }) → `Promise<SavedCondition>`
{@link conditions.get} through the admin route.

**create**(params: { collectionId: string } & SaveConditionInput) → `Promise<SavedCondition>`
Save a new condition (admin). ```typescript const c = await conditions.admin.create({ collectionId: 'coll_123', title: 'UK only', type: 'and', conditions: [{ type: 'country', countries: ['GB'], contains: true }], }) ```

**update**(conditionId: string, params: { collectionId: string } & Partial<SaveConditionInput>) → `Promise<SavedCondition>`
Change a saved condition (admin). Send the fields to change; `conditions` is replaced whole.

**remove**(conditionId: string, params: { collectionId: string }) → `Promise<Deleted>`
Remove a saved condition (admin). It's kept, marked deleted, and passes for everyone from then on.

### config

**listFields**() → `Promise<ListResult<FieldDefinition>>`
Returns the full platform field catalog. Fields are used as building blocks for proof type templates — they define the input widgets shown when creating or editing products and proof items. All of them come back in one answer: `nextCursor` is always null. **Endpoint:** `GET /api/v1/public/config/fields` ```typescript const { items: fields } = await config.listFields() ```

**listProofTypes**() → `Promise<ListResult<ProofTypeDefinition>>`
Returns all proof type definitions. Proof types are templates that specify which fields to show, which apps are pre-installed, and how the portal behaves for a given product category. All of them come back in one answer: `nextCursor` is always null. **Endpoint:** `GET /api/v1/public/config/proofTypes` ```typescript const { items: proofTypes } = await config.listProofTypes() ```

### contacts

**upsert**(params: { collectionId: string } & PublicContactUpsertInput) → `Promise<PublicContactUpsertResult>`
Create or find the visitor's own contact from what they typed (public).

**getMine**(params: { collectionId: string }) → `Promise<PublicGetMyContactResult>`
The signed-in person's own contact (public).

**updateMine**(params: { collectionId: string } & ContactPatch) → `Promise<PublicUpdateMyContactResult>`
Change the signed-in person's own contact: only the fields given (public). **Merges:** `customFields` is merged into the stored one, key by key (one level).

**getSchema**(params: { collectionId: string }) → `Promise<ContactSchemaResult>`
Public: Get the contact schema for a collection. GET /public/collection/:collectionId/contact/schema Returns a ContactSchemaResult describing all publicly visible contact fields. Core fields and collection-defined custom fields are merged into a single flat schema. Fields not in `publicVisibleFields` are stripped entirely from the response. Fields visible but not in `publicEditableFields` have `ui:disabled: true` in `uiSchema`. Use `fieldOrder` to render fields in the correct sequence, and `evaluateConditions` from the types package to handle conditional field visibility. ```typescript import { contacts, evaluateConditions } from '@proveanything/smartlinks' const schema = await contacts.getSchema({ collectionId }) for (const fieldId of schema.fieldOrder) { const property = schema.schema.properties[fieldId] const ui       = schema.uiSchema[fieldId] || {} const visible  = evaluateConditions(property.conditions, property.showWhen, formValues) const disabled = ui['ui:disabled'] === true if (visible) renderField({ fieldId, property, ui, disabled }) } ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof contacts
  export function adminIf(isAdmin: boolean): typeof admin | typeof contacts
  export function adminIf(isAdmin: boolean): typeof admin | typeof contacts`
The admin functions or the public ones, by the `isAdmin` the host passed in: `contacts.adminIf(isAdmin).upsert(…)`. Always admin is `contacts.admin.upsert(…)`; always public is `contacts.upsert(…)`. Only functions both have can be called through it. It makes no request.

### contacts.admin

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on contacts (admin only): filter, sort, page, count and total in one call. POST /admin/collection/:collectionId/contacts/query Fields: id, userId, firstName, lastName, displayName, company, email, phone, tags, source, locale, createdAt, updatedAt. Email and phone are the contact's main one. Deleted and erased contacts are never returned. `company` is the name they typed; the company they are linked to is `companyId` and `companyName`, which come when you name them in `select`, and `expand: ['company']` brings the company itself. ```typescript await contacts.admin.query({ collectionId, where: { tags: { hasAny: ['vip', 'trade'] }, createdAt: { gte: '2026-01-01' } }, select: ['id', 'firstName', 'email'], count: true, }) await contacts.admin.query({ collectionId, groupBy: ['company'], aggregates: { people: { count: true } } }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a contacts query can use: its fields and what each can filter, sort, group or total. GET /admin/collection/:collectionId/contacts/query

**exportCsv**(params: { collectionId: string } & ContactExportOptions) → `Promise<ContactExportResult>`
Contacts as a spreadsheet (admin only). Say which contacts as a view (`where`, `q`), the ticked ones (`ids`) or a segment (`segmentId`); nothing means everyone. The answer holds the file as text. POST /admin/collection/:collectionId/contacts/export ```typescript const file = await contacts.admin.exportCsv({ collectionId, where: { lastActivityAt: { gte: '-12 months' } }, columns: ['firstName', 'lastName', 'email', { field: 'customFields.level', header: 'Level' }], }) saveAs(new Blob([file.csv], { type: 'text/csv;charset=utf-8' }), file.filename) ```

**bulk**(params: { collectionId: string } & ContactBulkInput) → `Promise<ContactBulkResult>`
One action on many contacts (admin only): today, `delete` (a soft delete). For a view or a segment send `expected`, the number the person was told; a different number now changes nothing (409 CHANGED). POST /admin/collection/:collectionId/contacts/bulk ```typescript await contacts.admin.bulk({ collectionId, action: 'delete', ids: ticked }) await contacts.admin.bulk({ collectionId, action: 'delete', where: view, expected: 2431 }) ```

**create**(params: { collectionId: string } & ContactInput) → `Promise<Contact>`
Create a contact (admin only). Every field is optional; a contact normally has an email or a phone. To avoid a duplicate when the person may already be there, use `contacts.admin.upsert`.

**list**(named: { collectionId: string } & (ListOptions & { includeDeleted?: boolean }) → `void`
The collection's contacts, a page at a time (admin only). Pass `includeDeleted: true` to include deleted contacts. For filters, sorting and totals use `contacts.admin.query` or `contacts.admin.search`. GET /admin/collection/:collectionId/contacts ```typescript let page = await contacts.admin.list({ collectionId: 'coll_123', limit: 50 }) page.items // Contact[] while (page.nextCursor) page = await contacts.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**search**({
      collectionId,
      tags,
      tagsAll,
      ...rest
    }: ContactSearchOptions) → `Promise<ListResult<Contact>>`
Search the collection's contacts (admin only), a page at a time: free text (`q`, with `typeahead` for search-as-you-type), or filters on email, phone, id, tags, source and custom fields. Filter by when the contact was created with a range: `createdAt: { gte, lte }`. GET /admin/collection/:collectionId/contacts/search ```typescript let page = await contacts.admin.search({ collectionId, q: 'joh', typeahead: true, limit: 20 }) page.items // Contact[] if (page.nextCursor) page = await contacts.admin.search({ collectionId, q: 'joh', typeahead: true, limit: 20, cursor: page.nextCursor }) // Contacts created in November await contacts.admin.search({ collectionId, createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' } }) ```

**get**(contactId: string, named: { collectionId: string } & { includeDeleted?: boolean }) → `Promise<Contact>`
One contact by id (admin only). `includeDeleted` also finds a deleted one.

**update**(contactId: string, params: { collectionId: string } & ContactInput) → `Promise<Contact>`
Change a contact: only the fields given (admin only). **Merges:** `customFields` is merged into the stored one, key by key (one level). `tags` and `externalIds` are replaced whole.

**remove**(contactId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a contact (admin only).

**resolve**(named: { collectionId: string } & { email?: string; phone?: string }) → `Promise<Contact>`
The contact with exactly this email; or, when no email is given, with this phone (admin only). Throws a 404 `NOT_FOUND` when nobody has it, and a 400 when neither is given. A deleted contact is found too: check its `deletedAt`. For a partial match use `contacts.admin.search`.

**upsert**(params: { collectionId: string } & ContactInput) → `Promise<Contact>`
Find the contact with this email (or, failing that, this phone), or create one from what is given (admin only). A contact that is already there comes back unchanged: nothing given overwrites it.

**erase**(contactId: string, params: { collectionId: string }) → `Promise<Contact>`
Erase a contact's personal details for good, as a data-protection request requires (admin only). Unlike `remove`, this can't be undone.

**listDuplicates**(named: { collectionId: string } & ListOptions) → `Promise<ContactDuplicatesResult>`
Admin: pairs of contacts that look like one person. GET /admin/collection/:collectionId/contacts/duplicates The pattern it finds: someone the collection knew by email first (an import, a list, a form) who later signed in. Their sign-in got a second contact, which could not take the email the first one already held — so one contact has the email and no sign-in, the other the sign-in (and everything they did) and no email. The match is made on the server, on verified addresses only. Checks a window of contacts per call and returns the pairs found in it (`items`); `scanned` is how many contacts it checked. While `nextCursor` is not null, call again with it as `cursor` to check the next window. ```typescript const { items: pairs } = await contacts.admin.listDuplicates({ collectionId }) for (const pair of pairs) { await contacts.admin.merge(pair.keep.id, { collectionId, fromContactId: pair.merge.id }) } ```

**listPanels**(params: { collectionId: string; contactId: string }) → `Promise<ListResult<PersonPanel>>`
Admin: what the business's apps show about one person (their person panels), filled now. A panel that was slow or failed has a `problem` and no `payload`. docs/person-panels.md GET /admin/collection/:collectionId/contacts/:contactId/panels

**listPanelItems**(named: { collectionId: string; contactId: string; appId: string; panelId: string } & ListOptions) → `Promise<ListResult<AdminCardItem>>`
Admin: the whole list behind one person panel that has a `tab`, a page at a time. docs/person-panels.md GET /admin/collection/:collectionId/contacts/:contactId/panels/:appId/:panelId/items

**runPanelAction**(panelId: string, params: { collectionId: string; contactId: string; appId: string; action: string; input?: Record<string, unknown> }) → `Promise<AdminCardActionResult>`
Admin: run one of a person panel's actions (a button that has `run`). The app does it, and answers with the panel as it now stands. Ask the person first; the SDK's card view does. docs/person-panels.md POST /admin/collection/:collectionId/contacts/:contactId/panels/:appId/:panelId/action

**merge**(keepContactId: string, params: { collectionId: string; fromContactId: string }) → `Promise<ContactMergeResult>`
Admin: fold contact `fromContactId` INTO contact `keepContactId`. POST /admin/collection/:collectionId/contacts/:keepContactId/merge The kept contact gains the other's sign-in, emails and phones, and anything it had no value for; its own values win. Everything recorded against the other contact moves to the kept one. Consent is never loosened: an opt-out on either contact stays an opt-out. The other contact is soft-deleted and marked with `customFields.mergedInto`. Refused (HTTP 409, `error` = a `ContactMergeErrorCode`) when the two have different sign-ins (`LOGIN_CONFLICT`) or are both members of the same loyalty scheme (`LOYALTY_CONFLICT`).

**linkLogin**(userId: string, params: { collectionId: string }) → `Promise<ContactLinkLoginResult>`
Admin: the contact that carries a sign-in, attaching the sign-in first to the contact that already holds its verified email or phone. POST /admin/collection/:collectionId/contacts/link-login For a service about to create a contact for a `userId`: call this first and only create when it throws 404 (`NOTHING_TO_LINK`), so a person the collection already knows by email stays one contact. The address is read from the sign-in itself and must be verified; nothing the caller says about an email is used. Never creates a contact. ```typescript let contactId: string try { contactId = (await contacts.admin.linkLogin(userId, { collectionId })).contactId } catch (err) { if (err.statusCode !== 404) throw err contactId = (await contacts.admin.create({ collectionId, userId, source: 'my-service' })).contactId } ```

**getUser**(userId: string, params: { collectionId: string }) → `Promise<UserSearchResult>`
The user account behind a user id, as far as the business may see it (admin only).

**listCompanies**(named: { collectionId: string; contactId: string; includeEnded?: boolean }) → `Promise<ListResult<ContactCompany>>`
The companies a person is at, their primary one first (admin only). All of them come in one page: `nextCursor` is always null. People's past companies are left out unless you pass `includeEnded: true`. The primary one is also on the contact itself, as `companyId`. GET /admin/collection/:collectionId/contacts/:contactId/companies For the people at a company, see `companies.contacts.admin.list`.

### containers

**list**(named: { collectionId: string } & PublicListContainersOptions) → `Promise<ListResult<Container>>`
List containers (public), a page at a time. Only active containers are listed; soft-deleted containers and containers with `metadata.publicListing === false` are excluded from results. ```typescript const { items, nextCursor } = await containers.list({ collectionId: 'coll_123', containerType: 'cask', limit: 50 }) ```

**get**(containerId: string, named: { collectionId: string } & ContainerGetOptions) → `Promise<Container>`
Get a single container (public). Soft-deleted containers return a 404.  Same `?tree` and `?includeContents` options as the admin version.

**listItems**(params: { collectionId: string; containerId: string } & ListOptions) → `Promise<ListResult<ContainerItem>>`
List current contents of a container (public), a page at a time. Returns only items where `removedAt` is null.  No `?history` option on the public side. ```typescript let page = await containers.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', limit: 50 }) while (page.nextCursor) { page = await containers.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', limit: 50, cursor: page.nextCursor }) } ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof containers
  export function adminIf(isAdmin: boolean): typeof admin | typeof containers
  export function adminIf(isAdmin: boolean): typeof admin | typeof containers`
The admin functions or the public ones, by the `isAdmin` the host passed in: `containers.adminIf(isAdmin).get(…)`. Always admin is `containers.admin.get(…)`; always public is `containers.get(…)`. Only functions both have can be called through it. It makes no request.

### containers.admin

**create**(params: { collectionId: string } & ContainerInput) → `Promise<AdminContainer>`
Create a new container (admin). ```typescript const cask = await containers.admin.create({ collectionId: 'coll_123', containerType: 'cask', ref:           'CASK-0042', name:          'Cask 42 — Single Malt', metadata:      { distilleryYear: 2019, capacity: 200 }, }) ```

**list**(named: { collectionId: string } & ContainerListOptions) → `Promise<ListResult<AdminContainer>>`
List containers (admin), a page at a time. Supports filtering by type, status, ref, parent, and top-level flag. ```typescript // All active pallets let page = await containers.admin.list({ collectionId: 'coll_123', containerType: 'pallet', status:        'active', limit:         50, }) const pallets = page.items while (page.nextCursor) { page = await containers.admin.list({ collectionId: 'coll_123', containerType: 'pallet', status: 'active', limit: 50, cursor: page.nextCursor }) pallets.push(...page.items) } // Top-level containers only const { items: roots } = await containers.admin.list({ collectionId: 'coll_123', topLevel: true }) ```

**listForItem**(named: { collectionId: string } & FindContainersForItemOptions) → `Promise<FindContainersForItemResult>`
Reverse lookup — find all containers currently holding a specific item (admin). containers, a page at a time. Pass `nextCursor` back as `cursor` for the next page. ```typescript const { containers: holding, nextCursor } = await containers.admin.listForItem({ collectionId: 'coll_123', itemType: 'proof', itemId:   'unit-0007', productId: 'drill', limit:    50, }) ```

**get**(containerId: string, named: { collectionId: string } & ContainerGetOptions) → `Promise<AdminContainer>`
Get a single container by ID (admin). Pass `?tree=true` to recursively embed children, and/or `?includeContents=true` to embed the current item list. ```typescript // Flat const cask = await containers.admin.get('cask-uuid', { collectionId: 'coll_123' }) // Full tree with contents const tree = await containers.admin.get('warehouse-uuid', { collectionId: 'coll_123', tree:            true, treeDepth:       3, includeContents: true, }) ```

**update**(containerId: string, params: { collectionId: string } & ContainerUpdateInput) → `Promise<AdminContainer>`
Partially update a container (admin). Only fields present in the request body are modified. Pass `parentContainerId: null` to promote a container to top-level. ```typescript const updated = await containers.admin.update('cask-uuid', { collectionId: 'coll_123', status:   'archived', metadata: { bottledAt: '2025-04-01' }, }) ```

**remove**(containerId: string, params: { collectionId: string }) → `Promise<Deleted>`
Soft-delete a container (admin). Sets `deletedAt`; the record and its full item history remain queryable by admins.  Public API responses automatically exclude deleted containers.

**listItems**(named: { collectionId: string; containerId: string } & ContainerItemListOptions) → `Promise<ListResult<ContainerItem>>`
List items currently (or historically) inside a container (admin). Pass `history: true` to include removed items and see the full membership log, a page at a time (`limit`, `cursor`). The current contents come back whole. ```typescript // Current contents const { items } = await containers.admin.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid' }) // Full history including removed items const { items: history, nextCursor } = await containers.admin.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', history: true, limit: 200 }) ```

**addItems**(containerId: string, params: { collectionId: string } & AddContainerItemsInput) → `Promise<AddContainerItemsResult>`
Add one or more items to a container (admin). Each item requires `itemType` and `itemId`.  Pass `productId` / `proofId` for denormalisation convenience. ```typescript const { items } = await containers.admin.addItems('pallet-uuid', { collectionId: 'coll_123', items: [ { itemType: 'tag',   itemId: 'NFC-00AABBCC' }, { itemType: 'proof', itemId: 'proof-uuid', productId: 'product-id' }, ], }) ```

**removeItems**(containerId: string, params: { collectionId: string } & RemoveContainerItemsInput) → `Promise<RemoveContainerItemsResult>`
Soft-remove items from a container (admin). Sets `removedAt` on the specified `ContainerItem` records.  The records are retained in the history log and can be queried with `history: true`. ```typescript const result = await containers.admin.removeItems('pallet-uuid', { collectionId: 'coll_123', ids: ['container-item-uuid-1', 'container-item-uuid-2'], }) console.log(`Removed ${result.removedCount} items`) ```

### content

**provide**(handler: ContentHandler) → `() => void`
An app says what its screen shows, in words (an exhibit's text, a recipe, a form's purpose). Called whenever an assistant needs it. Works in an iframe (the host asks by message) and in the same page (a direct component). Returns a function that stops providing.

**request**(options: { frame?: Window | null; reason?: string; timeoutMs?: number } = {}) → `Promise<ScreenContent | null>`
A host asks what the app on screen shows: an app in an iframe (pass its window as `frame`), or apps in this page that called `provide`. Resolves null if nothing answers within the time.

### conversations.admin

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on a collection's conversations (admin only): filter, sort, page, count and total in one call (docs/standard-query.md). POST /admin/collection/:collectionId/conversations/query Fields: id, contactId, companyId, subject, status (open, snoozed, closed, spam), assignedTo, inboxId, aboutAppId, aboutType, aboutId, lastMessageAt, lastDirection (`"in"` when the person wrote last), lastChannel, lastSnippet, messageCount, unreadCount, inboundCount, snoozedUntil, createdBy, createdAt, updatedAt, closedAt, and `data` by path (`"data.address"`: who wrote, while they are not a contact yet). Follows a conversation to its `contact` and its `company`. Filter by `companyId` for everything said with one company, whoever there said it. ```typescript // What is waiting for a reply, longest first await conversations.admin.query({ collectionId, where: { status: 'open', lastDirection: 'in' }, orderBy: [{ lastMessageAt: 'asc' }], select: ['subject', 'lastChannel', 'lastMessageAt', 'lastSnippet'], expand: { contact: ['firstName', 'lastName'] }, }) // How the inbox stands await conversations.admin.query({ collectionId, groupBy: ['status'], aggregates: { conversations: { count: true }, unread: { sum: 'unreadCount' } }, }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a conversations query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/conversations/query

### crates.admin

**list**(named: { collectionId: string } & CrateListOptions) → `Promise<ListResult<Crate>>`
List crates for a collection, a page at a time. Soft-deleted crates are left out unless `includeDeleted` is set. ```typescript // Get first page const page1 = await crates.admin.list({ collectionId: 'coll_123', limit: 100 }) console.log(`Found ${page1.items.length} crates`) // Get next page if (page1.nextCursor) { const page2 = await crates.admin.list({ collectionId: 'coll_123', limit: 100, cursor: page1.nextCursor }) } // Include soft-deleted crates const withDeleted = await crates.admin.list({ collectionId: 'coll_123', includeDeleted: true }) ```

**get**(crateId: string, params: { collectionId: string }) → `Promise<Crate>`
Get a single crate by ID for a collection (admin only). ```typescript const crate = await crates.admin.get('crate_abc123', { collectionId: 'coll_123' }) console.log(`Crate has ${crate.items?.length ?? 0} items`) ```

**create**(params: { collectionId: string } & CrateInput) → `Promise<Crate>`
Create a new crate for a collection (admin only). ```typescript const newCrate = await crates.admin.create({ collectionId: 'coll_123', items: [ { id: 'tag_001', codeId: 'ABC123', productId: 'prod_1', productName: 'Product Name' } ] }) console.log(`Created crate ${newCrate.id}`) ```

**update**(crateId: string, params: { collectionId: string } & CrateUpdateInput) → `Promise<Crate>`
Update a crate for a collection (admin only). ```typescript const updated = await crates.admin.update('crate_abc123', { collectionId: 'coll_123', items: [ { id: 'tag_002', codeId: 'XYZ789', productId: 'prod_2' } ] }) ```

**remove**(crateId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a crate for a collection (admin only). This performs a soft delete. ```typescript await crates.admin.remove('crate_abc123', { collectionId: 'coll_123' }) ```

### devices

**pair**(params: { collectionId: string; code: string }) → `Promise<DevicePaired>`
On the device: enter the code an admin was given. Answers the device's own session; use it as the bearer token on that device (`setBearerToken(paired.token)`).

### devices.admin

**list**(params: { collectionId: string } & DeviceListOptions) → `Promise<ListResult<Device>>`
The business's devices (admin), a page at a time.

**get**(deviceId: string, params: { collectionId: string }) → `Promise<Device>`
One device (admin).

**create**(params: { collectionId: string } & DeviceInput) → `Promise<DeviceCreated>`
Add a device (admin). Answers its pairing code: six digits, ten minutes, works once. ```typescript const { device, code } = await devices.admin.create({ collectionId, name: 'Kitchen tablet', userGroups: ['floor-devices'] }) ```

**renewCode**(deviceId: string, params: { collectionId: string }) → `Promise<DevicePairingCode>`
A new pairing code for a device (admin): a replaced tablet. Its old session ends.

**unpair**(deviceId: string, params: { collectionId: string }) → `Promise<Device>`
Unpair a device (admin): its session is refused from its next request.

### dpp

**read**(passportId: string, params: { collectionId: string } & { version?: number }) → `Promise<DppDocument>`
Read a passport as the public sees it, at its address (the EU JSON document), or an earlier version of it. No sign-in needed. GET /public/dpp/:collectionId/:passportId

### dpp.admin

**groups**(params: { collectionId: string }) → `Promise<ListResult<DppGroup>>`
What passports can be made: product groups, their kinds, and each view's fields and required fields. A fixed set: always all of them in one answer (`nextCursor` is always null), so it takes no `limit` or `cursor`. GET /dpp/groups ```typescript const { items } = await dpp.admin.groups({ collectionId }) items.map(g => g.productGroup) // ["BATTERIES", …] ```

**register**(params: { collectionId: string; env: DppEnvironment; passportIds: string[] } & { wait?: boolean }) → `Promise<DppRegisterResult>`
Send passports to the EU registry. They're grouped by product group and sent up to 100 at a time; the registry reads each one at its address. Passports still missing required fields, withdrawn or already registered come back in `skipped`. With `wait: true` the call waits (up to ~45 s) and returns each passport's outcome; otherwise follow up with `dpp.tasks.admin.refresh`. POST /dpp/registry/:env/register

### dpp.passports.admin

**list**(params: { collectionId: string } & DppPassportListOptions) → `Promise<ListResult<DppPassport>>`
The collection's passports, a page at a time: all of them, or those of one product, batch or item, or with one status. GET /dpp/passports ```typescript let page = await dpp.passports.admin.list({ collectionId, productId, status: 'active', limit: 100 }) page.items // DppPassport[] while (page.nextCursor) { page = await dpp.passports.admin.list({ collectionId, productId, status: 'active', limit: 100, cursor: page.nextCursor }) } ```

**get**(passportId: string, params: { collectionId: string }) → `Promise<DppPassport>`
One passport, with `check` (what it's still missing) and its `url`. GET /dpp/passports/:id

**create**(params: { collectionId: string } & (DppPassportInput & { productGroup: string }) → `void`
Make a passport. POST /dpp/passports

**update**(passportId: string, params: { collectionId: string; replace?: boolean } & DppPassportInput) → `Promise<DppPassportSaveResult>`
Change a passport. `public` / `restricted` are merged into what's there unless `replace` is true. A change to what it says makes a new version. PUT /dpp/passports/:id

**upsert**(params: { collectionId: string; merge?: boolean } & DppPassportUpsertInput) → `Promise<DppPassportUpsertResult>`
Publish the passport for a product, batch or item (`productId` / `batchId` / `proofId`) at a granularity: updates the one already there or makes it. The fields replace what's there (pass `merge: true` to merge). Saving the same content again changes nothing. PUT /dpp/passports/by-anchor ```typescript const { passport } = await dpp.passports.admin.upsert({ collectionId, productId, productGroup: 'BATTERIES', productSubGroup: 'EV', granularity: 'model', public: { batteryChemistry: [...], manufacturerIdentification: {...} }, restricted: { dismantlingInformation: [...] }, }) if (!passport.check.ready) console.log('Still missing', passport.check.missing) ```

**upsertMany**(params: { collectionId: string; items: DppPassportUpsertInput[] } & { merge?: boolean }) → `Promise<DppPassportBulkResult>`
`upsert` for up to 500 passports at once (e.g. one per battery); each answers on its own. POST /dpp/passports/bulk

**versions**(params: { collectionId: string; passportId: string } & ListOptions) → `Promise<ListResult<DppPassportVersion>>`
Its versions, newest first, a page at a time (`limit` and `cursor`; 50 unless you say otherwise). Read one with `dpp.read(passportId, { collectionId, version })`. GET /dpp/passports/:id/versions ```typescript let page = await dpp.passports.admin.versions({ collectionId, passportId, limit: 20 }) const latest = page.items[0].version while (page.nextCursor) { page = await dpp.passports.admin.versions({ collectionId, passportId, limit: 20, cursor: page.nextCursor }) } ```

**withdraw**(passportId: string, params: { collectionId: string }) → `Promise<DppPassport>`
No longer valid: stays at its address, marked invalid (the registry keeps its record). POST /dpp/passports/:id/withdraw

**restore**(passportId: string, params: { collectionId: string }) → `Promise<DppPassport>`
Valid again. POST /dpp/passports/:id/restore

### dpp.registry.admin

**list**(params: { collectionId: string }) → `Promise<ListResult<DppRegistry>>`
Both environments, each with `nextStep` (what's left to connect). A fixed set: always all of them in one answer (`nextCursor` is always null), so it takes no `limit` or `cursor`. GET /dpp/registry ```typescript const { items } = await dpp.registry.admin.list({ collectionId }) const acc = items.find(r => r.environment === 'acc') ```

**get**(env: DppEnvironment, params: { collectionId: string }) → `Promise<DppRegistry>`
One environment. GET /dpp/registry/:env

**makeKey**(env: DppEnvironment, params: { collectionId: string } & ({ alg?: "ES256" | "ES384" | "ES512" }) → `void`
Make (or replace) the key the brand's Service Account trusts. The private key stays on SmartLinks' servers; show `publicPem` (or `publicJwk`) for the brand to add to its Service Account in the registry. Replacing the key clears `kid` — the registry gives the new key its own. POST /dpp/registry/:env/key

**set**(env: DppEnvironment, params: { collectionId: string } & SetDppRegistryInput) → `Promise<DppRegistry>`
Save the Service Account's Client ID and key ID, and the brand's Organisation ID, from the registry. PUT /dpp/registry/:env

**enrolPractice**(params: { collectionId: string }) → `Promise<DppRegistryCheckResult>`
Connect the brand to the SmartLinks PRACTICE registry in one step — key, enrolment, Service Account and check — to try publishing and registering before the brand is verified with the EU. Never the EU: label it as practice wherever it's shown. POST /dpp/registry/practice/enrol

**check**(env: DppEnvironment, params: { collectionId: string }) → `Promise<DppRegistryCheckResult>`
Sign in to the registry and read its product groups — proves the connection works. POST /dpp/registry/:env/check

### dpp.tasks.admin

**list**(params: { collectionId: string; env: DppEnvironment } & ListOptions) → `Promise<ListResult<DppTask>>`
Requests sent to one environment, newest first, a page at a time (`limit` and `cursor`; 50 unless you say otherwise). GET /dpp/registry/:env/tasks ```typescript let page = await dpp.tasks.admin.list({ collectionId, env: 'acc', limit: 20 }) while (page.nextCursor) { page = await dpp.tasks.admin.list({ collectionId, env: 'acc', limit: 20, cursor: page.nextCursor }) } ```

**refresh**(taskId: string, params: { collectionId: string; env: DppEnvironment }) → `Promise<DppTaskRefreshResult>`
Ask the registry how a request went and record it on its passports. POST /dpp/registry/:env/tasks/:taskId/refresh

### errors.admin

**report**(event: ClientErrorReport) → `Promise<`
Send an error your app caught to the platform's log. This is not how to read an error a call threw: for that see `SmartlinksApiError`.

### facets

**list**(named: { collectionId: string } & PublicFacetListOptions) → `Promise<FacetListResult>`
The collection's facets (public). A small fixed set: all of them come back in one answer, so there is no `limit` or `cursor` and `nextCursor` is always null. ```typescript const { items } = await facets.list({ collectionId: 'coll_123', namespace: 'catalog' }) ```

**get**(facetKey: string, named: { collectionId: string } & PublicFacetListOptions) → `Promise<FacetDefinition>`
One facet definition by its key, as a visitor sees it (public).

**listValues**(params: { collectionId: string; facetKey: string } & ListOptions) → `Promise<FacetValueListResult>`
One facet and its values (public), a page at a time. The values are in `items`; pass `nextCursor` back as `cursor` for the next page (null means that was the last one). ```typescript const { facet, items, nextCursor } = await facets.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 }) ```

**getValue**(valueKey: string, params: { collectionId: string; facetKey: string }) → `Promise<FacetValueResult>`
One value of a facet, as a visitor sees it (public).

**counts**(params: { collectionId: string } & Omit<FacetCountsInput, 'includeDeleted'>) → `Promise<FacetCountsResult>`
Facet counts for a set of products (public): each facet with its values in `items`, and the count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or `cursor` and `nextCursor` is always null. Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the filters in `query`, the same as `products.search`. ```typescript const { items, buckets } = await facets.counts({ collectionId: 'coll_123', facetKeys: ['brand'], q: 'oak' }) ```

**namespaces**(params: { collectionId: string }) → `Promise<FacetNamespaceListResult>`
The facet namespaces in use (public). A small fixed set: all the names are in `items`, there is no `limit` or `cursor`, and `nextCursor` is always null. ```typescript const { items } = await facets.namespaces({ collectionId: 'coll_123' }) // items: string[] ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof facets
  export function adminIf(isAdmin: boolean): typeof admin | typeof facets
  export function adminIf(isAdmin: boolean): typeof admin | typeof facets`
The admin functions or the public ones, by the `isAdmin` the host passed in: `facets.adminIf(isAdmin).get(…)`. Always admin is `facets.admin.get(…)`; always public is `facets.get(…)`. Only functions both have can be called through it. It makes no request.

### facets.admin

**list**(named: { collectionId: string } & FacetListOptions) → `Promise<FacetListResult>`
The collection's facets (admin). A small fixed set: all of them come back in one answer, so there is no `limit` or `cursor` and `nextCursor` is always null. ```typescript const { items } = await facets.admin.list({ collectionId: 'coll_123', kind: 'custom' }) items.map(f => f.key) // ["brand", "material", …] ```

**create**(params: { collectionId: string } & FacetDefinitionWriteInput) → `Promise<FacetDefinition>`
Create a facet definition (admin only).

**get**(facetKey: string, named: { collectionId: string } & FacetGetOptions) → `Promise<FacetDefinition>`
One facet definition by its key, as the business sees it (admin only). A visitor's view is `facets.get`.

**update**(facetKey: string, params: { collectionId: string } & FacetDefinitionWriteInput) → `Promise<FacetDefinition>`
Change a facet definition (admin only).

**remove**(facetKey: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a facet definition (admin only).

**listValues**(named: { collectionId: string; facetKey: string } & FacetValueListOptions) → `Promise<FacetValueListResult>`
One facet and its values (admin), a page at a time. The values are in `items`; pass `nextCursor` back as `cursor` for the next page (null means that was the last one). ```typescript let page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 }) const names = page.items.map(v => v.name) while (page.nextCursor) { page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50, cursor: page.nextCursor }) names.push(...page.items.map(v => v.name)) } ```

**createValue**(params: { collectionId: string; facetKey: string } & FacetValueWriteInput) → `Promise<FacetValueResult>`
Add a value to a facet (admin only).

**getValue**(valueKey: string, named: { collectionId: string; facetKey: string } & FacetValueGetOptions) → `Promise<FacetValueResult>`
One value of a facet, as the business sees it (admin only). A visitor's view is `facets.getValue`.

**updateValue**(valueKey: string, params: { collectionId: string; facetKey: string } & FacetValueWriteInput) → `Promise<FacetValueResult>`
Change a value of a facet (admin only).

**removeValue**(valueKey: string, params: { collectionId: string; facetKey: string }) → `Promise<Deleted &`
Delete a value of a facet (admin only).

**counts**(params: { collectionId: string } & FacetCountsInput) → `Promise<FacetCountsResult>`
Facet counts for a set of products (admin): each facet with its values in `items`, and the count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or `cursor` and `nextCursor` is always null. Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the filters in `query`, the same as `products.search`. ```typescript const { items, buckets, meta } = await facets.admin.counts({ collectionId: 'coll_123', facetKeys: ['brand', 'material'], q: 'oak', createdAt: { gte: '2026-11-01T00:00:00Z' }, filter: { facetEquals: { brand: 'acme' } }, }) ```

**namespaces**(params: { collectionId: string }) → `Promise<FacetNamespaceListResult>`
The facet namespaces in use (admin). A small fixed set: all the names are in `items`, there is no `limit` or `cursor`, and `nextCursor` is always null. ```typescript const { items } = await facets.admin.namespaces({ collectionId: 'coll_123' }) // items: string[] ```

### files.admin

**list**(params: { collectionId: string } & FileListOptions) → `Promise<ListResult<AdminAsset>>`
Files on this site that aren't ordinary uploads: temporary, fetched, derived or generated (admin). A page at a time: `limit` says how many, `cursor` is the previous page's `nextCursor`. ```typescript let page = await files.admin.list({ collectionId: 'coll_123', appId: 'my-app', origin: 'fetched', limit: 50 }) while (page.nextCursor) { page = await files.admin.list({ collectionId: 'coll_123', appId: 'my-app', origin: 'fetched', limit: 50, cursor: page.nextCursor }) } ```

**create**(params: { collectionId: string } & PutFileInput) → `Promise<`
A new file from text, base64 or JSON. Temporary (default 1 day) and private.

**fetch**(params: { collectionId: string } & FetchFileInput) → `Promise<`
A web address's contents as a file, cached by address.

**get**(fileId: string, params: { collectionId: string }) → `Promise<`
One file. @throws `NOT_FOUND`, `EXPIRED`

**read**(fileId: string, params: { collectionId: string; as?: "text" | "base64" }) → `Promise<ReadFileResult>`
A file's contents, as text (default) or base64 (up to 25 MB).

**link**(fileId: string, params: { collectionId: string; minutes?: number }) → `Promise<FileLinkResult>`
A signed link to a private file (default 15 minutes), or a kept file's permanent address.

**extract**(fileId: string, params: { collectionId: string } & ExtractFileInput) → `Promise<ExtractFileResult>`
What's in a file: `text`, `markdown`, `ocr` (images) or `json` (typed fields: give a `schema` and/or a `prompt`). Each file is read each way once; asking again returns the same result (`cached: true`).

**keep**(fileId: string, params: { collectionId: string; private?: boolean }) → `Promise<`
Keep a file: permanent and public, with an `assetUrl`. It then shows in asset lists like any upload. With `private: true` it's kept for good but stays private (docs/private-assets.md): no address of its own, `access: 'private'`, read only through links that expire (`files.admin.link`, `assets.link`, or a record's `{ $asset }` reference). A private file is never made public by `keep`.

**remove**(fileId: string, params: { collectionId: string }) → `Promise<Deleted &`
Remove a file. A kept file is only marked deleted, like any asset, and can be restored: the answer then says `softDeleted: true`. A file that is not there rejects with a 404.

### forms

**get**(formId: string, params: { collectionId: string }) → `Promise<Form<T>>`
Get a single form by ID for a collection: what was saved, with `id`, `collectionId`, `createdAt` and `updatedAt` beside it. A removed form is still returned, with `deleted: true`. Say what your form holds for typed fields: `forms.get<MyForm>(…)`.

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<any>>`
List the forms for a collection, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await forms.admin.list({ collectionId, limit: 100 }) while (page.nextCursor) page = await forms.admin.list({ collectionId, limit: 100, cursor: page.nextCursor }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof forms
  export function adminIf(isAdmin: boolean): typeof admin | typeof forms
  export function adminIf(isAdmin: boolean): typeof admin | typeof forms`
The admin functions or the public ones, by the `isAdmin` the host passed in: `forms.adminIf(isAdmin).get(…)`. Always admin is `forms.admin.get(…)`; always public is `forms.get(…)`. Only functions both have can be called through it. It makes no request.

### forms.admin

**get**(formId: string, params: { collectionId: string }) → `Promise<Form<T>>`
{@link forms.get} through the admin route.

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<any>>`
{@link forms.list} through the admin route.

**create**(params: { collectionId: string } & T) → `Promise<Form<T>>`
Create a new form for a collection (admin only). `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)

**update**(formId: string, params: { collectionId: string } & Partial<T>) → `Promise<Form<T>>`
Update a form for a collection (admin only). replaced whole). An id that does not exist yet makes a new form with that id.

**remove**(formId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a form for a collection (admin only).

### functions

**resolveFunctionChannel**(opts: FunctionCallOptions = {}, appId?: string) → `string | undefined`
The release channel a call targets, or undefined for "the collection's installed release". A host context `appChannel` can be scoped to ONE app with `appChannelApp` — needed where several apps share a page (Forge's portal preview of a dev component), so only the app under development calls its dev build.

**functionPath**(surface: 'public' | 'admin', collectionId: string, name: string, opts: FunctionCallOptions = {}) → `string`
The API path a function call goes to (exported for hosts/tests that need the exact URL).

**siteUrl**(name: string,
    params: { siteHost: string | null | undefined; appId?: string } & FunctionSiteUrlOptions) → `string`
The PUBLIC address of an app function on the collection's own site — what you give a third party as a webhook URL, or call from the collection's public pages: `https://<siteHost>/_fn/<appId>[/<channel>]/<name>[/<path>]`. Every HTTP method the function declares works there, with the raw body for signature checks. Pass the collection's `siteHost` (or a custom domain of its site). This address is for public/integration calls; signed-in calls from your app keep using {@link call} / {@link admin.call}, so the user's SmartLinks session never goes to a tenant hostname. const col = await SL.collections.get(collectionId) const hookUrl = SL.functions.siteUrl('stripeWebhook', { siteHost: col.siteHost, appId: 'my-shop' }) // → https://acme.smartlinks.host/_fn/my-shop/stripeWebhook

**call**(name: string, params: { collectionId: string; body?: Record<string, any> } & FunctionCallOptions) → `Promise<T>`
Call a PUBLIC app server function inline (surface `'public'`). App-scoped: `POST /fn/public/collection/:c/app/:appId/functions/:name`. // App calling its own function (appId from initializeApi({ appId })): const { value } = await SL.functions.call<{ value: number }>('pressCounter', { collectionId }) // Or address another app explicitly: await SL.functions.call('pressCounter', { collectionId, appId: 'my-counter-app' })

**list**(params: { collectionId: string } & FunctionCallOptions) → `Promise<FunctionListResult>`
List the public functions available for a collection (discovery). Scoped to one app when an appId is given (or set as the SDK app context): `GET /public/collection/:c[/app/:appId]/functions`. Always whole: it takes no `limit` or `cursor`.

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof functions
  export function adminIf(isAdmin: boolean): typeof admin | typeof functions
  export function adminIf(isAdmin: boolean): typeof admin | typeof functions`
The admin functions or the public ones, by the `isAdmin` the host passed in: `functions.adminIf(isAdmin).get(…)`. Always admin is `functions.admin.get(…)`; always public is `functions.get(…)`. Only functions both have can be called through it. It makes no request.

### functions.admin

**call**(name: string, params: { collectionId: string; body?: Record<string, any> } & FunctionCallOptions) → `Promise<T>`
Call an ADMIN app server function (surface `'admin'`; requires an admin session). App-scoped: `POST /fn/admin/collection/:c/app/:appId/functions/:name`.

### guide

**get**(params: { collectionId: string; surface?: GuideSurface }) → `Promise<GuideInfo>`
Is the guide on for this surface, and how does it present itself?

**start**(params: { collectionId: string } & GuideStartOptions) → `Promise<LiveHandle>`
Start a live conversation with the guide. Resolves once connected; the handle pauses, stops, sends text.

**teamChat**(sessionId: string, options: GuideTeamChatOptions) → `Promise<GuideTeamChat | null>`
After a hand-over: the visitor's chat with a person at the business (null if this conversation wasn't handed over). Keep the session id (handle.session()) to open it again after the page reloads.

### http

**get**(path: string) → `Promise<T>`
Perform a GET request to any API endpoint. const fields = await http.get<FieldDefinition[]>('/public/config/fields')

**post**(path: string, body: any) → `Promise<T>`
Perform a POST request to any API endpoint. const result = await http.post('/public/app/eticket/uploadTickets', { collectionId, productId, appId, data, })

**put**(path: string, body: any) → `Promise<T>`
Perform a PUT request to any API endpoint.

**patch**(path: string, body: any) → `Promise<T>`
Perform a PATCH request to any API endpoint.

**del**(path: string) → `Promise<T>`
Perform a DELETE request to any API endpoint.

### integrations

**isRunSummary**(r: RunFlowResult) → `r is RunFlowSummary`
Type guard: the run executed inline and returned a summary.

**isRunEnqueued**(r: RunFlowResult) → `r is RunFlowEnqueued`
Type guard: the run was enqueued (async).

**listConnectorActions**(params: { collectionId: string; appId: string }) → `Promise<ListResult<`
PUBLIC (the Hub, a site): the connector actions the caller may invoke — those declared `public`, plus `member` ones when signed in. A fixed set: always all of them in one answer, so it takes no `limit` or `cursor`. GET /public/collection/:collectionId/connectors/:appId/actions ```typescript const { items } = await integrations.listConnectorActions({ collectionId: 'coll_123', appId: 'sessionm' }) const canRedeem = items.some((a) => a.name === 'redeem') ```

**callConnectorAction**(appId: string, params: { collectionId: string; action: string } & Record<string, unknown>) → `Promise<T>`
PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member. 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one; 400 with `missing[]` when a required input is absent. POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }

### integrations.admin

**listFlows**(params: { collectionId: string } & FlowListOptions) → `Promise<ListResult<IntegrationFlow>>`
List flows in a collection, a page at a time (`limit` and `cursor`; 50 unless you say otherwise). GET /integrations/flows ```typescript let page = await integrations.admin.listFlows({ collectionId: 'coll_123', direction: 'outbound', status: 'active' }) while (page.nextCursor) { page = await integrations.admin.listFlows({ collectionId: 'coll_123', direction: 'outbound', status: 'active', cursor: page.nextCursor }) } ```

**listRecordTypes**(params: { collectionId: string }) → `Promise<ListResult<RecordTypeInfo>>`
Discover the app-record types present in a collection + which app owns each (introspected), for picking a sub-record source/trigger. A fixed set: always all of them in one answer, so it takes no `limit` or `cursor`. GET /integrations/record-types ```typescript const { items } = await integrations.admin.listRecordTypes({ collectionId: 'coll_123' }) // items: [{ appId: 'warranty', recordType: 'claim', count: 42 }, …] ```

**createFlow**(params: { collectionId: string } & FlowInput) → `Promise<IntegrationFlow>`
Create a flow. POST /integrations/flows

**getFlow**(id: string, params: { collectionId: string }) → `Promise<IntegrationFlow>`
Get one flow. GET /integrations/flows/:id

**updateFlow**(id: string, params: { collectionId: string } & FlowUpdateInput) → `Promise<IntegrationFlow>`
Update whitelisted fields. PUT /integrations/flows/:id

**removeFlow**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Soft-delete a flow. DELETE /integrations/flows/:id

**runFlow**(id: string, params: { collectionId: string } & (RunFlowInput & { async?: boolean }) → `void`
Run a flow now. POST /integrations/flows/:id/run - inline (default): resolves and returns the run summary. - options.async: enqueue on the worker, returns { enqueued: true }. Pass options.entityId to run for a single source entity.

**listRuns**(params: { collectionId: string; flowId: string } & RunListOptions) → `Promise<ListResult<FlowRun>>`
List a flow's runs, newest first. GET /integrations/flows/:id/runs ```typescript let page = await integrations.admin.listRuns({ collectionId: 'coll_123', flowId, status: 'failed', limit: 50 }) while (page.nextCursor) { page = await integrations.admin.listRuns({ collectionId: 'coll_123', flowId, status: 'failed', limit: 50, cursor: page.nextCursor }) } ```

**getRun**(runId: string, params: { collectionId: string; flowId: string }) → `Promise<FlowRun>`
Get one run's summary. GET /integrations/flows/:id/runs/:runId

**listRunItems**(params: { collectionId: string; flowId: string; runId: string } & RunItemListOptions) → `Promise<ListResult<FlowRunItem>>`
List a run's per-record items. GET /integrations/flows/:id/runs/:runId/items `request`/`response` are populated only for items captured while enhanced logging was active (and before the 24h body purge). ```typescript const { items, nextCursor } = await integrations.admin.listRunItems({ collectionId: 'coll_123', flowId, runId, status: 'failed', limit: 100 }) ```

**listEntityRuns**(params: { collectionId: string; entityId: string } & ListOptions) → `Promise<ListResult<FlowRun>>`
Every run touching an entity (e.g. a product), across flows, newest first. A page at a time: `limit` says how many, `cursor` is the previous page's `nextCursor`. GET /integrations/runs/entity/:entityId ```typescript let page = await integrations.admin.listEntityRuns({ collectionId: 'coll_123', entityId: productId, limit: 20 }) while (page.nextCursor) { page = await integrations.admin.listEntityRuns({ collectionId: 'coll_123', entityId: productId, limit: 20, cursor: page.nextCursor }) } ```

**getLogging**(connectionId: string, params: { collectionId: string }) → `Promise<`
Is enhanced logging active for a connection? GET /integrations/logging/:connectionId

**setLogging**(connectionId: string, params: { collectionId: string } & SetLoggingInput) → `Promise<`
Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled)

**listFailed**(params: { collectionId: string; flowId: string } & (ListOptions & { status?: 'failed' | 'dead' }) → `void`
A flow's failed / dead records, a page at a time (`limit` and `cursor`), with the flow's `direction` beside the list. GET /integrations/flows/:id/failed ```typescript let page = await integrations.admin.listFailed({ collectionId: 'coll_123', flowId, status: 'dead', limit: 100 }) page.direction // 'inbound' | 'outbound' while (page.nextCursor) { page = await integrations.admin.listFailed({ collectionId: 'coll_123', flowId, status: 'dead', limit: 100, cursor: page.nextCursor }) } ```

**retryFailed**(flowId: string, params: { collectionId: string; ids?: string[] }) → `Promise<`
Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry

**getHealth**(params: { collectionId: string }) → `Promise<IntegrationHealth>`
Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health The flows are in `items` (always whole: no `limit` or `cursor`), with `summary` beside them.

**getFlowHealth**(flowId: string, params: { collectionId: string }) → `Promise<FlowHealth>`
One flow's health. GET /integrations/flows/:id/health

**getProductLineage**(productId: string, params: { collectionId: string } & { payload?: boolean }) → `Promise<ProductLineage>`
Where a product's data came from (the provider record, when it was fetched and imported, by which run, with the current mapping or an older one) and where it went (each outbound flow's last delivery). `payload: true` includes the provider records as received. GET /integrations/lineage/product/:productId

**resumeFlow**(flowId: string, params: { collectionId: string }) → `Promise<`
Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume

**cancelLogging**(connectionId: string, params: { collectionId: string }) → `Promise<`
Cancel enhanced logging now. DELETE /integrations/logging/:connectionId

**listConnectors**(params: { collectionId: string }) → `Promise<ListResult<InstalledConnector>>`
The collection's installed connector apps. A fixed set: always all of them in one answer, so it takes no `limit` or `cursor`. GET /integrations/connectors ```typescript const { items } = await integrations.admin.listConnectors({ collectionId: 'coll_123' }) ```

**setConnectorInstallation**(appId: string, params: { collectionId: string } & SaveConnectorInstallationInput) → `Promise<`
Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation

**startConnectorConnect**(appId: string, params: { collectionId: string } & { reconnect?: boolean }) → `Promise<ConnectorConnectSession>`
Start connecting an account to a connector that signs in with OAuth (`connection.auth.method` 'oauth2'). Returns a short-lived session for the provider's sign-in; `reconnect: true` signs in again on the existing connection. POST /integrations/connectors/:appId/connect

**completeConnectorConnect**(appId: string, params: { collectionId: string; connectionId: string }) → `Promise<`
Finish connecting: pass the connection id the sign-in returned. The server checks it was made for this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete

**disconnectConnector**(appId: string, params: { collectionId: string }) → `Promise<`
Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect

**setConnectorOAuthApp**(appId: string, params: { collectionId: string } & SaveConnectorOAuthAppInput) → `Promise<`
Save the business's own OAuth app for a connector's provider: the client id and secret it registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting then signs in through it. The secret is sent to the sign-in service and never returned; leave it out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app

**removeConnectorOAuthApp**(appId: string, params: { collectionId: string }) → `Promise<`
Remove the business's own OAuth app (and an account connected through it). DELETE /integrations/connectors/:appId/oauth-app

**listLibrary**(params: { collectionId: string }) → `Promise<ListResult<LibraryPiece>>`
The integrations on offer, and which this collection has added (`added`). A fixed set: always whole, with no `limit` or `cursor`. GET /integrations/connectors/library

**addLibraryConnector**(params: { collectionId: string; slug: string }) → `Promise<InstalledConnector>`
Add an integration from the library by its `slug` (adding one already added changes nothing). It becomes the connector `lib.<slug>`. POST /integrations/connectors/library

**removeLibraryConnector**(appId: string, params: { collectionId: string }) → `Promise<Deleted>`
Remove an integration added from the library: disconnects its account and clears its saved keys. DELETE /integrations/connectors/:appId

**getConnector**(appId: string, params: { collectionId: string }) → `Promise<InstalledConnector>`
One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId

**getConnectorActionOptions**(appId: string, params: { collectionId: string; action: string; prop: string; values?: Record<string, unknown> }) → `Promise<LibraryFieldOptions>`
A library action's `dynamic` field, built from the connected account: a choice field's options, or a `fields` field's fields. Pass the values the form holds so far. POST /integrations/connectors/:appId/actions/:action/options

**setConnectorAgentActions**(appId: string, params: { collectionId: string; actions: string[] }) → `Promise<InstalledConnector>`
Which of a library connector's actions admin-side AI agents may use without asking each time (at most 25). PUT /integrations/connectors/:appId/agent-actions

**runConnectorStep**(appId: string, params: { collectionId: string; step: ConnectorConsoleStep } & (Record<string, unknown> & { flowId?: string }) → `void`
Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` → ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) → ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult. The server adds the installation; pass `flowId` to layer that flow's settings. POST /integrations/connectors/:appId/steps/:step

**runConnectorAction**(appId: string, params: { collectionId: string; action: string } & Record<string, unknown>) → `Promise<T>`
Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a coupon… The connector's function runs with its own credentials and is told who asked. POST /integrations/connectors/:appId/actions/:action { input }

### interactions

**submitPublicEvent**(params: { collectionId: string } & InteractionEventBase) → `Promise<SubmitInteractionResult>`
POST /api/v1/public/collection/:collectionId/interactions/submit Submits an interaction event from a public/client-side context. `interactionId` must reference an existing interaction type definition. This endpoint does not create interaction definitions. When the interaction has `allowAnonymousSubmit: true`, neither `userId` nor `contactId` is required. Pass `anonId` inside `metadata` to enable device-level deduplication via `uniquePerAnonId`. A refused event (already voted, not open yet, sign-in needed) throws: `error.details` says why, as `SubmitInteractionError`. ```typescript try { await interactions.submitPublicEvent({ collectionId: 'coll_123', appId: 'votes', interactionId, outcome: 'a' }) } catch (error) { if (error instanceof SmartlinksApiError && error.details?.reason === 'duplicate') showAlreadyVoted() else throw error } ```

**countsByOutcome**(params: { collectionId: string; body: PublicInteractionsCountsByOutcomeInput; authToken?: string }) → `Promise<OutcomeCount[]>`
How many events an interaction has had, by outcome: the votes for each option, for example (public).

**myInteractions**(params: { collectionId: string; body: PublicInteractionsByUserInput; authToken?: string }) → `Promise<ListResult<InteractionEventRow>>`
The signed-in person's own interaction events (where the type allows it), a page at a time (`limit` and `cursor` in the body). The time window is `from` / `to`. POST /public/collection/:collectionId/interactions/by-user ```typescript const query = { appId: 'my-app', interactionId: voteTypeId, limit: 50 } let page = await interactions.myInteractions({ collectionId: 'coll_123', body: query }) while (page.nextCursor) page = await interactions.myInteractions({ collectionId: 'coll_123', body: { ...query, cursor: page.nextCursor } }) ```

**list**(params: { collectionId: string } & InteractionTypeListOptions) → `Promise<ListResult<InteractionType>>`
Public: list the collection's interaction types, optionally only one app's. GET /public/collection/:collectionId/interactions ```typescript const { items, nextCursor } = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 50 }) ```

**get**(id: string, params: { collectionId: string }) → `Promise<InteractionType>`
One interaction type by id, as a visitor sees it (public).

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof interactions
  export function adminIf(isAdmin: boolean): typeof admin | typeof interactions
  export function adminIf(isAdmin: boolean): typeof admin | typeof interactions`
The admin functions or the public ones, by the `isAdmin` the host passed in: `interactions.adminIf(isAdmin).get(…)`. Always admin is `interactions.admin.get(…)`; always public is `interactions.get(…)`. Only functions both have can be called through it. It makes no request.

### interactions.admin

**listEvents**(params: { collectionId: string } & InteractionEventListOptions) → `Promise<ListResult<InteractionEventRow>>`
POST /admin/collection/:collectionId/interactions/query Flexible query for interaction events, a page at a time (`limit` and `cursor` in the body). The time window is `from` / `to`. Sort with `orderBy: [{ timestamp: 'asc' }]`; bring each event's interaction type along with `expand: ['interaction']`. ```typescript const query = { appId: 'my-app', interactionId: voteTypeId, from: '2026-11-01T00:00:00Z', limit: 500 } let page = await interactions.admin.listEvents({ collectionId: 'coll_123', ...query, orderBy: [{ timestamp: 'desc' }], expand: ['interaction'] }) while (page.nextCursor) page = await interactions.admin.listEvents({ collectionId: 'coll_123', ...query, cursor: page.nextCursor }) ```

**countsByOutcome**(params: { collectionId: string } & AdminInteractionsCountsByOutcomeInput) → `Promise<OutcomeCount[]>`
POST /admin/collection/:collectionId/interactions/counts-by-outcome Returns array of { outcome, count }.

**aggregate**(params: { collectionId: string } & AdminInteractionsAggregateInput) → `Promise<AdminInteractionsAggregateResult>`
POST /admin/collection/:collectionId/interactions/aggregate Returns grouped numeric aggregates (sum, avg, min, max, count).

**aggregateByOutcome**(params: { collectionId: string } & AdminInteractionsAggregateInput) → `Promise<AdminInteractionsAggregateResult>`
Legacy-friendly alias for aggregate().

**appendEvent**(params: { collectionId: string } & InteractionEventBase) → `Promise<`
POST /admin/collection/:collectionId/interactions/append Appends one interaction event. `interactionId` must reference an existing interaction type definition. This endpoint does not create interaction definitions.

**updateEvent**(params: { collectionId: string } & InteractionUpdateInput) → `Promise<`
Change an interaction event that was already recorded (admin only).

**create**(params: { collectionId: string } & InteractionTypeInput) → `Promise<AdminInteractionType>`
Create an interaction type (admin only).

**list**(params: { collectionId: string } & InteractionTypeListOptions) → `Promise<ListResult<AdminInteractionType>>`
List the collection's interaction types (admin), optionally only one app's. GET /admin/collection/:collectionId/interactions ```typescript let page = await interactions.admin.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100 }) while (page.nextCursor) page = await interactions.admin.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100, cursor: page.nextCursor }) ```

**ensureType**(params: { collectionId: string } & EnsureInteractionTypeInput) → `Promise<AdminInteractionType>`
Find this app's interaction type by its readable `key` (data.interactionType), or create it. Returns the type record — its `id` is the server-minted UUID every event must use. ADMIN only (run it in your admin/setup screen), then store the id in your app config so public code can read it: `interactionIds: { vote: type.id }`. Safe to run on every setup. const vote = await SL.interactions.admin.ensureType({ collectionId, appId: 'my-app', key: 'vote', permissions: { allowPublicSubmit: true, uniquePerUser: true }, display: { title: 'Cast a vote', description: 'Someone voted in the poll' }, }) // vote.id → '52bab6fa-…' — store it in config; never hardcode 'vote' as an interactionId // Always give display.title: it's the name staff see in the CRM, on activity and when choosing // "everyone who voted" for a segment. (Without one the platform names it from the key.)

**get**(id: string, params: { collectionId: string }) → `Promise<AdminInteractionType>`
One interaction type by id, as the business sees it (admin only). A visitor's view is `interactions.get`.

**update**(id: string, params: { collectionId: string } & InteractionTypeUpdateInput) → `Promise<AdminInteractionType>`
Change an interaction type: only the fields given (admin only).

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete an interaction type (admin only).

### jobs.admin

**list**(params: { collectionId: string } & JobListOptions) → `Promise<ListResult<Job>>`
List visible jobs for a collection, newest first. GET /admin/collection/:collectionId/jobs ```typescript let page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50 }) while (page.nextCursor) page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50, cursor: page.nextCursor }) ```

**get**(jobId: string, params: { collectionId: string }) → `Promise<Job>`
Get a single job GET /admin/collection/:collectionId/jobs/:jobId

**enqueue**(named: { collectionId: string } & EnqueueAsyncJobInput) → `Promise<EnqueueAsyncJobResult>`
Start a background job for a collection. POST /admin/collection/:collectionId/async/jobs (202)

**status**(jobId: string, params: { collectionId: string }) → `Promise<Job>`
How a job you started is getting on (may answer 404 once it has finished and been cleared away). GET /admin/collection/:collectionId/async/jobs/:jobId

### journeys.admin

**create**(params: { collectionId: string } & JourneyInput) → `Promise<JourneyRecord>`
Create a journey: a sequence of messages and steps a contact is taken through (admin only).

**list**(params: { collectionId: string } & JourneyListOptions) → `Promise<ListResult<JourneyRecord>>`
List the collection's journeys (admin). GET /admin/collection/:collectionId/journeys ```typescript let page = await journeys.admin.list({ collectionId: 'coll_123', active: true, limit: 50 }) while (page.nextCursor) page = await journeys.admin.list({ collectionId: 'coll_123', active: true, limit: 50, cursor: page.nextCursor }) ```

**get**(id: string, params: { collectionId: string }) → `Promise<JourneyRecord>`
One journey by id (admin only).

**update**(id: string, params: { collectionId: string } & JourneyUpdateInput) → `Promise<JourneyRecord>`
Change a journey: only the fields given (admin only).

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a journey (admin only).

### journeysAnalytics.admin

**stats**(journeyId: string, params: { collectionId: string } & JourneyStatsInput) → `Promise<JourneyStatsResult>`
POST /admin/collection/:collectionId/journeys.analytics/:journeyId/stats Computes journey stats over a time window; outcome defaults to 'success'. If `finalStepId` is provided, includes `currentlyActive` and `completed` fields.

**recipients**(params: { collectionId: string; journeyId: string; stepId: string } & JourneyStepRecipientsInput) → `Promise<ListResult<string>>`
POST /admin/collection/:collectionId/journeys.analytics/:journeyId/steps/:stepId/recipients Returns recipient IDs for a given journey step, a page at a time (`limit` and `cursor` in the body). The time window is `from` / `to`. For completed/pending, `interactionId` is required; outcome defaults to 'success'. ```typescript const query = { status: 'completed' as const, interactionId, idField: 'contactId' as const, limit: 1000 } let page = await journeysAnalytics.admin.recipients({ ...query, collectionId: 'coll_123', journeyId, stepId }) page.items // contact ids while (page.nextCursor) { page = await journeysAnalytics.admin.recipients({ collectionId: 'coll_123', journeyId, stepId, ...query, cursor: page.nextCursor }) } ```

**funnelReport**(journeyId: string, params: { collectionId: string } & JourneyFunnelReportInput) → `Promise<JourneyFunnelReportResult>`
POST /admin/collection/:collectionId/journeys.analytics/:journeyId/funnel-report Computes conversion, counts, and avg time across mapped steps in a period.

### knowledge

**search**(params: { collectionId: string } & KnowledgeSearchOptions) → `Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>>`
Search from a website, Portal or Hub: public sets, plus customer sets for a signed-in person. The options and the answer are the same as the admin `search`: `q` is what to look for, and the matches come back as `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many matches to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`. ```typescript const { items } = await knowledge.search({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 }) for (const r of items) console.log(r.title, r.heading, r.url, r.snippet) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof knowledge
  export function adminIf(isAdmin: boolean): typeof admin | typeof knowledge
  export function adminIf(isAdmin: boolean): typeof admin | typeof knowledge`
The admin functions or the public ones, by the `isAdmin` the host passed in: `knowledge.adminIf(isAdmin).search(…)`. Always admin is `knowledge.admin.search(…)`; always public is `knowledge.search(…)`. Only functions both have can be called through it. It makes no request.

### knowledge.admin

**listSets**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<KnowledgeSet>>`
The collection's sets, with their source and passage counts (admin). A page at a time (`limit` and `cursor`; 50 unless you say otherwise). ```typescript let page = await knowledge.admin.listSets({ collectionId: 'coll_123' }) while (page.nextCursor) page = await knowledge.admin.listSets({ collectionId: 'coll_123', cursor: page.nextCursor }) ```

**upsertSet**(params: { collectionId: string } & SaveKnowledgeSetInput) → `Promise<KnowledgeSet>`
Create a set, or update the one with this key (admin).

**getSet**(set: string, params: { collectionId: string }) → `Promise<KnowledgeSet>`
One set, by id or key (admin).

**updateSet**(set: string, params: { collectionId: string } & KnowledgeSetUpdateInput) → `Promise<KnowledgeSet>`
Change a knowledge set: only the fields given (admin only).

**removeSet**(set: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a set with its sources and passages (admin).

**listSources**(params: { collectionId: string; set: string } & ListOptions) → `Promise<ListResult<KnowledgeSource>>`
A set's sources, with their status (admin). A page at a time (`limit` and `cursor`; 50 unless you say otherwise). ```typescript let page = await knowledge.admin.listSources({ collectionId: 'coll_123', set: 'manuals' }) while (page.nextCursor) page = await knowledge.admin.listSources({ collectionId: 'coll_123', set: 'manuals', cursor: page.nextCursor }) ```

**addSource**(set: string, params: { collectionId: string } & AddKnowledgeSourceInput) → `Promise<KnowledgeSource>`
Add a source; feeds and pages are read in the background (admin).

**updateSource**(sourceId: string, params: { collectionId: string } & KnowledgeSourceUpdateInput) → `Promise<KnowledgeSource>`
Change a knowledge source: only the fields given (admin only).

**removeSource**(sourceId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a knowledge source (admin only).

**reindex**(sourceId: string, params: { collectionId: string } & { force?: boolean }) → `Promise<`
Read a source again now (`force` re-splits even if it hasn't changed) (admin).

**upsertDocuments**(params: { collectionId: string; sourceId: string; documents: KnowledgeDocument[] }) → `Promise<`
Push documents into a `documents` source; the same `ref` replaces its earlier version. Up to 500 at a time (admin).

**removeDocuments**(sourceId: string, params: { collectionId: string; refs: string[] }) → `Promise<`
Remove pushed documents by `ref` (admin).

**search**(params: { collectionId: string } & KnowledgeSearchOptions) → `Promise<ListResult<KnowledgeSearchResult> & Pick<KnowledgeSearchResponse, 'query' | 'mode'>>`
Search every set, staff ones included (admin). `q` is what to look for. The matches come back as `items`, best first, with the `query` and the search `mode` beside them. `limit` says how many matches to return (default 8, at most 25); `cursor` is the previous page's `nextCursor`. ```typescript const { items, mode } = await knowledge.admin.search({ collectionId: 'coll_123', q: 'how do I descale', limit: 5 }) ```

### locations

**get**(locationId: string) → `Promise<Location>`
Public: Fetch a global location by ID GET /public/location/:locationId

**getPublicForCollection**(locationId: string, params: { collectionId: string }) → `Promise<Location>`
Public: Fetch a location for a collection; returns either a collection-owned or global fallback GET /public/collection/:collectionId/location/:locationId

### locations.admin

**createGlobal**(params: LocationInput) → `Promise<Location>`
Platform: Create a global location (super admin; requires features.adminApps) POST /platform/location

**create**(named: { collectionId: string } & LocationInput) → `Promise<Location>`
Admin: Create a collection-scoped location POST /admin/collection/:collectionId/location

**search**(params: { collectionId: string } & LocationSearchOptions) → `Promise<ListResult<Location>>`
Admin: Search locations to pick during setup (combines collection + global). `q` is the search text. `limit` says how many (default 20, at most 100) and `cursor` is the previous page's `nextCursor`. `orderBy` sorts by one field: `name` (the default), `countryCode` or `countryName`. GET /admin/collection/:collectionId/location/search ```typescript const { items, nextCursor } = await locations.admin.search({ collectionId: 'coll_123', q: 'distillery', countryCode: 'GB', limit: 10, orderBy: [{ countryName: 'asc' }], }) ```

### lots

**list**(named: { collectionId: string } & Omit<LotListOptions, 'includeDeleted'>) → `Promise<ListResult<Lot>>`
List lots from a public context (summary rows), a page at a time. Filter by `status`, search text (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`. ```typescript const { items, nextCursor } = await lots.list({ collectionId: 'coll_123', productId: 'prod_789', limit: 50 }) ```

**get**(lotId: string, params: { collectionId: string }) → `Promise<Lot>`
One lot by id, as a visitor sees it (public).

**getByNumber**(lotNumber: string, params: { collectionId: string }) → `Promise<Lot>`
One lot by its lot number, as a visitor sees it (public).

**listProducts**(params: { collectionId: string; lotId: string } & ListOptions) → `Promise<ListResult<LotProductSummary>>`
A lot's member products (summaries) from a public context, a page at a time. ```typescript const { items, nextCursor, count } = await lots.listProducts({ collectionId: 'coll_123', lotId, limit: 50 }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof lots
  export function adminIf(isAdmin: boolean): typeof admin | typeof lots
  export function adminIf(isAdmin: boolean): typeof admin | typeof lots`
The admin functions or the public ones, by the `isAdmin` the host passed in: `lots.adminIf(isAdmin).get(…)`. Always admin is `lots.admin.get(…)`; always public is `lots.get(…)`. Only functions both have can be called through it. It makes no request.

### lots.admin

**create**(params: { collectionId: string } & LotInput) → `Promise<AdminLot>`
Create a lot (resolves its selector into members).

**list**(named: { collectionId: string } & LotListOptions) → `Promise<ListResult<AdminLot>>`
List lots (summary rows; `payload`/`productIds` omitted), a page at a time. Filter by `status`, search text (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`. ```typescript let page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50 }) while (page.nextCursor) { page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50, cursor: page.nextCursor }) } ```

**get**(lotId: string, params: { collectionId: string } & { includeDeleted?: boolean }) → `Promise<AdminLot>`
Get the full lot record. Pass `{ includeDeleted: true }` to fetch a soft-deleted one.

**getByNumber**(lotNumber: string, params: { collectionId: string } & { includeDeleted?: boolean }) → `Promise<AdminLot>`
Look up a lot by its number (case-insensitive) — used by scan/resolver flows.

**update**(lotId: string, params: { collectionId: string } & LotUpdateInput) → `Promise<AdminLot>`
Update a lot. Re-resolves members if the selector changed (response then carries `diff`).

**remove**(lotId: string, params: { collectionId: string }) → `Promise<Deleted>`
Soft-delete a lot — recoverable, and frees its `lotNumber` for reuse. Distinct from {@link archive}. Hidden from reads unless `{ includeDeleted: true }`; undo with {@link restore}.

**archive**(lotId: string, params: { collectionId: string }) → `Promise<`
Archive a lot — a live lifecycle state (stays visible, keeps its number). Not a delete.

**restore**(lotId: string, params: { collectionId: string }) → `Promise<AdminLot>`
Restore a soft-deleted lot. Rejects (409) if a live lot now uses the same number.

**resolve**(params: { collectionId: string; lotId: string }) → `Promise<ResolveLotResult>`
Re-resolve members from the current selector; returns the lot + a member diff.

**listProducts**(params: { collectionId: string; lotId: string } & ListOptions) → `Promise<ListResult<LotProductSummary>>`
A lot's member products (summaries), a page at a time. `count` is how many members there are in all. ```typescript let page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50 }) while (page.nextCursor) page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50, cursor: page.nextCursor }) ```

### loyalty

Loyalty programmes built on top of collections. Configure schemes and earning rules; contacts earn points automatically via interaction events. See the [Loyalty guide](loyalty.md) for the full walkthrough.

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<LoyaltyScheme>>`
List active schemes for a collection, a page at a time. No authentication required. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await loyalty.list({ collectionId: 'coll_123', limit: 50 }) while (page.nextCursor) page = await loyalty.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**get**(schemeId: string, params: { collectionId: string }) → `Promise<LoyaltyScheme>`
Get a single active scheme. No authentication required.

**listEarningRules**(params: { collectionId: string; schemeId: string } & ListOptions) → `Promise<ListResult<LoyaltyEarningRule>>`
List active earning rules for a scheme — useful for showing "how to earn" in a loyalty UI. No authentication required. A page at a time: page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 }) while (page.nextCursor) page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor }) ```

**listMine**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<LoyaltySchemeWithMembership>>`
Get all active schemes with the caller's membership embedded in each. This is the primary entry point for a loyalty widget — one call gives you everything needed to render a user's loyalty status across all programs in a collection. - Authenticated: `member` is populated with balance + lifetimePoints (or null if not yet enrolled in that scheme) - Unauthenticated: `member` is null on all schemes A page at a time: page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await loyalty.listMine({ collectionId: 'coll_123' }) for (const scheme of page.items) console.log(scheme.name, scheme.member?.balance ?? 0) while (page.nextCursor) page = await loyalty.listMine({ collectionId: 'coll_123', cursor: page.nextCursor }) ```

**getMine**(schemeId: string, params: { collectionId: string }) → `Promise<LoyaltyMember>`
Get the authenticated caller's membership (balance + lifetimePoints) on a specific scheme. Requires authentication.

**listMineHistory**(named: { collectionId: string; schemeId: string } & ListOptions) → `Promise<ListResult<LoyaltyTransaction>>`
Get the authenticated caller's transaction history on a specific scheme. Ordered newest first, a page at a time. Requires authentication. ```typescript let page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20 }) while (page.nextCursor) page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20, cursor: page.nextCursor }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof loyalty
  export function adminIf(isAdmin: boolean): typeof admin | typeof loyalty
  export function adminIf(isAdmin: boolean): typeof admin | typeof loyalty`
The admin functions or the public ones, by the `isAdmin` the host passed in: `loyalty.adminIf(isAdmin).get(…)`. Always admin is `loyalty.admin.get(…)`; always public is `loyalty.get(…)`. Only functions both have can be called through it. It makes no request.

### loyalty.admin

**list**(named: { collectionId: string } & (ListOptions & { includeDeleted?: boolean }) → `void`
The collection's loyalty schemes (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. Pass `includeDeleted: true` to include deleted schemes. ```typescript let page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50 }) while (page.nextCursor) page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**get**(schemeId: string, params: { collectionId: string }) → `Promise<AdminLoyaltyScheme>`
One loyalty scheme by id (admin only).

**create**(params: { collectionId: string } & LoyaltySchemeInput) → `Promise<AdminLoyaltyScheme>`
Create a loyalty scheme (admin only).

**update**(schemeId: string, params: { collectionId: string } & LoyaltySchemeUpdateInput) → `Promise<AdminLoyaltyScheme>`
Change a loyalty scheme: only the fields given (admin only). **Merges:** `data`, `owner` and `admin` are each merged into the stored one, key by key (one level); a list inside them, such as `data.levels`, is replaced whole.

**remove**(schemeId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a loyalty scheme (admin only).

**listEarningRules**(params: { collectionId: string; schemeId: string } & ListOptions) → `Promise<ListResult<AdminLoyaltyEarningRule>>`
A scheme's earning rules (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 }) while (page.nextCursor) page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor }) ```

**getEarningRule**(ruleId: string, params: { collectionId: string; schemeId: string }) → `Promise<AdminLoyaltyEarningRule>`
One of a scheme's earning rules (admin only).

**createEarningRule**(params: { collectionId: string; schemeId: string } & LoyaltyEarningRuleInput) → `Promise<AdminLoyaltyEarningRule>`
Add an earning rule to a scheme (admin only).

**updateEarningRule**(ruleId: string, params: { collectionId: string; schemeId: string } & LoyaltyEarningRuleUpdateInput) → `Promise<AdminLoyaltyEarningRule>`
Change an earning rule: only the fields given (admin only). **Merges:** `data` is merged into the stored one, key by key (one level). `conditions` is replaced whole.

**removeEarningRule**(ruleId: string, params: { collectionId: string; schemeId: string }) → `Promise<Deleted>`
Delete an earning rule (admin only).

**listMembers**(named: { collectionId: string; schemeId: string } & ListOptions) → `Promise<ListResult<LoyaltyMember>>`
A scheme's members (admin), a page at a time (default 50, at most 200). ```typescript let page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 }) while (page.nextCursor) page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor }) ```

**getMember**(contactId: string, params: { collectionId: string; schemeId: string }) → `Promise<LoyaltyMember>`
One contact's membership of a scheme, with their balance (admin only).

**recordTransaction**(contactId: string, params: { collectionId: string; schemeId: string } & RecordLoyaltyTransactionInput) → `Promise<LoyaltyTransactionResult>`
Manually award or deduct points for a contact. - `points` must be a non-zero integer - Positive = award, negative = deduct - Deducting below zero returns HTTP 422 `INSUFFICIENT_BALANCE` - Supply `idempotencyKey` to safely retry without double-crediting Points earned via interaction events are awarded automatically by the server — this endpoint is for manual adjustments and admin overrides.

**listMemberHistory**(named: { collectionId: string; schemeId: string; contactId: string } & ListOptions) → `Promise<ListResult<LoyaltyTransaction>>`
One member's points transactions (admin), newest first, a page at a time. ```typescript const { items, nextCursor } = await loyalty.admin.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 }) ```

### memberships

**plans**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<PublicPlan>>`
Plans open to new members, each with its prices (monthly, yearly, one-off), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await memberships.plans({ collectionId, limit: 50 }) page.items.map((p) => p.prices.map((price) => memberships.describePrice(price))) while (page.nextCursor) page = await memberships.plans({ collectionId, limit: 50, cursor: page.nextCursor }) ```

**start**(params: { collectionId: string } & SubscriptionStartInput) → `Promise<SubscriptionStartResult>`
Join a plan: Stripe's checkout page for the chosen price. Send them to `checkoutUrl`. Signed in only (a membership belongs to an account). The membership exists once Stripe confirms the payment. ```typescript const { items: plans } = await memberships.plans({ collectionId }) const yearly = plans[0].prices.find((p) => p.interval === 'year') const { checkoutUrl } = await memberships.start({ collectionId, priceId: yearly.id, successUrl: `${location.origin}/welcome`, cancelUrl: `${location.origin}/join`, }) location.href = checkoutUrl ```

**mine**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<MySubscription>>`
The signed-in member's memberships, newest first (ended ones too: check `live`), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await memberships.mine({ collectionId }) const current = page.items.find((s) => s.live) while (page.nextCursor) page = await memberships.mine({ collectionId, cursor: page.nextCursor }) ```

**cancel**(subscriptionId: string, params: { collectionId: string }) → `Promise<MySubscription>`
Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff grant ends now. Undo with `resume` before the period ends.

**resume**(subscriptionId: string, params: { collectionId: string }) → `Promise<MySubscription>`
Undo a cancel before the period ends. @throws `NOT_CANCELLING`

**change**(subscriptionId: string, params: { collectionId: string; priceId: string }) → `Promise<MySubscription>`
Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference. Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`

**renewal**(subscriptionId: string, params: { collectionId: string }) → `Promise<RenewalOffer | null>`
What renewing a year paid once (a `fixed` plan) costs now and runs to, or `null` when it can't be renewed (it renews by itself, is a one-off, or ended too long ago). For the manage page's Renew button.

**renew**(subscriptionId: string, params: { collectionId: string } & SubscriptionRenewInput) → `Promise<SubscriptionStartResult>`
Renew a year paid once: Stripe's checkout for the next term at the full price. Send them to `checkoutUrl`. It continues the same membership: early, the term is added to the current end (nothing is lost); after the end, within the plan's grace, it starts again. The membership is renewed once Stripe confirms the payment (`subscription.renewed`). ```typescript const offer = await memberships.renewal(sub.id, { collectionId }) if (offer) { const { checkoutUrl } = await memberships.renew(sub.id, { collectionId, successUrl: `${location.origin}/welcome` }) location.href = checkoutUrl } ```

**billingLink**(subscriptionId: string, params: { collectionId: string; returnUrl: string }) → `Promise<`
Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING`

**describePrice**(p: { amount: number; currency: string; interval: 'month' | 'year' | null; intervalCount?: number }, locale?: string) → `string`
Format a plan price for people, in the page's language unless `locale` says otherwise: "£15 a month", "15 € pro Monat", "40 € tous les 3 mois", "99 € una tantum".

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof memberships
  export function adminIf(isAdmin: boolean): typeof admin | typeof memberships
  export function adminIf(isAdmin: boolean): typeof admin | typeof memberships`
The admin functions or the public ones, by the `isAdmin` the host passed in: `memberships.adminIf(isAdmin).get(…)`. Always admin is `memberships.admin.get(…)`; always public is `memberships.get(…)`. Only functions both have can be called through it. It makes no request.

### memberships.admin

**listPlans**(named: { collectionId: string } & (ListOptions & { active?: boolean }) → `void`
The collection's plans with their prices, a page at a time. `active: true` for only the ones open to new members. ```typescript const { items, nextCursor } = await memberships.admin.listPlans({ collectionId, active: true }) ```

**getPlan**(planId: string, params: { collectionId: string }) → `Promise<PlanWithPrices>`
A plan with its prices and how many live members it has.

**createPlan**(params: { collectionId: string } & PlanInput) → `Promise<Plan>`
Create a membership plan (admin only).

**updatePlan**(planId: string, params: { collectionId: string } & PlanUpdate) → `Promise<Plan>`
Change a plan. Its term can't change once it has prices. Changed grants reach members when their membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`

**removePlan**(planId: string, params: { collectionId: string }) → `Promise<Deleted>`
Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS`

**setPrice**(planId: string, params: { collectionId: string } & PlanPriceInput) → `Promise<PlanPrice>`
Set a plan's price for a currency and billing period (one each): replaces it if there is one.

**updatePrice**(priceId: string, params: { collectionId: string } & Partial<PlanPriceInput>) → `Promise<PlanPrice>`
Change one of a plan's prices: only the fields given (admin only).

**removePrice**(priceId: string, params: { collectionId: string }) → `Promise<Deleted>`
A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE`

**list**(named: { collectionId: string } & SubscriptionListOptions) → `Promise<ListResult<PlanSubscription>>`
Subscriptions (who is on which plan), newest first, with each one's plan, a page at a time. `count` is how many match in all. ```typescript let page = await memberships.admin.list({ collectionId, live: true, limit: 50 }) page.items // PlanSubscription[] while (page.nextCursor) page = await memberships.admin.list({ collectionId, live: true, limit: 50, cursor: page.nextCursor }) ```

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on subscriptions: filter, sort, page, count and total in one call (docs/standard-query.md). POST /admin/collection/:collectionId/memberships/subscriptions/query Fields: id, contactId, companyId, userId, planId, priceId, source (`"stripe"` or `"manual"`), status (trialing, active, past_due, unpaid, cancelling, ended), currentPeriodStart, currentPeriodEnd, endsAt, endedAt, cancelReason, cancelledBy, createdAt, updatedAt. Follows a subscription to its `contact` and its `company`. ```typescript // Members by plan await memberships.admin.query({ collectionId, where: { status: { in: ['trialing', 'active', 'past_due', 'cancelling'] } }, groupBy: ['planId'], aggregates: { members: { count: true } }, }) // The memberships one company holds await memberships.admin.query({ collectionId, where: { companyId }, expand: { contact: ['firstName', 'lastName'] } }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a subscriptions query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/memberships/subscriptions/query

**get**(subscriptionId: string, params: { collectionId: string }) → `Promise<PlanSubscription>`
One membership by its subscription id (admin only).

**grant**(params: { collectionId: string } & SubscriptionGrantInput) → `Promise<PlanSubscription>`
Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once.

**update**(subscriptionId: string, params: { collectionId: string } & SubscriptionUpdate) → `Promise<PlanSubscription>`
Say which company holds a subscription (docs/companies.md): `companyId` names one, `null` takes it off. Nothing else about a subscription changes here: its plan, dates and status have their own calls. PATCH /admin/collection/:collectionId/memberships/subscriptions/:subscriptionId

**cancel**(subscriptionId: string, params: { collectionId: string }) → `Promise<PlanSubscription>`
Cancel at the end of the paid period: access stays until then, and `resume` undoes it. A staff grant or a one-off plan has no period to run out, so it ends now. To end a paid membership now, use `end`.

**resume**(subscriptionId: string, params: { collectionId: string }) → `Promise<PlanSubscription>`
Undo a cancellation that hasn't taken effect yet, so the membership carries on (admin only).

**change**(subscriptionId: string, params: { collectionId: string; priceId: string }) → `Promise<PlanSubscription>`
Move a membership to another plan's price (admin only).

**end**(subscriptionId: string, params: { collectionId: string }) → `Promise<PlanSubscription>`
End now. A paid one is stopped in Stripe at once (no refund is made here).

**extend**(subscriptionId: string, params: { collectionId: string } & SubscriptionExtendInput) → `Promise<PlanSubscription>`
Renew one paid another way (cash at the desk, a transfer, an imported member): one more term of its plan, or to `endsAt`. Not for one that renews by card. `subscription.renewed` goes out.

**reapply**(subscriptionId: string, params: { collectionId: string }) → `Promise<`
Re-apply what the plan grants now (after the plan's grants were changed).

### models

**list**(named: { collectionId: string } & AiModelListOptions) → `Promise<AiModelListResult>`
List available AI models

**get**(modelId: string, params: { collectionId: string }) → `Promise<AiModel>`
Get specific model information

### navigation

**resolveLink**(link: LinkTarget, ctx: ResolveLinkContext = {}) → `ResolvedLink`
Resolve a stored `LinkTarget` into an executable navigation action. The resolver handles the embedded/standalone distinction automatically: | Kind              | Embedded (container/widget/iframe)                            | Standalone        | |-------------------|---------------------------------------------------------------|-------------------| | `external _blank` | `window.open(url, '_blank', 'noopener,noreferrer')`           | same              | | `external _self`  | `window.location.assign(url)`                                 | same              | | `app` / `deep`    | `postMessage` to parent shell; shell appends context params   | hash-route assign | Context params (`collectionId`, `productId`, `proofId`, etc.) are **not** included in the message payload — the parent SmartLinks shell owns them and appends them before broadcasting the navigation event. const r = SL.navigation.resolveLink(config.ctaLink); r.navigate();                // perform navigation button.ariaLabel = r.describe();  // human-readable label

### nfc

**claimTag**(data: NfcClaimTagInput) → `Promise<NfcTagInfo>`
Claim an NFC tag (public). POST /public/nfc/claimTag

**validate**(data: NfcValidateInput) → `Promise<NfcValidateResult>`
Validate an NFC tag payload (public). POST /public/nfc/validate

**resolveTag**(params: { tagId: string }) → `Promise<ListResult<NfcTagInfo>>`
Lookup a tag by its ID (public): every code that tag is known as, a page at a time. GET /public/nfc/findByTag/:tagId ```typescript const { items } = await nfc.resolveTag({ tagId: '04A1B2C3D4E5F6' }) ```

### operations.admin

**admin**(params: { collectionId: string } & { appId?: string }) → `OperationsAdmin`
The operations objects for one collection (admin). but a work order is always created for an app, so `workOrders.create` needs this. ```typescript const ops = operations.admin.admin({ collectionId: 'coll_123', appId: 'production' }) const caps = await ops.stock.position({ productId: 'brass-cap', horizonDays: 90 }) caps.onHand.available      // 400 caps.shortfall             // { quantity: 140, firstShortOn: '2026-12-14' } | null await ops.stock.move({ from: binId, to: cageId, productId: 'brass-cap', quantity: 100 }) await ops.workOrders.setStatus('19264', 'on-hold', { reason: 'Waiting for caps' }) ```

**describe**(params: { collectionId: string }) → `Promise<`
What the server offers, by group: `{ workOrders: [...], stock: [...], boms: [...], madeFrom: [...] }`.

### orders.admin

**create**(params: { collectionId: string } & OrderInput) → `Promise<Order>`
Create a new order with items. ```typescript const order = await orders.admin.create({ collectionId: 'coll_123', orderRef: 'ORD-12345', customerId: 'CUST-789', items: [ { itemType: 'tag', itemId: 'TAG001' }, { itemType: 'tag', itemId: 'TAG002' }, { itemType: 'serial', itemId: 'SN12345' } ], status: 'pending', metadata: { shipmentId: 'SHIP-789', destination: 'Warehouse B' } }) ```

**get**(orderId: string, named: { collectionId: string } & OrderGetOptions) → `Promise<Order>`
Get a single order by ID. ```typescript // Get order without items (faster) const order = await orders.admin.get('order_abc123', { collectionId: 'coll_123' }) console.log(`Order has ${order.itemCount} items`) // Get order with items const orderWithItems = await orders.admin.get('order_abc123', { collectionId: 'coll_123', includeItems: true }) console.log(orderWithItems.items) // Items array available ```

**update**(orderId: string, params: { collectionId: string } & OrderUpdateInput) → `Promise<Order>`
Update order status or metadata. Items are managed separately via addItems/removeItems. ```typescript const updated = await orders.admin.update('order_abc123', { collectionId: 'coll_123', status: 'shipped', metadata: { trackingNumber: '1Z999AA10123456784', shippedAt: '2026-02-02T14:30:00Z' } }) ``` **Merges:** `metadata` is merged into the stored one, key by key (one level). Every other field you send replaces what was there.

**remove**(orderId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete an order and all its items (cascade delete). ```typescript await orders.admin.remove('order_abc123', { collectionId: 'coll_123' }) ```

**list**(named: { collectionId: string } & OrderListOptions) → `Promise<ListResult<Order>>`
List orders for a collection with optional filters, a page at a time (default 100). Orders are returned in descending order by createdAt (newest first). ```typescript // The first page of orders (without items for better performance) const { items } = await orders.admin.list({ collectionId: 'coll_123' }) // List with filters, page by page let page = await orders.admin.list({ collectionId: 'coll_123', status: 'pending', limit: 50 }) while (page.nextCursor) { page = await orders.admin.list({ collectionId: 'coll_123', status: 'pending', limit: 50, cursor: page.nextCursor }) } // Filter by customer with items const customerOrders = await orders.admin.list({ collectionId: 'coll_123', customerId: 'CUST-789', expand: ['items'] }) // Purchase orders from one supplier const purchases = await orders.admin.list({ collectionId: 'coll_123', direction: 'purchase', partyId: supplierId }) ```

**listItems**(named: { collectionId: string; orderId: string } & ListOptions) → `Promise<ListResult<OrderItem>>`
Get items from an order with pagination support. Use this for orders with many items instead of `expand: ['items']`. ```typescript // Get first page of items const page1 = await orders.admin.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100 }) // Get next page if (page1.nextCursor) { const page2 = await orders.admin.listItems({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: page1.nextCursor }) } ```

**addItems**(orderId: string, params: { collectionId: string } & AddItemsInput) → `Promise<Order>`
Add additional items to an existing order. ```typescript const updated = await orders.admin.addItems('order_abc123', { collectionId: 'coll_123', items: [ { itemType: 'tag', itemId: 'TAG003' }, { itemType: 'proof', itemId: 'proof_xyz' } ] }) console.log(`Order now has ${updated.itemCount} items`) ```

**lineDone**(itemId: string, params: { collectionId: string; orderId: string; by: number }) → `Promise<OrderItem>`
Add to (or take from) how much of a line has been shipped or received. Atomic, so two receipts at once both count; it can't go below zero. ```typescript // 20 more caps arrived against a purchase order line await orders.admin.lineDone(lineId, { collectionId: 'coll_123', orderId, by: 20 }) ```

**removeItems**(orderId: string, params: { collectionId: string } & RemoveItemsInput) → `Promise<Order>`
Take lines off an order (admin only).

**search**(params: { collectionId: string } & OrderSearchOptions) → `Promise<ListResult<Order>>`
Advanced query for orders with order-level and item-level filtering. More powerful than the basic list() function. `expand: ['items']`, and `limit` and `cursor` for paging. These all sit beside `filter`, not inside it. ```typescript // Find pending orders created in January 2026, newest first const result = await orders.admin.search({ collectionId: 'coll_123', filter: { status: 'pending' }, createdAt: { gte: '2026-01-01T00:00:00Z', lte: '2026-02-01T00:00:00Z' }, orderBy: [{ createdAt: 'desc' }], limit: 50 }) console.log(result.items.length) // The next page: the same query with the cursor if (result.nextCursor) { const next = await orders.admin.search({ collectionId: 'coll_123', query: { status: 'pending' }, createdAt: { gte: '2026-01-01T00:00:00Z', lte: '2026-02-01T00:00:00Z' }, orderBy: [{ createdAt: 'desc' }], limit: 50, cursor: result.nextCursor }) } // Find orders with specific metadata and item count, with their items const highPriority = await orders.admin.search({ collectionId: 'coll_123', filter: { metadata: { priority: 'high' }, minItemCount: 10, maxItemCount: 100 }, expand: ['items'] }) // Find orders containing a specific product batch const batchOrders = await orders.admin.search({ collectionId: 'coll_123', filter: { productId: 'prod_789', batchId: 'BATCH-2024-001' }, expand: ['items'] }) // Find an order containing one of several specific items const matched = await orders.admin.search({ collectionId: 'coll_123', filter: { items: [ { itemType: 'tag', itemId: 'TAG001' }, { itemType: 'serial', itemId: 'SN12345' } ] }, expand: ['items'] }) ```

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on orders (admin only): filter, sort, page, count and total in one call, the same as on every resource that has `query` (docs/standard-query.md). For the order search (an order holding a given tag, proof or serial), see `orders.admin.search`. POST /admin/collection/:collectionId/orders/query Fields: id, orderRef, status, direction, source, contactId, companyId, customerId, partyId, currency, itemCount, subtotal, shipping, tax, discount, total, refunded, discountCodeId, paidAt, dueAt, createdAt, updatedAt, and `metadata` by path (`"metadata.channel"`). Money is in minor units (1299 is 12.99). A Shop order has source `"shop"`; it is `pending` until paid. `companyId` is the company the order is for, as it was when the order was made (the supplier, on a purchase order). Follows an order to its `contact` and its `company`. Its lines are `orders.items.admin.query`. ```typescript // What the shop took this month, and from how many orders await orders.admin.query({ collectionId, where: { source: 'shop', paidAt: { gte: '2026-12-01' } }, groupBy: ['currency'], aggregates: { taken: { sum: 'total' }, orders: { count: true } }, }) // The ten latest paid orders, with who bought await orders.admin.query({ collectionId, where: { status: { in: ['paid', 'fulfilled', 'partly-refunded'] } }, orderBy: [{ paidAt: 'desc' }], limit: 10, select: ['orderRef', 'total', 'currency', 'paidAt'], expand: { contact: ['firstName', 'email'] }, }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What an orders query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/orders/query

**reports**(named: { collectionId: string } & ReportsOptions) → `Promise<ReportsResult>`
Get reports and aggregations for orders. Provides analytics grouped by status, customer, product, date, etc. ```typescript // Get order counts by status const statusReport = await orders.admin.reports({ collectionId: 'coll_123', groupByStatus: true }) console.log(statusReport.ordersByStatus) // { pending: 45, shipped: 123, completed: 789 } // Get comprehensive analytics const fullReport = await orders.admin.reports({ collectionId: 'coll_123', groupByStatus: true, groupByProduct: true, includeItemStats: true, createdAfter: '2026-01-01T00:00:00Z' }) console.log(fullReport.itemStats?.avgItemsPerOrder) // Get top 10 customers by order count const topCustomers = await orders.admin.reports({ collectionId: 'coll_123', groupByCustomer: true, topN: 10 }) ```

**getAnalytics**(orderId: string, params: { collectionId: string }) → `Promise<OrderAnalyticsResult>`
Get comprehensive scan analytics for all tags in an order. Returns scan counts, timestamps, locations, devices, and per-tag summaries. ```typescript const analytics = await orders.admin.getAnalytics('order_abc123', { collectionId: 'coll_123' }) if (analytics.analytics) { console.log(`Total scans: ${analytics.analytics.totalScans}`) console.log(`Admin scans: ${analytics.analytics.adminScans}`) console.log(`Created at: ${analytics.analytics.estimatedCreatedAt}`) console.log(`Unique locations: ${analytics.analytics.uniqueLocations}`) analytics.analytics.tagSummaries.forEach(tag => { console.log(`Tag ${tag.tagId}: ${tag.totalScans} scans`) }) } ```

**listTimeline**(named: { collectionId: string; orderId: string } & TimelineInput) → `Promise<ListResult<TagScanEvent> &`
Get chronological timeline of all scan events for an order's tags. Supports filtering by date range and admin/customer scans. time (`limit` says how many, default 1000), with the order they belong to ```typescript // The first page of scan events let timeline = await orders.admin.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123' }) timeline.items.forEach(event => { console.log(`${event.timestamp}: ${event.eventType} by ${event.isAdmin ? 'admin' : 'customer'}`) }) // The next page if (timeline.nextCursor) timeline = await orders.admin.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123', cursor: timeline.nextCursor }) // Get admin scans only from last week const adminScans = await orders.admin.listTimeline({ collectionId: 'coll_123', orderId: 'order_abc123', isAdmin: true, from: '2026-02-01T00:00:00Z', limit: 500 }) ```

**listLocationHistory**(named: { collectionId: string; orderId: string } & ListOptions) → `Promise<ListResult<TagScanEvent> &`
Get location-based scan history for an order's tags. Shows where the order's tags have been scanned. a page at a time (`limit` says how many, default 1000), with the order they belong to ```typescript let locations = await orders.admin.listLocationHistory({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100 }) locations.items.forEach(scan => { console.log(`${scan.location} at ${scan.timestamp}`) }) // The next page if (locations.nextCursor) { locations = await orders.admin.listLocationHistory({ collectionId: 'coll_123', orderId: 'order_abc123', limit: 100, cursor: locations.nextCursor }) } ```

**getBulkAnalytics**(params: { collectionId: string } & BulkAnalyticsInput) → `Promise<BulkAnalyticsResult>`
Get analytics summary for multiple orders at once. Efficient way to retrieve scan data for many orders. ```typescript const bulk = await orders.admin.getBulkAnalytics({ collectionId: 'coll_123', orderIds: ['order_1', 'order_2', 'order_3'], from: '2026-01-01T00:00:00Z' }) bulk.results.forEach(result => { if (result.analytics) { console.log(`${result.orderRef}: ${result.analytics.totalScans} scans`) } }) ```

**getCollectionSummary**(named: { collectionId: string } & SummaryInput) → `Promise<CollectionSummaryResult>`
Get collection-wide analytics summary across all orders. Returns daily scan counts and admin activity overview. ```typescript // Get all-time collection summary const summary = await orders.admin.getCollectionSummary({ collectionId: 'coll_123' }) console.log(`Admin activity count: ${summary.adminActivity.count}`) console.log('Scans by day:') summary.scansByDay.forEach(day => { console.log(`  ${day.date}: ${day.scanCount} scans`) }) // Get summary for last 30 days const recentSummary = await orders.admin.getCollectionSummary({ collectionId: 'coll_123', from: '2026-01-08T00:00:00Z', to: '2026-02-08T00:00:00Z' }) ```

### orders.items.admin

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on order lines (admin only): what sold, how many and for how much, across every order of the collection in one call (docs/standard-query.md). To read one order's lines, use `orders.admin.listItems`. POST /admin/collection/:collectionId/orders/items/query Fields: id, orderId, itemType, itemId, productId, variantId, batchId, quantity, unit, quantityDone, quantityRefunded, unitAmount, lineTotal, discount, delivery, dueAt, createdAt, `metadata` by path, and its order's orderStatus, orderSource, orderDirection, orderPaidAt and orderContactId. Money is in minor units. Follows a line to its `order` and its `product`. ```typescript // The best sellers: units and money by product, on paid orders only await orders.items.admin.query({ collectionId, where: { orderStatus: { in: ['paid', 'fulfilled', 'partly-refunded'] } }, groupBy: ['productId'], aggregates: { units: { sum: 'quantity' }, money: { sum: 'lineTotal' } }, }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What an order lines query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/orders/items/query

### partners.admin

**list**(options: ListOptions = {}) → `Promise<ListResult<Partner>>`
The partners you belong to, with your role in each. Returns `{ items, nextCursor }`: the partners are in `items` (empty for everyone else). A page at a time (`limit` and `cursor`; 50 unless you say otherwise). ```typescript let page = await partners.admin.list() while (page.nextCursor) page = await partners.admin.list({ cursor: page.nextCursor }) ```

**get**(partnerId: string) → `Promise<Partner>`
One partner (owners also see its members).

**claimSets**(partnerId: string, options: ListOptions = {}) → `Promise<ListResult<PartnerClaimSet>>`
The partner's claim sets. Returns `{ items, nextCursor }`: the sets are in `items`. A page at a time (`limit` and `cursor`; 50 unless you say otherwise). ```typescript let page = await partners.admin.claimSets(partnerId) while (page.nextCursor) page = await partners.admin.claimSets(partnerId, { cursor: page.nextCursor }) ```

**getClaimSet**(claimSetId: string, params: { partnerId: string }) → `Promise<PartnerClaimSet>`
One of the partner's claim sets.

**createClaimSet**(named: { partnerId: string } & PartnerClaimSetInput) → `Promise<PartnerClaimSet>`
A new claim set for the partner, on one of its tap domains (owners and admins).

**resolveTags**(params: { partnerId: string } & { uid?: string; code?: string }) → `Promise<ListResult<PartnerTagHit>>`
Find a tag across the partner's sets by its chip UID (8 or 14 hex) or its code (printed or bare). Returns `{ items, nextCursor }`: `items` has one hit for each of the partner's sets the tag is in (usually one; none if the tag isn't the partner's). Never returns keys. A look-up is never paged: every hit comes back in the one answer. ```typescript const { items: hits } = await partners.admin.resolveTags({ partnerId, uid: '04A1B2C3D4E5F6' }) ```

**tagAttempts**(params: { partnerId: string; uid: string } & ListOptions) → `Promise<ListResult<ClientErrorEvent>>`
What phones reported about one chip (errors.admin.report with entityType 'tag'), newest first: a tag that failed to program or register, with the host's NFC log in context. For a chip in the partner's sets, or attempts that named one of them. Returns `{ items, nextCursor }`: the latest reports are in `items` (ten unless `limit` says otherwise); `cursor` is the previous page's `nextCursor`. ```typescript const { items: attempts } = await partners.admin.tagAttempts({ partnerId, uid: '04A1B2C3D4E5F6', limit: 20 }) ```

### payments

**config**(params: { collectionId: string }) → `Promise<PaymentsPublicConfig>`
Can this business take payments, and what Stripe.js needs. `ready` is false until the business has connected Stripe in Studio → Payments. ```typescript const cfg = await payments.config({ collectionId }) if (cfg.ready) stripePromise = loadStripe(cfg.publishableKey!, { stripeAccount: cfg.accountId! }) ```

**createIntent**(params: { collectionId: string } & PaymentIntentInput) → `Promise<PaymentIntentResult>`
Start an in-page payment on the business's account. Confirm it in the page with Stripe.js, using the returned publishable key AND account id (`loadStripe(publishableKey, { stripeAccount: accountId })`). `amount` is in minor units (500 = £5.00). The app must be installed in the collection. The browser decides the amount, so use this for pay-what-you-want (donations, tips). For a fixed price use a hosted checkout (`shop.checkout`), where the server prices it. ```typescript const pi = await payments.createIntent({ collectionId, appId: 'tap-to-donate', amount: 500, currency: 'GBP', email }) const stripe = await loadStripe(pi.publishableKey, { stripeAccount: pi.accountId }) // <Elements stripe={stripe} options={{ clientSecret: pi.clientSecret }}> … stripe.confirmPayment(…) ```

### payments.admin

**status**(named: { collectionId: string } & { appIds?: string[] }) → `Promise<PaymentsStatus>`
The business's payments account: connected, can take payments, can pay out. Pass `appIds` to see what SmartLinks takes from each.

**connect**(params: { collectionId: string } & PaymentsConnectInput) → `Promise<`
Stripe's page to connect (or finish connecting) the business's Stripe account. Send the person to `url`. The account is made the first time; every app shares it.

**disconnect**(params: { collectionId: string }) → `Promise<`
Stop using the business's Stripe account. SmartLinks forgets it (apps can no longer take payments until one is connected again); the Stripe account itself stays the business's own, with the payments already in it. Connecting again makes a new account.

**requestSetup**(params: { collectionId: string } & PaymentSetupRequestInput) → `Promise<PaymentSetupInput>`
Ask someone outside Studio (the finance team, the client a business was built for) to connect the business's Stripe account. SmartLinks emails them a link to a page that starts Stripe's set-up: no SmartLinks login, nothing else in reach. The link works for 7 days; a new request replaces it. The admin who sent it is emailed when it's done (naming the Stripe account) or if the person wasn't expecting it. Refused (409 ALREADY_CONNECTED) once payments are set up: disconnect first. ```typescript await payments.admin.requestSetup({ collectionId, email: 'finance@example.org', name: 'Sam' }) ```

**cancelSetupRequest**(params: { collectionId: string }) → `Promise<PaymentSetupInput | null>`
Cancel the waiting set-up request: its link stops working. → the request, or null when there was none.

**intents**(named: { collectionId: string } & PaymentListOptions) → `Promise<ListResult<PaymentRecord>>`
An app's in-page payments on the business's account, newest first (for reconciling): 100 a page unless you say, at most 500. Follow `nextCursor` for the rest.

**sync**(params: { collectionId: string } & PaymentSyncInput) → `Promise<PaymentSyncResult>`
Bring the app's payment records up to date from Stripe (payments made before payment records existed, or whose events never arrived). One Stripe page per call; call again with `next` while `hasMore`. The records are app records of type `payment`: read them with `app.records.list`.

**methods**(params: { collectionId: string }) → `Promise<PaymentMethodsResult>`
Every way to pay in the business's own Stripe settings: on, off or still switching on, and whether the business may change it. Also on `status().methods`.

**setMethods**(params: { collectionId: string; methods: PaymentMethodChoices }) → `Promise<PaymentMethodsChangeResult>`
Switch ways to pay on the business's Stripe account, from SmartLinks (nobody needs the business's Stripe login). Use it when an app's admin offers a method: switch it on in Stripe too. Turning Apple Pay or Google Pay on turns cards on as well. Check `notChanged`: Stripe can keep a method off (one SmartLinks' settings decide, or one the account can't use yet), with the reason to show. ```typescript const r = await payments.admin.setMethods({ collectionId, methods: { google_pay: 'on' } }) for (const m of r.notChanged) toast(`${m.name}: ${m.reason}`) ```

**registerDomain**(params: { collectionId: string; domain: string }) → `Promise<PaymentDomainResult>`
Let Apple Pay and Google Pay run on a site's own domain (smartlinks.app needs nothing).

### places.admin

**move**(named: { collectionId: string } & ({ to: string | null; items: PlaceMoveItem[]; note?: string }) → `void`
Move items (by membership), chips without an item (by membership) or containers (re-parented) into `to`, or out of every place with `to: null`. Each move leaves a history line on what moved. Up to 500 at a time.

### products

**get**(productId: string, params: { collectionId: string }) → `Promise<Product>`
One product, as a visitor sees it (public). The business's own view, with the fields visitors don't get, is `products.admin.get`.

**list**(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> }) → `void`
The products in a collection, a page at a time. For searching, filtering and sorting use `products.search`. as full values instead of their keys ```typescript let page = await products.list({ collectionId, limit: 50 }) while (page.nextCursor) { page = await products.list({ collectionId, limit: 50, cursor: page.nextCursor }) } // Admin, with full facet values const { items } = await products.admin.list({ collectionId, expand: ['facets'] }) ```

**search**(params: { collectionId: string } & Omit<ProductSearchOptions, 'includeDeleted'>) → `Promise<ListResult<Product> &`
Search products in a collection: free text, the product filters, sorting and paging. Public by default; `products.admin.search` is the same call as the business. POST /public/collection/:collectionId/products/search and the other filters in `filter`, plus `limit` (default 50) and `cursor` for paging authenticated admin context). Defaults to `false`, which targets the `/public` endpoint — consistent with `get`, `list`, and `listAssets`. for the next page (null on the last), how many match in all where the server counted, and `meta` (how the query was run) ```typescript // Public search (default) const { items, nextCursor, count } = await products.search({ collectionId, q: 'cabernet', limit: 20 }) // The next page: the same search with the cursor if (nextCursor) { await products.search({ collectionId, q: 'cabernet', limit: 20, cursor: nextCursor }) } // Newest first, created this month, active only, with full facet values await products.search({ collectionId, orderBy: [{ createdAt: 'desc' }], createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' }, filter: { status: ['active'] }, expand: ['facets'], }) // As the business await products.admin.search({ collectionId, q: 'cabernet' }) ```

**listAssets**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<Asset>>`
A product's assets (images, documents), a page at a time. ```typescript let page = await products.listAssets({ collectionId, productId, limit: 50 }) while (page.nextCursor) { page = await products.listAssets({ collectionId, productId, limit: 50, cursor: page.nextCursor }) } ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof products
  export function adminIf(isAdmin: boolean): typeof admin | typeof products
  export function adminIf(isAdmin: boolean): typeof admin | typeof products`
The admin functions or the public ones, by the `isAdmin` the host passed in: `products.adminIf(isAdmin).get(…)`. Always admin is `products.admin.get(…)`; always public is `products.get(…)`. Only functions both have can be called through it. It makes no request.

### products.admin

**get**(productId: string, params: { collectionId: string }) → `Promise<AdminProduct>`
{@link products.get} through the admin route.

**list**(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> }) → `void`
{@link products.list} through the admin route.

**search**(params: { collectionId: string } & ProductSearchOptions) → `Promise<ListResult<AdminProduct> &`
{@link products.search} through the admin route.

**listAssets**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<AdminAsset>>`
{@link products.listAssets} through the admin route.

**create**(params: { collectionId: string } & ProductInput) → `Promise<AdminProduct>`
Create a product (admin only).

**update**(productId: string, params: { collectionId: string } & ProductUpdateInput) → `Promise<AdminProduct>`
Change a product (admin only). **Replaces:** `data` and `admin` are each replaced whole by the one you send. To change one key, send the whole object back: `data: { ...product.data, colour: 'red' }`.

**remove**(productId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a product (admin only).

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on products (admin only): `where`, `orderBy`, `select`, `count`, `groupBy`, `aggregates` and `expand`, the same as on every resource that has `query` (docs/standard-query.md). For free text and the product filters visitors use, see `products.search`. POST /admin/collection/:collectionId/products/query Until 3.0.0-alpha.13 this name was the search. A call that still passes the search's own words (`q`, `filter`, `includeDeleted`, `createdAt`, `updatedAt`) throws before anything is sent. Fields: id, name, description, sku, gtin, schemaType, status, sortOrder, createdAt, updatedAt, facets. Facets are filtered by key: the facet by its key or name, the value by its key or name. ```typescript await products.admin.query({ collectionId, where: { facets: { brand: 'Breville', category: { in: ['Toasters', 'Kettles'] } }, status: 'active' }, select: ['id', 'name', 'sku'], count: true, }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a products standard query can use: its fields and what each can filter, sort, group or total. GET /admin/collection/:collectionId/products/query

**clone**(productId: string, params: { collectionId: string; data?: Record<string, JsonValue> }) → `Promise<AdminProduct>`
Make a new product as a copy of this one, without its GTINs; `data.newProductId` chooses the copy's id (admin only).

**refresh**(productId: string, params: { collectionId: string }) → `Promise<`
Does nothing now (admin only). It used to re-read who owns the product's items from a blockchain, and that look-up is switched off, so the route only answers `{ success: true }`. It never returned the product.

**listSerials**(params: { collectionId: string; productId: string; startIndex?: number; count?: number }) → `Promise<string[]>`
Serial codes for a product: `count` of them, starting at `startIndex` (admin only).

**getBySerial**(codeId: string, params: { collectionId: string; productId: string }) → `Promise<number | null>`
Look up a serial code on a product. Null when the code isn't one of the product's (admin only).

### proofs

**get**(proofId: string, params: { collectionId: string; productId: string; include?: string[] }) → `Promise<Proof>`
Retrieves a single Proof by Collection ID, Product ID, and Proof ID. Both public and admin endpoints now include productId in the path.

**list**(params: { collectionId: string } & (ListOptions & { expand?: Array<'product'> }) → `void`
List all Proofs for a Collection, a page at a time. GET /public/collection/:collectionId/proof ```typescript let page = await proofs.list({ collectionId, limit: 50, expand: ['product'] }) while (page.nextCursor) { page = await proofs.list({ collectionId, limit: 50, expand: ['product'], cursor: page.nextCursor }) } ```

**updateValues**(proofId: string, params: { collectionId: string; productId: string; values: ProofValuesUpdateInput }) → `Promise<Proof>`
Owner self-service update of a proof's owner-writable data. PUT /public/collection/:collectionId/product/:productId/proof/:proofId/values The public counterpart to admin `update` — the current OWNER (or a collection admin) editing their own proof, no admin credentials required. Only owner-writable zones are honoured (see {@link ProofValuesUpdateInput}): ```ts proofs.updateValues(proofId, { collectionId, productId, values: { colour:   'blue',            // → proof.values.colour   (public) owner:    { warranty: '2y' }, // → proof.values.owner    (owner-scoped) personal: { nickname: 'Bo' }, // → proof.values.personal[callerUid] (private, own slot only) }, }) ``` `personal` always targets the caller's OWN slot — you cannot write another user's personal data, even as an admin. Object zones deep-merge (owner/personal merge field-by-field), so you can change one field without wiping the rest. Business-only zones (`data`/`admin`/`private`) are not writable here — use the admin `update` for those. **Merges:** `owner` and `personal` inside `values` are merged into the stored ones, key by key (one level). Any other key in `values` replaces the stored value for that key, and keys you leave out are kept.

**claim**(proofId: string, params: { collectionId: string; productId: string } & ProofClaimInput) → `Promise<Proof>`
Claim a proof for a product using a proof ID (serial number, NFC tag, etc.). PUT /public/collection/:collectionId/product/:productId/proof/:proofId/claim What the claimer fills in goes under `data`; a field beside it is not stored. A `proofs.get` of the same proof afterwards asks the server again, so it shows the new owner. ```typescript await proofs.claim(proofId, { collectionId, productId, data: { purchaseDate: '2026-02-17' } }) ```

**claimProduct**(params: { collectionId: string; productId: string } & ProofClaimInput) → `Promise<Proof>`
Claim a product without providing a proof ID. System auto-generates a unique serial number on-demand. Requires allowAutoGenerateClaims to be enabled on the collection or product. PUT /public/collection/:collectionId/product/:productId/proof/claim ```typescript const proof = await proofs.claimProduct({ collectionId: 'beauty-brand', productId: 'moisturizer-pro', data: { purchaseDate: '2026-02-17', store: 'Target' }, // what the claimer filled in: under `data` }); console.log('Auto-generated ID:', proof.id); ```

**createGrant**(params: { collectionId: string; productId: string; proofId: string } & GrantCreateOptions) → `Promise<ProofGrant>`
Create a share grant on a proof (owner / collection admin only). The returned grant includes `token` — the opaque bearer secret, available ONLY on this response. Embed it in a share link and hand recipients {@link redeemGrant} / {@link setGrantToken}.

**listGrants**(params: { collectionId: string; productId: string; proofId: string } & ListOptions) → `Promise<ListResult<ProofGrant>>`
List the active + past grants on a proof (owner / collection admin only), a page at a time. Tokens are never returned here. ```typescript const { items, nextCursor } = await proofs.listGrants({ collectionId, productId, proofId, limit: 50 }) ```

**revokeGrant**(grantId: string, params: { collectionId: string; productId: string; proofId: string }) → `Promise<void>`
Revoke a grant by id (owner / collection admin only). Takes effect immediately.

**redeemGrant**(proofId: string, params: { collectionId: string; productId: string; token: string } & RedeemGrantOptions) → `Promise<RedeemGrantResult>`
Redeem a grant token (anonymous or signed-in). Records the redemption and returns the granted scope, or — for a `verify_owner` grant — an ownership assertion (never the account). After redeeming, call {@link setGrantToken} so subsequent data requests carry the token.

**transfer**(proofId: string, params: { collectionId: string; productId: string } & TransferProofOptions) → `Promise<TransferProofResult>`
Start a push transfer of a proof (current owner / collection admin only). Directed — hand it to a named recipient who then calls {@link acceptTransfer}: ```ts await proofs.transfer(proofId, { collectionId, productId, toEmail: 'buyer@example.com' }) ``` Open release — make the proof claimable by anyone: ```ts await proofs.transfer(proofId, { collectionId, productId, release: true }) ``` Send comms by naming templates per role (server decides who receives each): ```ts await proofs.transfer(proofId, { collectionId, productId, toEmail: 'buyer@example.com', comms: { recipient: { templateId: 'transfer-incoming', props: { note: 'Enjoy!' } }, sender:    { templateId: 'transfer-sent' }, }, }) ``` Direct to an SMS recipient by phone (E.164) and notify them by text: ```ts await proofs.transfer(proofId, { collectionId, productId, toPhone: '+14155551234', comms: { recipient: { templateId: 'transfer-incoming', channel: 'sms' } }, }) ```

**acceptTransfer**(proofId: string, params: { collectionId: string; productId: string } & TransferOptions) → `Promise<`
Accept a directed transfer (the named recipient only). Completes the ownership move — the proof's `userId` becomes the caller and the previous owner's private data and share grants are cleared/voided.

**declineTransfer**(proofId: string, params: { collectionId: string; productId: string } & TransferOptions) → `Promise<`
Turn down a directed transfer: it isn't theirs, or they don't want it. For the person it is for, by the same rule as {@link acceptTransfer}. The proof stays with its owner, who can hand it over again. Comms role: `sender`.

**cancelTransfer**(proofId: string, params: { collectionId: string; productId: string } & TransferOptions) → `Promise<`
Cancel a pending push transfer (current owner / collection admin only).

**getTransfer**(proofId: string, params: { collectionId: string; productId: string }) → `Promise<`
Get the active transfer/status for a proof (owner, collection admin, or the named recipient). Returns `{ transfer: null }` when nothing is in flight.

**listWaiting**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<WaitingTransfer>>`
The transfers waiting for the signed-in person in this collection: ones that name them, and ones that wait for an email or phone their login has proven. Accept each with {@link acceptTransfer}, or turn it down with {@link declineTransfer}. The person must have signed in to this collection: a session made at another one is refused (403 `SIGN_IN_HERE`), whether or not anything waits. GET /public/collection/:collectionId/proof/transfers/waiting ```typescript const { items } = await proofs.listWaiting({ collectionId }) for (const t of items) await proofs.acceptTransfer(t.proofId, { collectionId, productId: t.productId! }) ```

**listSent**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<WaitingTransfer>>`
The directed transfers the signed-in person has started that nobody has accepted yet. Until someone does, the proof is still theirs and still in their own list. Never says who a transfer is for. GET /public/collection/:collectionId/proof/transfers/sent

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof proofs
  export function adminIf(isAdmin: boolean): typeof admin | typeof proofs
  export function adminIf(isAdmin: boolean): typeof admin | typeof proofs`
The admin functions or the public ones, by the `isAdmin` the host passed in: `proofs.adminIf(isAdmin).get(…)`. Always admin is `proofs.admin.get(…)`; always public is `proofs.get(…)`. Only functions both have can be called through it. It makes no request.

### proofs.admin

**get**(proofId: string, params: { collectionId: string; productId: string; include?: string[] }) → `Promise<AdminProof>`
{@link proofs.get} through the admin route.

**query**(params: { collectionId: string } & StandardQuery) → `Promise<QueryResult>`
The standard query on proofs (admin only): filter, sort, page, count and total a collection's proofs in one call, and follow a proof to its `product` and its `owner` (the owner's contact). POST /admin/collection/:collectionId/proof/query Fields: id, productId, userId (the owner's login id), batchId, variantId, lotId, status, claimable, createdAt, updatedAt. A proof's own values are not returned by this call. ```typescript // How many people own each product await proofs.admin.query({ collectionId, where: { userId: { isNull: false } }, groupBy: ['productId'], aggregates: { owners: { countDistinct: 'userId' } }, }) // The most recent owner of a product, with their name await proofs.admin.query({ collectionId, where: { productId: 'toaster', userId: { isNull: false } }, orderBy: [{ createdAt: 'desc' }], limit: 1, expand: { owner: ['firstName', 'lastName', 'email'] }, }) ```

**queryFields**(params: { collectionId: string }) → `Promise<QueryDescription>`
What a proofs query can use: its fields, what each can filter, sort, group or total, and its links. GET /admin/collection/:collectionId/proof/query

**create**(params: { collectionId: string; productId: string } & ProofInput) → `Promise<AdminProof>`
Create a proof for a product (admin only). POST /admin/collection/:collectionId/product/:productId/proof Pass the proof's content in a `proof` block, keyed by zone (see {@link ProofWrite}): ```ts proofs.admin.create({ collectionId, productId, proof: { values: { colour: 'red' },   // public + owner readable, owner + admin writable data:   { serialNo: 1001 },  // public + owner readable, ADMIN-only writable admin:  { costPrice: 4.20 }, // admin-only }, claimable: true, }) ``` Note: a top-level `data`/`admin` on the request body is legacy — top-level `data` gets folded into the values bag, so use `proof.data` for `proof.data`.

**update**(proofId: string, params: { collectionId: string; productId: string } & ProofUpdateInput) → `Promise<AdminProof>`
Update a proof for a product (admin only). PUT /admin/collection/:collectionId/product/:productId/proof/:proofId Pass the fields to change **at the root**, keyed by zone (see {@link ProofWrite}): ```ts proofs.admin.update(proofId, { collectionId, productId, data:   { serialNo: 1002 },   // → proof.data (admin-only writable) values: { colour: 'blue' },   // → proof.values }) ``` Object zones deep-merge, so you can change one field without wiping the rest.

**remove**(proofId: string, params: { collectionId: string; productId: string }) → `Promise<Deleted>`
Delete a proof for a product (admin only). DELETE /admin/collection/:collectionId/product/:productId/proof/:proofId

**listByUser**(params: { collectionId: string; userId: string } & ListOptions) → `Promise<ListResult<AdminProof>>`
Get proofs for a user in a collection (admin only), a page at a time. GET /admin/collection/:collectionId/proof/findByUser/:userId ```typescript let page = await proofs.admin.listByUser({ collectionId, userId, limit: 50 }) while (page.nextCursor) page = await proofs.admin.listByUser({ collectionId, userId, limit: 50, cursor: page.nextCursor }) ```

**listByProduct**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<AdminProof>>`
Get proofs for a product (admin only), a page at a time. GET /admin/collection/:collectionId/product/:productId/proof ```typescript let page = await proofs.admin.listByProduct({ collectionId, productId, limit: 50 }) while (page.nextCursor) page = await proofs.admin.listByProduct({ collectionId, productId, limit: 50, cursor: page.nextCursor }) ```

**listForProduct**(params: { collectionId: string; productId: string } & ProofFindOptions) → `Promise<ListResult<AdminProof>>`
Find proofs for a product (admin only): the newest ones, `limit` at a time (default 100), or the proofs matching `filterBy`. `expand: ['assets']` attaches each proof's assets. Pass `nextCursor` back as `cursor` for the next page. For counting and sorting a collection's proofs use `proofs.admin.query`. POST /admin/collection/:collectionId/product/:productId/proof/find ```typescript const { items, nextCursor } = await proofs.admin.listForProduct({ collectionId, productId, limit: 50, expand: ['assets'] }) const red = await proofs.admin.listForProduct({ collectionId, productId, filterBy: [{ field: 'values.colour', value: 'red' }] }) ```

**listByBatch**(params: { collectionId: string; productId: string; batchId: string } & ListOptions) → `Promise<ListResult<AdminProof>>`
Get proofs for a batch (admin only), a page at a time. GET /admin/collection/:collectionId/product/:productId/batch/:batchId/proof ```typescript let page = await proofs.admin.listByBatch({ collectionId, productId, batchId, limit: 50 }) while (page.nextCursor) { page = await proofs.admin.listByBatch({ collectionId, productId, batchId, limit: 50, cursor: page.nextCursor }) } ```

**migrate**(proofId: string, params: { collectionId: string; productId: string } & { targetProductId: string }) → `Promise<AdminProof>`
Migrate a proof to a different product within the same collection (admin only). Because the Firestore ledger document ID is `{productId}-{proofId}`, a proof cannot simply be re-assigned to another product by updating a field — the document must be re-keyed. This endpoint handles that atomically: 1. Reads the source ledger document (`{sourceProductId}-{proofId}`). 2. Writes a new document (`{targetProductId}-{proofId}`) with `productId` and `proofGroup` updated. The short `proofId` (nanoid) is unchanged. 3. Writes a migration history entry to the new document's `history` subcollection (snapshot of the original proof + migration metadata). 4. Copies all subcollections — `assets`, `attestations`, `history` — from the old document to the new one. 5. Deletes the old subcollections and then the old document. Repeated migrations are safe — each one appends a history record; no migration metadata is stored on the proof document itself. ```typescript const migrated = await proofs.admin.migrate('proof_abc', { collectionId: 'coll_123', productId: 'prod_old', targetProductId: 'prod_new', }) console.log(migrated.productId) // 'prod_new' ```

### publicAccess

**get**(named: { collectionId: string }) → `Promise<PublicAccessView>`
The level of every kind of data for this business. Anyone may read it, so a page can tell before it loads anything whether to show sign-in. It never says who is on the team. ```typescript const { levels } = await publicAccess.get({ collectionId }) if (levels.items !== 'anyone' && levels.items !== 'link' && !signedIn) showSignIn() ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof publicAccess
  export function adminIf(isAdmin: boolean): typeof admin | typeof publicAccess
  export function adminIf(isAdmin: boolean): typeof admin | typeof publicAccess`
The admin functions or the public ones, by the `isAdmin` the host passed in: `publicAccess.adminIf(isAdmin).get(…)`. Always admin is `publicAccess.admin.get(…)`; always public is `publicAccess.get(…)`. Only functions both have can be called through it. It makes no request.

### publicAccess.admin

**get**(named: { collectionId: string }) → `Promise<AdminPublicAccessView>`
The levels, with what only the business sees: the user groups that count as its team, the starting point it last saved, and whether it has saved a choice at all (`saved: false`: every kind is `anyone`).

**set**(named: { collectionId: string } & PublicAccessInput) → `Promise<PublicAccessSetting>`
Save who the public API answers. The whole setting is stored, every kind written out, and comes back. A level or kind the server doesn't know is refused: 400 `INVALID_PUBLIC_ACCESS`. ```typescript // A cask can be scanned and its places opened by id; nobody outside the team can list them. await publicAccess.admin.set({ collectionId, groups: { places: 'link', people: 'team' } }) // An internal system: nothing answers the public. await publicAccess.admin.set({ collectionId, preset: 'internal' }) ```

### publicClient

**agentRun**(params: { collectionId: string } & PublicAgentRunInput) → `Promise<AgentRunResult>`
Public agent loop — run the orchestration-neutral tool loop on the consumer surface. Exposes an app's PUBLIC server functions (`agent.tool:true`, `visibility:'public'`) to a consumer assistant; built-in tools are opt-in by explicit `server_tools[]` allowlist only. The caller runs as the signed-in consumer ('owner', send the authKit bearer) or anonymous ('public'). POST /public/collection/:collectionId/ai/agent/run

**getSession**(sessionId: string, params: { collectionId: string }) → `Promise<Session>`
Get session history

**clearSession**(sessionId: string, params: { collectionId: string }) → `Promise<Deleted>`
Clear session history

**getRateLimit**(params: { collectionId: string; userId: string }) → `Promise<RateLimitStatus>`
Check rate limit status

### publicClient.sessions

**create**(params: { collectionId: string } & (AiSessionCreate & { scope?: 'owner' | 'public' }) → `void`
Start a saved assistant conversation for a visitor. `scope: 'public'` (the default) needs no sign-in: whoever holds the id can read and add to it. `scope: 'owner'` ties it to the signed-in person, and only they can read, add to or remove it.

**list**(named: { collectionId: string } & ({ appId?: string } & ListOptions) → `void`
List the signed-in consumer's own ('owner') sessions (50 a page, at most 200) — requires an authKit bearer.

**get**(id: string, params: { collectionId: string }) → `Promise<AiSession>`
One of the visitor's own assistant sessions (public).

**append**(id: string, params: { collectionId: string; items: ResponseInputItem[] } & { usage?: Record<string, any> }) → `Promise<AiSession>`
Add items to a visitor's assistant session (public).

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Archive one of the visitor's own sessions. An `owner` session needs that person's sign-in; a `public` one needs only its id. An archived session no longer appears in `list` and `get` answers not found.

### qr

**resolveShortCode**(params: { shortId: string; code: string }) → `Promise<QrShortCodeLookupResult>`
Resolve a short code to related resource identifiers.

### rateLimit

**reset**(params: { collectionId: string; userId: string }) → `Promise<`
Reset rate limit for a user

### realtime

**channel**(name: string, scope: RealtimeScope & { appId: string }) → `void`
One of your app's declared channels (manifest `realtime.channels`). ```ts const draw = realtime.channel("draw", { collectionId, appId }) const off = draw.subscribe("status", (m) => setStatus(m.data)) await draw.publish("status", { phase: "spinning" }) // if the channel lets this viewer publish ```

**onChange**(params: { collectionId: string; where?: RealtimeChangeFilter }, onChangeFn: (change: RealtimeChangeEvent) → `void`
Something changed: refetch it. IDs only — never data. Admins of the collection see every change; everyone else sees changes to public things (public app records, products). Filter by `type` ('product' | 'proof' | 'asset' | 'record' | 'collection' | 'collection.apps' | 'settings'), `id`, `appId`, `recordType`, `productId`, `proofId`, all under `where`. No `where` hears every change. A change with no `id` means many things of that type changed (an import): a `{ type, id }` filter hears it too, so check `change.id` before assuming it is yours. ```ts const off = realtime.onChange({ collectionId, where: { type: "record", appId, recordType: "entry" } }, () => refetch()) ```

**onStaffChange**(params: { collectionId: string; appId: string; where?: RealtimeChangeFilter }, onChangeFn: (change: RealtimeChangeEvent) → `void`
Something this APP works on changed: one of its work orders, a container or stock it moved, or one of its own records. For the people who use the app, admins or not: someone hears these when they are in one of the app's user groups (the ones its server functions are limited to, or `realtime.staff` in its manifest), and so does a collection admin. IDs only — refetch through your own API. Types: 'workOrder' (`id`, `appId`), 'container' (`id`, `kind` = its container type), 'stock' (`id` = the container, `productId`), 'record' (`id`, `recordType`). Filter with `where`, as with `onChange`; no `where` hears them all. The `appId` beside `collectionId` is the app whose people are listening; an `appId` inside `where` narrows to changes that name that app. ```ts // A production app's screens refetch when anything on the floor changes. useEffect(() => realtime.onStaffChange({ collectionId, appId }, () => queryClient.invalidateQueries()), [collectionId, appId]) ```

**onMine**(params: { collectionId: string }, onMessage: (msg: RealtimeMessage) → `void`
Messages for the signed-in person only (e.g. "scan" — a tag they just scanned on another device).

### research.admin

**fetch**(params: { collectionId: string } & ResearchFetchInput) → `Promise<ResearchFetchResult>`
Fetch + extract a web page: clean markdown, page metadata, and any schema.org JSON-LD (filtered by `type` when given). Firecrawl-primary, cached per collection. POST /admin/collection/:collectionId/research/fetch

### secrets.admin

**setValue**(name: string, params: { collectionId: string; value: string } & AppSecretOptions) → `Promise<SetSecretResult>`
Save this app's secret `name` on the collection (create or replace) — what the app's server functions read with `ctx.secrets.get(name)` (declare `secrets:<name>` in the manifest). Call it from your admin screen as a collection admin. Write-only: returns `{ ref: name, hint }`, never the value. PUT /app/:appId/secrets/:name

**listOwn**(params: { collectionId: string } & AppSecretOptions) → `Promise<ListResult<SecretMeta>>`
This app's secrets on the collection: names + masked hints (never values). Returns `{ items, nextCursor }`: the secrets are in `items`, each `ref` being the name you saved it under. The list is not paged, so `nextCursor` is always `null`. GET /app/:appId/secrets ```typescript const { items } = await secrets.admin.listOwn({ collectionId: 'coll_123' }) // items: [{ ref: 'shop-api-key', hint: '••••1234', ... }] ```

**removeOwn**(name: string, params: { collectionId: string } & AppSecretOptions) → `Promise<Deleted>`
Delete this app's secret `name`. DELETE /app/:appId/secrets/:name

**list**(params: { collectionId: string } & SecretListOptions) → `Promise<ListResult<SecretMeta>>`
List secrets as refs + masked hints + metadata (never values). Returns `{ items, nextCursor }`: the secrets are in `items`, newest first. The list is not paged, so `nextCursor` is always `null`. `purpose` narrows it to one purpose. GET /secrets ```typescript const { items } = await secrets.admin.list({ collectionId: 'coll_123', purpose: 'integration' }) ```

**create**(params: { collectionId: string } & SetSecretInput) → `Promise<SetSecretResult>`
Create a collection secret with a GENERATED ref. POST /secrets → { ref, hint }. Store the ref on a flow. For a secret your app's server functions read by name, use `put` instead.

**get**(ref: string, params: { collectionId: string }) → `Promise<SecretMeta>`
Metadata for one secret (never the value). GET /secrets/:ref

**rotate**(ref: string, params: { collectionId: string } & SetSecretInput) → `Promise<SetSecretResult>`
Rotate/update a secret's value (and optionally name/purpose). PUT /secrets/:ref → { ref, hint }

**remove**(ref: string, params: { collectionId: string }) → `Promise<Deleted>`
Soft-delete a secret. DELETE /secrets/:ref

### segments.admin

**create**(params: { collectionId: string } & (Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>) → `void`
Create a segment: a saved rule that picks out contacts (admin only).

**list**(params: { collectionId: string } & SegmentListOptions) → `Promise<ListResult<SegmentRecord>>`
The collection's segments, a page at a time. Filter by the app that owns them (`appId`) or by `filterType`. ```typescript let page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50 }) page.items // SegmentRecord[] while (page.nextCursor) page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50, cursor: page.nextCursor }) ```

**get**(id: string, params: { collectionId: string }) → `Promise<SegmentRecord>`
One segment by id (admin only).

**update**(id: string, params: { collectionId: string } & (Partial<Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>>) → `void`
Change a segment: only the fields given (admin only).

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a segment (admin only).

**calculate**(id: string, params: { collectionId: string }) → `Promise<SegmentCalculateResult>`
Work out afresh which contacts a segment matches (admin only).

**recipients**(params: { collectionId: string; id: string } & ListOptions) → `Promise<RecipientsResult>`
The contacts in a segment, a page at a time. `count` is how many there are in all. ```typescript const page = await segments.admin.recipients({ collectionId: 'coll_123', id: 'seg_1', limit: 100 }) page.items      // Contact[] page.count      // total in the segment page.nextCursor // pass back as `cursor` for the next page; null on the last ```

### serviceAccounts.admin

**list**(params: { collectionId: string } & ListOptions) → `Promise<ServiceAccountList>`
The service accounts that work on this collection — its own (`home: true`, with `alsoOn`) and other collections' (`home: false`, with `homeCollection`) — never their keys, and the access levels that can be given (`access`). A page at a time (`limit` and `cursor`; 50 unless you say otherwise). GET /service-accounts ```typescript let page = await serviceAccounts.admin.list({ collectionId: 'coll_123' }) page.items  // ServiceAccount[] page.access // ["User", "Reporter", "Assigner", "Admin"] while (page.nextCursor) page = await serviceAccounts.admin.list({ collectionId: 'coll_123', cursor: page.nextCursor }) ```

**create**(params: { collectionId: string } & ServiceAccountInput) → `Promise<ServiceAccountCreateResult>`
Make a service account → `{ serviceAccount, key }`. Show the key once — it can't be read again. You can't give it more access than you have. POST /service-accounts

**update**(id: string, params: { collectionId: string } & ServiceAccountUpdateInput) → `Promise<ServiceAccount>`
Rename it (home collection only) and/or change its access on this collection. PUT /service-accounts/:id

**newKey**(id: string, params: { collectionId: string }) → `Promise<ServiceAccountKeyResult>`
Give it a new key → `{ key }` (shown once; home collection only); the old key stops working within a minute. POST /service-accounts/:id/key

**addTo**(id: string, params: { collectionId: string; otherCollectionId: string; access: ServiceAccountAccess }) → `Promise<ServiceAccount>`
Let it work on another collection too, or change its access there. Call on its home collection; you must be an admin of `input.collectionId` as well, and can't give more access than you have there. POST /service-accounts/:id/collections

**removeFrom**(id: string, params: { collectionId: string; otherCollectionId: string }) → `Promise<`
Stop it working on `otherCollectionId` (call on its home collection). DELETE /service-accounts/:id/collections/:otherId

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
On its home collection: delete it — its key stops working and its access is removed everywhere. On another collection it works on: remove it from that collection only. DELETE /service-accounts/:id

### sessions

**stats**(params: { collectionId: string }) → `Promise<SessionStatistics>`
Get session statistics

**create**(params: { collectionId: string } & AiSessionCreate) → `Promise<AiSession>`
Persisted AI assistant sessions (admin scope) — durable conversation history for admin/host assistants. Create one, then either append your turns explicitly, OR pass its `id` as `session_id` to `ai.chat.responses.admin.create` and the server threads prior turns into the input and persists the new turn automatically (works with `server_tools`).

**list**(named: { collectionId: string } & ({ appId?: string } & ListOptions) → `void`
List sessions, most-recently-active first (optionally filtered by app): 50 a page, at most 200.

**get**(id: string, params: { collectionId: string }) → `Promise<AiSession>`
Get one session, including its full transcript.

**append**(id: string, params: { collectionId: string; items: ResponseInputItem[] } & { usage?: Record<string, any> }) → `Promise<AiSession>`
Append Responses items (input/output/tool) to a session — the manual-persistence path.

**remove**(id: string, params: { collectionId: string }) → `Promise<Deleted>`
Admin. Archive a session. It no longer appears in `list`, and `get` answers not found.

### shop

**config**(params: { collectionId: string }) → `Promise<ShopPublicConfig>`
What a shop front shows: currency, the seller's details (UK law: shown before paying), shipping rates, policies, and `ready` (false until the shop can take payments).

**products**(named: { collectionId: string } & ShopProductsOptions) → `Promise<ShopProductList>`
What is for sale, in the shop's currency, with stock (`inStock`, `available`) and whether the buyer must sign in first (`needsSignIn`: a proof or access goes to an account). A page at a time: page with `limit` (50 unless you say) and `cursor`. The shop's `currency` and its `categories` (with how many products each has) come beside the list. Pass `productIds` for just those products. Browsing: filter with `category`, search with `q`, order with `orderBy` (`amount`, `createdAt` or `name`; the seller's own order when left out). ```typescript let page = await shop.products({ collectionId, category: 'gifts', q: 'lavender', orderBy: [{ amount: 'asc' }], limit: 50 }) page.items.map((p) => `${p.name}: ${formatMoney(p.amount, p.currency)}${p.inStock ? '' : ' (sold out)'}`) while (page.nextCursor) page = await shop.products({ collectionId, limit: 50, cursor: page.nextCursor }) ```

**product**(productId: string, params: { collectionId: string }) → `Promise<ShopProductPage>`
A product's own page: its name, full description, all its pictures, and the options a buyer chooses from (each with its price and stock). Put one in the basket as `{ productId, variantId }`. ```typescript const { product, options } = await shop.product('farm-tee', { collectionId }) // options: [{ variantId: 'S', variantName: 'Small', amount: 1500, inStock: true }, …] ```

**notifyWhenBack**(productId: string, params: { collectionId: string; variantId?: string | null; email?: string; pageUrl?: string }) → `Promise<ShopNotifyResult>`
"Tell me when it's back": on something sold out (a product, or one of its options), the buyer leaves their email; when the shop has it again they get one email (the Shop's "Back in stock" email, on `stock.back`). Asking again while waiting changes nothing. `pageUrl` (the page they're on, on the site's own addresses) is the link in the email. ```typescript const r = await shop.notifyWhenBack('farm-tee', { collectionId, variantId: 'M', email, pageUrl: location.href }) if (r.inStock) refresh() // it came back meanwhile ```

**checkout**(params: { collectionId: string } & ShopCheckoutInput) → `Promise<ShopCheckoutResult>`
Start paying: the server prices the basket, holds the stock and returns Stripe's checkout page. Send the buyer to `checkoutUrl`. Signed-in buyers' orders are theirs (`shop.myOrders`). ```typescript const { checkoutUrl } = await shop.checkout({ collectionId, lines: [{ productId: 'soap', quantity: 2 }], shippingRateId: 'std', successUrl: `${location.origin}/thanks`,   // ?session_id= is added cancelUrl: `${location.origin}/basket`, }) location.href = checkoutUrl ``` With `discountCode`, a code that leaves nothing to pay makes a free order: it is confirmed at once, `free` is true and `checkoutUrl` is your success page (`session_id=free_…`). `DIGITAL_CONSENT_REQUIRED`, `INVALID_INPUT` (e.g. a return page on another site), `PAYMENT_UNAVAILABLE` (nothing was charged), the `DISCOUNT_*` codes of `checkDiscount`, `DISCOUNT_CHANGED`, `NOT_DELIVERED_THERE`, and for a free order `EMAIL_REQUIRED`, `ADDRESS_REQUIRED`

**checkDiscount**(params: { collectionId: string; code: string; lines: ShopCheckoutInput['lines']; shippingRateId?: string; shipTo?: string; email?: string }) → `Promise<ShopDiscountQuote>`
The basket's "Apply": what a discount code takes off this basket, before paying. Nothing is held; the checkout checks the code again. Pass `email` (or have the buyer signed in) for a once-per-customer code. ```typescript try { const q = await shop.checkDiscount({ collectionId, code: 'SUMMER10', lines, shippingRateId: 'std' }) show(`${q.code}: ${shop.formatMoney(q.discount, q.currency)} off`)       // then checkout({ …, discountCode: q.code }) } catch (e) { show(e.message)   // "This code has ended.", "Spend a little more to use this code."… } ``` `DISCOUNT_EMAIL_REQUIRED`, `DISCOUNT_MIN_SPEND` (`details.minSpend`), `DISCOUNT_NOT_APPLICABLE`

**orderBySession**(sessionId: string, params: { collectionId: string }) → `Promise<ShopBuyerOrder>`
The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL. Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly. `downloads` has links for bought files once it's paid.

**resolveOrder**(params: { collectionId: string; reference: string; email: string }) → `Promise<`
A guest's way back to their order: its number (as in their email) and the email they bought with. → `{ orderId, key }` for `shop.getOrder`. A wrong pair is `NOT_FOUND`, the same as no order; a few tries a minute.

**restoreBasket**(orderId: string, params: { collectionId: string; key: string }) → `Promise<ShopRestoredBasket>`
What an unfinished checkout held, from the "Finish your order" email's link (`restore` = the order id, `rkey` = its key, on your `basketUrl`), to put back in the basket on any device. Good for 14 days.

**feedUrl**(params: { collectionId: string; for?: 'google' | 'meta' | 'pinterest' }) → `string`
The shop's product feed: the address Google Merchant Center (free Shopping listings), Meta Commerce Manager (Facebook and Instagram shops) and Pinterest fetch on a schedule; `for` picks whose wording it uses. RSS with Google's product fields: posted goods only, one item per product or option, price and "was" price, in stock or not, GTIN, pictures, what the collection's apps know (brand, colour, size, material, specifications…), and a link to each product's page (`ShopSettings.feed`). Empty until the shop can take money. Public, like the shop front. It makes no request. ```ts const url = shop.feedUrl({ collectionId }) // paste into Merchant Center: Products → Add products → File → Scheduled fetch const meta = shop.feedUrl({ collectionId, for: 'meta' }) ```

**shippingCharge**(rate: ShopShippingRate, parcel: { items: number; weight: number }) → `number | null`
What a delivery option charges for a parcel, the server's own sum: `items` posted items, `weight` grams (each posted `ShopProduct.weight` × quantity). → minor units, or null when it's too heavy for the option's bands (don't offer it). Free delivery over a threshold is separate. It makes no request.

**getOrder**(orderId: string, params: { collectionId: string; key?: string }) → `Promise<ShopBuyerOrder>`
The order's own page, for its buyer: the order with its downloads, and what they can ask for (`aftercare`). Open it with its `key` (from the email's link or `resolveOrder`), or as its signed-in buyer without one. The seller's view of an order is `shop.admin.getOrder`. @throws `NOT_FOUND`

**requestChange**(orderId: string, params: { collectionId: string } & ShopOrderRequestInput) → `Promise<`
Ask the shop to cancel an order (nothing sent yet) or take something back (sent, within the return window). It goes on the order for the team, who refund it; nothing is paid back by this call. Asking again is `{ already: true }`. @throws `NOT_ALLOWED` (409, the reason in plain words), `NOT_FOUND`

**getReceipt**(orderId: string, params: { collectionId: string; key?: string }) → `Promise<ShopReceipt>`
The order's receipt: a VAT receipt (each line's VAT, the seller's VAT number) when the seller is VAT-registered, numbered in the shop's own sequence. With the order's `key`, or as its signed-in buyer. @throws `NOT_FOUND`

**setReceiptDetails**(orderId: string, params: { collectionId: string } & ShopReceiptDetailsInput) → `Promise<ShopReceipt>`
A business buyer's name, address and VAT number on the receipt, for a full VAT invoice. Empty `name` and `address` take them off. → the receipt. @throws `INVALID_INPUT`, `NOT_FOUND`

**myOrders**(named: { collectionId: string } & ListOptions) → `Promise<ListResult<ShopBuyerOrder>>`
The signed-in buyer's orders, newest first, with their download links, a page at a time. `count` is how many they have in all. ```typescript let page = await shop.myOrders({ collectionId, limit: 20 }) page.items // ShopBuyerOrder[] if (page.nextCursor) page = await shop.myOrders({ collectionId, limit: 20, cursor: page.nextCursor }) ```

**formatMoney**(amount: number, currency: string, locale?: string) → `string`
Format minor units as money, in the page's language unless `locale` says otherwise: `formatMoney(1299, 'EUR')` → "€12.99" in English, "12,99 €" in German. Zero-decimal currencies (JPY, KRW) are whole units: `formatMoney(1299, 'JPY')` → "¥1,299".

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof shop
  export function adminIf(isAdmin: boolean): typeof admin | typeof shop
  export function adminIf(isAdmin: boolean): typeof admin | typeof shop`
The admin functions or the public ones, by the `isAdmin` the host passed in: `shop.adminIf(isAdmin).getOrder(…)`. Always admin is `shop.admin.getOrder(…)`; always public is `shop.getOrder(…)`. Only functions both have can be called through it (`getOrder`, `getReceipt`). It makes no request.

### shop.admin

**settings**(params: { collectionId: string }) → `Promise<ShopSettingsView>`
The settings, what's still needed to take payments (`readiness`), and what SmartLinks takes (`fee`, read-only).

**updateSettings**(params: { collectionId: string } & ShopSettingsPatch) → `Promise<ShopSettingsView>`
Change settings: merged into what's stored; `shipping.rates` is replaced as a whole. **Merges:** the settings you send are merged into the stored ones at every depth, so send only what changes. `shipping` is the exception: it is replaced whole (its `zones` are kept when you send `shipping` without them).

**connect**(params: { collectionId: string } & { returnUrl: string; refreshUrl: string }) → `Promise<`
Connect the seller's Stripe account (a new one, set up on Stripe's own pages). Send the seller to `url`; Stripe brings them back to `returnUrl` (done or not: check `connectStatus`) or `refreshUrl` (the link ran out).

**connectStatus**(params: { collectionId: string }) → `Promise<ShopConnectStatus>`
Whether Stripe is connected, and whether it can take payments and pay out yet.

**listPrices**(named: { collectionId: string } & ShopPriceListOptions) → `Promise<ListResult<ShopPrice>>`
The shop's prices, a page at a time. Filter by product, currency, app, or whether it is on sale (`active`). `count` is how many match in all. ```typescript const { items, nextCursor, count } = await shop.admin.listPrices({ collectionId, productId: 'soap', active: true }) ```

**setPrice**(params: { collectionId: string } & ShopPriceInput) → `Promise<ShopPrice>`
Put a product (or variant) on sale, or change its price in that currency (one price per product per currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`

**updatePrice**(priceId: string, params: { collectionId: string } & ShopPriceUpdate) → `Promise<ShopPrice>`
Change a price: only the fields given (admin only).

**removePrice**(priceId: string, params: { collectionId: string }) → `Promise<Deleted>`
Take it off sale for good (or set `active: false` to pause).

**listDiscounts**(named: { collectionId: string } & ShopDiscountListOptions) → `Promise<ListResult<ShopDiscountCode>>`
Discount codes, a page at a time, with how many orders used each (`uses`) and how many checkouts are paying with it now (`paying`). Filter with `active`, search the code with `q`.

**getDiscount**(discountId: string, params: { collectionId: string }) → `Promise<ShopDiscountCode>`
One discount code by id (admin only).

**createDiscount**(params: { collectionId: string } & ShopDiscountCodeInput) → `Promise<ShopDiscountCode>`
Make a discount code: a percentage or an amount off (in the shop's currency), and/or free delivery; with an optional minimum spend, dates, use limit, once per customer, and products it is limited to. ```typescript await shop.admin.createDiscount({ collectionId, code: 'SUMMER10', percentOff: 10, endsAt: '2027-09-01', usageLimit: 100 }) await shop.admin.createDiscount({ collectionId, code: 'FREEPOST', freeDelivery: true, minSpend: 2000 }) ```

**updateDiscount**(discountId: string, params: { collectionId: string } & ShopDiscountCodeUpdate) → `Promise<ShopDiscountCode>`
Change a code; `{ active: false }` switches it off at once. @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN`

**removeDiscount**(discountId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a code no order has used. @throws `DISCOUNT_IN_USE` (switch it off instead)

**exportOrders**(params: { collectionId: string } & ShopOrderExportOptions) → `Promise<ShopOrderExport>`
Orders as a spreadsheet: one row per order (reference, date paid, customer, items, totals in pounds and pence, discount, VAT, refunds, delivery address). Save `csv` as `filename`. ```typescript const file = await shop.admin.exportOrders({ collectionId, from: '2026-10-01', to: '2026-12-31' }) const url = URL.createObjectURL(new Blob([file.csv], { type: file.contentType })) ```

**checkFeed**(params: { collectionId: string }) → `Promise<ShopFeedCheck>`
What would make the shop's marketplace listings better, before a marketplace says so: each problem with how many products have it and up to 50 of them. `needed` ones get a listing refused. May take a minute on a large shop. ```typescript const { problems } = await shop.admin.checkFeed({ collectionId }) problems.filter((p) => p.needed).map((p) => `${p.key}: ${p.total}`) // ['image: 3'] ```

**summary**(params: { collectionId: string; from?: string; to?: string }) → `Promise<ShopSummary>`
Sales at a glance: orders, sales, refunds, average order, items sold, every day's sales, the best sellers, and how many orders still have something to post. The last 30 days unless `from` / `to` (days, both included; at most 400). ```typescript const s = await shop.admin.summary({ collectionId }) `${s.orders} orders, ${shop.formatMoney(s.net, s.currency)} after refunds; ${s.toSend} to send` ```

**listStockLevels**(named: { collectionId: string } & ListOptions) → `Promise<ListResult<ShopStockLevel>>`
How many are left to sell of every product that tracks stock, with its low-stock level and how many buyers are `waiting` for it to come back. A page at a time (`limit`, `cursor`).

**listOrders**(named: { collectionId: string } & ShopOrderListOptions) → `Promise<ListResult<ShopAdminOrder>>`
Shop orders, newest first, a page at a time. Unpaid and expired checkouts are left out unless asked for. `count` is how many match in all. ```typescript let page = await shop.admin.listOrders({ collectionId, status: 'paid', limit: 50 }) page.items // ShopAdminOrder[] while (page.nextCursor) page = await shop.admin.listOrders({ collectionId, status: 'paid', limit: 50, cursor: page.nextCursor }) ```

**getOrder**(orderId: string, params: { collectionId: string }) → `Promise<ShopAdminOrder>`
One shop order by id, as the business sees it (admin only).

**ship**(orderId: string, params: { collectionId: string } & ShopShipInput) → `Promise<ShopAdminOrder>`
Send some or all of what's left, with tracking. The held stock leaves; the buyer's "shipped" email goes out if the shop has one. @throws `NOT_SHIPPABLE`, `NOTHING_TO_SHIP`

**refund**(orderId: string, params: { collectionId: string } & ShopRefundInput) → `Promise<ShopAdminOrder>`
Refund through Stripe: lines, shipping, a goodwill amount, or everything left. Unsent stock goes back; digital delivery is withdrawn. @throws `NOT_REFUNDABLE`, `NOTHING_TO_REFUND`

**markDelivered**(itemId: string, params: { collectionId: string; orderId: string } & { note?: string; reference?: string }) → `Promise<ShopAdminOrder>`
An app that delivers a line itself (`deliveryConfig.kind: 'app'`) says it's done.

**clearAttention**(orderId: string, params: { collectionId: string; index: number }) → `Promise<ShopAdminOrder>`
A note on the order (`attention[index]`, such as a buyer's request) is dealt with: it stops asking for a look.

**getReceipt**(orderId: string, params: { collectionId: string }) → `Promise<ShopReceipt>`
The order's receipt, as its buyer gets it (`shop.getReceipt`). @throws `NOT_FOUND` before it is paid

**cancelCheckout**(orderId: string, params: { collectionId: string }) → `Promise<ShopAdminOrder>`
Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING`

**importSale**(params: { collectionId: string } & ShopImportSaleInput) → `Promise<ShopImportSaleResult>`
Put imported products on sale: the sale side of a product import (moving a shop in). Call it after the products exist, with what the old shop knew: price, "was" price, options, stock, weight. Options are found by name or added as the product's variants; stock is SET to the count given (in the shop's stock place); running it again updates. At most 200 products a call. Amounts are minor units (1299 for £12.99), weight is grams.

### shortLinks.admin

**list**(params: { collectionId: string } & ShortLinkListOptions) → `Promise<ListResult<ShortLink>>`
The business's links, newest first (or most opened, `orderBy: [{ opens: 'desc' }]`), 50 at a time unless you give a `limit` (at most 200). Pass `nextCursor` back as `cursor` for the next page.

**get**(linkId: string, params: { collectionId: string }) → `Promise<ShortLink>`
One link.

**create**(params: { collectionId: string } & ShortLinkInput) → `Promise<ShortLink>`
Make a link. A web address is checked with Google Web Risk first. `shortLinks.daily_cap` (429: 500 new links a business a day), `shortLinks.target_invalid` (400)

**update**(linkId: string, params: { collectionId: string } & ShortLinkUpdateInput) → `Promise<ShortLink>`
Change where a link goes, its name, campaign, UTM fields or end date, or pause it (`status: 'paused'`). **Replaces:** `target` and `utm` are each replaced whole by the one you send.

**remove**(linkId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a link: it stops working, its opens stay in the totals, and its code is never given out again.

**checkCode**(params: { collectionId: string; code: string; host?: string }) → `Promise<ShortLinkCodeCheck>`
Is a code of your own free on a domain? Codes are compared without case ("Summer" takes "summer").

**opens**(linkId: string, params: { collectionId: string } & ShortLinkOpensOptions) → `Promise<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>>`
Opens of one link: by day (with QR / NFC counts and unique visitors), or broken down by country, region, city, device, os, browser, channel, referrer or language. Only people: link previews and bots are left out.

**opensAll**(params: { collectionId: string } & ShortLinkOpensOptions) → `Promise<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>>`
Opens of all the business's links together, the same way as `opens`.

**domains**(params: { collectionId: string }) → `Promise<ListResult<ShortDomain>>`
The short domains the business can make links on, in `items`. A small fixed set: it always comes back whole, so there is no `limit` or `cursor` and `nextCursor` is always `null`.

### signInHistory

**mine**(named: { clientId: string } & SignInHistoryOptions) → `Promise<ListResult<SignInEntry>>`
Your own recent sign-ins, newest first, a page at a time: on every site that uses your login (the shared SmartLinks login), or on this site when it has its own logins. Needs you signed in. ```typescript const { items, nextCursor } = await signInHistory.mine({ clientId, limit: 20 }) items.map((s) => `${s.at} ${s.methodLabel} ${s.outcome}${s.newDevice ? ' (new device)' : ''}`) ```

### signInHistory.admin

**listForContact**(named: { collectionId: string; contactId: string } & SignInHistoryOptions) → `Promise<ListResult<SignInEntry>>`
A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with their email or phone), newest first, a page at a time. Admin.

**listStaff**(named: { collectionId: string } & StaffSignInHistoryOptions) → `Promise<ListResult<SignInEntry>>`
The business's staff sign-ins (on its own sign-ins and on SmartLinks Studio), each with `person`, newest first, a page at a time. An audit view: owners and admins only, people only (not agents or service accounts).

**listForUser**(named: { userId: string } & SignInHistoryOptions) → `Promise<ListResult<SignInEntry>>`
Platform admins: any person's sign-ins on the shared SmartLinks login, newest first, a page at a time.

### skills

**list**(params: { collectionId: string }) → `Promise<ListResult<SkillDescriptor>>`
List the skills apps can invoke (name, description, input/output schema). Returns `{ items, nextCursor }`: the skills are in `items`. The list is not paged, so `nextCursor` is always `null`. ```typescript const { items: skills } = await ai.skills.admin.list({ collectionId: 'coll_123' }) ```

**run**(name: string, params: { collectionId: string; input?: Record<string, any> }) → `Promise<T>`
Invoke a skill by name with structured input — the app-facing verb; no prompt-shaping. POST /admin/collection/:collectionId/ai/skills/:name/run

### tagCodes.admin

**resolve**(params: { collectionId: string } & TagCodeRef) → `Promise<TagCodeState>`
What a tag is, as far as this collection may know: free, attached here (to what), or elsewhere.

**attach**(named: { collectionId: string } & TagCodeAttachInput) → `Promise<TagCodeState>`
Put a tag on an asset: its asset type (productId) and the asset itself (proofId). Refused when the tag belongs to another organisation, or is already on another asset (detach it first).

**detach**(params: { collectionId: string } & TagCodeRef) → `Promise<TagCodeState>`
Take a tag off its asset. It stays this collection's, free to go on another.

### tags

**resolveTag**(params: { tagId: string }) → `Promise<TagIndexEntry>`
Global tag resolve — returns `{ tagId, collectionId }` only. Use this **only** when you have a raw `tagId` and do not yet know which collection it belongs to.  Queries the shared `tag_index` shard. Once `collectionId` is resolved, call `publicGetByCollection` for full data. > The global `/public/tags/by-ref` endpoint has been removed. > Use the collection-scoped `publicByRef` instead. ```typescript // Step 1: resolve collection const { collectionId } = await tags.resolveTag({ tagId: 'NFC-001' }) // Step 2: full lookup with embedded data const { tag, embedded } = await tags.getByCollection( 'NFC-001', { collectionId, expand: ['product', 'proof'] } ) ```

**getByCollection**(tagId: string, params: { collectionId: string; expand?: TagExpand[] }) → `Promise<PublicGetTagResult>`
Single tag lookup with optional embedded data (public). `GET /public/collection/:collectionId/tags/:tagId?expand=product,proof,container,ref` `expand` says what to bring along in `embedded`: `'product'`, `'proof'`, `'container'`, `'ref'`, `'place'` (the collection is already known from the address). ```typescript const { tag, embedded } = await tags.getByCollection( 'NFC-001', { collectionId: 'coll_123', expand: ['product', 'proof'] } ) const product = embedded.products?.[tag.productId!] const proof   = embedded.proofs?.[tag.proofId!] ```

**resolve**(params: { collectionId: string } & LookupTagsInput) → `Promise<TagLookupResult>`
Batch tag lookup via POST (public). `POST /public/collection/:collectionId/tags/lookup` Tags not belonging to this collection are filtered out silently. Returns deduplicated embedded objects alongside the tag array. the tags found, a page at a time ```typescript const tagIds = ['NFC-001', 'NFC-002', 'NFC-003'] // Every tag found comes back in the one answer: a look-up is never paged. const { items, embedded } = await tags.resolve({ collectionId: 'coll_123', tagIds, expand: ['product', 'proof'] }) ```

**byRef**(named: { collectionId: string } & ByRefOptions) → `Promise<ByRefResult>`
Reverse lookup by ref via GET (public). `GET /public/collection/:collectionId/tags/by-ref?refType=container&refId=<uuid>&expand=ref` ```typescript const { items: linked, embedded, nextCursor } = await tags.byRef({ collectionId: 'coll_123', refType: 'container', refId:   'container-uuid', expand:  ['container'], limit:   50, }) const container = embedded.containers?.[containerId] ```

**byRefPost**(params: { collectionId: string } & ByRefOptions) → `Promise<ByRefResult>`
Reverse lookup by ref via POST (public). `POST /public/collection/:collectionId/tags/by-ref` ```typescript const { items: linked, embedded, nextCursor } = await tags.byRefPost({ collectionId: 'coll_123', refType: 'container', refId:   'container-uuid', expand:  ['container'], limit:   50, }) ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof tags
  export function adminIf(isAdmin: boolean): typeof admin | typeof tags
  export function adminIf(isAdmin: boolean): typeof admin | typeof tags`
The admin functions or the public ones, by the `isAdmin` the host passed in: `tags.adminIf(isAdmin).byRef(…)`. Always admin is `tags.admin.byRef(…)`; always public is `tags.byRef(…)`. Only functions both have can be called through it. It makes no request.

### tags.admin

**create**(params: { collectionId: string } & TagInput) → `Promise<TagCreateResult>`
Create a single tag mapping (admin). If `productId` is set without `proofId`, a serial number is auto-generated unless `useSerialNumber: true` is explicitly passed. `refType` and `refId` can be set independently of or alongside product/proof. ```typescript // Auto-generate serial number const tag = await tags.admin.create({ collectionId: 'coll_123', tagId:     'NFC-001', productId: 'prod_456', batchId:   'batch_2026_01', }) // Explicit proof + polymorphic ref const tag2 = await tags.admin.create({ collectionId: 'coll_123', tagId:   'NFC-002', refType: 'container', refId:   'container-uuid', }) ```

**createBatch**(params: { collectionId: string } & BatchCreateTagInput) → `Promise<BatchCreateResult>`
Batch-create tags (admin). Tags with `productId` but no `proofId` automatically get serial numbers. Serial number generation is grouped by `(productId, variantId, batchId)` for efficiency.  Partial success is possible — check `results` for individual outcomes. ```typescript const result = await tags.admin.createBatch({ collectionId: 'coll_123', tags: [ { tagId: 'NFC-001', productId: 'prod_456', batchId: 'batch_2026_01' }, { tagId: 'NFC-002', productId: 'prod_456', batchId: 'batch_2026_01' }, ], }) console.log(`Created: ${result.summary.created}, Conflicts: ${result.summary.conflicts}`) ```

**get**(tagId: string, params: { collectionId: string }) → `Promise<Tag>`
Get a single tag by `tagId` (admin).

**update**(tagId: string, params: { collectionId: string } & TagUpdateInput) → `Promise<Tag>`
Update a tag (admin). Partial update — only provided fields are changed.  `metadata` is deep-merged with the existing value.  Pass `refType: null, refId: null` to clear the polymorphic ref. ```typescript const updated = await tags.admin.update('NFC-001', { collectionId: 'coll_123', variantId: 'var_premium', metadata:  { notes: 'Updated to premium variant' }, }) // Clear polymorphic ref await tags.admin.update('NFC-001', { collectionId: 'coll_123', refType: null, refId: null }) ``` **Merges:** `metadata` is merged into the stored one, key by key (one level). Every other field you send replaces what was there.

**remove**(tagId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a tag (admin). Permanently removes the tag from the per-org shard and the shared index.

**list**(named: { collectionId: string } & TagListOptions) → `Promise<ListResult<Tag>>`
List tags with optional filters, a page at a time (admin). ```typescript // Tags for a product, page by page let page = await tags.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100 }) while (page.nextCursor) { page = await tags.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100, cursor: page.nextCursor }) } // Tags linked to a container const { items: linked } = await tags.admin.list({ collectionId: 'coll_123', refType: 'container', refId:   'container-uuid', }) ```

**byRef**(named: { collectionId: string } & ByRefOptions) → `Promise<ListResult<Tag>>`
Reverse lookup — find all tags linked to a given object (admin). Uses a compound index on `(orgId, refType, refId)` on the per-org shard. No embed support on the admin side. ```typescript let page = await tags.admin.byRef({ collectionId: 'coll_123', refType: 'container', refId: 'container-uuid', limit: 50 }) while (page.nextCursor) { page = await tags.admin.byRef({ collectionId: 'coll_123', refType: 'container', refId: 'container-uuid', limit: 50, cursor: page.nextCursor }) } ```

### templates

**listAllowed**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<TemplateBase>>`
The collection's templates that may be used publicly, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const { items, nextCursor } = await templates.listAllowed({ collectionId: 'coll_123', limit: 100 }) items // TemplateBase[] ```

**get**(templateId: string, params: { collectionId: string }) → `Promise<TemplateBase>`
One of a collection's templates, as a visitor sees it (public).

**getGlobal**(templateId: string) → `Promise<TemplateBase>`
One of the platform's own templates, shared by every collection (public).

**listAllowedGlobal**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<TemplateBase>>`
The global templates this collection may use, 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript const { items, nextCursor } = await templates.listAllowedGlobal({ collectionId: 'coll_123', limit: 100 }) items // TemplateBase[] ```

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof templates
  export function adminIf(isAdmin: boolean): typeof admin | typeof templates
  export function adminIf(isAdmin: boolean): typeof admin | typeof templates`
The admin functions or the public ones, by the `isAdmin` the host passed in: `templates.adminIf(isAdmin).get(…)`. Always admin is `templates.admin.get(…)`; always public is `templates.get(…)`. Only functions both have can be called through it. It makes no request.

### templates.admin

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<Template>>`
The templates in the collection (admin), 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await templates.admin.list({ collectionId: 'coll_123', limit: 100 }) page.items // Template[] while (page.nextCursor) page = await templates.admin.list({ collectionId: 'coll_123', limit: 100, cursor: page.nextCursor }) ```

**get**(templateId: string, params: { collectionId: string }) → `Promise<Template>`
One template by id, as the business sees it (admin only). A visitor's view is `templates.get`.

**create**(params: { collectionId: string } & TemplateInput) → `Promise<Template>`
Create a template (admin only).

**update**(templateId: string, params: { collectionId: string } & TemplateUpdate) → `Promise<Template>`
Change a template (admin only).

**remove**(templateId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a template (admin only).

**uploadAsset**(templateId: string, params: { collectionId: string; file: File | Blob }) → `Promise<`
Upload a file for a template to use, and get its URL (admin only).

**render**(templateId: string, params: { collectionId: string } & TemplateRenderInput) → `Promise<TemplateRenderResult>`
Render a saved template with the data given (admin only).

**renderSource**(params: { collectionId: string } & TemplateRenderSourceInput) → `Promise<TemplateRenderResult>`
Render template source that hasn't been saved, with the data given (admin only).

### tools

**run**(name: K, params: { collectionId: string; args: AiToolArgsMap[K] }) → `Promise<ToolRunResult<AiToolResultMap[K] | AiToolFailure>>
    export async function run<T = any>(name: string, params:`
Invoke ONE built-in server tool directly — no model in the loop. This is the "direct code" caller of the orchestration-neutral tool registry: the SAME tools the agent loop and the Responses `server_tools` path run, but called as a plain, typed, deterministic API. A front end can use it two ways: (1) call a tool straight as an API (e.g. `pdf.render` / `pdf.extract` behind a PDF UX), or (2) drive its OWN agent loop and execute each model tool-call here. Capability-gated server-side to the caller's grants (same blast-radius rules as the agent loop). POST /admin/collection/:collectionId/ai/tools/:name/run

**run**(name: string, params: { collectionId: string; args?: Record<string, any> }) → `Promise<ToolRunResult>`

### translations

**_resetRevisionChecks**() → `void`

**hashText**(text: string, options?: TranslationHashOptions) → `Promise<string>`
The key a text is stored under: a hash of the text after `normalizeText`. Used by the local cache.

**hashTexts**(texts: string[], options?: TranslationHashOptions) → `Promise<string[]>`
`hashText` for each of several texts, in the same order.

**normalizeText**(text: string, options?: TranslationHashOptions) → `string`
A text as it is compared for translation, so copies that differ only in ways that don't matter (see `TranslationHashOptions`) share one translation.

**lookup**(params: { collectionId: string } & TranslationLookupInput) → `Promise<TranslationLookupResult>`
Ask the server for the translations of these texts into `targetLanguage`: one item per text sent, in the order sent (public). From a page prefer `translations.resolve`, which asks only for what it hasn't already got.

**onActivity**(cb: (activity: TranslationActivity) → `void`
Hear when content is being translated for the first time, in this window or in any app frame it embeds. Hosts use it to show a "translating this page" notice; apps never have to. Returns an unsubscribe function.

**translatingMessage**(language: string | null | undefined) → ``
The "translating this page" line, in the language being translated into (for a host's banner).

**activity**() → `TranslationActivity`
Whether a first-time translation is under way right now (see onActivity).

**resolve**(params: { collectionId: string } & TranslationLookupInput & TranslationResolveOptions) → `Promise<ResolvedTranslationResult>`
Translate these texts into `targetLanguage`, using the business's saved translations: answers come from this browser's saved copies first, and only the rest are asked of the server (public). One item per text, in the order given; each carries its `index` in `texts`. `useLocalCache: false` always asks the server.

**clearLocalCache**(collectionId?: string) → `Promise<void>`
Forget this browser's saved translations, for one collection or for all.

### translations.admin

**list**(named: { collectionId: string } & TranslationListOptions) → `Promise<ListResult<TranslationRecord>>`
Admin: the collection's stored translations, a page at a time. Filter by language, content type, where the text appears (`contextKey`), a search (`q`), whether a person edited it (`isOverride`), or whether it misses the site's required wording (`termIssues`). `count` is how many match in all. ```typescript let page = await translations.admin.list({ collectionId: 'coll_123', targetLanguage: 'de', limit: 50 }) page.items // TranslationRecord[] while (page.nextCursor) { page = await translations.admin.list({ collectionId: 'coll_123', targetLanguage: 'de', limit: 50, cursor: page.nextCursor }) } ```

**get**(translationId: string, params: { collectionId: string }) → `Promise<TranslationRecord>`
One saved translation by id (admin only).

**update**(translationId: string, params: { collectionId: string } & TranslationUpdateInput) → `Promise<TranslationRecord>`
Change a saved translation, for example to correct its wording (admin only).

**summary**(params: { collectionId: string }) → `Promise<`
Admin: how many translations exist per language, and how many a person has edited.

**places**(params: { collectionId: string; targetLanguage: string } & ListOptions) → `Promise<ListResult<`
Admin: where translated text appears for one language (context keys), with counts. 50 a page unless you say.

**reset**(translationId: string, params: { collectionId: string }) → `Promise<TranslationRecord>`
Admin: undo a person's edit with a fresh machine translation.

**rules**(params: { collectionId: string }) → `Promise<TranslationRules>`
Admin: the site's translation rules (brief, notes per language, required terms).

**setRules**(params: { collectionId: string } & (Pick<TranslationRules, 'guidance' | 'languages' | 'terms'>) → `void`
Admin: replace the site's translation rules. They apply to new translations from now on.

### userAppData

User-owned app data stored per user and app, shared across collections.

**getConfig**(appId: string) → `Promise<T>`
The signed-in person's own config for an app: one JSON object per person and app. Throws a 404 `NOT_FOUND` when they have never saved one. ```typescript const config = await userAppData.getConfig('allergy-tracker'); // Returns: { allergies: ['peanuts'], notifications: true } ```

**setConfig**(appId: string, params: { config: any }) → `Promise<T>`
Save the signed-in person's config for an app. It REPLACES the whole object: read it first and send everything you want kept. (Unlike `appConfiguration.admin.setConfig`, which merges.) ```typescript await userAppData.setConfig('allergy-tracker', { config: { allergies: ['peanuts', 'shellfish'], notifications: true }, }); ```

**removeConfig**(appId: string) → `Promise<Deleted>`
Delete user's config blob for an app. ```typescript await userAppData.removeConfig('allergy-tracker'); ```

**list**(params: { appId: string } & ListOptions) → `Promise<ListResult<any>>`
List the user's data items for an app, a page at a time. `nextCursor` back as `cursor` for the next page (null on the last). ```typescript let page = await userAppData.list({ appId: 'garden-planner', limit: 50 }); // page.items: [{ id: 'bed-1', name: 'Vegetables', ... }, { id: 'bed-2', ... }] while (page.nextCursor) page = await userAppData.list({ appId: 'garden-planner', limit: 50, cursor: page.nextCursor }); ```

**get**(itemId: string, params: { appId: string }) → `Promise<T>`
Get a specific user data item by ID. ```typescript const bed = await userAppData.get('bed-1', { appId: 'garden-planner' }); // Returns: { id: 'bed-1', name: 'Vegetable Bed', plants: [...] } ```

**set**(params: { appId: string; item: any }) → `Promise<T>`
Create or update a user data item. The item object must include an `id` field. ```typescript await userAppData.set({ appId: 'garden-planner', item: { id: 'bed-1', name: 'Vegetable Bed', plants: ['tomatoes', 'peppers'], location: { x: 10, y: 20 } }, }); ```

**remove**(itemId: string, params: { appId: string }) → `Promise<Deleted>`
Delete a user data item by ID. ```typescript await userAppData.remove('bed-1', { appId: 'garden-planner' }); ```

### userGroups

**mine**(params: { collectionId: string }) → `Promise<MyUserGroups>`
The signed-in person's own user groups in this collection. Not signed in → both lists empty. Nobody can ask about anyone else with this. ```typescript const { userGroups: mine } = await userGroups.mine({ collectionId: 'coll_123' }) const canRelease = mine.includes('qc-controller') ```

### userGroups.admin

**list**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<UserGroup>>`
The collection's user groups (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await userGroups.admin.list({ collectionId: 'coll_123', limit: 50 }) page.items.map((g) => g.name) while (page.nextCursor) page = await userGroups.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor }) ```

**get**(userGroupId: string, params: { collectionId: string }) → `Promise<UserGroup>`
One user group (admin).

**create**(params: { collectionId: string } & UserGroupInput) → `Promise<UserGroup>`
Create a user group (admin). Its key is made from the name unless you give one. ```typescript const qc = await userGroups.admin.create({ collectionId: 'coll_123', name: 'QC Controllers' }) qc.key // 'qc-controllers' ```

**update**(userGroupId: string, params: { collectionId: string } & UserGroupUpdateInput) → `Promise<UserGroup>`
Change a user group (admin): its name, description, or anything else you keep on it. The key stays. To change who is in it, prefer `addMember` / `removeMember`: saving a whole `members` list here can overwrite a change someone else made at the same moment.

**remove**(userGroupId: string, params: { collectionId: string }) → `Promise<Deleted>`
Delete a user group (admin). Its members lose whatever it allowed.

**members**(params: { collectionId: string; userGroupId: string } & ListOptions) → `Promise<ListResult<UserGroupMember>>`
The people in a user group, with name and email (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await userGroups.admin.members({ collectionId: 'coll_123', userGroupId: qc.id, limit: 50 }) page.items // [{ uid, name, email }] while (page.nextCursor) page = await userGroups.admin.members({ collectionId: 'coll_123', userGroupId: qc.id, limit: 50, cursor: page.nextCursor }) ```

**addMember**(userGroupId: string, params: { collectionId: string } & AddUserGroupMemberInput) → `Promise<UserGroup>`
Add one person (admin), by user id or by email. By email, the person is found in the collection's logins or added to them (no welcome email is sent). Adding someone who is already in changes nothing. ```typescript await userGroups.admin.addMember(qc.id, { collectionId: 'coll_123', email: 'sam@example.com', name: 'Sam' }) ```

**removeMember**(userGroupId: string, params: { collectionId: string; userId: string }) → `Promise<UserGroup>`
Remove one person (admin).

**history**(named: { collectionId: string } & UserGroupHistoryOptions) → `Promise<ListResult<UserGroupChange>>`
What changed, newest first (admin): user groups created, renamed and deleted, and every person added or removed, each with the admin who did it (`actorId`) and when (`at`). Give `userGroupId` for one user group, `userId` for everything about one person, or neither for the whole collection. Covers the last 30 days unless you give `from` / `to` (at most 400 days). Takes about a second. A page at a time: `limit` says how many (default 100, at most 1000); pass `nextCursor` back as `cursor` for the next page. ```typescript let page = await userGroups.admin.history({ collectionId: 'coll_123', userId: 'uid_1', from: '2026-11-01T00:00:00Z' }) // page.items: [{ at, type: 'usergroup.member-added', actorId: 'uid_admin', data: { key: 'qc-controllers', userId: 'uid_1', … } }] while (page.nextCursor) { page = await userGroups.admin.history({ collectionId: 'coll_123', userId: 'uid_1', from: '2026-11-01T00:00:00Z', cursor: page.nextCursor }) } ```

**ofUser**(params: { collectionId: string; userId: string } & ListOptions) → `Promise<ListResult<UserGroupRef>>`
The user groups one person is in (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await userGroups.admin.ofUser({ collectionId: 'coll_123', userId: 'uid_1' }) page.items // [{ id, key, name }] while (page.nextCursor) page = await userGroups.admin.ofUser({ collectionId: 'coll_123', userId: 'uid_1', cursor: page.nextCursor }) ```

### variants

**get**(variantId: string, params: { collectionId: string; productId: string }) → `Promise<Variant>`
Get a single variant by ID for a collection and product (public endpoint).

**adminIf**(isAdmin: true) → `typeof admin
  export function adminIf(isAdmin: false): typeof variants
  export function adminIf(isAdmin: boolean): typeof admin | typeof variants
  export function adminIf(isAdmin: boolean): typeof admin | typeof variants`
The admin functions or the public ones, by the `isAdmin` the host passed in: `variants.adminIf(isAdmin).get(…)`. Always admin is `variants.admin.get(…)`; always public is `variants.get(…)`. Only functions both have can be called through it. It makes no request.

### variants.admin

**get**(variantId: string, params: { collectionId: string; productId: string }) → `Promise<AdminVariant>`
Get a single variant by ID for a collection and product (admin only).

**list**(params: { collectionId: string; productId: string } & ListOptions) → `Promise<ListResult<AdminVariant>>`
List the variants for a collection and product (admin only), 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one. ```typescript let page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100 }) page.items.map((v) => v.name) while (page.nextCursor) page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100, cursor: page.nextCursor }) ```

**create**(params: { collectionId: string; productId: string } & VariantInput) → `Promise<AdminVariant>`
Create a new variant for a collection and product (admin only).

**update**(variantId: string, params: { collectionId: string; productId: string } & VariantUpdateInput) → `Promise<AdminVariant>`
Update a variant for a collection and product (admin only). **Merges:** `admin` is merged into the stored one, key by key (one level), and so is any key the variant has no field of its own for. Every other field you send replaces what was there.

**remove**(variantId: string, params: { collectionId: string; productId: string }) → `Promise<Deleted>`
Delete a variant for a collection and product (admin only).

**listSerials**(params: { collectionId: string; productId: string; variantId: string; startIndex?: number; count?: number }) → `Promise<string[]>`
Get serial numbers for a variant (admin only).

**getBySerial**(codeId: string, params: { collectionId: string; productId: string; variantId: string }) → `Promise<number | null>`
Look up a serial number by code for a variant (admin only). null when it is not one of this variant's codes

### voice

**isSupported**() → `boolean`
Check if voice is supported in browser

**listen**(language = 'en-US') → `Promise<string>`
Listen for voice input

**speak**(text: string, options?: { voice?: string; rate?: number }) → `Promise<void>`
Speak text

### walletPasses

**addLinks**(params: { collectionId: string; ref: WalletPassRef } & { editToken?: string }) → `Promise<`
"Add to Wallet" links for the signed-in person's pass about `ref` (made on first ask for a booking or a membership card). ```typescript const { pass } = await walletPasses.addLinks({ collectionId: 'coll_123', ref: { type: 'booking', id: booking.id } }) if (pass.links.apple) appleButton.href = pass.links.apple if (pass.links.google) googleButton.href = pass.links.google ``` A guest who booked without signing in passes the booking's edit token instead (`opts.editToken`, returned when they booked). The booking's own emails can also carry `{{ booking.walletLink }}`: a link to an "Add to Wallet" page for that booking that needs no sign-in.

**mine**(params: { collectionId: string } & ListOptions) → `Promise<ListResult<WalletPassSummary>>`
The signed-in person's active passes on this site, with their links, a page at a time. Page with `limit` (50 unless you say) and `cursor`. ```typescript let page = await walletPasses.mine({ collectionId: 'coll_123' }) page.items.map((pass) => pass.links.google) while (page.nextCursor) page = await walletPasses.mine({ collectionId: 'coll_123', cursor: page.nextCursor }) ```

### walletPasses.admin

**status**(params: { collectionId: string }) → `Promise<`
Which wallets are switched on (admin).

**list**(params: { collectionId: string } & (ListOptions & { refType?: string; refId?: string; contactId?: string; includeVoided?: boolean }) → `void`
Passes for one thing (`refType` + `refId`) or one person (`contactId`) (admin), a page at a time. Page with `limit` (50 unless you say) and `cursor`. Voided passes are left out unless `includeVoided` is true. ```typescript let page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50 }) page.items // WalletPass[] while (page.nextCursor) page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50, cursor: page.nextCursor }) ```

**get**(passId: string, params: { collectionId: string }) → `Promise<`
One pass, with its links (admin).

**byCode**(code: string, params: { collectionId: string }) → `Promise<`
The pass whose QR this is, for checking a ticket at the door (admin). `valid` is false for a voided pass. ```typescript const { pass, valid } = await walletPasses.admin.byCode(scannedValue, { collectionId: 'coll_123' }) ```

**issue**(params: { collectionId: string } & IssueWalletPassInput) → `Promise<`
Issue a pass (admin). Issuing again for the same thing, person and kind changes the existing pass.

**update**(passId: string, params: { collectionId: string } & Partial<Omit<WalletPassContent, "kind">>) → `Promise<`
Change what a pass shows; both wallets follow (admin).

**voidPass**(passId: string, params: { collectionId: string; reason?: string }) → `Promise<`
The pass no longer counts: shown as void on the phone (admin).

**messageAll**(params: { collectionId: string; ref: WalletPassRef } & { header?: string; body: string }) → `Promise<`
The same lock-screen message on every active pass for one thing, e.g. everyone holding a ticket for an event (admin). ```typescript await walletPasses.admin.messageAll({ collectionId: 'coll_123', ref: { type: 'event', id: eventId }, header: 'Doors open', body: 'Doors open at 7pm' }) ```

**message**(passId: string, params: { collectionId: string } & { header?: string; body: string }) → `Promise<`
A lock-screen message on the pass (admin).

