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
 * Moving things between places (docs/tag-codes.md, "Moving things"). The one way every app moves things, so a move
 * made in one shows in all. Admin only.
 */
export var places;
(function (places) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * Move items (by membership), chips without an item (by membership) or containers (re-parented) into `to`, or out
         * of every place with `to: null`. Each move leaves a history line on what moved. Up to 500 at a time.
         */
        async function move(named) {
            checkArgs("places.admin.move({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/places/move`, params);
        }
        admin.move = move;
    })(admin = places.admin || (places.admin = {}));
})(places || (places = {}));
