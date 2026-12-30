// src/api/collection.ts
import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import {
  Collection,
  AdminCollection,
  AdminSettingsGroup,
  CollectionInput,
  CollectionUpdateInput,
  AppsConfigResult,
  DomainTarget,
  HubAvailabilityResult,
  CollectionUser,
  CollectionAccessLevel,
  InviteUserInput,
  CollectionReadiness,
  RegisterDomainResult,
  DomainStatus,
  SettingsGroup,
  SerialAssignment
} from "../types/collection"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

/**
 * A collection is one business's space: its products, people and settings. Read one, list the ones you manage,
 * and manage its address and domains.
 */
export namespace collections {

  /**
   * Retrieves a single Collection by its ID.
   * @param collectionId – Identifier of the collection
   * @param admin – If true, fetches from the admin endpoint
   * @returns Promise resolving to a CollectionResponse object
   * @throws ErrorResponse if the request fails
   */
  export async function get(collectionId: string): Promise<Collection> {
    return _get(false, collectionId)
  }

  async function _get(admin: boolean, collectionId: string): Promise<AdminCollection> {
    const base = admin ? '/admin/collection' : '/public/collection';
    const path = `${base}/${encodeURIComponent(collectionId)}`;
    return request<AdminCollection>(path);
  }

  /**
   * Retrieve a collection by its shortId (public endpoint).
   * @param shortId – The short identifier of the collection
   * @returns Promise resolving to a CollectionResponse object
   */
  export async function getShortId(shortId: string): Promise<Collection> {
    const path = `/public/collection/getShortId/${encodeURIComponent(shortId)}`
    return request<Collection>(path)
  }

  /**
   * Resolve the collection for the current Hub domain (public endpoint).
   *
   * The server derives the requesting domain from the request headers
   * (`X-Source-Domain` / `X-Forwarded-Host` / `Host`), so no identifier is
   * passed — this is the call a Hub frontend makes on load to find out which
   * collection it is serving, whether it's reached via `{brand}.smartlinks.host`
   * or a bring-your-own custom domain (e.g. `hub.acme.com`).
   *
   * @returns Promise resolving to the CollectionResponse mapped to the domain
   * @throws ErrorResponse (404) if no collection is mapped to the domain
   */
  export async function getByHub(): Promise<Collection> {
    const path = `/public/collection/getByHub`
    return request<Collection>(path)
  }

  /**
   * Resolve the collection for an explicit Hub domain (public endpoint).
   *
   * Unlike {@link getByHub}, the domain is passed explicitly rather than derived
   * from request headers — use this for raw/cross-origin calls where the Hub
   * frontend knows its own hostname (e.g. "erbauer.smartlinks.host").
   *
   * @param domain – The Hub domain to resolve (custom domain or {brand}.smartlinks.host)
   * @returns Promise resolving to the CollectionResponse mapped to the domain
   * @throws ErrorResponse (404) if no collection is mapped to the domain
   */
  export async function getByDomain(domain: string): Promise<Collection> {
    const path = `/public/collection/by-domain/${encodeURIComponent(domain)}`
    return request<Collection>(path)
  }

  /**
   * Retrieve a specific settings group for a collection.
   * Public reads return the public view of the settings group. If the stored payload contains
   * a top-level `admin` object, that block is omitted from public responses and included when
   * `admin === true`.
   * @param collectionId – Identifier of the collection
   * @param settingGroup – The settings group name
   * @param admin – If true, use the admin endpoint and include the admin-only settings block
   * @returns Promise resolving to the settings object, with the group's name as `id`. Say what the group
   *   holds for typed fields: `collections.getSettings<MyGroup>(…)`. A group that does not exist answers
   *   `null` (the server answers nothing for it, and so does it for a group only the business may read),
   *   so allow for that where the group may be missing: `(await collections.getSettings(…)) ?? defaults`.
   */
  export async function getSettings<T = any>(collectionId: string, params: { settingGroup: string }): Promise<SettingsGroup<T> | null> {
    checkArgs("collections.getSettings(collectionId, { settingGroup })", arguments, true)
    const { settingGroup } = params
    return _getSettings<T>(false, collectionId, settingGroup)
  }

  async function _getSettings<T = any>(admin: boolean, collectionId: string, settingGroup: string): Promise<AdminSettingsGroup<T> | null> {
    const base = admin ? '/admin/collection' : '/public/collection'
    const path = `${base}/${encodeURIComponent(collectionId)}/settings/${encodeURIComponent(settingGroup)}`
    // A group that does not exist is answered with no body (a 204): nothing, not an error.
    return (await request<AdminSettingsGroup<T> | null>(path)) ?? null
  }

