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
import { post } from "../http.js";
/**
 * Tags on a collection's things (docs/tag-codes.md): what a scanned tag is, attaching it to an asset (a proof),
 * taking it off. One set of calls for every claim-set tag: printed QR (a computed set's code, bought or printed
 * yourself) and NFC. Pass what was scanned (`url`) or `claimSetId` + `code`. Admin only.
 */
export var tagCodes;
(function (tagCodes) {
    const base = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/tagCodes`;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /** What a tag is, as far as this collection may know: free, attached here (to what), or elsewhere. */
        async function resolve(params) {
            checkArgs("tagCodes.admin.resolve({ collectionId, … })", arguments, false);
            const { collectionId } = params, tag = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/lookup`, tag);
        }
        admin.resolve = resolve;
        /**
         * Put a tag on an asset: its asset type (productId) and the asset itself (proofId). Refused when the tag
         * belongs to another organisation, or is already on another asset (detach it first).
         */
        async function attach(named) {
            checkArgs("tagCodes.admin.attach({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return post(`${base(collectionId)}/attach`, params);
        }
        admin.attach = attach;
        /** Take a tag off its asset. It stays this collection's, free to go on another. */
        async function detach(params) {
            checkArgs("tagCodes.admin.detach({ collectionId, … })", arguments, false);
            const { collectionId } = params, tag = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/detach`, tag);
        }
        admin.detach = detach;
    })(admin = tagCodes.admin || (tagCodes.admin = {}));
})(tagCodes || (tagCodes = {}));
