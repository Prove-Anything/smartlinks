import { checkArgs } from "../args"
import { request, post } from "../http"
import type { AddressFront, AddressNameAvailability, AddressResponse, AppPageLink } from "../types/address"

/**
 * The business's address in one place (admin): its name, what its front page shows, and its apps' pages
 * under `/_apps/<name>/` (prove docs/design/business-address.md, app-page-addresses.md). Changes reach
 * visitors within about a minute.
 */
export namespace address {
  const base = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/address`

  /**
   * Where an app's public page is, on the business's own address. Public: use it from the app's admin
   * ("Open the game") and from share buttons, instead of building the CDN address by hand. Add the app's
   * own route to it: `${link.url}#/play`. The page carries no collectionId or appId: the address says it.
   * Resolves null when the app has no page on that collection (not installed, or a connector).
   *
   * @example
   * const link = await SL.address.page(appId, { collectionId })
   * window.open(`${link?.url ?? fallback}#/play`, '_blank')
   */
  export async function page(appId: string, params: { collectionId: string }): Promise<AppPageLink | null> {
    checkArgs("address.page(appId, { collectionId })", arguments, true)
    const { collectionId } = params
    try {
      return await request<AppPageLink>(`/public/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/page`)
    } catch (e) {
      if ((e as { statusCode?: number })?.statusCode === 404) return null
      throw e
    }
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /** Everything about the business's address: name, own domain, front page, websites that can take it, app pages. */
    export async function get(params: { collectionId: string }): Promise<AddressResponse> {
      checkArgs("address.admin.get({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<AddressResponse>(base(collectionId))
    }

    /** Is this name free? (lower-case letters, numbers and hyphens) */
    export async function checkName(params: { collectionId: string; name: string }): Promise<AddressNameAvailability> {
      checkArgs("address.admin.checkName({ collectionId, name })", arguments, false)
      const { collectionId, name } = params
      return request<AddressNameAvailability>(`${base(collectionId)}/available?${new URLSearchParams({ name })}`)
    }

    /**
     * Choose (or change) the business's name: `<name>.smartlinks.host`. The previous name is released.
     * @throws ErrorResponse 400 BAD_NAME, 409 NAME_TAKEN
     */
    export async function setName(params: { collectionId: string; name: string }): Promise<{ name: string; host: string }> {
      checkArgs("address.admin.setName({ collectionId, name })", arguments, false)
      const { collectionId, name } = params
      return post<{ name: string; host: string }>(`${base(collectionId)}/name`, { name })
    }

    /**
     * What the front page shows. Applies to the business's name, its automatic address and its own domain
     * together. A website must be installed and live; a redirect must be https and not one of its own addresses.
     * @throws ErrorResponse 400 BAD_FRONT | BAD_URL | REDIRECT_LOOP, 404 APP_NOT_INSTALLED, 409 PRODUCTION_ONLY | NOT_A_WEBSITE
     */
    export async function setFront(params: { collectionId: string } & AddressFront): Promise<{ front: AddressFront }> {
      checkArgs("address.admin.setFront({ collectionId, … })", arguments, false)
      const { collectionId, ...front } = params
      return post<{ front: AddressFront }>(`${base(collectionId)}/front`, front)
    }

    /**
     * Rename an app's page (old names keep redirecting) and/or show it on the holding page.
     * @throws ErrorResponse 400 PAGE_NAME_INVALID, 404 APP_NOT_INSTALLED, 409 PAGE_NAME_TAKEN
     */
    export async function setPage(appId: string, params: { collectionId: string } & { name?: string; listed?: boolean }): Promise<{ name?: string; listed?: boolean }> {
      checkArgs("address.admin.setPage(appId, { collectionId, … })", arguments, true)
      const { collectionId, ...change } = params
      return post<{ name?: string; listed?: boolean }>(`${base(collectionId)}/pages/${encodeURIComponent(appId)}`, change)
    }
  }
}
