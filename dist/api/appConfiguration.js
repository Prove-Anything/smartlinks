var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
// src/api/appConfiguration.ts
import { checkArgs } from "../args.js";
import { request, post, del } from "../http.js";
import * as cache from "../cache.js";
import { collections as collectionApi } from "./collection.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
function getWidgetsMap(config) {
    if (!config || typeof config !== 'object' || Array.isArray(config))
        return {};
    const widgets = config.widgets;
    if (!widgets || typeof widgets !== 'object' || Array.isArray(widgets))
        return {};
    return widgets;
}
function buildAppPath(opts, type, admin) {
    const base = admin ? "admin" : "public";
    let path = `/${base}`;
    if (opts.collectionId) {
        path += `/collection/${encodeURIComponent(opts.collectionId)}`;
        if (opts.productId) {
            path += `/product/${encodeURIComponent(opts.productId)}`;
            if (opts.variantId) {
                path += `/variant/${encodeURIComponent(opts.variantId)}`;
            }
            else if (opts.batchId) {
                path += `/batch/${encodeURIComponent(opts.batchId)}`;
            }
        }
    }
    path += `/app/${encodeURIComponent(opts.appId)}`;
    if (type === "data" || type === "dataItem") {
        path += "/data";
        if (type === "dataItem" && opts.itemId) {
            path += `/${encodeURIComponent(opts.itemId)}`;
        }
    }
    return path;
}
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
export var userAppData;
(function (userAppData) {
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
    async function getConfig(appId) {
        const path = `/public/auth/app/${encodeURIComponent(appId)}`;
        return request(path);
    }
    userAppData.getConfig = getConfig;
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
    async function setConfig(appId, params) {
        checkArgs("userAppData.setConfig(appId, { config })", arguments, true);
        const { config } = params;
        const path = `/public/auth/app/${encodeURIComponent(appId)}`;
        return post(path, config);
    }
    userAppData.setConfig = setConfig;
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
    async function removeConfig(appId) {
        const path = `/public/auth/app/${encodeURIComponent(appId)}`;
        return del(path);
    }
    userAppData.removeConfig = removeConfig;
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
    async function list(params) {
        checkArgs("userAppData.list({ appId, … })", arguments, false);
        const { appId } = params, options = __rest(params, ["appId"]);
        const path = `/public/auth/app/${encodeURIComponent(appId)}/data${listQuery(options)}`;
        return request(path);
    }
    userAppData.list = list;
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
    async function get(itemId, params) {
        checkArgs("userAppData.get(itemId, { appId })", arguments, true);
        const { appId } = params;
        const path = `/public/auth/app/${encodeURIComponent(appId)}/data/${encodeURIComponent(itemId)}`;
        return request(path);
    }
    userAppData.get = get;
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
    async function set(params) {
        checkArgs("userAppData.set({ appId, item })", arguments, false);
        const { appId, item } = params;
        const path = `/public/auth/app/${encodeURIComponent(appId)}/data`;
        return post(path, item);
    }
    userAppData.set = set;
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
    async function remove(itemId, params) {
        checkArgs("userAppData.remove(itemId, { appId })", arguments, true);
        const { appId } = params;
        const path = `/public/auth/app/${encodeURIComponent(appId)}/data/${encodeURIComponent(itemId)}`;
        return del(path);
    }
    userAppData.remove = remove;
})(userAppData || (userAppData = {}));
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
export var appConfiguration;
(function (appConfiguration) {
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
    async function getConfig(opts) {
        return request(buildAppPath(opts, "config", false));
    }
    appConfiguration.getConfig = getConfig;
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
    async function getWidgetInstance(opts) {
        return widgetInstanceOf(opts, await getConfig(widgetScope(opts)));
    }
    appConfiguration.getWidgetInstance = getWidgetInstance;
    function widgetScope(opts) {
        const { widgetId: _widgetId } = opts, configOpts = __rest(opts, ["widgetId"]);
        return configOpts;
    }
    function widgetInstanceOf(opts, config) {
        const widgets = getWidgetsMap(config);
        const instance = widgets[opts.widgetId];
        if (!instance || typeof instance !== 'object' || Array.isArray(instance)) {
            throw new Error(`Widget instance \"${opts.widgetId}\" not found for app \"${opts.appId}\"`);
        }
        return instance;
    }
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
    async function listWidgetInstances(opts) {
        return widgetSummaries(await getConfig(opts));
    }
    appConfiguration.listWidgetInstances = listWidgetInstances;
    function widgetSummaries(config) {
        const widgets = getWidgetsMap(config);
        return Object.entries(widgets).map(([id, instance]) => {
            var _a;
            const widgetInstance = instance && typeof instance === 'object' && !Array.isArray(instance)
                ? instance
                : {};
            const resolvedId = typeof widgetInstance.id === 'string' && widgetInstance.id.trim()
                ? widgetInstance.id
                : id;
            return Object.assign(Object.assign({}, widgetInstance), { id: resolvedId, name: typeof widgetInstance.name === 'string' && widgetInstance.name.trim()
                    ? widgetInstance.name
                    : resolvedId, type: typeof ((_a = widgetInstance.widget) === null || _a === void 0 ? void 0 : _a.type) === 'string'
                    ? widgetInstance.widget.type
                    : undefined });
        });
    }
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
    async function listData(opts) {
        const path = buildAppPath(opts, "data", false);
        return request(`${path}${listQuery({ limit: opts.limit, cursor: opts.cursor })}`);
    }
    appConfiguration.listData = listData;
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
    async function getDataItem(opts) {
        if (!opts.itemId)
            throw new Error("itemId is required for getDataItem");
        const path = buildAppPath(opts, "dataItem", false);
        return request(path);
    }
    appConfiguration.getDataItem = getDataItem;
    /**
     * The business's reads of app configuration: the admin route, which also returns the config's `admin`
     * block (left out of the public read) and data items the public can't see. Writing and deleting are always
     * the business's: {@link setConfig}, {@link removeConfig}, {@link setDataItem}, {@link removeDataItem}.
     */
    let admin;
    (function (admin) {
        /**
         * The config as the business sees it, `admin` block included. Takes what {@link getConfig} takes.
         * Where nothing has been saved yet the answer is `{}`, as it is for the public read.
         */
        async function getConfig(opts) {
            var _a;
            // The admin route answers nothing saved with no body at all (a 204), at every scope.
            return (_a = (await request(buildAppPath(opts, "config", true)))) !== null && _a !== void 0 ? _a : {};
        }
        admin.getConfig = getConfig;
        /** One widget instance from the business's view of the config. Takes what the public call takes. */
        async function getWidgetInstance(opts) {
            return widgetInstanceOf(opts, await getConfig(widgetScope(opts)));
        }
        admin.getWidgetInstance = getWidgetInstance;
        /** Every widget instance in the business's view of the config. */
        async function listWidgetInstances(opts) {
            return widgetSummaries(await getConfig(opts));
        }
        admin.listWidgetInstances = listWidgetInstances;
        /** The app's data items as the business sees them. Takes what {@link listData} takes. */
        async function listData(opts) {
            const path = buildAppPath(opts, "data", true);
            return request(`${path}${listQuery({ limit: opts.limit, cursor: opts.cursor })}`);
        }
        admin.listData = listData;
        /** One data item as the business sees it. Takes what {@link getDataItem} takes. */
        async function getDataItem(opts) {
            if (!opts.itemId)
                throw new Error("itemId is required for getDataItem");
            return request(buildAppPath(opts, "dataItem", true));
        }
        admin.getDataItem = getDataItem;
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
        async function setConfig(opts) {
            const path = buildAppPath(opts, "config", true);
            return post(path, opts.config);
        }
        admin.setConfig = setConfig;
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
        async function removeConfig(opts) {
            const path = buildAppPath(opts, "config", true);
            return del(path);
        }
        admin.removeConfig = removeConfig;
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
        async function setDataItem(opts) {
            const path = buildAppPath(opts, "data", true);
            return post(path, opts.data);
        }
        admin.setDataItem = setDataItem;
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
        async function removeDataItem(opts) {
            if (!opts.itemId)
                throw new Error("itemId is required for removeDataItem");
            const path = buildAppPath(opts, "dataItem", true);
            return del(path);
        }
        admin.removeDataItem = removeDataItem;
    })(admin = appConfiguration.admin || (appConfiguration.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('appConfiguration', isAdmin, admin, appConfiguration);
    }
    appConfiguration.adminIf = adminIf;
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
    async function listWidgets(params) {
        checkArgs("appConfiguration.listWidgets({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        let path = `/public/collection/${encodeURIComponent(collectionId)}/app/widgets`;
        if (options === null || options === void 0 ? void 0 : options.force) {
            path += '?force=true';
        }
        return request(path);
    }
    appConfiguration.listWidgets = listWidgets;
    const APP_CONFIG_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
    function appConfigCacheKey(collectionId) {
        // Same key IframeResponder uses for this endpoint — sharing the cache
        // entry means whichever caller hits it first warms it for the other.
        return `apps:${collectionId}`;
    }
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
    function resolveFeature(system, flag) {
        var _a;
        const value = (_a = system === null || system === void 0 ? void 0 : system.features) === null || _a === void 0 ? void 0 : _a[flag];
        if (value === true)
            return true;
        if (value === false)
            return false;
        return (system === null || system === void 0 ? void 0 : system.accountType) === 'enterprise';
    }
    appConfiguration.resolveFeature = resolveFeature;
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
    async function getAppConfig(params) {
        checkArgs("appConfiguration.getAppConfig({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const key = appConfigCacheKey(collectionId);
        if (options === null || options === void 0 ? void 0 : options.force)
            cache.invalidate(key);
        return cache.getOrFetch(key, () => collectionApi.getAppsConfig(collectionId), { ttl: APP_CONFIG_CACHE_TTL, storage: 'session' });
    }
    appConfiguration.getAppConfig = getAppConfig;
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
    async function isFeatureEnabled(flag, params) {
        checkArgs("appConfiguration.isFeatureEnabled(flag, { collectionId, … })", arguments, true);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const cfg = await getAppConfig(Object.assign({ collectionId }, options));
        return resolveFeature(cfg === null || cfg === void 0 ? void 0 : cfg.system, flag);
    }
    appConfiguration.isFeatureEnabled = isFeatureEnabled;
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
    function isFeatureEnabledSync(flag, params) {
        checkArgs("appConfiguration.isFeatureEnabledSync(flag, { collectionId })", arguments, true);
        const { collectionId } = params;
        const cfg = cache.peek(appConfigCacheKey(collectionId));
        if (!cfg)
            return undefined;
        return resolveFeature(cfg.system, flag);
    }
    appConfiguration.isFeatureEnabledSync = isFeatureEnabledSync;
    /**
     * Parts that are OFF until switched on: a missing key is off. Newer capabilities most businesses don't
     * use (`workforce`: badges, shared devices, stepping in; `assetManagement`: approval, usage rights, fields;
     * `gs1`: identifiers, industry codes and link types for trading partners).
     * docs/appConfig.md §8a.
     */
    appConfiguration.OFF_UNTIL_SWITCHED = ['workforce', 'assetManagement', 'gs1'];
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
    function resolveEnabled(cfg, key) {
        var _a, _b, _c, _d, _e;
        if (key === 'gs1') {
            const plan = (_b = (_a = cfg === null || cfg === void 0 ? void 0 : cfg.system) === null || _a === void 0 ? void 0 : _a.features) === null || _b === void 0 ? void 0 : _b.gs1;
            const chosen = (_c = cfg === null || cfg === void 0 ? void 0 : cfg.enabled) === null || _c === void 0 ? void 0 : _c.gs1;
            return plan !== false && (chosen === true || (plan === true && chosen !== false));
        }
        return appConfiguration.OFF_UNTIL_SWITCHED.includes(key) ? ((_d = cfg === null || cfg === void 0 ? void 0 : cfg.enabled) === null || _d === void 0 ? void 0 : _d[key]) === true : ((_e = cfg === null || cfg === void 0 ? void 0 : cfg.enabled) === null || _e === void 0 ? void 0 : _e[key]) !== false;
    }
    appConfiguration.resolveEnabled = resolveEnabled;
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
    async function isEnabled(key, params) {
        checkArgs("appConfiguration.isEnabled(key, { collectionId, … })", arguments, true);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return resolveEnabled(await getAppConfig(Object.assign({ collectionId }, options)), key);
    }
    appConfiguration.isEnabled = isEnabled;
    /** Cache-only `isEnabled` — `undefined` until `getAppConfig()` has been read this page load. */
    function isEnabledSync(key, params) {
        checkArgs("appConfiguration.isEnabledSync(key, { collectionId })", arguments, true);
        const { collectionId } = params;
        const cfg = cache.peek(appConfigCacheKey(collectionId));
        if (!cfg)
            return undefined;
        return resolveEnabled(cfg, key);
    }
    appConfiguration.isEnabledSync = isEnabledSync;
})(appConfiguration || (appConfiguration = {}));
