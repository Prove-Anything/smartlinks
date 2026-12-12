# SmartLinks Widget System

This document covers the widget system that allows SmartLinks apps to expose embeddable React components for use in parent applications (like a SmartLinks portal or homepage).

---

## Overview

Widgets are self-contained React components that:
- Run inside the parent React application (not iframes)
- Receive standardized context props
- Inherit styling from the parent via CSS variables
- Can trigger structured cross-app navigation within the parent portal

```text
┌─────────────────────────────────────────────────────────────────┐
│ Parent SmartLinks Portal (React 19)                             │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Competition  │  │ Music App    │  │ Warranty     │          │
│  │ Widget       │  │ (ESM import) │  │ Widget       │          │
│  │ (ESM import) │  │              │  │ (ESM import) │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│         ↑                 ↑                 ↑                   │
│         │                 │                 │                   │
│   Props + SL SDK    Props + SL SDK    Props + SL SDK           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Dual-Mode Rendering

Widgets can run in **two modes**, and the same widget code must work in both:

| Mode | How It Works | When Used |
|------|-------------|-----------|
| **Direct Component** | Widget runs directly in the parent's React context | Default - when loaded as ESM/UMD in the parent app |
| **Iframe** | Widget runs inside an iframe with its own URL | Fallback or when full isolation is needed |

### The Critical Rule: No Router Wrappers

> **❌ Your widget component must NOT be wrapped in a `<Router>`, `<MemoryRouter>`, `<HashRouter>`, or `<BrowserRouter>`.**

**Why?** In direct component mode, the parent application already provides routing context. If your widget includes its own Router, React Router will throw: _"You cannot render a `<Router>` inside another `<Router>`"_.

**Where routing goes:**
- ✅ Your **iframe entry point** (`App.tsx` / `main.tsx`) should use `HashRouter` 
- ❌ Your **exported widget** (`PublicComponent.tsx`) should NOT include any Router

Widgets are typically single-view components and don't need internal routing. If you need multi-page navigation, use a container instead.

### The `useAppContext()` Pattern

Widgets read their context through the shared **`useAppContext()`** hook so the same code works in both direct-component and iframe modes. The hook and `AppContext` provider are defined once — see **[building-react-components.md](building-react-components.md#the-useappcontext-pattern)** for the full implementation (don't re-define it per app).

**Usage in your widget:**

```tsx
// src/exports/PublicComponent.tsx
import { AppContext } from '@/hooks/useAppContext';
import { WidgetContent } from '@/components/WidgetContent';

export const PublicComponent = (props: Record<string, any>) => {
  return (
    <AppContext.Provider value={props}>
      <WidgetContent />
    </AppContext.Provider>
  );
};

// src/components/WidgetContent.tsx
import { useAppContext } from '@/hooks/useAppContext';

export function WidgetContent() {
  const { collectionId, productId, SL } = useAppContext();
  // Works in both direct-component and iframe modes!
  return <div>Collection: {collectionId}</div>;
}
```

---

## Widget Props Interface

All widgets receive the `SmartLinksWidgetProps` interface:

```typescript
interface SmartLinksWidgetProps {
  // Required context
  collectionId: string;
  appId: string;
  
  // Optional context
  productId?: string;
  proofId?: string;
  
  // User info (if logged in)
  user?: {
    id?: string;
    email?: string;
    name?: string;
    admin?: boolean;
  };
  
  // SmartLinks SDK (pre-initialized by parent)
  SL: typeof import('@proveanything/smartlinks');
  
  // Callback to navigate within the parent application
  onNavigate?: (request: NavigationRequest | string) => void;
  
  // Base URL to the full public portal for deep linking
  publicPortalUrl?: string;
  
  // Authenticity context for the specific item (proof) the URL points at.
  // undefined for collection- and product-only URLs.
  itemContext?: ItemContext;
  
  // @deprecated Use itemContext.tag instead — kept for one release
  tag?: TagContext;
  
  // Size hint for responsive rendering
  size?: 'compact' | 'standard' | 'large';
  
