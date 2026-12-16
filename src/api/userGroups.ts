import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import type {
  UserGroup,
  CreateUserGroupRequest,
  UpdateUserGroupRequest,
  UserGroupMember,
  AddUserGroupMemberRequest,
  UserGroupRef,
  MyUserGroups,
  UserGroupChange,
  UserGroupHistoryParams,
} from "../types/userGroups"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * User groups: named lists of people in a collection, used to say who may do what.
 *
 * - An admin manages them here (`list`, `create`, `addMember`, …).
 * - A signed-in person asks which ones they are in with `mine()`, so a screen can show or hide things.
 * - A server function is limited to user groups in its manifest declaration (`userGroups: ['manager']`)
 *   and reads the caller's with `ctx.caller.userGroups`. That is where things are actually protected.
 *
 * See docs/user-groups.md.
 */
export namespace userGroups {
  const base = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/userGroup`

  /**
   * The signed-in person's own user groups in this collection. Not signed in → both lists empty.
   * Nobody can ask about anyone else with this.
   *
   * @example
   * ```typescript
   * const { userGroups: mine } = await userGroups.mine({ collectionId: 'coll_123' })
   * const canRelease = mine.includes('qc-controller')
   * ```
   */
  export async function mine(params: { collectionId: string }): Promise<MyUserGroups> {
    checkArgs("userGroups.mine({ collectionId })", arguments, false)
    const { collectionId } = params
    return request<MyUserGroups>(`/public/collection/${encodeURIComponent(collectionId)}/userGroups/mine`)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The collection's user groups (admin), a page at a time. Page with `limit` (50 unless you say)
     * and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await userGroups.admin.list({ collectionId: 'coll_123', limit: 50 })
     * page.items.map((g) => g.name)
     * while (page.nextCursor) page = await userGroups.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<UserGroup>> {
      checkArgs("userGroups.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return request<ListResult<UserGroup>>(`${base(collectionId)}${listQuery(options)}`)
    }

    /** One user group (admin). */
    export async function get(userGroupId: string, params: { collectionId: string }): Promise<UserGroup> {
      checkArgs("userGroups.admin.get(userGroupId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<UserGroup>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}`)
    }

    /**
     * Create a user group (admin). Its key is made from the name unless you give one.
     *
     * @example
     * ```typescript
     * const qc = await userGroups.admin.create({ collectionId: 'coll_123', name: 'QC Controllers' })
     * qc.key // 'qc-controllers'
     * ```
     * @throws `KEY_INVALID` / `KEY_TAKEN` for a bad or already-used key
     */
    export async function create(params: { collectionId: string } & CreateUserGroupRequest): Promise<UserGroup> {
      checkArgs("userGroups.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      return post<UserGroup>(base(collectionId), data)
    }

    /**
     * Change a user group (admin): its name, description, or anything else you keep on it. The key stays.
     * To change who is in it, prefer `addMember` / `removeMember`: saving a whole `members` list here can
     * overwrite a change someone else made at the same moment.
     *
     * @throws `KEY_FIXED` if you try to change a key that is already set
     */
    export async function update(userGroupId: string, params: { collectionId: string } & UpdateUserGroupRequest): Promise<UserGroup> {
      checkArgs("userGroups.admin.update(userGroupId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      return put<UserGroup>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}`, data)
    }

    /** Delete a user group (admin). Its members lose whatever it allowed. */
    export async function remove(userGroupId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("userGroups.admin.remove(userGroupId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}`)
    }

    /**
     * The people in a user group, with name and email (admin), a page at a time. Page with `limit`
     * (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await userGroups.admin.members({ collectionId: 'coll_123', userGroupId: qc.id, limit: 50 })
     * page.items // [{ uid, name, email }]
     * while (page.nextCursor) page = await userGroups.admin.members({ collectionId: 'coll_123', userGroupId: qc.id, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function members(params: { collectionId: string; userGroupId: string } & ListOptions): Promise<ListResult<UserGroupMember>> {
      checkArgs("userGroups.admin.members({ collectionId, userGroupId, … })", arguments, false)
      const { collectionId, userGroupId, ...options } = params
      return request<ListResult<UserGroupMember>>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}/users${listQuery(options)}`)
    }

    /**
     * Add one person (admin), by user id or by email. By email, the person is found in the collection's
     * logins or added to them (no welcome email is sent). Adding someone who is already in changes nothing.
     *
     * @example
     * ```typescript
     * await userGroups.admin.addMember(qc.id, { collectionId: 'coll_123', email: 'sam@example.com', name: 'Sam' })
     * ```
     */
    export async function addMember(userGroupId: string, params: { collectionId: string } & AddUserGroupMemberRequest): Promise<UserGroup> {
      checkArgs("userGroups.admin.addMember(userGroupId, { collectionId, … })", arguments, true)
      const { collectionId, ...who } = params
      return post<UserGroup>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}/members`, who)
    }

    /** Remove one person (admin). */
    export async function removeMember(userGroupId: string, params: { collectionId: string; userId: string }): Promise<UserGroup> {
      checkArgs("userGroups.admin.removeMember(userGroupId, { collectionId, userId })", arguments, true)
      const { collectionId, userId } = params
      return del<UserGroup>(`${base(collectionId)}/${encodeURIComponent(userGroupId)}/members/${encodeURIComponent(userId)}`)
    }

    /**
     * What changed, newest first (admin): user groups created, renamed and deleted, and every person added
     * or removed, each with the admin who did it (`actorId`) and when (`at`). Give `userGroupId` for one
     * user group, `userId` for everything about one person, or neither for the whole collection.
     * Covers the last 30 days unless you give `from` / `to` (at most 400 days). Takes about a second.
     * A page at a time: `limit` says how many (default 100, at most 1000); pass `nextCursor` back as
     * `cursor` for the next page.
     *
     * @example
     * ```typescript
     * let page = await userGroups.admin.history({ collectionId: 'coll_123', userId: 'uid_1', from: '2026-11-01T00:00:00Z' })
     * // page.items: [{ at, type: 'usergroup.member-added', actorId: 'uid_admin', data: { key: 'qc-controllers', userId: 'uid_1', … } }]
     * while (page.nextCursor) {
     *   page = await userGroups.admin.history({ collectionId: 'coll_123', userId: 'uid_1', from: '2026-11-01T00:00:00Z', cursor: page.nextCursor })
     * }
     * ```
     */
    export async function history(named: { collectionId: string } & UserGroupHistoryParams): Promise<ListResult<UserGroupChange>> {
      checkArgs("userGroups.admin.history({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const { userGroupId, ...query } = params
      const path = userGroupId ? `${base(collectionId)}/${encodeURIComponent(userGroupId)}/history` : `${base(collectionId)}/history`
      return request<ListResult<UserGroupChange>>(`${path}${listQuery(query)}`)
    }

    /**
     * The user groups one person is in (admin), a page at a time. Page with `limit` (50 unless you
     * say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await userGroups.admin.ofUser({ collectionId: 'coll_123', userId: 'uid_1' })
     * page.items // [{ id, key, name }]
     * while (page.nextCursor) page = await userGroups.admin.ofUser({ collectionId: 'coll_123', userId: 'uid_1', cursor: page.nextCursor })
     * ```
     */
    export async function ofUser(params: { collectionId: string; userId: string } & ListOptions): Promise<ListResult<UserGroupRef>> {
      checkArgs("userGroups.admin.ofUser({ collectionId, userId, … })", arguments, false)
      const { collectionId, userId, ...options } = params
      return request<ListResult<UserGroupRef>>(`${base(collectionId)}/of/${encodeURIComponent(userId)}${listQuery(options)}`)
    }
  }
}
