// src/types/collection.ts
import { AssetRef } from "./asset"
import type { AppConfigSettings } from "./appConfiguration"

/**
 * One version of a collection: one more link into the same products, for when a product
 * needs two GS1 Digital Links that open different things (see docs/versions.md).
 */
export interface CollectionVersion {
  /** The name people see ("Plain", "Trade") */
  title: string
  /** The code a link for this version carries: `?v=<code>` */
  code: string
  /** What the version is for */
  description?: string
}

/**
 * Represents a Collection object.
 */
export interface Collection {
  /** Unique identifier for the collection */
  id: string
  /** Human-readable title of the collection */
  title: string
  /** Description of collection */
  description: string

  /** Slim reference to the collection's header/hero image */
  headerImage?: AssetRef | null
  /** Slim reference to the collection's logo image */
  logoImage?: AssetRef | null
  /** Collection's loader image */
  loaderImage?: {
    /** Override name for the file */
    overwriteName: string
    /** Name of the asset */
    name: string
    /** File type/extension */
    type: string
    /** URL to the asset */
    url: string
  }
  /** Array of supported languages */
  languages?: {
    /** Language code (e.g., "fr", "it", "es") */
    code: string
    /** Human-readable language name (e.g., "French", "Italian") */
    lang: string
    /** Whether this language is supported */
    supported: boolean
  }[],
  /**
   * Who has a role in the business, by user id. Not in a visitor's read: it is there when the signed-in
   * person has a role (how a host tells an admin from a visitor). Always there in `collections.admin.get`.
   */
  roles?: {
    [userId: string]: string
  }
  /** Array of group tag names */
  groupTags?: string[] // Array of group tag names
  /** Whether the collection has a custom domain */
  redirectUrl?: string // Whether the collection has a custom domain
  /** The claimed Hub subdomain prefix (e.g. "acme" → acme.smartlinks.host) */
  hubName?: string
  /** The collection's bring-your-own custom Hub domain (e.g. "hub.acme.com") */
  hubCustomDomain?: string
  /**
   * The collection's SITE HOST on the tenant domain — computed by the server, never stored:
   * `<hubName>.smartlinks.host` when a name is claimed, else the default `c-<collectionId>.smartlinks.host`.
   * Hub serves it, and app functions are reachable under it at `https://<siteHost>/_fn/…`
   * (see SL.functions.siteUrl).
   */
  siteHost?: string | null
  /** The shortId of this collection */
  shortId: string, // The shortId of this collection
  /** if dark mode is enabled for this collection */
  dark?: boolean // if dark mode is enabled for this collection
  /** Primary theme color */
  primaryColor?: string
  /** Secondary theme color */
  secondaryColor?: string
  portalUrl?: string // URL for the collection's portal (if applicable)
  /**
   * The address this collection's short links (`/c/{shortId}/…`, `/gc/{shortId}/…`, `/q/{shortId}/…`)
   * resolve on: `https://host`, no path. Usually the same as `portalUrl`; an older collection can hold
   * its short code on another shared domain. Computed by the API; use `portalUrl` when it is absent.
   */
  shortCodeUrl?: string
  /**
   * Versions: more links into the same products, each with its own code. A link for one
   * carries `?v=<code>`; a link with no `v` is the default version (docs/versions.md).
   */
  versions?: CollectionVersion[]
  /** Allow users to claim products without providing a proof ID (auto-generates serial on-demand) */
  allowAutoGenerateClaims?: boolean

  /** The app that opens as the collection's front page on the older customer pages, by app id. Missing when none is set. */
  homepageApp?: string

  /** The sign-in (Auth Kit) this collection uses by default. `null` or missing when none is set; write `null` to clear it. */
  defaultAuthKitId?: string | null

}

/** A collection as the business sees it (`collections.admin.*`): the public collection, plus its roles and business-only settings. */
export interface AdminCollection extends Collection {
  /** Who has a role in the business, by user id. */
  roles: {
    [userId: string]: string
  }
  /** Business-only collection behaviour, never in public reads. */
  admin?: {
    /**
     * Redirect behavior for plain collection-level scans (a short link with
     * no product/serial code in the path, e.g. `https://.../c/shortId`).
     * Unset means such links always go to the normal collection page.
     */
    redirect?: CollectionRedirectConfig
  }
}

/**
 * Redirect rule for plain collection-level scans.
 * - `fixed` / `dynamic` - redirect the entire collection to one URL/template,
 *   defined right here via `url`/`template`.
 * - `deep` - defer to the collection's product-level, facet-rule, and
 *   collection-wide redirect config (checked in that order) instead.
 */
export interface CollectionRedirectConfig {
  mode: 'fixed' | 'dynamic' | 'deep'
  /** Required when mode === 'fixed' */
  url?: string
  /** Mustache template, required when mode === 'dynamic' */
  template?: string
}


