import type { UserGroup, CreateUserGroupRequest, UpdateUserGroupRequest, UserGroupMember, AddUserGroupMemberRequest, UserGroupRef, MyUserGroups, UserGroupChange, UserGroupHistoryParams } from "../types/userGroups.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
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
export declare namespace userGroups {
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
    function mine(params: {
        collectionId: string;
    }): Promise<MyUserGroups>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function list(params: {
            collectionId: string;
        } & ListOptions): Promise<ListResult<UserGroup>>;
        /** One user group (admin). */
        function get(userGroupId: string, params: {
            collectionId: string;
        }): Promise<UserGroup>;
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
        function create(params: {
            collectionId: string;
        } & CreateUserGroupRequest): Promise<UserGroup>;
        /**
         * Change a user group (admin): its name, description, or anything else you keep on it. The key stays.
         * To change who is in it, prefer `addMember` / `removeMember`: saving a whole `members` list here can
         * overwrite a change someone else made at the same moment.
         *
         * @throws `KEY_FIXED` if you try to change a key that is already set
         */
        function update(userGroupId: string, params: {
            collectionId: string;
        } & UpdateUserGroupRequest): Promise<UserGroup>;
        /** Delete a user group (admin). Its members lose whatever it allowed. */
        function remove(userGroupId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function members(params: {
            collectionId: string;
            userGroupId: string;
        } & ListOptions): Promise<ListResult<UserGroupMember>>;
        /**
         * Add one person (admin), by user id or by email. By email, the person is found in the collection's
         * logins or added to them (no welcome email is sent). Adding someone who is already in changes nothing.
         *
         * @example
         * ```typescript
         * await userGroups.admin.addMember(qc.id, { collectionId: 'coll_123', email: 'sam@example.com', name: 'Sam' })
         * ```
         */
        function addMember(userGroupId: string, params: {
            collectionId: string;
        } & AddUserGroupMemberRequest): Promise<UserGroup>;
        /** Remove one person (admin). */
        function removeMember(userGroupId: string, params: {
            collectionId: string;
            userId: string;
        }): Promise<UserGroup>;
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
        function history(named: {
            collectionId: string;
        } & UserGroupHistoryParams): Promise<ListResult<UserGroupChange>>;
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
        function ofUser(params: {
            collectionId: string;
            userId: string;
        } & ListOptions): Promise<ListResult<UserGroupRef>>;
    }
}