  // Internationalization
  lang?: string;
  translations?: Record<string, string>;
}
```

### Props Explained

| Prop | Type | Description |
|------|------|-------------|
| `collectionId` | `string` | The collection context (required) |
| `appId` | `string` | This app's identifier (required) |
| `productId` | `string?` | Optional product context |
| `proofId` | `string?` | Optional proof context |
| `user` | `object?` | Current user info if authenticated |
| `SL` | `typeof SL` | Pre-initialized SmartLinks SDK |
| `onNavigate` | `function?` | Callback to navigate within parent app (accepts `NavigationRequest` or legacy string) |
| `publicPortalUrl` | `string?` | Base URL to full portal for deep links |
| `itemContext` | `ItemContext?` | Authenticity context for the specific item (proof) the URL points at; `undefined` for collection/product-only URLs — see [item-context.md](item-context.md) |
| `tag` | `TagContext?` | **Deprecated** — use `itemContext.tag` instead. Kept for one release. |
| `size` | `string?` | Size hint: 'compact', 'standard', or 'large' |
| `lang` | `string?` | Language code (e.g., 'en', 'de', 'fr') |
| `translations` | `object?` | Translation overrides |
| `EmbeddedWidget` | `component?` | Host-provided: show another app's widget inside yours, by app or by role — see [Using another app's widget](#using-another-apps-widget) |

---

## Cross-App Navigation

Widgets can navigate to other apps within the portal using **structured navigation requests**. This allows a widget to say "open app X with these parameters" without knowing the portal's URL structure or hierarchy state. The portal orchestrator receives the request, preserves the current context (collection, product, proof, theme, auth), and performs the actual navigation.

### NavigationRequest

```typescript
interface NavigationRequest {
  /** Target app ID to activate */
  appId: string;
  /** Deep link / page within the target app (forwarded as pageId) */
  deepLink?: string;
  /** Extra params forwarded to the target app (e.g. { campaignId: '123' }) */
  params?: Record<string, string>;
  /** Optionally switch to a specific product before showing the app */
  productId?: string;
  /** Optionally switch to a specific proof before showing the app */
  proofId?: string;
}
```

### Usage Examples

```typescript
const MyWidget: React.FC<SmartLinksWidgetProps> = ({ onNavigate, ...props }) => {

  // Navigate to another app, keeping current context
  const handleEnterCompetition = () => {
    onNavigate?.({
      appId: 'competition-app',
      deepLink: 'enter',
      params: { campaignId: '123', ref: 'widget' },
    });
  };

  // Navigate to a specific product's app
  const handleViewProduct = (productId: string) => {
    onNavigate?.({
      appId: 'product-info',
      productId,
    });
  };

  // Navigate to a proof-level app
  const handleViewWarranty = (proofId: string) => {
    onNavigate?.({
      appId: 'warranty-app',
      proofId,
      productId: 'prod-123', // required when jumping to proof level
    });
  };

  return (
    <Card>
      <Button onClick={handleEnterCompetition}>Enter Competition</Button>
      <Button onClick={() => handleViewProduct('prod-456')}>View Product</Button>
    </Card>
  );
};
```

### How It Works End-to-End

```text
Widget clicks "Enter Competition"
  → onNavigate({ appId: 'competition', deepLink: 'enter', params: { ref: 'widget' } })
  → Portal orchestrator receives NavigationRequest
  → Calls actions.navigateToApp('competition', 'enter')
  → Orchestrator renders the target app with extraParams: { pageId: 'enter', ref: 'widget' }
  → Current collectionId, productId, proofId, theme all preserved automatically
```

### Backward Compatibility

The `onNavigate` callback accepts both structured `NavigationRequest` objects and legacy strings. Existing widgets that call `onNavigate('/some-path')` continue to work — the portal treats plain strings as legacy no-ops and logs them for debugging.

**New widgets should always use the structured `NavigationRequest` format.**

### onNavigate vs publicPortalUrl

Widgets support two navigation patterns:

**`onNavigate` (parent-controlled, recommended)**
- Parent provides a callback that the orchestrator interprets
- Widget emits a structured `NavigationRequest`
- Portal handles hierarchy transitions, context preservation, and routing

**`publicPortalUrl` (direct redirect, escape hatch)**
- Widget knows the full URL to the public portal
- Uses `SL.iframe.redirectParent()` for navigation
- Automatically handles iframe escape via postMessage
- Useful when widget needs to break out of nested iframes

**Priority:** If both are provided, `onNavigate` takes precedence.

```typescript
// Recommended: structured navigation
<MyWidget
  onNavigate={(request) => {
    // Portal orchestrator handles this automatically
    // when using ContentOrchestrator / OrchestratedPortal
  }}