  /**
   * Retrieve all configured app module definitions for a collection (public endpoint),
   * plus the collection's `appConfig` entitlements data (`system.features`, `system.meters`,
   * `entitledAppGroups`, `itemRecordMode`, etc.) in the same response. See docs/appConfig.md.
   * Prefer `appConfiguration.getAppConfig()` / `isFeatureEnabled()` for entitlement reads —
   * they call this endpoint under the hood and cache the result.
   * @param collectionId – Identifier of the collection
   * @returns Promise resolving to an AppsConfigResult containing the app catalog and entitlements
   * @throws ErrorResponse if the request fails
   */
  export async function getAppsConfig(collectionId: string): Promise<AppsConfigResult> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/app/config`
    return request<AppsConfigResult>(path)
  }

  /**
   * Invite a user to a collection by email (admin only). Creates or links their account in the login /
   * auth-kit collection (`loginCollectionId`, default `'global'`) and emails them an invite (new account)
   * or an added-to-collection notice (existing account); returns their `uid`. This does NOT grant access
   * on its own — follow with {@link setUserAccess} to set their level (this mirrors the console flow).
   * POST /user/inviteUser
   * @param collectionId - The collection the user is being added to (the invite's target)
   * @param input - Invite details (email, optional name, access level, login collection, origin)
   * @returns Promise resolving to the invited user's `{ uid }`
   */
  export async function inviteUser(
    collectionId: string,
    input: InviteUserInput
  ): Promise<{ uid: string }> {
    const consoleOrigin =
      input.consoleOrigin ?? (typeof window !== 'undefined' ? window.location.origin : undefined)
    return post<{ uid: string }>(`/user/inviteUser`, {
      email: input.email.trim(),
      name: input.name,
      collectionId: input.loginCollectionId ?? 'global',
      targetCollectionId: collectionId,
      accessLevel: input.access,
      consoleOrigin
    })
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link collections.get} through the admin route. */
    export async function get(collectionId: string): Promise<AdminCollection> {
      return _get(true, collectionId)
    }

    /** {@link collections.getSettings} through the admin route. `null` where the group does not exist. */
    export async function getSettings<T = any>(collectionId: string, params: { settingGroup: string }): Promise<AdminSettingsGroup<T> | null> {
    checkArgs("collections.admin.getSettings(collectionId, { settingGroup })", arguments, true)
    const { settingGroup } = params
      return _getSettings<T>(true, collectionId, settingGroup)
    }

    /**
     * What the collection's installed apps need and whether it's there (sign-in, customers, products,
     * something to claim), in plain words, each with the screen that fixes it. Admin. Never fails on a
     * part it can't read: that part is left out.
     * @example const { ready, items } = await collections.admin.readiness(collectionId)
     */
    export async function readiness(collectionId: string): Promise<CollectionReadiness> {
      return request<CollectionReadiness>(`/admin/collection/${encodeURIComponent(collectionId)}/readiness`)
    }

    /**
     * The collections the signed-in user can work on (admin), a page at a time. Page with `limit`
     * (50 unless you say) and `cursor`. There is no public list of collections: read one with
     * `collections.get`.
     * @param options - `limit` and `cursor`
     * @returns Promise resolving to `{ items, nextCursor }`, where `items` are CollectionResponse objects
     * @throws ErrorResponse if the request fails
     *
     * @example
     * ```typescript
     * let page = await collections.admin.list({ limit: 50 })
     * page.items.forEach(c => console.log(c.id, c.title))
     * while (page.nextCursor) page = await collections.admin.list({ limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(options: ListOptions = {}): Promise<ListResult<AdminCollection>> {
      return request<ListResult<AdminCollection>>(`/admin/collection${listQuery(options)}`);
    }

    /**
     * Check whether a Hub subdomain name is available to claim (admin only).
     * @param collectionId – Identifier of the collection making the request
     * @param name – Proposed subdomain prefix (lowercase letters, numbers, hyphens; max 63 chars)
     * @returns Promise resolving to { available, domain }
     * @throws ErrorResponse (400) if the name fails validation or is reserved
     */
    export async function checkHubAvailability(collectionId: string, params: { name: string }): Promise<HubAvailabilityResult> {
      checkArgs("collections.admin.checkHubAvailability(collectionId, { name })", arguments, true)
      const { name } = params
      const queryParams = new URLSearchParams({ name })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/hub/available?${queryParams}`
      return request<HubAvailabilityResult>(path)
    }

    /**
     * Claim or rename the Hub subdomain for a collection (admin only).
     *
     * Maps `{hubName}.smartlinks.host` to the collection. If the collection
     * already had a different hub name, the previous subdomain is released
     * automatically.
     *
     * @param collectionId – Identifier of the collection
     * @param hubName – The subdomain prefix to claim (e.g. "acme")
     * @returns Promise resolving to the updated CollectionResponse (with hubName set)
     * @throws ErrorResponse (400) on invalid/reserved name, (409) if already taken by another collection
     */
    export async function claimHub(collectionId: string, params: { hubName: string }): Promise<AdminCollection> {
      checkArgs("collections.admin.claimHub(collectionId, { hubName })", arguments, true)
      const { hubName } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/hub`
      return post<AdminCollection>(path, { hubName })
    }

    /**
     * Connect one of the collection's own domains and start its certificate (admin only).
     *
     * @param collectionId – Identifier of the collection
     * @param domain – The fully-qualified domain (e.g. "id.acme.com", "hub.acme.com")
     * @param target – `"links"` (default) for a links domain (GS1 Digital Links, short links, portal),
     *   or `"site"` for the collection's Hub domain.
     * @returns Promise resolving when registration has been initiated: a site subdomain's status, and
     *   `other` when the domain's other half (www.x.com and x.com) was connected with it; `{}` for a links domain
     * @throws ErrorResponse if the request fails (409 DOMAIN_IN_USE when it's already the other kind)
     */
    export async function registerDomain(collectionId: string, params: { domain: string; target?: DomainTarget }): Promise<RegisterDomainResult> {
      checkArgs("collections.admin.registerDomain(collectionId, { domain, target })", arguments, true)
      const { domain, target = "links" } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain`
      return post<RegisterDomainResult>(path, { domain, target })
    }

    /**
     * Get the certificate status of the collection's own domain (admin only).
     * @param collectionId – Identifier of the collection
     * @param target – Which domain to check: `"links"` (default, its `redirectUrl`)
     *   or `"site"` (its Hub domain, `hubCustomDomain`)
     * @returns Promise resolving to the certificate / custom hostname details. Read `managed.state`
     *   ("ACTIVE", "PROVISIONING" or "FAILED"): both kinds of answer carry it
     * @throws ErrorResponse (404) if the relevant domain is not set
     */
    export async function getDomainStatus(collectionId: string, params: { target?: DomainTarget } = {}): Promise<DomainStatus> {
      checkArgs("collections.admin.getDomainStatus(collectionId, { target })", arguments, true)
      const { target = "links" } = params
      const queryParams = new URLSearchParams({ target })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain?${queryParams}`
      return request<DomainStatus>(path)
    }

    /**
     * Remove the collection's links domain (admin only). It stops working straight away: QR codes,
     * GS1 Digital Links and short links printed with it no longer open. Its certificate goes and
     * `redirectUrl` is cleared. (Site domains are removed from the site's settings.)
     * @param collectionId – Identifier of the collection
     * @param domain – The links domain to remove
     * @returns Promise resolving to `{ released }`
     * @throws ErrorResponse (409 SITE_DOMAIN) if the domain is a site's domain
     */
    export async function releaseDomain(collectionId: string, params: { domain: string }): Promise<{ released: string }> {
      checkArgs("collections.admin.releaseDomain(collectionId, { domain })", arguments, true)
      const { domain } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain/${encodeURIComponent(domain)}`
      return del<{ released: string }>(path)
    }

    /**
     * Update a specific settings group for a collection (admin endpoint).
     * This writes through the admin endpoint, but root-level fields are still part of the public
     * settings payload. Put confidential values under `settings.admin` if they should only be
     * returned on admin reads.
     * @param collectionId – Identifier of the collection
     * @param settingGroup – The settings group name
     * @param settings – The settings to save: an object, merged into what is stored (objects merge, lists
     *   and plain values replace)
     * @returns Promise resolving to the whole group after the merge
     *
     * **Merges:** the settings you send are merged into the stored group at every depth, so send only what changes. A list is replaced whole, and so is each group inside `publicAccess` (a group you leave out of `publicAccess` goes back to its default).
     */
    export async function updateSettings<T = any>(collectionId: string, params: { settingGroup: string; settings: Partial<T> }): Promise<AdminSettingsGroup<T>> {
      checkArgs("collections.admin.updateSettings(collectionId, { settingGroup, settings })", arguments, true)
      const { settingGroup, settings } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/settings/${encodeURIComponent(settingGroup)}`
      return post<AdminSettingsGroup<T>>(path, settings)
    }

    /**
     * Create a new collection (admin only).
     * @param data – Collection creation data
     * @returns Promise resolving to a CollectionResponse object
     * @throws ErrorResponse if the request fails
     */
    export async function create(data: CollectionInput): Promise<AdminCollection> {
      const path = `/admin/collection`;
      return post<AdminCollection>(path, data);
    }

    /**
     * Update a collection (admin only).
     * @param collectionId – Identifier of the collection
     * @param data – Collection update data
     * @returns Promise resolving to a CollectionResponse object
     * @throws ErrorResponse if the request fails
     */
    export async function update(collectionId: string, data: CollectionUpdateInput): Promise<AdminCollection> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}`;
      return put<AdminCollection>(path, data);
    }

    /**
     * Delete a collection (admin only).
     * @param collectionId – Identifier of the collection
     * @returns Promise resolving to `{ id, deleted: true }`
     * @throws ErrorResponse if the request fails
     */
    export async function remove(collectionId: string): Promise<Deleted> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}`;
      return del<Deleted>(path);
    }

