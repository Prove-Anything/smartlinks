# SmartLinks Containers

> **Not [container-tracking.md](container-tracking.md).** This doc is the embeddable full-app **bundle**; that one is about grouping physical/logical *items*.

Containers are the **full public app experience** packaged as an embeddable React component. Unlike widgets (lightweight previews/cards), containers render the complete public interface — all pages, routing, and features — inside a parent React application.

---

## Widgets vs Containers

| Aspect          | Widget                             | Container                                    |
| --------------- | ---------------------------------- | -------------------------------------------- |
| **Purpose**     | Lightweight preview / summary      | Full app experience                          |
| **Bundle size** | ~10KB (app-specific code only)     | ~150KB+ (full public app)                    |
| **Loading**     | Loaded immediately with page       | Lazy-loaded on demand                        |
| **Routing**     | None (single component)            | MemoryRouter (parent owns URL bar)           |
| **Use case**    | Cards, thumbnails, quick glance    | "Open full view", embedded experiences       |
| **Build output**| `widgets.umd.js` / `widgets.esm.js` | `containers.umd.js` / `containers.esm.js`    |

### Why Separate Bundles?

Imagine a homepage displaying 10 app widgets. If containers were bundled with widgets, loading 10 small widget cards would also pull in 10 full app bundles — potentially megabytes of unused code. By splitting them:

1. **Widgets load fast** — parent loads `widgets.*.js` for all apps on the page (~10KB each)
2. **Containers load on demand** — only when user clicks "Open full view" does `containers.*.js` get fetched

---

## Dual-Mode Rendering

Containers can run in **two modes**, and the same container code must work in both:

| Mode | How It Works | Who Provides the Router? |
|------|-------------|--------------------------|
| **Direct Component** | Container runs directly in the parent's React context | **The framework** — wraps your component in `MemoryRouter` |
| **Iframe** | Container runs inside an iframe with its own URL | **Your app** — you manage your own `HashRouter` |

### The Critical Rule: No Router Wrappers in Your Export

> **❌ Your exported `PublicContainer` must NOT be wrapped in a `<Router>`, `<MemoryRouter>`, `<HashRouter>`, or `<BrowserRouter>`.**

**Why?** In direct-component mode, the framework already wraps your container in a `MemoryRouter`. If your component includes its own Router, React Router will throw: _"You cannot render a `<Router>` inside another `<Router>`"_.

**The routing architecture:**

```
Direct Component Mode:
  Portal Shell (HashRouter)
    └─ ContentOrchestrator
         └─ MemoryRouter ← framework provides this
              └─ <YourContainer /> ← only contains <Routes>, no <Router>
                   └─ <Route path="/" element={<Home />} />
                   └─ <Route path="/detail/:id" element={<Detail />} />

Iframe Mode:
  <iframe src="your-app-url">
    └─ <HashRouter> ← your App.tsx provides this
         └─ <Routes>
              └─ <Route path="/" element={<Home />} />
```

**Where routing goes:**
- ✅ Your **iframe entry point** (`App.tsx` / `main.tsx`) should use `HashRouter` 
- ✅ Your **exported container** (`PublicContainer.tsx`) should include `<Routes>` and `<Route>` elements
- ❌ Your **exported container** should NOT include any `<Router>` wrapper — *unless isolated* (below)

### Pages that read their context from the URL: an isolated router