/>

// Escape hatch: direct redirect
<MyWidget
  publicPortalUrl="https://my-app.smartlinks.io"
/>
```

---

## Building a Widget

---

## Widget Instance Resolution

Some apps expose a **widget resolver** instead of a single hard-coded widget. The resolver receives a `widgetId`, looks up a stored instance in app config, and renders the correct widget with its saved settings.

This pattern is useful for widget toolkits, promo blocks, countdown libraries, CTA collections, and any app where admins create multiple reusable widget instances.

### URL and embed convention

Use `widgetId` the same way page-oriented apps use `pageId`:

```text
?appId=widget-toolkit&widgetId=launch-countdown
```

This works naturally in:

- direct container or iframe links
- widget-to-widget references
- content slots that need to embed a preconfigured widget instance
- platform deep-link routing when the manifest declares widget instance resolution

### Manifest declaration

Declare support in `app.manifest.json`:

```json
{
  "widgets": {
    "instanceResolution": true,
    "instanceParam": "widgetId",
    "files": {
      "js": {
        "umd": "dist/widgets.umd.js",
        "esm": "dist/widgets.esm.js"
      },
      "css": null
    },
    "components": [
      {
        "name": "WidgetToolkitResolver",
        "description": "Resolves and renders widget instances by ID."
      }
    ]
  }
}
```

### SDK helpers

The SDK now includes two thin helpers on `SL.appConfiguration`:

```typescript
const widget = await SL.appConfiguration.getWidgetInstance({
  collectionId,
  appId: 'widget-toolkit',
  widgetId: 'launch-countdown',
})

const widgets = await SL.appConfiguration.listWidgetInstances({
  collectionId,
  appId: 'widget-toolkit',
})
```

`getWidgetInstance()` is intentionally just a wrapper over `getConfig()` that reads `config.widgets[widgetId]`. That keeps the integration simple today while giving the platform freedom to optimize the lookup later.

### Stored config shape

The recommended storage shape is:

```json
{
  "widgets": {
    "launch-countdown": {
      "id": "launch-countdown",
      "name": "Launch Countdown",
      "widget": {
        "type": "countdown",
        "targetDate": "2026-06-01T00:00:00Z",
        "label": "Launching in..."
      }
    }
  }
}
```

### Resolver pattern

```typescript
const WidgetToolkitResolver: React.FC<SmartLinksWidgetProps & { widgetId?: string }> = ({
  collectionId,
  appId,
  widgetId,
  SL,
  ...props
}) => {
  const [instance, setInstance] = React.useState<any | null>(null)

  React.useEffect(() => {
    if (!widgetId) return
    SL.appConfiguration.getWidgetInstance({ collectionId, appId, widgetId })
      .then(setInstance)
      .catch(console.error)
  }, [collectionId, appId, widgetId, SL])

  if (!widgetId || !instance) return null

  switch (instance.widget?.type) {
    case 'countdown':
      return <CountdownWidget {...props} {...instance.widget} />
    case 'cta-button':
      return <CtaButtonWidget {...props} {...instance.widget} />
    default:
      return null
  }
}
```

### Listing widget instances

`listWidgetInstances()` is useful for picker UIs and cross-app references:

```typescript
const options = await SL.appConfiguration.listWidgetInstances({
  collectionId,
  appId: 'widget-toolkit',
})

