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
import { pickAdmin } from "../adminIf.js";
import { request, post, put, del as httpDel } from "../http.js";
import { listQuery } from "../list.js";
/** Message and page templates: store them, and render one with data. */
export var templates;
(function (templates) {
    // Public APIs
    /**
     * The collection's templates that may be used publicly, 50 at a time unless you give a `limit`
     * (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the
     * last one.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await templates.listAllowed({ collectionId: 'coll_123', limit: 100 })
     * items // TemplatePublic[]
     * ```
     */
    async function listAllowed(params) {
        checkArgs("templates.listAllowed({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/template/getAllowed${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.listAllowed = listAllowed;
    /** One of a collection's templates, as a visitor sees it (public). */
    async function get(templateId, params) {
        checkArgs("templates.get(templateId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return request(path);
    }
    templates.get = get;
    /** One of the platform's own templates, shared by every collection (public). */
    async function getGlobal(templateId) {
        const path = `/public/template/${encodeURIComponent(templateId)}`;
        return request(path);
    }
    templates.getGlobal = getGlobal;
    /**
     * The global templates this collection may use, 50 at a time unless you give a `limit` (at most
     * 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await templates.listAllowedGlobal({ collectionId: 'coll_123', limit: 100 })
     * items // TemplatePublic[]
     * ```
     */
    async function listAllowedGlobal(params) {
        checkArgs("templates.listAllowedGlobal({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const path = `/public/template/getAllowed/${encodeURIComponent(collectionId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.listAllowedGlobal = listAllowedGlobal;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Admin APIs
        /**
         * The templates in the collection (admin), 50 at a time unless you give a `limit` (at most 1000).
         * Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one.
         *
         * @example
         * ```typescript
         * let page = await templates.admin.list({ collectionId: 'coll_123', limit: 100 })
         * page.items // Template[]
         * while (page.nextCursor) page = await templates.admin.list({ collectionId: 'coll_123', limit: 100, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("templates.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.list = list;
        /** One template by id, as the business sees it (admin only). A visitor's view is `templates.get`. */
        async function get(templateId, params) {
            checkArgs("templates.admin.get(templateId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
            return request(path);
        }
        admin.get = get;
        /** Create a template (admin only). */
        async function create(params) {
            checkArgs("templates.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template`;
            return post(path, data);
        }
        admin.create = create;
        /** Change a template (admin only). */
        async function update(templateId, params) {
            checkArgs("templates.admin.update(templateId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
            return put(path, data);
        }
        admin.update = update;
        // Answers { id, deleted: true }; the template is only marked deleted.
        /** Delete a template (admin only). */
        async function remove(templateId, params) {
            checkArgs("templates.admin.remove(templateId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
            return httpDel(path);
        }
        admin.remove = remove;
        /** Upload a file for a template to use, and get its URL (admin only). */
        async function uploadAsset(templateId, params) {
            checkArgs("templates.admin.uploadAsset(templateId, { collectionId, file })", arguments, true);
            const { collectionId, file } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/addFile`;
            const form = new FormData();
            form.append("file", file);
            return post(path, form);
        }
        admin.uploadAsset = uploadAsset;
        // Render a template by ID (admin)
        /** Render a saved template with the data given (admin only). */
        async function render(templateId, params) {
            checkArgs("templates.admin.render(templateId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/render`;
            return post(path, body);
        }
        admin.render = render;
        // Render from source (admin)
        /** Render template source that hasn't been saved, with the data given (admin only). */
        async function renderSource(params) {
            checkArgs("templates.admin.renderSource({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/render/source`;
            return post(path, body);
        }
        admin.renderSource = renderSource;
    })(admin = templates.admin || (templates.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('templates', isAdmin, admin, templates);
    }
    templates.adminIf = adminIf;
})(templates || (templates = {}));