    /**
     * Hand out new serial codes for a collection (admin only). Every call gives codes never given
     * before, carrying on from the collection's own counter: it is not a list to read twice.
     * @param collectionId - Identifier of the collection
     * @param startIndex - Not used: the codes always carry on from the collection's own counter
     * @param count - Number of serial codes to hand out (default: 10)
     * @returns Promise resolving to the new codes, in order
     * @throws ErrorResponse if the request fails
     */
    export async function listSerials(params: { collectionId: string; startIndex?: number; count?: number }
    ): Promise<string[]> {
      checkArgs("collections.admin.listSerials({ collectionId, startIndex, count })", arguments, false)
      const { collectionId, startIndex = 0, count = 10 } = params
      const queryParams = new URLSearchParams({
        startIndex: startIndex.toString(),
        count: count.toString()
      })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/getSN?${queryParams}`
      return request<string[]>(path)
    }

    /**
     * Look up a serial number by code for a collection (admin only).
     * @param collectionId - Identifier of the collection
     * @param codeId - The serial number code to look up
     * @returns Promise resolving to the code's place in the series (1 = the first code handed out), or
     *   null when it is not one of this collection's codes
     * @throws ErrorResponse if the request fails
     */
    export async function getBySerial(codeId: string, params: { collectionId: string }
    ): Promise<number | null> {
      checkArgs("collections.admin.getBySerial(codeId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/lookupSN/${encodeURIComponent(codeId)}`
      return request<number | null>(path)
    }

