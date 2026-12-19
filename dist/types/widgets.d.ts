import type { TagContext } from './nfc.js';
import type { ItemContext } from './itemContext.js';
/**
 * Structured navigation request emitted via the `onNavigate` prop when a
 * widget or container needs to navigate the parent platform shell to another
 * app or to a specific deep-link within an app.
 *
 * The portal orchestrator receives this object and performs the navigation
 * while preserving hierarchy context (`collectionId`, `productId`, etc.).
 *
 * Legacy callers may still pass a plain string path; the `onNavigate`
 * signature accepts both.  New widgets and containers should always use the
 * structured form.
 */
export interface NavigationRequest {
    /** Target app ID to activate */
    appId: string;
    /** Deep link / page within the target app (forwarded as `pageId`) */
    deepLink?: string;
    /** Extra URL params forwarded to the target app */
    params?: Record<string, string>;
    /** Optionally switch to a specific product before showing the app */
    productId?: string;
    /** Optionally switch to a specific proof before showing the app */
    proofId?: string;
}
/**
 * Standard props received by every SmartLinks widget and container.
 *
 * These are passed by the parent platform (portal shell, OrchestratedPortal,
 * or a custom host) when mounting a widget or container component.
 *
 * **`SL` type note:** at runtime `SL` is the fully-initialised
 * `@proveanything/smartlinks` SDK instance.  It is typed as
 * `Record<string, unknown>` here to avoid a circular self-import; cast to
 * a more specific type in your app code if needed.
 */
export interface SmartLinksWidgetProps {
    /** Collection context — required */
    collectionId: string;
    /** App identifier — required */
    appId: string;
    /** Product context — present when the portal is scoped to a product */
    productId?: string;
    /** Proof (scan/instance) context */
    proofId?: string;
    /**
     * Which variant / batch of the product the visitor's link was for (`?variant=` / `?batch=` on the
     * page). The host passes them to every app on the product and to the widgets it embeds.
     */
    variantId?: string;
    batchId?: string;
    /** Authenticated user info, if the viewer is logged in */
    user?: {
        id?: string;
        email?: string;
        name?: string;
        admin?: boolean;
    };
    /**
     * Pre-initialised SmartLinks SDK instance provided by the parent platform.
     * At runtime this is `typeof import('@proveanything/smartlinks')`.
     */
    SL: Record<string, unknown>;
    /**
     * Navigation callback.  Emit a `NavigationRequest` to ask the parent
     * platform to navigate to another app.  A legacy plain-string path is also
     * accepted for backward compatibility.
     */
    onNavigate?: (request: NavigationRequest | string) => void;
    /** Base URL of the full public portal, used for constructing deep links */
    publicPortalUrl?: string;
    /**
     * Authenticity context for the specific item (proof) the URL points at,
     * resolved via an NFC tap or a serial proof URL. `undefined` for
     * collection- and product-only URLs, where there's no item to verify.
     * See docs/item-context.md.
     */
    itemContext?: ItemContext;
    /**
     * @deprecated Use `itemContext.tag` instead. Kept for one release for
     * backward compatibility with scanner-aware apps that read raw NFC/SUN
     * data directly. See docs/item-context.md.
     */
    tag?: TagContext;
    /** Responsive size hint */
    size?: 'compact' | 'standard' | 'large';
    /** BCP-47 language code (e.g. `'en'`, `'fr'`) */
    lang?: string;
    /** Translation key overrides */
    translations?: Record<string, string>;
    /**
     * Show ANOTHER app's widget inside this app, rendered by the host (Portal / Hub):
     * `<EmbeddedWidget appId="raffle" size="standard" widgetId="…" />`. The host loads it, gives it the
     * same context you have, keeps it in its own router and contains any crash. Absent outside a host.
     * Only first-party widgets and your own publisher's apps can be embedded. See docs/widgets.md
     * "Using another app's widget".
     */
    EmbeddedWidget?: EmbeddedWidgetComponent;
}
/** Props of the host-provided `EmbeddedWidget` (see {@link SmartLinksWidgetProps.EmbeddedWidget}). */
export interface EmbeddedWidgetProps {
    /** The app whose widget to show, as installed on this collection. */
    appId: string;
    /** Which of its widget components (its manifest `widgets.components[].name`). Default: the first. */
    component?: string;
    /** Size hint the widget may honour. */
    size?: 'compact' | 'standard' | 'large';
    /** A configured instance of the widget (apps with widget instances — see "Widget Instance Resolution"). */
    widgetId?: string;
    /** Extra props for the widget: its documented props / settings. */
    props?: Record<string, unknown>;
    className?: string;
    /** Shown when the widget can't be shown (not installed, no widget, not allowed, failed). Default: nothing. */
    fallback?: unknown;
    /** Shown while it loads. Default: nothing. */
    loading?: unknown;
}
/** A React component taking {@link EmbeddedWidgetProps} (typed loosely: the SDK doesn't depend on React). */
export type EmbeddedWidgetComponent = (props: EmbeddedWidgetProps) => any;
