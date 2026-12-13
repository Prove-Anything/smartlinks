// src/api/signInHistory.ts
//
// Sign-in history: a record of every sign-in — when, how, whether it worked (and why not), the site, a short
// device summary, the IP address and country, and whether the device or country is new for the person. Kept a
// year. Never a password, code or token. Guide: docs/sign-in-history.md.
//
// Who sees what:
//   mine     — the signed-in person: their own sign-ins, everywhere their login is used
//   contact  — a business: one contact's sign-ins on the business's own sign-ins
//   staff    — a business's owners and admins: their team's sign-ins on the business's sign-ins and on Studio
//   platform — platform admins: any person's sign-ins
import { request } from "../http.js";
function enc(v) { return encodeURIComponent(v); }
function query(params) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {})) {
        if (v !== undefined && v !== null && v !== '')
            q.set(k, String(v));
    }
    const s = q.toString();
    return s ? `?${s}` : '';
}
export var signInHistory;
(function (signInHistory) {
    /**
     * Your own recent sign-ins, newest first: on every site that uses your login (the shared SmartLinks login),
     * or on this site when it has its own logins. Needs you signed in. GET /authkit/:clientId/account/sign-ins
     */
    async function mine(clientId, params) {
        return request(`/authkit/${enc(clientId)}/account/sign-ins${query(Object.assign({}, params))}`);
    }
    signInHistory.mine = mine;
    /**
     * A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with
     * their email or phone). Admin. GET /admin/collection/:collectionId/contacts/:contactId/sign-ins
     */
    async function contact(collectionId, contactId, params) {
        return request(`/admin/collection/${enc(collectionId)}/contacts/${enc(contactId)}/sign-ins${query(Object.assign({}, params))}`);
    }
    signInHistory.contact = contact;
    /**
     * The business's staff sign-ins — on its own sign-ins and on SmartLinks Studio — each with `person`. An
     * audit view: owners and admins only, people only (not agents or service accounts).
     * GET /admin/collection/:collectionId/sign-ins/staff
     */
    async function staff(collectionId, params) {
        return request(`/admin/collection/${enc(collectionId)}/sign-ins/staff${query(Object.assign({}, params))}`);
    }
    signInHistory.staff = staff;
    /** Platform admins: any person's sign-ins on the shared SmartLinks login. GET /platform/sign-ins */
    async function platform(userId, params) {
        return request(`/platform/sign-ins${query(Object.assign({ userId }, params))}`);
    }
    signInHistory.platform = platform;
})(signInHistory || (signInHistory = {}));