    /**
     * Assign a value to a serial number for a collection (admin only).
     * @param collectionId - Identifier of the collection
     * @param codeId - The serial number code to assign
     * @param value - What the code points at: a product id, or `{ productId, proofId? }` for one item
     * @returns Promise resolving to true when saved, or null when it is not one of this collection's codes
     * @throws ErrorResponse if the request fails
     */
    export async function assignSN(codeId: string, params: { collectionId: string; value: SerialAssignment }
    ): Promise<true | null> {
      checkArgs("collections.admin.assignSN(codeId, { collectionId, value })", arguments, true)
      const { collectionId, value } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/assignSN/${encodeURIComponent(codeId)}`
      return post<true | null>(path, { value })
    }

    /**
     * List the users with access to a collection, each with their access level (admin only). Access is
     * stored in the collection's `roles` map (userId → level); this resolves each to name/email.
     * A page at a time: page with `limit` (50 unless you say) and `cursor`.
     * GET /admin/collection/:collectionId/getUsers
     * @param collectionId - Identifier of the collection
     * @param options - `limit` and `cursor`
     * @returns Promise resolving to `{ items, nextCursor }`, where `items` are the collection's users
     *
     * @example
     * ```typescript
     * let page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50 })
     * page.items.forEach(u => console.log(u.email, u.access))
     * while (page.nextCursor) page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function listUsers(params: { collectionId: string } & ListOptions): Promise<ListResult<CollectionUser>> {
      checkArgs("collections.admin.listUsers({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return request<ListResult<CollectionUser>>(`/admin/collection/${encodeURIComponent(collectionId)}/getUsers${listQuery(options)}`)
    }

    /**
     * Grant, change, or remove a user's access level on a collection (admin only). Pass `null` or
     * `'None'` to remove access. The server enforces privilege-escalation rules — you cannot grant an
     * access level above your own, nor change a user whose level is above yours.
     * POST /admin/collection/:collectionId/updateUserAccess
     * @param collectionId - Identifier of the collection
     * @param userId - The user (auth uid) whose access to change
     * @param access - The new access level, or `null` to remove access
     */
    export async function setUserAccess(userId: string, params: { collectionId: string; access: CollectionAccessLevel | null }
    ): Promise<void> {
      checkArgs("collections.admin.setUserAccess(userId, { collectionId, access })", arguments, true)
      const { collectionId, access } = params
      await post<any>(`/admin/collection/${encodeURIComponent(collectionId)}/updateUserAccess`, {
        userId,
        access: access ?? 'None'
      })
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `collections.adminIf(isAdmin).get(…)`. Always admin is `collections.admin.get(…)`; always public is
   * `collections.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof collections
  export function adminIf(isAdmin: boolean): typeof admin | typeof collections
  export function adminIf(isAdmin: boolean): typeof admin | typeof collections {
    return pickAdmin('collections', isAdmin, admin, collections)
  }
}