// [{ id: 'launch-countdown', name: 'Launch Countdown', type: 'countdown' }]
```

This is a good foundation for future admin question types or dynamic selects, but the SDK does not currently define a built-in `dynamic-select` schema field.

### 1. Create the Widget Component

```typescript
// src/widgets/MyWidget/MyWidget.tsx
import { SmartLinksWidgetProps } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const MyWidget: React.FC<SmartLinksWidgetProps> = ({
  collectionId,
  appId,
  productId,
  user,
  SL,
  onNavigate,
  size = 'standard'
}) => {
  // Use the SL SDK for API calls
  const handleAction = async () => {
    const data = await SL.appConfiguration.getConfig({
      collectionId,
      appId
    });
    console.log('Config:', data);
  };

  // Navigate to another app using structured request
  const handleOpenFullApp = () => {
    onNavigate?.({
      appId,
      deepLink: 'details',
      params: { source: 'widget' },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>My Widget</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground mb-4">
          Widget content goes here
        </p>
        <Button onClick={handleOpenFullApp}>Open App</Button>
      </CardContent>
    </Card>
  );
};
```

### 2. Create the Index File

```typescript
// src/widgets/MyWidget/index.tsx
export { MyWidget } from './MyWidget';
```

### 3. Export from Widget Barrel

```typescript
// src/widgets/index.ts
export { MyWidget } from './MyWidget';

// Update the manifest
export const WIDGET_MANIFEST = {
  version: '1.0.0',
  reactVersion: '19.x',
  widgets: [
    // ... existing widgets
    {
      name: 'MyWidget',
      description: 'Description of my widget',
      sizes: ['compact', 'standard', 'large']
    }
  ]
};
```

---

## Size Modes

Widgets should support three size modes:

| Size | Use Case | Typical Height |
|------|----------|----------------|
| `compact` | Sidebar, small spaces | 80-120px |
| `standard` | Default widget display | 150-250px |
| `large` | Featured/expanded view | 300px+ |

```typescript
const MyWidget: React.FC<SmartLinksWidgetProps> = ({ size = 'standard' }) => {
  const isCompact = size === 'compact';
  const isLarge = size === 'large';

  return (
    <Card className={isCompact ? 'p-2' : ''}>
      <CardHeader className={isCompact ? 'pb-2' : ''}>
        <CardTitle className={isCompact ? 'text-sm' : 'text-lg'}>
          Widget Title
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLarge && (
          <p>Additional content shown only in large mode</p>
        )}
        <Button size={isCompact ? 'sm' : 'default'}>
          Action
        </Button>
      </CardContent>
    </Card>
  );
};
```

---

## Building Widget Bundle

The project includes a separate Vite config for building widgets:

```bash
# Build widgets only
vite build --config vite.config.widget.ts

# Output: dist/widgets.esm.js
```

### Build Configuration

The widget build:
- Outputs ESM format for modern browsers
- Externalizes dependencies the parent already provides (see below)
- Generates source maps for debugging
- Minifies with esbuild for production
- Outputs to `/dist` alongside the main app (not a separate folder)

### Externalized dependencies

The widget bundle does **not** include the host's shared libraries (React, the SDK, Radix, LiquidJS, …) — it **externalizes** them and resolves them from the host at runtime, so the bundle stays tiny and there's exactly one shared instance.

**The canonical, versioned list is the shared-dependency contract — don't hand-maintain your own here.** Import it from the SDK (`SHARED_DEPENDENCY_SPECIFIERS`) for your build's `external` list, and see **[host-dependency-contract.md](host-dependency-contract.md)** for the full table, the Vite `external`/`globals` config, and the *never bundle your own React* rule. `@proveanything/smartlinks-auth-ui` is externalized too (host global `window.SmartlinksAuthUI`) — do not ship a second copy.

### Enabling Widget Builds

Widget builds are disabled by default to keep builds fast. To enable:

1. Add to `.env`:
   ```
   VITE_ENABLE_WIDGETS=true
   ```

2. The build script should be: `vite build && vite build --config vite.config.widget.ts`

If `VITE_ENABLE_WIDGETS` is not set to `true`, the build produces a minimal stub file and skips quickly.

---

## Using another app's widget

Your container, page or widget can show **another installed app's widget** inline (a raffle entry, a
donate button, a loyalty card), natively, with no iframe. **The host does the work.** Portal and Hub pass
every app they mount an `EmbeddedWidget` component:

```tsx
export function EventGuide({ EmbeddedWidget, ...props }: SmartLinksContainerProps) {
  return (
    <section>
      <h2>Win a signed shirt</h2>
      {EmbeddedWidget ? (
        <EmbeddedWidget appId="raffle" size="standard" fallback={null} />
      ) : null}
    </section>
  );
}
```

| Prop | What it does |
|---|---|
| `appId` | The app whose widget to show, as installed on this collection. Give this or `role`. |
| `role` | Instead of `appId`: what the widget does (`membership.join`). See [Embedding by role](#embedding-by-role). |
| `component` | Which of its widget components (`widgets.components[].name` in its manifest). Default: the first. Not used with `role`. |
| `size` | `'compact' \| 'standard' \| 'large'` — a hint the widget may honour. Default `standard`. |
| `widgetId` | A configured instance, for apps with widget instances (see [Widget Instance Resolution](#widget-instance-resolution)). |
| `props` | Extra props for the widget: its documented props and settings. |
| `fallback` / `loading` | What to show if it can't be shown / while it loads. Default: nothing. |

What the host does for you:
- Loads the widget through its own bundle cache: the same code that renders the portal's widgets. It
  provides the shared libraries (React, the SDK, the router, …) and picks the component.
- Gives it the same context you have: collection, product, proof, user, language, and navigation
  (`onNavigate` goes straight to the portal, so the widget's links work as they do anywhere else).
- Mounts it in **its own router**, so it never touches your routes. Don't wrap it in a router.
- Contains any crash: a broken widget renders `fallback`, never takes down your page.
- Renders `fallback` when the app isn't installed on this collection, exports no widget, or isn't allowed.

**What can be embedded:** first-party SmartLinks widgets (app IDs without a developer handle), and your
own publisher's apps (`acme--raffle` from `acme--events`). The host enforces this; anything else renders
`fallback`, with a console warning. An app can't embed itself, and nesting stops two levels deep.

**Don't build your own loader** (listWidgets → evaluate the bundle → shared globals → require shim). Every
copy drifts and breaks; `EmbeddedWidget` is absent outside a host, so render nothing there.

**Finding out what's available:** in Forge, `forge-widgets catalog` lists the roles and widgets you can
embed (apps installed on the preview's collection), and `forge-widgets describe <app or role>` gives a
widget's components, sizes, props, settings and setup options.

### Embedding by role

Some jobs can be done by more than one app. A business may run our Memberships app, or its own. So
for these, don't name an app: name the job, and the host finds the app that does it on this collection.

```tsx
{EmbeddedWidget ? (
  <EmbeddedWidget role="membership.join" props={{ returnTo: location.href }} fallback={null} />
) : null}

{EmbeddedWidget ? (
  <EmbeddedWidget role="membership.gate" props={{ requires: 'tier>=gold', children: <MembersVideo /> }} />
) : null}
```

**Which app the host uses:** the one the business picked for that job in Studio, else the only installed
app that provides it. If none does, `fallback` (default: nothing), so a page that embeds a role never
breaks when no app provides it. **Policy:** that app may be embedded for the role whoever published it,
because the business chose it. Embedding the same app by `appId` keeps the rule above.

**The roles** are a fixed list the platform publishes (`APP_ROLES` / `APP_ROLE_INFO` in the SDK); an app
can't make up its own, and hosts ignore names they don't know.

| Role | Shows | Props |
|---|---|---|
| `membership.status` | Their membership: plan, level, "until" or "renews on"; a failing payment asks for a new card; not a member: a Join button | `size` (`badge`, `card`), `showJoin` |
| `membership.join` | The plans and prices (monthly, yearly, trial); sign-in if needed; checkout; back to where they were | `planIds?`, `returnTo?`, `highlight?` |
| `membership.gate` | Its `children` to members (or to a tier and up); "Members only" and a way to join to everyone else | `requires` (an Entitlements predicate: `member`, `tier>=gold`), `children`, `teaser?` |
| `membership.manage` | Change plan or period, cancel or undo, card and invoices, pay a failed payment | `size` |

`membership.gate` is for showing and hiding, not security: anything members-only that matters is still
checked on the server (a server function, an interaction gate, a members-only slot). See
[entitlements.md](entitlements.md).

**Providing a role** (an app that does the job): list it in the manifest's `provides`, and mark the
widget component that fills it with `role`:

```json
{
  "provides": ["membership.status", "membership.join", "membership.gate", "membership.manage"],
  "widgets": {
    "components": [
      { "name": "MembershipStatus", "role": "membership.status", "sizes": ["compact", "standard"] },
      { "name": "MembershipJoin", "role": "membership.join" },
      { "name": "MembershipGate", "role": "membership.gate" },
      { "name": "MembershipManage", "role": "membership.manage" }
    ]
  }
}
```

The component gets the role's props (through `props`) on top of the usual widget props. When two
installed apps provide the same family of roles (`membership.*`), Studio asks the business which one
runs it; that app then provides every `membership.*` role it declares.

---

## Parent Integration

### Dynamic Import

```typescript
// In parent SmartLinks portal
import { lazy, Suspense } from 'react';
import * as SL from '@proveanything/smartlinks';

// Dynamic import from app's CDN
const CompetitionWidget = lazy(() => 
  import('https://competition-app.example.com/widgets.esm.js')
    .then(m => ({ default: m.CompetitionWidget }))
);

function Portal() {
  return (
    <Suspense fallback={<WidgetSkeleton />}>
      <CompetitionWidget
        collectionId="abc123"
        appId="competition"
        user={currentUser}
        SL={SL}
        onNavigate={(request) => {
          // The portal orchestrator handles NavigationRequest objects
          // automatically when using ContentOrchestrator / OrchestratedPortal
        }}
        size="standard"
      />
    </Suspense>
  );
}
```

### Using WidgetWrapper

The `WidgetWrapper` component provides error boundary and loading handling:

```typescript
import { WidgetWrapper, CompetitionWidget } from 'competition-app/widgets';

<WidgetWrapper
  loading={<CustomLoader />}
  error={<CustomError />}
>
  <CompetitionWidget {...props} />
</WidgetWrapper>
```

### Checking Compatibility

```typescript
import { WIDGET_MANIFEST } from 'competition-app/widgets';

// Verify React version compatibility
if (!WIDGET_MANIFEST.reactVersion.startsWith('19')) {
  console.warn('Widget React version mismatch');
}

// List available widgets
console.log('Available widgets:', WIDGET_MANIFEST.widgets);
```

---

## Styling

Widgets inherit styling from the parent application via CSS variables:

```css
/* Parent defines these in their index.css */
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --muted: 210 40% 96.1%;
  /* ... etc */
}
```

Widgets use semantic class names that reference these variables:

```tsx
// ✅ DO: Use semantic classes
<div className="bg-background text-foreground">
<p className="text-muted-foreground">
<Button className="bg-primary text-primary-foreground">