// Derived request types
export type CollectionInput = Omit<Collection, 'id' | 'shortId'>
export interface CollectionUpdateInput extends Partial<Omit<Collection, 'id' | 'shortId' | 'headerImage' | 'logoImage'>> {
  /** Pass the existing `AssetRef` unchanged to keep the current image, or a URL string to bring in a new file. */
  headerImage?: AssetRef | string | null
  /** Pass the existing `AssetRef` unchanged to keep the current image, or a URL string to bring in a new file. */
  logoImage?: AssetRef | string | null
  /**
   * Where the business's scans go, read back as `admin.redirect`. Written with the dot, so nothing else
   * in `admin` is touched. `{ mode: 'default' }` switches it off.
   */
  'admin.redirect'?: CollectionRedirectConfig | { mode: 'default' }
}

/**
 * What a collection's own domain is for:
 * - `"links"` (default): a links domain (e.g. `id.brand.com`) — GS1 Digital Links, short links and QR
 *   codes, the portal, and the API and sign-in on the brand's domain. Stored as `redirectUrl`.
 * - `"site"`: a site domain — the collection's Hub (`hubCustomDomain`), or an app website when an
 *   `appId` is given. Served through the site runtime (CNAME to `cname.smartlinks.host`).
 */
export type DomainTarget = "links" | "site"

/**
 * Response from checking whether a Hub subdomain name is available.
 */
export interface HubAvailabilityResult {
  /** Whether the name can be claimed by this collection */
  available: boolean
  /** The full domain that was checked (e.g. "acme.smartlinks.host") */
  domain: string
}

/**
 * Configuration for an app module within a collection.
 */
export interface AppConfig {
  // App Definition Fields
  /** Unique identifier for the app */
  id: string
  /** Underling app module id */
  srcAppId: string
  /** Display name of the app */
  name: string
  /** Optional description of the app */
  description?: string
  /** Optional icon for the app */
  faIcon?: string
  /** app category */
  category: "Authenticity" | "Documentation" | "Commerce" | "Engagement" | "AI" | "Digital Product Passports" | "Integration" | "Web3" | "Other";

  // Collection-Specific Configuration
  /** Whether the app is enabled for this collection */
  active?: boolean
  /** Whether the app is only accessible to owners */
  ownersOnly?: boolean
  /** Whether the app is hidden in the UI */
  hidden?: boolean
  
  /** Universal iframe URL for external embedding */
  publicIframeUrl?: string

  /** Where to get the app manifest for AI and widget definitions */
  manifestUrl?: string

  /** supports multiple pages / deep links into the app */
  supportsDeepLinks?: boolean;

  // App Component Configuration
  /** App component configuration */
  usage: {
    collection: boolean;  // use at the collecton level
    product: boolean; // use at the product level
    proof: boolean;  // use at the proof level
    widget: boolean; // has a widget component available
  }

  directComponent: boolean; // Whether the app provides a direct React component for embedding (instead of using an iframe)
  
  // Additional app definition fields
  [key: string]: any
}

/**
 * Response containing app configurations for a collection.
 *
 * As of 2026-07-18 this endpoint (`/public/collection/:id/app/config`) also
 * carries the `appConfig` settings-group entitlements data (`system`,
 * `addOns`, `itemRecordMode`, etc.) alongside the app catalog — the same
 * dataset documented in docs/appConfig.md, delivered by this endpoint
 * instead of a separate `appConfiguration.getConfig({ appId: 'appConfig' })`
 * call. Admin-only overrides are never included here since this is a
 * public-only endpoint.
 */
export interface AppsConfigResult extends Omit<AppConfigSettings, 'id' | 'apps'> {
  /** Array of app catalog definitions for this collection. */
  apps: AppConfig[]
}

/**
 * A user's access level on a collection. Access is stored in the collection's `roles` map
 * (userId → level). Server-enforced tiers are `User` < `Admin` < `Owner`; `Reporter` / `Assigner`
 * are legacy values still accepted but not part of the enforced hierarchy. `None` removes access.
 */
export type CollectionAccessLevel = 'Owner' | 'Admin' | 'Assigner' | 'Reporter' | 'User' | 'None'

/** A user who has access to a collection (as returned by {@link collections.admin.listUsers}). */
export interface CollectionUser {
  /** The user's id (auth uid). */
  uid: string
  /** The user's access level on this collection. */
  access: CollectionAccessLevel | string
  /** Display name, if known. */
  name?: string
  /** Email address, if known. */
  email?: string
}

