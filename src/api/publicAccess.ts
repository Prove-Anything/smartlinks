// src/api/publicAccess.ts
//
// Public access: a business decides who the public API answers, for each kind of its data (products,
// items, places, facts, app data, people, files, commerce). Guide: docs/public-access.md.
//
// A public call the business has closed to the caller throws SmartlinksApiError:
//   401 SIGN_IN_REQUIRED   not signed in, and signing in could help   → error.needsSignIn()
//   403 NOT_PUBLIC         signed in (or nobody can), and not admitted → error.isNotPublic()

import { checkArgs } from "../args"
import { post, request } from "../http"
import { pickAdmin } from "../adminIf"
import type { AdminPublicAccessView, PublicAccessInput, PublicAccessSetting, PublicAccessView } from "../types/publicAccess"

const enc = (v: string) => encodeURIComponent(v)

/** Who a business's public API answers, for each kind of its data. */
export namespace publicAccess {
  /**
   * The level of every kind of data for this business. Anyone may read it, so a page can tell before it
   * loads anything whether to show sign-in. It never says who is on the team.
   *
   * @example
   * ```typescript
   * const { levels } = await publicAccess.get({ collectionId })
   * if (levels.items !== 'anyone' && levels.items !== 'link' && !signedIn) showSignIn()
   * ```
   */
  export async function get(named: { collectionId: string }): Promise<PublicAccessView> {
    checkArgs("publicAccess.get({ collectionId })", arguments, false)
    return request<PublicAccessView>(`/public/collection/${enc(named.collectionId)}/publicAccess`)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The levels, with what only the business sees: the user groups that count as its team, the starting
     * point it last saved, and whether it has saved a choice at all (`saved: false`: every kind is `anyone`).
     */
    export async function get(named: { collectionId: string }): Promise<AdminPublicAccessView> {
      checkArgs("publicAccess.admin.get({ collectionId })", arguments, false)
      const [view, setting] = await Promise.all([
        request<PublicAccessView>(`/public/collection/${enc(named.collectionId)}/publicAccess`),
        request<PublicAccessSetting | null>(`/admin/collection/${enc(named.collectionId)}/settings/publicAccess`),
      ])
      const saved = !!(setting && setting.groups)
      return {
        levels: view.levels,
        saved,
        preset: (saved && setting!.preset) || 'custom',
        teamUserGroups: (saved && Array.isArray(setting!.teamUserGroups) && setting!.teamUserGroups) || [],
      }
    }

    /**
     * Save who the public API answers. The whole setting is stored, every kind written out, and comes
     * back. A level or kind the server doesn't know is refused: 400 `INVALID_PUBLIC_ACCESS`.
     *
     * @example
     * ```typescript
     * // A cask can be scanned and its places opened by id; nobody outside the team can list them.
     * await publicAccess.admin.set({ collectionId, groups: { places: 'link', people: 'team' } })
     * // An internal system: nothing answers the public.
     * await publicAccess.admin.set({ collectionId, preset: 'internal' })
     * ```
     */
    export async function set(named: { collectionId: string } & PublicAccessInput): Promise<PublicAccessSetting> {
      checkArgs("publicAccess.admin.set({ collectionId, … })", arguments, false)
      const { collectionId, ...setting } = named
      return post<PublicAccessSetting>(`/admin/collection/${enc(collectionId)}/settings/publicAccess`, setting)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `publicAccess.adminIf(isAdmin).get(…)`. Always admin is `publicAccess.admin.get(…)`; always public is
   * `publicAccess.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof publicAccess
  export function adminIf(isAdmin: boolean): typeof admin | typeof publicAccess
  export function adminIf(isAdmin: boolean): typeof admin | typeof publicAccess {
    return pickAdmin('publicAccess', isAdmin, admin, publicAccess)
  }
}
