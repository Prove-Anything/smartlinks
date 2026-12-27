import { CollectionWidgetsResult, CollectionWidgetsGetOptions } from "../types/appManifest.js";
import type { AppsConfigResult } from "../types/collection.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { WidgetInstanceGetOptions, WidgetInstance, WidgetInstanceSummary, SystemBlock } from "../types/appConfiguration.js";
import type { Deleted, Public } from "../types/common.js";
/**
 * Options for collection/product-scoped app configuration.
 * This data is set by admins and applies to all users within the scope.
 */
export type AppConfigOptions = {
    /** The app ID */
    appId: string;
    /** Collection ID (required for most operations) */
    collectionId?: string;
    /** Product ID (optional - for product-scoped config) */
    productId?: string;
    /** Variant ID (optional - for variant-scoped config) */
    variantId?: string;
    /** Batch ID (optional - for batch-scoped config) */
    batchId?: string;
    /** Item ID - required for getDataItem/removeDataItem */
    itemId?: string;
    /**
     * Configuration object for setConfig.
     * For admin-only values in app config, store them under a top-level `admin` object.
     * Public reads return the root config but omit `config.admin`.
     */
    config?: any;
    /** Data object for setDataItem. Best for small keyed scoped documents rather than richer app domain objects. */
    data?: any;
};
/**
 * User-specific app data storage.
 * This data is global per user+app and shared across all collections.
 * Perfect for personal preferences, settings, and user-generated content.
 *
 * @example
 * ```typescript
 * // Store user's garden bed layout
 * await userAppData.set({
 *   appId: 'garden-planner',
 *   item: {
 *     id: 'bed-1',
 *     name: 'Vegetable Bed',
 *     plants: ['tomatoes', 'peppers']
 *   },
 * });
 *
 * // Get all user's data for this app
 * const { items: beds } = await userAppData.list({ appId: 'garden-planner', limit: 50 });
 *
 * // Get specific item
 * const bed = await userAppData.get('bed-1', { appId: 'garden-planner' });
 *
 * // Remove item
 * await userAppData.remove('bed-1', { appId: 'garden-planner' });
 * ```
 */
export declare namespace userAppData {
    /**
     * The signed-in person's own config for an app: one JSON object per person and app. Throws a 404
     * `NOT_FOUND` when they have never saved one.
     *
     * @param appId - The app ID
     * @returns The user's config object
     *
     * @example
     * ```typescript
     * const config = await userAppData.getConfig('allergy-tracker');
     * // Returns: { allergies: ['peanuts'], notifications: true }
     * ```
     */
    function getConfig<T = any>(appId: string): Promise<T>;
    /**
     * Save the signed-in person's config for an app. It REPLACES the whole object: read it first and send
     * everything you want kept. (Unlike `appConfiguration.admin.setConfig`, which merges.)
     *
     * @param appId - The app ID
     * @param config - The config object to store
     *
     * @example
     * ```typescript
     * await userAppData.setConfig('allergy-tracker', {
     *   config: { allergies: ['peanuts', 'shellfish'], notifications: true },
     * });
     * ```
     */
    function setConfig<T = any>(appId: string, params: {
        config: any;
    }): Promise<T>;
    /**
     * Delete user's config blob for an app.
     *
     * @param appId - The app ID
     *
     * @example
     * ```typescript
     * await userAppData.removeConfig('allergy-tracker');
     * ```
     */
    function removeConfig(appId: string): Promise<Deleted>;
    /**
     * List the user's data items for an app, a page at a time.
     *
     * @param appId - The app ID
     * @param options - `limit` (50 unless you say) and `cursor`
     * @returns `{ items, nextCursor }`: the data items are in `items`, each with an `id` field; pass
     *   `nextCursor` back as `cursor` for the next page (null on the last).
     *
     * @example
     * ```typescript
     * let page = await userAppData.list({ appId: 'garden-planner', limit: 50 });
     * // page.items: [{ id: 'bed-1', name: 'Vegetables', ... }, { id: 'bed-2', ... }]
     * while (page.nextCursor) page = await userAppData.list({ appId: 'garden-planner', limit: 50, cursor: page.nextCursor });
     * ```
     */
    function list(params: {
        appId: string;
    } & ListOptions): Promise<ListResult<any>>;
    /**
     * Get a specific user data item by ID.
     *
     * @param appId - The app ID
     * @param itemId - The item ID
     * @returns The data item
     *
     * @example
     * ```typescript
     * const bed = await userAppData.get('bed-1', { appId: 'garden-planner' });
     * // Returns: { id: 'bed-1', name: 'Vegetable Bed', plants: [...] }
     * ```
     */
    function get<T = any>(itemId: string, params: {
        appId: string;
    }): Promise<T>;
    /**
     * Create or update a user data item.
     * The item object must include an `id` field.
     *
     * @param appId - The app ID
     * @param item - The data item (must include `id`)
     * @returns The saved item
     *
     * @example
     * ```typescript
     * await userAppData.set({
     *   appId: 'garden-planner',
     *   item: {
     *     id: 'bed-1',
     *     name: 'Vegetable Bed',
     *     plants: ['tomatoes', 'peppers'],
     *     location: { x: 10, y: 20 }
     *   },
     * });
     * ```
     */
    function set<T = any>(params: {
        appId: string;
        item: any;
    }): Promise<T>;
    /**
     * Delete a user data item by ID.
     *
     * @param appId - The app ID
     * @param itemId - The item ID to delete
     *
     * @example
     * ```typescript
     * await userAppData.remove('bed-1', { appId: 'garden-planner' });
     * ```
     */
    function remove(itemId: string, params: {
        appId: string;
    }): Promise<Deleted>;
}
/**
 * Collection/Product-scoped app configuration.
 * This is admin-managed configuration that applies to all users within the scope.
 * Root-level config fields are typically part of the public view; if you need admin-only
 * values, store them under a top-level `admin` object so public reads can omit them.
 *
 * @example
 * ```typescript
 * // Get collection-level app config
 * const config = await appConfiguration.getConfig({
 *   appId: 'warranty-portal',
 *   collectionId: 'my-collection'
 * });
 *
 * // Set product-level config (admin only)
 * await appConfiguration.admin.setConfig({
 *   appId: 'warranty-portal',
 *   collectionId: 'my-collection',
 *   productId: 'product-123',
 *   config: { warrantyPeriod: 24 }
 * });
 *
 * // List product-level data items
 * const { items } = await appConfiguration.listData({
 *   appId: 'product-docs',
 *   collectionId: 'my-collection',
 *   productId: 'product-123'
 * });
 * ```
 */
