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
import { request, post, put, del as httpDel } from "../http.js";
import { listQuery } from "../list.js";
export var templates;
(function (templates) {
    // Admin APIs
    /**
     * The templates in the collection (admin), 50 at a time unless you give a `limit` (at most 1000).
     * Pass `nextCursor` back as `cursor` for the next page; `null` means that was the last one.
     *
     * @example
     * ```typescript
     * let page = await templates.list({ collectionId: 'coll_123', limit: 100 })
     * page.items // Template[]
     * while (page.nextCursor) page = await templates.list({ collectionId: 'coll_123', limit: 100, cursor: page.nextCursor })
     * ```
     */
    async function list(params) {
        checkArgs("templates.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.list = list;
    async function get(templateId, params) {
        checkArgs("templates.get(templateId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return request(path);
    }
    templates.get = get;
    async function create(params) {
        checkArgs("templates.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template`;
        return post(path, data);
    }
    templates.create = create;
    async function update(templateId, params) {
        checkArgs("templates.update(templateId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return put(path, data);
    }
    templates.update = update;
    // Answers { id, deleted: true }; the template is only marked deleted.
    async function remove(templateId, params) {
        checkArgs("templates.remove(templateId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return httpDel(path);
    }
    templates.remove = remove;
    async function uploadAsset(templateId, params) {
        checkArgs("templates.uploadAsset(templateId, { collectionId, file })", arguments, true);
        const { collectionId, file } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/addFile`;
        const form = new FormData();
        form.append("file", file);
        return post(path, form);
    }
    templates.uploadAsset = uploadAsset;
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
    async function publicGet(templateId, params) {
        checkArgs("templates.publicGet(templateId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return request(path);
    }
    templates.publicGet = publicGet;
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
    // Render a template by ID (admin)
    async function render(templateId, params) {
        checkArgs("templates.render(templateId, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/render`;
        return post(path, body);
    }
    templates.render = render;
    // Render from source (admin)
    async function renderSource(params) {
        checkArgs("templates.renderSource({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/render/source`;
        return post(path, body);
    }
    templates.renderSource = renderSource;
})(templates || (templates = {}));