/** Input for {@link collections.inviteUser}. */
export interface InviteUserInput {
  /** Email address to invite. */
  email: string
  /** Optional display name (used when creating a brand-new account). */
  name?: string
  /** Access level to grant on the collection. Apply it with {@link collections.admin.setUserAccess} after inviting. */
  access: CollectionAccessLevel | string
  /** The login / auth-kit collection the account lives in (for branding + where the login is created). Default `'global'`. */
  loginCollectionId?: string
  /** Origin used to build the branded invite link. Defaults to `window.location.origin` in the browser. */
  consoleOrigin?: string
}

/** One thing the readiness list says (GET /admin/collection/:id/readiness). */
export interface ReadinessItem {
  /** 'problem': something won't work; 'warning': works, probably not what's meant; 'info': worth knowing. */
  level: 'problem' | 'warning' | 'info'
  /** e.g. SIGN_IN_MISSING, SIGN_IN_STANDARD, CRM_NOT_IN_PLAN, CRM_OFF, PRODUCTS_OFF, NO_CLAIM_CODES, PAYMENTS_NOT_CONNECTED, PAYMENTS_UNFINISHED */
  code: string
  /** Plain words for the business. */
  message: string
  /** The app that needs it (master id) and its name. */
  app?: string
  appName?: string
  /**
   * The screen that fixes it: `open` is the adminViews.openApp payload; studioPath a plain link.
   * `open.appId: 'payments'` is Studio's own Payments page, not an app.
   */
  fix?: { label: string; open: { appId: string; view?: string }; studioPath: string }
}

/** What the installed apps need and whether it's there. `ready` is false when any item is a problem. */
export interface CollectionReadiness {
  ready: boolean
  items: ReadinessItem[]
}

// ── Domains, settings groups and serial codes (collections.admin.registerDomain, getSettings, getSN…) ──────────

/** A site subdomain's state at Cloudflare (its certificate and whether it is live). */
export interface CustomHostnameStatus {
  provider: 'cloudflare'
  /** Cloudflare's id for the custom hostname */
  id: string
  hostname: string
  /** Cloudflare's hostname status, e.g. "pending", "active", "blocked", "moved", "deleted" */
  status: string
  /** Cloudflare's certificate status, e.g. "pending_validation", "active"; null when not known */
  sslStatus: string | null
  /** The one to show: live, still being set up, or given up */
  state: 'ACTIVE' | 'PROVISIONING' | 'FAILED'
  /** The same state in the shape of a Google certificate, for code that reads `managed.state` */
  managed: { domains: string[]; state: 'ACTIVE' | 'PROVISIONING' | 'FAILED' }
  /** Validation and verification messages from Cloudflare; empty when there are none */
  errors: string[]
}

/** The other half of a site domain (www.x.com and x.com), connected alongside it. */
export interface DomainOtherHalf {
  domain: string
  connected: boolean
  /** Why not, when connected is false */
  reason?: 'DOMAIN_TAKEN' | 'DOMAIN_IN_USE' | 'ERROR'
}

/**
 * `collections.admin.registerDomain`. A links domain, or a bare site domain (x.com): nothing but `other`, when
 * there is one. A site subdomain: its CustomHostnameStatus, with `other` when its other half exists.
 */
export type RegisterDomainResult = Partial<CustomHostnameStatus> & { other?: DomainOtherHalf }

/**
 * A Google-managed certificate, as Google's Certificate Manager describes it. Passed through from Google:
 * only the fields relied on are named.
 */
export interface GoogleManagedCertificate {
  /** projects/…/locations/global/certificates/cert-<domain with dashes> */
  name: string
  managed?: {
    domains?: string[]
    /** "PROVISIONING" | "ACTIVE" | "FAILED" (Google may add others) */
    state?: string
    [key: string]: any
  }
  [key: string]: any
}

/**
 * `collections.admin.getDomainStatus`. A site subdomain answers CustomHostnameStatus (`provider: 'cloudflare'`);
 * a links domain or a bare site domain answers Google's certificate. Both carry `managed.state`.
 */
export type DomainStatus = CustomHostnameStatus | GoogleManagedCertificate

/**
 * One settings group of a collection. Each feature shapes its own group, so say what yours holds:
 * `collections.getSettings<MyGroup>(…)`. `id` (the group's name) is always there. Top-level strings whose
 * key starts with "secret" come back masked; the public read leaves out the top-level `admin`, `owner` and
 * `systemPrivate` blocks.
 */
export type SettingsGroup<T = any> = Omit<T, 'admin' | 'owner' | 'systemPrivate'> & {
  /** The group's name, as in the address */
  id: string
}

/** A settings group as the business sees it (`collections.admin.getSettings`): with its `admin`, `owner` and `systemPrivate` blocks. */
export type AdminSettingsGroup<T = any> = T & {
  /** The group's name, as in the address */
  id: string
}

/** What a serial code points at: a product (its id), or one item of a product. */
export type SerialAssignment = string | { productId: string; proofId?: string }