// ❌ DON'T: Use hardcoded colors
<div className="bg-white text-black">
<p className="text-gray-500">
<Button className="bg-blue-500 text-white">
```

### Style support — how a widget takes styling from where it's placed

Hosts that place widgets (Link Page, Hub, …) offer per-widget styling: width, alignment, padding,
scale, corners, border, background, and colours. The host only ever styles the **box** around the
widget; it never reaches inside (no selector tricks, no `!important`). So a widget **declares** what
it honours, the host shows only those controls, and colours reach the widget through variables.

**Declare it** on the widget's entry in `app.manifest.json` (`widgets.components[]`):

```jsonc
{
  "name": "TapToDonate",
  "styleSupport": {
    "accent": true,          // reads --sl-widget-accent / --sl-widget-accent-contrast
    "text": true,            // reads --sl-widget-text
    "textAlign": true,       // titles/messages use text-align: inherit
    "background": "transparent"  // or "own" if it paints its own card
  }
}
```

List only what you actually implemented. No `styleSupport` (older widgets) → the host offers layout
controls only and says the widget has no colour customisation; nothing breaks.

| Setting | Owner | Works when |
|---|---|---|
| width, alignment, padding, scale | Host | always (scale: keep 60–130%) |
| radius, border | Host | always — visible when the widget is transparent or fills its box |
| background | Host | the widget is transparent (hidden when `background: "own"`) |
| text | Widget | declared, and the widget reads `--sl-widget-text` |
| accent | Widget | declared, and the widget reads `--sl-widget-accent` + `--sl-widget-accent-contrast` |
| textAlign | Widget | declared, and the widget uses `text-align: inherit` |
| anything else (shapes, button style…) | Widget | the widget's own `settings` schema — not host styling |

**Variables the host sets** on the box (only the ones chosen):

```css
--sl-widget-accent            /* hex */
--sl-widget-accent-contrast   /* readable text on the accent: #111111 or #ffffff */
--sl-widget-text              /* hex */
--sl-widget-radius            /* e.g. 12px — use it on your own rounded elements */
```

**Widget rules**

1. **Transparent by default** — the root element has no background, border or padding of its own.
   Need a card look? Declare `background: "own"` and make the card one of the widget's own settings.
2. **Read the variables with fallbacks** to the theme tokens, for every colour that should follow:
   `background: var(--sl-widget-accent, var(--sl-color-accent));`
   `color: var(--sl-widget-accent-contrast, var(--sl-color-on-accent));`
   `color: var(--sl-widget-text, inherit);`
3. **Inherit text** — `color: inherit` / `text-align: inherit` on headings and messages if you declare
   `text` / `textAlign`.
4. **No hardcoded colours** for buttons, links or focus rings — accent + accent-contrast.
5. **No global CSS** — ship scoped styles; nothing may affect elements outside the widget's box.

**Hosts** use the SDK helpers so every host behaves the same:

```ts
import { widgetStyleControls, widgetStyleVars } from '@proveanything/smartlinks'

