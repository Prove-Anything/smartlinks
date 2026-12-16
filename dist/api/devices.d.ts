import type { Device, DeviceCreateInput, DeviceCreated, DevicePairingCode, DevicePaired, DeviceListOptions } from "../types/badges.js";
import type { ListResult } from "../types/list.js";
/**
 * Shared devices paired to the business (a tablet on the floor, a till), where people step in with
 * their badges (`badges.stepIn`). An admin adds one and gets a six-digit code; the device enters it with
 * `pair` and gets its own session. Unpairing ends that session. Only for a site with its own logins.
 * See docs/badges.md.
 */
export declare namespace devices {
    /**
     * On the device: enter the code an admin was given. Answers the device's own session; use it as the
     * bearer token on that device (`setBearerToken(paired.token)`).
     * @throws `BAD_CODE` when the code is wrong, used or out of time; `TOO_MANY_TRIES`
     */
    function pair(params: {
        collectionId: string;
        code: string;
    }): Promise<DevicePaired>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** The business's devices (admin), a page at a time. */
        function list(params: {
            collectionId: string;
        } & DeviceListOptions): Promise<ListResult<Device>>;
        /** One device (admin). */
        function get(deviceId: string, params: {
            collectionId: string;
        }): Promise<Device>;
        /**
         * Add a device (admin). Answers its pairing code: six digits, ten minutes, works once.
         * @example
         * ```typescript
         * const { device, code } = await devices.admin.create({ collectionId, name: 'Kitchen tablet', userGroups: ['floor-devices'] })
         * ```
         */
        function create(params: {
            collectionId: string;
        } & DeviceCreateInput): Promise<DeviceCreated>;
        /** A new pairing code for a device (admin): a replaced tablet. Its old session ends. */
        function renewCode(deviceId: string, params: {
            collectionId: string;
        }): Promise<DevicePairingCode>;
        /** Unpair a device (admin): its session is refused from its next request. */
        function unpair(deviceId: string, params: {
            collectionId: string;
        }): Promise<Device>;
    }
}
