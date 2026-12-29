// src/api/publicAccess.ts
//
// Public access: a business decides who the public API answers, for each kind of its data (products,
// items, places, facts, app data, people, files, commerce). Guide: docs/public-access.md.
//
// A public call the business has closed to the caller throws SmartlinksApiError:
//   401 SIGN_IN_REQUIRED   not signed in, and signing in could help   → error.needsSignIn()
//   403 NOT_PUBLIC         signed in (or nobody can), and not admitted → error.isNotPublic()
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
import { checkArgs } from "../args.js";
import { post, request } from "../http.js";
import { pickAdmin } from "../adminIf.js";
const enc = (v) => encodeURIComponent(v);
/** Who a business's public API answers, for each kind of its data. */
export var publicAccess;
(function (publicAccess) {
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
    async function get(named) {
        checkArgs("publicAccess.get({ collectionId })", arguments, false);
        return request(`/public/collection/${enc(named.collectionId)}/publicAccess`);
    }
    publicAccess.get = get;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The levels, with what only the business sees: the user groups that count as its team, the starting
         * point it last saved, and whether it has saved a choice at all (`saved: false`: every kind is `anyone`).
         */
        async function get(named) {
            checkArgs("publicAccess.admin.get({ collectionId })", arguments, false);
            const [view, setting] = await Promise.all([
                request(`/public/collection/${enc(named.collectionId)}/publicAccess`),
                request(`/admin/collection/${enc(named.collectionId)}/settings/publicAccess`),
            ]);
            const saved = !!(setting && setting.groups);
            return {
                levels: view.levels,
                saved,
                preset: (saved && setting.preset) || 'custom',
                teamUserGroups: (saved && Array.isArray(setting.teamUserGroups) && setting.teamUserGroups) || [],
            };
        }
        admin.get = get;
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
        async function set(named) {
            checkArgs("publicAccess.admin.set({ collectionId, … })", arguments, false);
            const { collectionId } = named, setting = __rest(named, ["collectionId"]);
            return post(`/admin/collection/${enc(collectionId)}/settings/publicAccess`, setting);
        }
        admin.set = set;
    })(admin = publicAccess.admin || (publicAccess.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('publicAccess', isAdmin, admin, publicAccess);
    }
    publicAccess.adminIf = adminIf;
})(publicAccess || (publicAccess = {}));