const controls = widgetStyleControls(component.styleSupport)   // which controls to show
const vars = widgetStyleVars({ accent, text, radius }, component.styleSupport) // CSS vars for the box
```

Conformance checklist (per widget, in the host's editor preview and live): unstyled looks as before
(light and dark); Background fills the whole box (unless `own`); Text recolours all text; Accent
recolours every button, link, focus ring and active state, and labels stay readable (try yellow and
near-black); undeclared controls are absent; padding 0 and 40 don't clip or double up; radius 0 and
32 with a border clip cleanly; width 50% at each alignment; scale 60% and 130% don't overlap
neighbours; dialogs opened from the widget are unaffected; nothing outside the box changes.

---

## Best Practices

### Do's

- ✅ Keep widgets focused and single-purpose
- ✅ Support all three size modes
- ✅ Use semantic color classes for theming
- ✅ Handle loading and error states gracefully
- ✅ Use the provided `SL` SDK for API calls
- ✅ Use structured `NavigationRequest` for cross-app navigation
- ✅ Include `params` for any extra context the target app needs

### Don'ts

- ❌ Don't bundle React or SmartLinks SDK
- ❌ Don't use hardcoded colors
- ❌ Don't assume specific viewport sizes
- ❌ Don't make widgets too complex (use full app for that)
- ❌ Don't store state that should persist (use parent or SDK)
- ❌ Don't construct portal URLs manually — use `NavigationRequest` instead

---

## Widget Manifest

Each app exports a `WIDGET_MANIFEST` for discovery:

```typescript
export const WIDGET_MANIFEST = {
  version: '1.0.0',        // Widget bundle version
  reactVersion: '19.x',    // Required React version
  widgets: [
    {
      name: 'ExampleWidget',
      description: 'Demo widget showing SmartLinks integration',
      sizes: ['compact', 'standard', 'large']
    }
  ]
};
```

Parent applications can use this manifest to:
- Verify version compatibility
- Discover available widgets
- Show widget descriptions in UI

---

## Testing Widgets Locally

During development, you can test widgets within the app itself:

```typescript
// In a development page
import { ExampleWidget } from '@/widgets';
import * as SL from '@proveanything/smartlinks';

function WidgetTestPage() {
  return (
    <div className="p-8 space-y-8">
      <h2>Compact</h2>
      <ExampleWidget
        collectionId="test"
        appId="example"
        SL={SL}
        size="compact"
      />
      
      <h2>Standard</h2>
      <ExampleWidget
        collectionId="test"
        appId="example"
        SL={SL}
        size="standard"
      />
      
      <h2>Large</h2>
      <ExampleWidget
        collectionId="test"
        appId="example"
        SL={SL}
        size="large"
      />
    </div>
  );
}
```

---

## File Structure

```
src/widgets/
├── index.ts              # Main exports barrel
├── types.ts              # SmartLinksWidgetProps, NavigationRequest, and related types
├── WidgetWrapper.tsx     # Error boundary + Suspense wrapper
└── ExampleWidget/
    ├── index.tsx         # Re-export
    └── ExampleWidget.tsx # Widget implementation
```

When creating new widgets, follow this structure:
1. Create a folder: `src/widgets/MyWidget/`
2. Add component: `MyWidget.tsx`
3. Add re-export: `index.tsx`
4. Export from: `src/widgets/index.ts`
5. Add to: `WIDGET_MANIFEST`
