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
     * let page = await templates.list('coll_123', { limit: 100 })
     * page.items // Template[]
     * while (page.nextCursor) page = await templates.list('coll_123', { limit: 100, cursor: page.nextCursor })
     * ```
     */
    async function list(collectionId, options = {}) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.list = list;
    async function get(collectionId, templateId) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return request(path);
    }
    templates.get = get;
    async function create(collectionId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template`;
        return post(path, data);
    }
    templates.create = create;
    async function update(collectionId, templateId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return put(path, data);
    }
    templates.update = update;
    // Answers { id, deleted: true }; the template is only marked deleted.
    async function remove(collectionId, templateId) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`;
        return httpDel(path);
    }
    templates.remove = remove;
    async function uploadAsset(collectionId, templateId, file) {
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
     * const { items, nextCursor } = await templates.listAllowed('coll_123', { limit: 100 })
     * items // TemplatePublic[]
     * ```
     */
    async function listAllowed(collectionId, options = {}) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/template/getAllowed${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.listAllowed = listAllowed;
    async function publicGet(collectionId, templateId) {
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
     * const { items, nextCursor } = await templates.listAllowedGlobal('coll_123', { limit: 100 })
     * items // TemplatePublic[]
     * ```
     */
    async function listAllowedGlobal(collectionId, options = {}) {
        const path = `/public/template/getAllowed/${encodeURIComponent(collectionId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    templates.listAllowedGlobal = listAllowedGlobal;
    // Render a template by ID (admin)
    async function render(collectionId, templateId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/render`;
        return post(path, body);
    }
    templates.render = render;
    // Render from source (admin)
    async function renderSource(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/render/source`;
        return post(path, body);
    }
    templates.renderSource = renderSource;
})(templates || (templates = {}));
