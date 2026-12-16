import { request, post } from "../http"
import type { Device, DeviceCreateInput, DeviceCreated, DevicePairingCode, DevicePaired, DeviceListOptions } from "../types/badges"
import type { ListResult } from "../types/list"

const enc = encodeURIComponent

/**
 * Shared devices paired to the business (a tablet on the floor, a till), where people step in with
 * their badges (`badges.stepIn`). An admin adds one and gets a six-digit code; the device enters it with
 * `pair` and gets its own session. Unpairing ends that session. Only for a site with its own logins.
 * See docs/badges.md.
 */
export namespace devices {
  const adm = (c: string) => `/admin/collection/${enc(c)}/devices`

  /**
   * On the device: enter the code an admin was given. Answers the device's own session; use it as the
   * bearer token on that device (`setBearerToken(paired.token)`).
   * @throws `BAD_CODE` when the code is wrong, used or out of time; `TOO_MANY_TRIES`
   */
  export async function pair(params: { collectionId: string; code: string }): Promise<DevicePaired> {
    return post<DevicePaired>(`/public/collection/${enc(params.collectionId)}/devices/pair`, { code: params.code })
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /** The business's devices (admin), a page at a time. */
    export async function list(params: { collectionId: string } & DeviceListOptions): Promise<ListResult<Device>> {
      const q = new URLSearchParams()
      if (params.includeUnpaired) q.set('includeUnpaired', 'true')
      if (params.limit) q.set('limit', String(params.limit))
      if (params.cursor) q.set('cursor', params.cursor)
      const s = q.toString()
      return request<ListResult<Device>>(`${adm(params.collectionId)}${s ? `?${s}` : ''}`)
    }

    /** One device (admin). */
    export async function get(deviceId: string, params: { collectionId: string }): Promise<Device> {
      return request<Device>(`${adm(params.collectionId)}/${enc(deviceId)}`)
    }

    /**
     * Add a device (admin). Answers its pairing code: six digits, ten minutes, works once.
     * @example
     * ```typescript
     * const { device, code } = await devices.admin.create({ collectionId, name: 'Kitchen tablet', userGroups: ['floor-devices'] })
     * ```
     */
    export async function create(params: { collectionId: string } & DeviceCreateInput): Promise<DeviceCreated> {
      const { collectionId, ...input } = params
      return post<DeviceCreated>(adm(collectionId), input)
    }

    /** A new pairing code for a device (admin): a replaced tablet. Its old session ends. */
    export async function renewCode(deviceId: string, params: { collectionId: string }): Promise<DevicePairingCode> {
      return post<DevicePairingCode>(`${adm(params.collectionId)}/${enc(deviceId)}/pairing-code`, {})
    }

    /** Unpair a device (admin): its session is refused from its next request. */
    export async function unpair(deviceId: string, params: { collectionId: string }): Promise<Device> {
      return post<Device>(`${adm(params.collectionId)}/${enc(deviceId)}/unpair`, {})
    }
  }
}
