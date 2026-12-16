// src/api/signInHistory.ts
//
// Sign-in history: a record of every sign-in — when, how, whether it worked (and why not), the site, a short
// device summary, the IP address and country, and whether the device or country is new for the person. Kept a
// year. Never a password, code or token. Guide: docs/sign-in-history.md.
//
// Who sees what:
//   mine            — the signed-in person: their own sign-ins, everywhere their login is used
//   listForContact  — a business: one contact's sign-ins on the business's own sign-ins
//   listStaff       — a business's owners and admins: their team's sign-ins on the business's sign-ins and on Studio
//   listForUser     — platform admins: any person's sign-ins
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
import { request } from "../http.js";
import { listQuery } from "../list.js";
const enc = (v) => encodeURIComponent(v);
/** When and how people signed in: a person's own history, and the business's view. */
export var signInHistory;
(function (signInHistory) {
    /**
     * Your own recent sign-ins, newest first, a page at a time: on every site that uses your login (the shared
     * SmartLinks login), or on this site when it has its own logins. Needs you signed in.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await signInHistory.mine({ clientId, limit: 20 })
     * items.map((s) => `${s.at} ${s.methodLabel} ${s.outcome}${s.newDevice ? ' (new device)' : ''}`)
     * ```
     */
    async function mine(named) {
        checkArgs("signInHistory.mine({ clientId, … })", arguments, false);
        const { clientId } = named, params = __rest(named, ["clientId"]);
        return request(`/authkit/${enc(clientId)}/account/sign-ins${listQuery(params)}`);
    }
    signInHistory.mine = mine;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with their
         * email or phone), newest first, a page at a time. Admin.
         */
        async function listForContact(named) {
            checkArgs("signInHistory.admin.listForContact({ collectionId, contactId, … })", arguments, false);
            const { collectionId, contactId } = named, params = __rest(named, ["collectionId", "contactId"]);
            return request(`/admin/collection/${enc(collectionId)}/contacts/${enc(contactId)}/sign-ins${listQuery(params)}`);
        }
        admin.listForContact = listForContact;
        /**
         * The business's staff sign-ins (on its own sign-ins and on SmartLinks Studio), each with `person`, newest
         * first, a page at a time. An audit view: owners and admins only, people only (not agents or service accounts).
         */
        async function listStaff(named) {
            checkArgs("signInHistory.admin.listStaff({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`/admin/collection/${enc(collectionId)}/sign-ins/staff${listQuery(params)}`);
        }
        admin.listStaff = listStaff;
        /** Platform admins: any person's sign-ins on the shared SmartLinks login, newest first, a page at a time. */
        async function listForUser(named) {
            checkArgs("signInHistory.admin.listForUser({ userId, … })", arguments, false);
            return request(`/platform/sign-ins${listQuery(named)}`);
        }
        admin.listForUser = listForUser;
    })(admin = signInHistory.admin || (signInHistory.admin = {}));
})(signInHistory || (signInHistory = {}));
