import type { Template, TemplateInput, TemplateUpdate, TemplatePublic, TemplateRenderRequest, TemplateRenderResponse, TemplateRenderSourceRequest, TemplateRenderSourceResponse } from "../types/index.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Message and page templates: store them, and render one with data. */
export declare namespace templates {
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
    function listAllowed(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<TemplatePublic>>;
    /** One of a collection's templates, as a visitor sees it (public). */
    function get(templateId: string, params: {
        collectionId: string;
    }): Promise<TemplatePublic>;
    /** One of the platform's own templates, shared by every collection (public). */
    function getGlobal(templateId: string): Promise<TemplatePublic>;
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
    function listAllowedGlobal(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<TemplatePublic>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function list(params: {
            collectionId: string;
        } & ListOptions): Promise<ListResult<Template>>;
        /** One template by id, as the business sees it (admin only). A visitor's view is `templates.get`. */
        function get(templateId: string, params: {
            collectionId: string;
        }): Promise<Template>;
        /** Create a template (admin only). */
        function create(params: {
            collectionId: string;
        } & TemplateInput): Promise<Template>;
        /** Change a template (admin only). */
        function update(templateId: string, params: {
            collectionId: string;
        } & TemplateUpdate): Promise<Template>;
        /** Delete a template (admin only). */
        function remove(templateId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /** Upload a file for a template to use, and get its URL (admin only). */
        function uploadAsset(templateId: string, params: {
            collectionId: string;
            file: File | Blob;
        }): Promise<{
            url: string;
        }>;
        /** Render a saved template with the data given (admin only). */
        function render(templateId: string, params: {
            collectionId: string;
        } & TemplateRenderRequest): Promise<TemplateRenderResponse>;
        /** Render template source that hasn't been saved, with the data given (admin only). */
        function renderSource(params: {
            collectionId: string;
        } & TemplateRenderSourceRequest): Promise<TemplateRenderSourceResponse>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `templates.adminIf(isAdmin).get(…)`. Always admin is `templates.admin.get(…)`; always public is
     * `templates.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof templates;
    function adminIf(isAdmin: boolean): typeof admin | typeof templates;
}