export declare namespace appConfiguration {
    /**
    * An app's saved config for a collection (or a product, variant or batch), as a visitor may see it
    * (public): `{}` when nothing was ever saved, never an error. The config's top-level `admin` and `owner`
    * blocks are left out; `appConfiguration.admin.getConfig` returns them.
     *
     * @param opts - Configuration options including appId and scope (collectionId, productId, etc.)
     * @returns The configuration object
     *
     * @example
     * ```typescript
     * const config = await appConfiguration.getConfig({
     *   appId: 'warranty-portal',
     *   collectionId: 'my-collection'
     * });
     * ```
     */
    function getConfig<T = any>(opts: AppConfigOptions): Promise<Public<T>>;
    /**
     * Resolve a configured widget instance by ID from an app's stored config.
     * This is a thin convenience wrapper over `getConfig()` that reads `config.widgets[widgetId]`.
     *
     * @param opts - Scope options plus the widget instance ID
     * @returns The configured widget instance
     *
     * @example
     * ```typescript
     * const widget = await appConfiguration.getWidgetInstance({
     *   collectionId: 'my-collection',
     *   appId: 'widget-toolkit',
     *   widgetId: 'launch-countdown'
     * })
     * ```
     */
    function getWidgetInstance<TWidget = any>(opts: WidgetInstanceGetOptions): Promise<WidgetInstance<TWidget>>;
    /**
     * List configured widget instances for an app.
     * Useful for picker UIs, setup schemas, and widget-to-widget references.
     *
     * @param opts - App config scope options
     * @returns Array of widget instance summaries
     *
     * @example
     * ```typescript
     * const widgets = await appConfiguration.listWidgetInstances({
     *   collectionId: 'my-collection',
     *   appId: 'widget-toolkit'
     * })
     * ```
     */
    function listWidgetInstances(opts: Omit<WidgetInstanceGetOptions, 'widgetId'>): Promise<WidgetInstanceSummary[]>;
    /**
      * Get all keyed data items for an app within a scope.
      * Best for a small set of standalone documents such as FAQs, menus, lookup tables,
      * or content fragments where the caller typically knows the item IDs.
      *
      * If you are modelling richer app entities that need filtering, lifecycle fields,
      * visibility, ownership, or relationships, prefer `app.records`, `app.cases`,
      * or `app.threads` instead.
     *
     * @param opts - Options including appId and scope (collectionId, productId, etc.), plus paging:
     *   `limit` and `cursor`
     * @returns `{ items, nextCursor, count }`: the data items are in `items`, 50 at a time unless you
     *   give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null`
     *   means that was the last one.
     *
     * @example
     * ```typescript
     * const scope = { appId: 'product-docs', collectionId: 'my-collection', productId: 'product-123' }
     * let page = await appConfiguration.listData({ ...scope, limit: 100 });
     * while (page.nextCursor) {
     *   page = await appConfiguration.listData({ ...scope, limit: 100, cursor: page.nextCursor });
     * }
     * ```
     */
    function listData(opts: AppConfigOptions & ListOptions): Promise<ListResult<any>>;
    /**
      * Get a single keyed data item by ID within a scope.
      * This is ideal when you already know the exact ID of a simple scoped document.
      *
      * For richer domain objects that users browse or query, prefer `app.records`,
      * `app.cases`, or `app.threads`.
     *
     * @param opts - Options including appId, scope, and itemId
     * @returns The data item
     *
     * @example
     * ```typescript
     * const item = await appConfiguration.getDataItem({
     *   appId: 'product-docs',
     *   collectionId: 'my-collection',
     *   productId: 'product-123',
     *   itemId: 'manual-1'
     * });
     * ```
     */
    function getDataItem<T = any>(opts: AppConfigOptions): Promise<Public<T>>;
    /**
     * The business's reads of app configuration: the admin route, which also returns the config's `admin`
     * block (left out of the public read) and data items the public can't see. Writing and deleting are always
     * the business's: {@link setConfig}, {@link removeConfig}, {@link setDataItem}, {@link removeDataItem}.
     */
    namespace admin {
        /**
         * The config as the business sees it, `admin` block included. Takes what {@link getConfig} takes.
         * Where nothing has been saved yet the answer is `{}`, as it is for the public read.
         */
        function getConfig<T = any>(opts: AppConfigOptions): Promise<T>;
        /** One widget instance from the business's view of the config. Takes what the public call takes. */
        function getWidgetInstance<TWidget = any>(opts: WidgetInstanceGetOptions): Promise<WidgetInstance<TWidget>>;
        /** Every widget instance in the business's view of the config. */
        function listWidgetInstances(opts: Omit<WidgetInstanceGetOptions, 'widgetId'>): Promise<WidgetInstanceSummary[]>;
        /** The app's data items as the business sees them. Takes what {@link listData} takes. */
        function listData(opts: AppConfigOptions & ListOptions): Promise<ListResult<any>>;
        /** One data item as the business sees it. Takes what {@link getDataItem} takes. */
        function getDataItem<T = any>(opts: AppConfigOptions): Promise<T>;
        /**
        * Save an app's config for a collection or a narrower scope (admin only). It MERGES into what is saved:
        * keys you leave out are kept, objects merge key by key, and arrays and plain values are replaced. So
        * there is no need to read first, and sending one key changes one key. Returns the whole config.
        * Only the top-level `admin` and `owner` blocks are kept from visitors: `getConfig` returns every other key.
         *
         * @param opts - Configuration options including appId, scope, and config data
         * @returns The saved configuration
         *
         * @example
         * ```typescript
         * await appConfiguration.admin.setConfig({
         *   appId: 'warranty-portal',
         *   collectionId: 'my-collection',
         *   config: { warrantyPeriod: 24, supportEmail: 'support@example.com' }
         * });
         * ```
         */
        function setConfig<T = any>(opts: AppConfigOptions): Promise<T>;
        /**
         * Delete app configuration for a collection/product scope.
         * Requires admin authentication.
         *
         * @param opts - Configuration options including appId and scope
         *
         * @example
         * ```typescript
         * await appConfiguration.admin.removeConfig({
         *   appId: 'warranty-portal',
         *   collectionId: 'my-collection',
         * });
         * ```
         */
        function removeConfig(opts: AppConfigOptions): Promise<Deleted>;
        /**
          * Set/create a keyed data item within a scope.
         * Requires admin authentication.
          *
          * Use this for simple scoped documents attached to a collection/product/variant/batch,
          * especially when you want a small number of items with stable IDs.
          *
          * Do not treat this as the default write path for every app-owned entity. If the data
          * starts behaving like a real object with lifecycle, filtering, visibility, ownership,
          * history, or relationships, prefer `app.records`, `app.cases`, or `app.threads`.
         *
         * @param opts - Options including appId, scope, and data
         * @returns The saved data item
         *
         * @example
         * ```typescript
         * await appConfiguration.admin.setDataItem({
         *   appId: 'product-docs',
         *   collectionId: 'my-collection',
         *   productId: 'product-123',
         *   data: { id: 'manual-1', title: 'User Manual', url: 'https://...' }
         * });
         * ```
         */
        function setDataItem<T = any>(opts: AppConfigOptions): Promise<T>;
        /**
          * Delete a keyed data item by ID within a scope.
         * Requires admin authentication.
         *
         * @param opts - Options including appId, scope, and itemId
         *
         * @example
         * ```typescript
         * await appConfiguration.admin.removeDataItem({
         *   appId: 'product-docs',
         *   collectionId: 'my-collection',
         *   productId: 'product-123',
         *   itemId: 'manual-1'
         * });
         * ```
         */
        function removeDataItem(opts: AppConfigOptions): Promise<Deleted>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `appConfiguration.adminIf(isAdmin).get(…)`. Always admin is `appConfiguration.admin.get(…)`; always public is
     * `appConfiguration.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof appConfiguration;
    function adminIf(isAdmin: boolean): typeof admin | typeof appConfiguration;
    /**
     * Fetches ALL widget data (manifests + bundle files) for a collection in one call.
     * Returns everything needed to render widgets with zero additional requests.
     *
     * This solves N+1 query problems by fetching manifests, JavaScript bundles,
     * and CSS files in parallel on the server.
     *
     * @param params - `collectionId`, and `force: true` to bypass the server's cache
     * @returns `{ items, nextCursor }`: one entry per app with a widget, in `items`, with its manifest
     *   and bundle files. It always comes back whole: there is no `limit` or `cursor`, and `nextCursor`
     *   is always `null`.
     * @throws ErrorResponse if the request fails
     *
     * @example
     * ```typescript
     * // Fetch all widget data for a collection
     * const { items: apps } = await appConfiguration.listWidgets({ collectionId });
     * // apps: [{ appId, manifest, widget, container, admin }, ...]
     * //   widget / container: { js: { umd?, esm? }, css?, source?, styles? }
     * //     source / styles - the bundle inlined (when small enough); js / css - URLs otherwise.
     * //   admin - URL of the app's app.admin.json (setup / tunable options), or null.
     * // Bundles don't ship React: they resolve shared libraries from the HOST's globals
     * // (host-dependency-contract.md), so loading one is a host's job.
     * //
     * // Inside a host (Portal / Hub), an app showing ANOTHER app's widget should not load
     * // bundles itself - use the host-provided EmbeddedWidget prop:
     * //   <EmbeddedWidget appId="raffle" size="standard" />   (docs/widgets.md)
     *
     * // Force refresh all widgets
     * const { items: fresh } = await appConfiguration.listWidgets({ collectionId, force: true });
     * ```
     */
    function listWidgets(params: {
        collectionId: string;
    } & CollectionWidgetsGetOptions): Promise<CollectionWidgetsResult>;
    /**
     * Resolve whether a feature flag is on, applying the `accountType` default:
     * `enterprise` accounts default every flag to **on** unless `features[flag]`
     * is explicitly `false`; `standard` accounts (or missing `accountType`)
     * default every flag to **off** unless `features[flag]` is explicitly `true`.
     * An explicit value always wins over the default either way.
     *
     * This is the same logic `isFeatureEnabled()` / `isFeatureEnabledSync()` use
     * internally — call those instead in normal code. `system.features` and
     * `accountType` are public data (no admin-only feature-check path exists),
     * so there's no reason to fetch differently for an admin surface. This is
     * exposed separately only for the rare case where you already have a
     * `system` block in hand from somewhere other than `getAppConfig()` (e.g.
     * server-rendered props) and want to resolve a flag from it directly.
     *
     * @example
     * ```typescript
     * const enabled = appConfiguration.resolveFeature(someSystemBlock, 'custom_domain');
     * ```
     */
    function resolveFeature(system: SystemBlock | undefined, flag: string): boolean;
    /**
     * Fetch the collection's app catalog + `appConfig` entitlements data in one
     * call — installed modules (`apps`), resolved entitlements (`system.features`,
     * `system.meters`, etc.), and item-handling settings. This is `/public/collection/:id/app/config`
     * (`collections.getAppsConfig()`), which now carries both; there's no need to
     * separately read the `appConfig` settings group
     * (`collections.getSettings(collectionId, { settingGroup: 'appConfig' })`) for
     * public reads. Cached in-memory (and sessionStorage) for `ttl` so repeated
     * calls across a page/session are cheap; pass `force` to bypass the cache
     * after a mutation (e.g. after `entitlements-reconcile`).
     *
     * For admin-only data (`systemPrivate`), read the settings group as the business:
     * `collections.admin.getSettings(collectionId, { settingGroup: 'appConfig' })`.
     * It is a settings group, not an app's config, so `appConfiguration.admin.getConfig`
     * does not hold it; and this endpoint is public-only and never returns it.
     *
     * See docs/appConfig.md for the full contract.
     *
     * @example
     * ```typescript
     * const cfg = await appConfiguration.getAppConfig({ collectionId });
     * console.log(cfg.system?.features);
     * ```
     */
    function getAppConfig(params: {
        collectionId: string;
    } & {
        force?: boolean;
    }): Promise<AppsConfigResult>;
    /**
     * Check whether a feature flag is enabled for a collection, per
     * `appConfig.system.features` — applying the `accountType` default (see
     * `resolveFeature()`): enterprise accounts default every flag to on unless
     * explicitly set to `false`. This is the standard way for subapps to gate
     * features — it reads through the same cache as `getAppConfig`, so calling
     * it repeatedly (e.g. once per component) does not re-fetch on every call.
     *
     * This is always async because the very first call for a collection has
     * nothing to read yet. If you need a synchronous check (e.g. inside a
     * render function), call this once during app init to warm the cache,
     * then use `isFeatureEnabledSync()` afterwards.
     *
     * @example
     * ```typescript
     * if (await appConfiguration.isFeatureEnabled('custom_domain', { collectionId })) {
     *   enableCustomDomainUI();
     * }
     * ```
     */
    function isFeatureEnabled(flag: string, params: {
        collectionId: string;
    } & {
        force?: boolean;
    }): Promise<boolean>;
    /**
     * Synchronous, cache-only check for a feature flag. Returns `undefined` if
     * `getAppConfig()` / `isFeatureEnabled()` hasn't been called yet for this
     * collection this page load (i.e. nothing to read without an await) — treat
     * `undefined` as "not yet known", not as "disabled".
     *
     * @example
     * ```typescript
     * // Warm the cache once, e.g. in a top-level effect:
     * useEffect(() => { appConfiguration.isFeatureEnabled('custom_domain', { collectionId }) }, [collectionId]);
     *
     * // Elsewhere, read synchronously without an await:
     * const enabled = appConfiguration.isFeatureEnabledSync('custom_domain', { collectionId });
     * if (enabled === undefined) {
     *   // not warmed yet — fall back to a loading state or the async version
     * }
     * ```
     */
    function isFeatureEnabledSync(flag: string, params: {
        collectionId: string;
    }): boolean | undefined;
    /**
     * Parts that are OFF until switched on: a missing key is off. Newer capabilities most businesses don't
     * use (`workforce`: badges, shared devices, stepping in; `assetManagement`: approval, usage rights, fields;
     * `gs1`: identifiers, industry codes and link types for trading partners).
     * docs/appConfig.md §8a.
     */
    const OFF_UNTIL_SWITCHED: readonly string[];
    /**
     * Has the collection SWITCHED ON this part of the platform (`appConfig.enabled[key]`)? A missing
     * key is on — only an explicit `false` is off — except the parts in `OFF_UNTIL_SWITCHED`, which need an
     * explicit `true`. This is "does this business use it", not "does the plan allow it": for something a
     * plan gates, check `resolveFeature()` as well. docs/appConfig.md §8a.
     *
     * `gs1` answers for the plan too, given `system`: a plan with it on counts until the business switches it
     * off, and a plan that rules it out always wins. Don't check `resolveFeature()` for it: that is on for every
     * enterprise account, and GS1 is shown only to a business that asked.
     */
    function resolveEnabled(cfg: {
        enabled?: Record<string, boolean>;
        system?: {
            features?: Record<string, any> | null;
        } | null;
    } | null | undefined, key: string): boolean;
    /**
     * Has the collection switched on `key` (`products`, `crm`, `analytics`, `hub`, `portal`,
     * `printStudio`, or an app's own key)? Hide what's off: a website-only business switches off
     * products and the CRM, so menus, cards and setup steps for them shouldn't appear.
     *
     * @example
     * ```typescript
     * if (await appConfiguration.isEnabled('products', { collectionId })) showProductsMenu();
     * ```
     */
    function isEnabled(key: string, params: {
        collectionId: string;
    } & {
        force?: boolean;
    }): Promise<boolean>;
    /** Cache-only `isEnabled` — `undefined` until `getAppConfig()` has been read this page load. */
    function isEnabledSync(key: string, params: {
        collectionId: string;
    }): boolean | undefined;
}