The example app's pages read `collectionId` / `productId` / `proofId` from the URL. The framework's
router starts at `/` without them, so the example's container keeps **its own** `MemoryRouter` (seeded
with those params) — and **isolates** it from the host's router first. Since R5, `react-router-dom` is a
shared dependency (the host's copy), so a plain nested router is the same library as the host's and
throws _"You cannot render a `<Router>` inside another `<Router>`"_. Resetting the parent's location and
navigation context gives your container a router of its own — the same isolation portal-framework puts
around every direct component:

```tsx
import { MemoryRouter, Routes, Route, UNSAFE_LocationContext, UNSAFE_NavigationContext } from 'react-router-dom';

export const PublicContainer = ({ collectionId, appId, productId, proofId }: SmartLinksContainerProps) => {
  const q = new URLSearchParams({ collectionId, appId, ...(productId ? { productId } : {}), ...(proofId ? { proofId } : {}) });
  return (
    <UNSAFE_LocationContext.Provider value={null as any}>
      <UNSAFE_NavigationContext.Provider value={null as any}>
        <MemoryRouter initialEntries={[`/?${q}`]}>
          <Routes>
            <Route path="/*" element={<PublicPage />} />
          </Routes>
        </MemoryRouter>
      </UNSAFE_NavigationContext.Provider>
    </UNSAFE_LocationContext.Provider>
  );
};
```

Your container's own navigation then stays inside it (it isn't mirrored into the portal's deep link).
`smartlinks-doctor` warns when a containers bundle uses a router without this isolation.

### The Router Contract

In direct-component mode, the framework's `MemoryRouter` gives you full React Router capabilities:

- ✅ `useNavigate()` works — navigates within your container's routes
- ✅ `useLocation()` works — returns current location in the MemoryRouter
- ✅ `useParams()` works — reads params from your route definitions
- ✅ `<Routes>` / `<Route>` work — define your internal navigation
- ✅ `useSearchParams()` works — manages search params within the MemoryRouter
- ⚠️ `window.location` does **NOT** reflect your container's route — it reflects the portal's URL

**Example: Correct Container Structure**

```tsx
// ❌ WRONG — has Router wrapper
export const PublicContainer = (props: Record<string, any>) => {
  return (
    <MemoryRouter>  {/* ❌ Don't do this! */}
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </MemoryRouter>
  );
};

// ✅ CORRECT — no Router wrapper
export const PublicContainer = (props: Record<string, any>) => {
  return (
    <AppContext.Provider value={props}>
      <Routes>  {/* ✅ Routes are fine, just no Router */}
        <Route path="/" element={<Home />} />
        <Route path="/detail/:id" element={<Detail />} />
      </Routes>
    </AppContext.Provider>
  );
};
```

### The `useAppContext()` Pattern

Containers read their context through the same shared **`useAppContext()`** hook as widgets, so one codebase works in both direct-component and iframe modes. See **[building-react-components.md](building-react-components.md#the-useappcontext-pattern)** for the canonical hook + `AppContext` provider — don't re-define it. Containers additionally carry an **`initialPath?`** field on the context (the entry route the host asked for).

**Usage in your container:**

```tsx
// src/exports/PublicContainer.tsx
import { Routes, Route } from 'react-router-dom';
import { AppContext } from '@/hooks/useAppContext';
import { Home } from '@/pages/Home';
import { Detail } from '@/pages/Detail';

export const PublicContainer = (props: Record<string, any>) => {
  return (
    <AppContext.Provider value={props}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/detail/:id" element={<Detail />} />
      </Routes>
    </AppContext.Provider>
  );
};

// src/pages/Home.tsx
import { useAppContext } from '@/hooks/useAppContext';
import { useNavigate } from 'react-router-dom';

export function Home() {
  const { collectionId, productId, SL } = useAppContext();
  const navigate = useNavigate();
  
  return (
    <div>
      <h1>Collection: {collectionId}</h1>
      <button onClick={() => navigate('/detail/123')}>
        View Detail
      </button>
    </div>
  );
}
```

### Deep Linking

The framework sets the `MemoryRouter`'s initial route based on the `pageId` or `initialPath` prop. For example, if the portal navigates to your container with `pageId: 'settings'`, your router will start at `/settings`.

To advertise deep-linkable pages, declare them in your `app.manifest.json`:

```json
{
  "linkable": [
    { "title": "Home", "path": "/" },
    { "title": "Settings", "path": "/settings" },
    { "title": "Item Detail", "path": "/item/:itemId" }
  ]
}
```

---

## Container Props

Container props extend the standard `SmartLinksWidgetProps` with an additional `className` prop:

```typescript
interface SmartLinksContainerProps extends SmartLinksWidgetProps {
  /** Optional className for the container wrapper element */
  className?: string;
}
```

All standard widget props apply:

| Prop              | Type           | Required | Description                             |
| ----------------- | -------------- | -------- | --------------------------------------- |
| `collectionId`    | string         | ✅       | Collection context                      |
| `appId`           | string         | ✅       | App identifier                          |
| `SL`              | SmartLinks SDK | ✅       | Pre-initialized SDK instance            |
| `productId`       | string         | ❌       | Product context                         |
| `proofId`         | string         | ❌       | Proof context                           |
| `variantId`       | string         | ❌       | The variant the visitor's link was for (`?variant=` on the page) — see [utils.md](utils.md#a-variant-or-batch-on-the-link) |
| `batchId`         | string         | ❌       | The batch the visitor's link was for (`?batch=` on the page): show that batch's data where you have it |
| `user`            | object         | ❌       | Current user info                       |
| `itemContext`     | `ItemContext`  | ❌       | Authenticity context for the specific item (proof) the URL points at; `undefined` for collection/product-only URLs — see [item-context.md](item-context.md) |
| `tag`             | `TagContext`   | ❌       | **Deprecated** — use `itemContext.tag` instead. Kept for one release. |
| `onNavigate`      | function       | ❌       | Navigation callback (accepts `NavigationRequest` or legacy string) |
| `size`            | string         | ❌       | `"compact"`, `"standard"`, or `"large"` |
| `lang`            | string         | ❌       | Language code (e.g., `"en"`). Your own words: `i18n.forApp` (see [i18n.md](i18n.md)), never `i18n.init` or `i18n.t`, which are the host's |
| `translations`    | object         | ❌       | Translation overrides                   |
| `className`       | string         | ❌       | CSS class for the wrapper element       |

---

### Showing another app's widget

A container can show another installed app's widget inline with the host-provided `EmbeddedWidget` prop:
`<EmbeddedWidget appId="raffle" size="standard" />`. The host loads it, isolates it and contains any crash.
See [widgets.md → Using another app's widget](widgets.md#using-another-apps-widget). Don't hand-roll a
widget loader.

## Cross-App Navigation

Containers support the same **structured navigation requests** as widgets. When a container needs to navigate to another app within the portal, it emits a `NavigationRequest` via the `onNavigate` callback. The portal orchestrator interprets the request, preserves hierarchy context, and performs the navigation.

### NavigationRequest

```typescript
interface NavigationRequest {
  /** Target app ID to activate */
  appId: string;
  /** Deep link / page within the target app (forwarded as pageId) */
  deepLink?: string;
  /** Extra params forwarded to the target app */
  params?: Record<string, string>;
  /** Optionally switch to a specific product before showing the app */
  productId?: string;
  /** Optionally switch to a specific proof before showing the app */
  proofId?: string;
}
```

### Usage in Containers

```typescript
// Inside a container component
const handleNavigateToWarranty = () => {
  onNavigate?.({
    appId: 'warranty-app',
    deepLink: 'register',
    params: { source: 'product-page' },
  });
};

// Switch product context and open an app
const handleViewRelatedProduct = (productId: string) => {
  onNavigate?.({
    appId: 'product-info',
    productId,
  });
};
```

### How It Works

```text
Container button "Register Warranty"
  → onNavigate({ appId: 'warranty', deepLink: 'register', params: { ref: 'container' } })
  → Portal orchestrator receives NavigationRequest
  → Calls actions.navigateToApp('warranty', 'register')
  → Target app loads with extraParams: { pageId: 'register', ref: 'container' }
  → collectionId, productId, proofId, theme all preserved automatically
```

### Backward Compatibility

The `onNavigate` callback accepts both structured `NavigationRequest` objects and legacy strings. Existing containers that call `onNavigate('/some-path')` continue to work. **New containers should always use the structured `NavigationRequest` format.**

See `widgets.md` for the full `NavigationRequest` documentation and additional examples.

---

## Architecture

The framework wraps containers in a **MemoryRouter** (not HashRouter) because the parent app owns the browser's URL bar. Context is passed via props rather than URL parameters. Each container gets its own `QueryClient` to avoid cache collisions with the parent app.

```
Parent App (owns URL bar, provides globals)
  └── MemoryRouter                         ← Framework provides this
       └── <PublicContainer>               ← Container component (no Router!)
             ├── QueryClientProvider (isolated)
             ├── LanguageProvider
             └── Routes/Route (internal navigation)
```

---

## Usage in Parent Apps

### ESM (Modern Bundlers)

```typescript
// Lazy-load the container only when needed
const { PublicContainer } = await import('https://my-app.com/containers.esm.js');

<PublicContainer
  collectionId="abc"
  appId="my-app"
  productId="prod-123"
  SL={SL}
  onNavigate={(request) => {
    // The portal orchestrator handles NavigationRequest objects
    // automatically when using ContentOrchestrator / OrchestratedPortal
  }}
  lang="en"
  className="max-w-4xl mx-auto"
/>
```

### UMD (Script Tag)

```html
<!-- Ensure shared globals are set up first (see Shared Dependencies Contract) -->
<script src="https://my-app.com/containers.umd.js"></script>
<script>
  // The UMD global is PER-APP NAMESPACED — read the name from the manifest
  // (manifest.meta.globals.containers), e.g. "SmartLinksContainers__myApp".
  // Do NOT use a bare `window.SmartLinksContainers` — it collides across apps.
  const globalName = manifest.meta.globals.containers;
  const { PublicContainer } = window[globalName];
  // Render with React (or prefer the ESM path: import from containers.esm.js)
</script>
```

---

## Shared dependencies

Containers externalize the **exact same shared-dependency contract** as widgets — resolved from host globals (UMD) or the import map (ESM); no extra globals are needed. **The full versioned list, window-global names, and Vite `external`/`globals` config are canonical in [host-dependency-contract.md](host-dependency-contract.md)** — externalize exactly that set (from the SDK's `SHARED_DEPENDENCY_SPECIFIERS`) and never bundle your own React.

> **Why `CVA` not `cva`?** `class-variance-authority` exports a function named `cva`; if the UMD global were also `cva`, the wrapper resolves it as `window.cva.cva` — a double-nesting bug. The contract uses uppercase `CVA` to avoid the collision.

---

## Build Configuration

Containers are built via a dedicated Vite config: `vite.config.container.ts`.

### Enable Container Builds

Add to your `.env` file:

```
VITE_ENABLE_CONTAINERS=true
```

### Build Command

```bash
# Full pipeline (main + widgets + containers)
vite build && vite build --config vite.config.widget.ts && vite build --config vite.config.container.ts

# Containers only
vite build --config vite.config.container.ts
```

### Build Output

```text
dist/
├── containers.umd.js    # Full app container (UMD)
├── containers.esm.js    # Full app container (ESM)
└── containers.css       # Container styles
```

When `VITE_ENABLE_CONTAINERS` is not set, the build produces a harmless `containers.stub.js` and skips quickly.

---

## File Structure

```
src/containers/
├── index.ts              # Main exports barrel + ContainerManifest
├── types.ts              # SmartLinksContainerProps interface
├── stub.ts               # Minimal stub for skipped builds
└── PublicContainer.tsx   # Full public app wrapper
```

### Creating a New Container

1. Create your container component in `src/containers/MyContainer.tsx`
2. Export it from `src/containers/index.ts`
3. Add it to the `CONTAINER_MANIFEST` in `src/containers/index.ts`
4. Ensure it does NOT include a Router wrapper (framework provides `MemoryRouter`)
5. Give it its own `QueryClient` to avoid cache collisions

---

## Key Differences from Iframe Apps

| Concern           | Iframe App                        | Container                          |
| ----------------- | --------------------------------- | ---------------------------------- |
| **Isolation**     | Full browser isolation            | Shares parent's React tree         |
| **URL control**   | Owns its own URL (HashRouter)     | Parent owns URL (MemoryRouter)     |
| **Context source**| URL parameters                    | React props                        |
| **Styling**       | Fully isolated CSS                | Inherits parent CSS variables      |
| **Communication** | postMessage                       | Direct props / callbacks           |
| **Auth**          | Via `SL.auth.getAccount()`        | Via `user` prop from parent        |
| **Navigation**    | `window.parent.postMessage`       | `onNavigate` with `NavigationRequest` |

---

## Troubleshooting

| Issue                      | Cause                                    | Fix                                                  |
| -------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| Container doesn't render   | Missing shared globals                   | Ensure all Shared Dependencies are on `window`       |
| Styles don't apply         | Missing `containers.css`                 | Load the CSS file alongside the JS bundle            |
| Routing doesn't work       | Container includes a Router wrapper      | Remove all Router wrappers (framework provides MemoryRouter) |
| Query cache conflicts      | Sharing parent's QueryClient             | Each container needs its own `QueryClient` instance  |
| `cva.cva` runtime error    | Global set to lowercase `cva`            | Use uppercase `CVA` for the global name              |
| Navigation does nothing    | Using legacy string with `onNavigate`    | Use structured `NavigationRequest` object instead    |

---

## Multiple Consumer Components

A single `containers` bundle can export more than one component — useful when an app wants to offer different UX styles for different portal contexts (e.g. a portal card view vs a hub embed view). Each is a named export in the same bundle, declared as a separate entry in `components[]`:

```json
"containers": {
  "components": [
    {
      "name": "PortalContainer",
      "description": "Full consumer experience for the SmartLinks portal"
    },
    {
      "name": "HubContainer",
      "description": "Compact consumer embed for hub-style layouts"
    }
  ]
}
```

All components in `containers` are consumer-facing. **Admin and operator surfaces always ship as a separate bundle** (`mobileAdmin` or via iframe). See [mobile-admin-container.md](mobile-admin-container.md) for the separate-bundle approach.
