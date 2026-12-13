import type { Template, TemplateInput, TemplateUpdate, TemplatePublic, TemplateRenderRequest, TemplateRenderResponse, TemplateRenderSourceRequest, TemplateRenderSourceResponse } from "../types/index.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace templates {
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
    function list(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<Template>>;
    function get(templateId: string, params: {
        collectionId: string;
    }): Promise<Template>;
    function create(params: {
        collectionId: string;
    } & TemplateInput): Promise<Template>;
    function update(templateId: string, params: {
        collectionId: string;
    } & TemplateUpdate): Promise<Template>;
    function remove(templateId: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
    function uploadAsset(templateId: string, params: {
        collectionId: string;
        file: File | Blob;
    }): Promise<{
        url: string;
    }>;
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
    function publicGet(templateId: string, params: {
        collectionId: string;
    }): Promise<TemplatePublic>;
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
    function render(templateId: string, params: {
        collectionId: string;
    } & TemplateRenderRequest): Promise<TemplateRenderResponse>;
    function renderSource(params: {
        collectionId: string;
    } & TemplateRenderSourceRequest): Promise<TemplateRenderSourceResponse>;
}
