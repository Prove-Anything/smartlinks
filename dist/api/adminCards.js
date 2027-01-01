// src/api/adminCards.ts
//
// Admin cards — a collection's dashboard, built from cards its installed apps contribute (plus the
// platform's own: products, contacts, visitors). See docs/admin-cards.md.
//
// One call loads the whole dashboard, served from a cache; stale cards are recomputed in the
// background and announced over SmartLinks Realtime as a `cards` change event:
//
//   const { items: cards } = await adminCards.admin.list({ collectionId })
//   realtime.onChange({ collectionId, where: { type: 'cards' } }, () => reload())
//
// Endpoints: /admin/collection/:collectionId/cards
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
import { request, post, put } from "../http.js";
const base = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/cards`;
/**
 * A collection's admin dashboard, built from cards its apps contribute: read the cards, refresh them and set
 * the layout.
 */
export var adminCards;
(function (adminCards) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The collection's dashboard: every card, in display order, with its cached payload and how fresh
         * it is (`state`). Never waits on slow cards — those come back `stale` / `pending` and arrive later
         * as a realtime `cards` change.
         *
         * Returns `{ items, nextCursor, hidden, layout }`: the cards to show are in `items`; `hidden` are the
         * cards the layout hides. The dashboard is not paged, so `nextCursor` is always `null`.
         *
         * @example
         * ```typescript
         * const { items: cards, hidden, layout } = await adminCards.admin.list({ collectionId })
         * ```
         */
        async function list(params) {
            checkArgs("adminCards.admin.list({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(base(collectionId));
        }
        admin.list = list;
        /** Recompute one card now (the card's "refresh" button). Rate-limited per card. */
        async function refresh(cardId, params) {
            checkArgs("adminCards.admin.refresh(cardId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return post(`${base(collectionId)}/${encodeURIComponent(appId)}/${encodeURIComponent(cardId)}/refresh`, {});
        }
        admin.refresh = refresh;
        /**
         * Run one of a card's actions (a button that has `run`): the app does it, and answers with the card as it now
         * stands. Ask the person first; the SDK's card view does. An app that says no throws with its own words.
         * POST /admin/collection/:collectionId/cards/:appId/:cardId/action
         */
        async function runAction(cardId, params) {
            checkArgs("adminCards.admin.runAction(cardId, { collectionId, appId, action, … })", arguments, true);
            const { collectionId, appId } = params, body = __rest(params, ["collectionId", "appId"]);
            return post(`${base(collectionId)}/${encodeURIComponent(appId)}/${encodeURIComponent(cardId)}/action`, body);
        }
        admin.runAction = runAction;
        /** Save the collection's dashboard layout (order, sizes, hidden cards) — every admin sees it. */
        async function setLayout(params) {
            checkArgs("adminCards.admin.setLayout({ collectionId, … })", arguments, false);
            const { collectionId } = params, layout = __rest(params, ["collectionId"]);
            return put(`${base(collectionId)}/layout`, layout);
        }
        admin.setLayout = setLayout;
    })(admin = adminCards.admin || (adminCards.admin = {}));
})(adminCards || (adminCards = {}));
