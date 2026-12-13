import { checkArgs } from "../args"
import { request, post, put, del as httpDel } from "../http"
import type {
  Template,
  TemplateInput,
  TemplateUpdate,
  TemplatePublic,
  TemplateRenderRequest,
  TemplateRenderResponse,
  TemplateRenderSourceRequest,
  TemplateRenderSourceResponse,
} from "../types"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

export namespace templates {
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
  export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<Template>> {
    checkArgs("templates.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<Template>>(path)
  }

  export async function get(templateId: string, params: { collectionId: string }): Promise<Template> {
    checkArgs("templates.get(templateId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
    return request<Template>(path)
  }

  export async function create(params: { collectionId: string } & TemplateInput): Promise<Template> {
    checkArgs("templates.create({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template`
    return post<Template>(path, data)
  }

  export async function update(templateId: string, params: { collectionId: string } & TemplateUpdate
  ): Promise<Template> {
    checkArgs("templates.update(templateId, { collectionId, … })", arguments, true)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
    return put<Template>(path, data)
  }

  // Answers { id, deleted: true }; the template is only marked deleted.
  export async function remove(templateId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("templates.remove(templateId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
    return httpDel<Deleted>(path)
  }

  export async function uploadAsset(templateId: string, params: { collectionId: string; file: File | Blob }
  ): Promise<{ url: string }> {
    checkArgs("templates.uploadAsset(templateId, { collectionId, file })", arguments, true)
    const { collectionId, file } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/addFile`
    const form = new FormData()
    form.append("file", file)
    return post<{ url: string }>(path, form)
  }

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
  export async function listAllowed(params: { collectionId: string } & ListOptions): Promise<ListResult<TemplatePublic>> {
    checkArgs("templates.listAllowed({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/template/getAllowed${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<TemplatePublic>>(path)
  }

  export async function publicGet(templateId: string, params: { collectionId: string }): Promise<TemplatePublic> {
    checkArgs("templates.publicGet(templateId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
    return request<TemplatePublic>(path)
  }

  export async function getGlobal(templateId: string): Promise<TemplatePublic> {
    const path = `/public/template/${encodeURIComponent(templateId)}`
    return request<TemplatePublic>(path)
  }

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
  export async function listAllowedGlobal(params: { collectionId: string } & ListOptions): Promise<ListResult<TemplatePublic>> {
    checkArgs("templates.listAllowedGlobal({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    const path = `/public/template/getAllowed/${encodeURIComponent(collectionId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<TemplatePublic>>(path)
  }

  // Render a template by ID (admin)
  export async function render(templateId: string, params: { collectionId: string } & TemplateRenderRequest
  ): Promise<TemplateRenderResponse> {
    checkArgs("templates.render(templateId, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/render`
    return post<TemplateRenderResponse>(path, body)
  }

  // Render from source (admin)
  export async function renderSource(params: { collectionId: string } & TemplateRenderSourceRequest
  ): Promise<TemplateRenderSourceResponse> {
    checkArgs("templates.renderSource({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/render/source`
    return post<TemplateRenderSourceResponse>(path, body)
  }
}
