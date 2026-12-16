import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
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

/** Message and page templates: store them, and render one with data. */
export namespace templates {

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

  /** One of a collection's templates, as a visitor sees it (public). */
  export async function get(templateId: string, params: { collectionId: string }): Promise<TemplatePublic> {
    checkArgs("templates.get(templateId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
    return request<TemplatePublic>(path)
  }

  /** One of the platform's own templates, shared by every collection (public). */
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

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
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
    export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<Template>> {
      checkArgs("templates.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template${listQuery({ limit: options.limit, cursor: options.cursor })}`
      return request<ListResult<Template>>(path)
    }

    /** One template by id, as the business sees it (admin only). A visitor's view is `templates.get`. */
    export async function get(templateId: string, params: { collectionId: string }): Promise<Template> {
      checkArgs("templates.admin.get(templateId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
      return request<Template>(path)
    }

    /** Create a template (admin only). */
    export async function create(params: { collectionId: string } & TemplateInput): Promise<Template> {
      checkArgs("templates.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template`
      return post<Template>(path, data)
    }

    /** Change a template (admin only). */
    export async function update(templateId: string, params: { collectionId: string } & TemplateUpdate
    ): Promise<Template> {
      checkArgs("templates.admin.update(templateId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
      return put<Template>(path, data)
    }

    // Answers { id, deleted: true }; the template is only marked deleted.
    /** Delete a template (admin only). */
    export async function remove(templateId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("templates.admin.remove(templateId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}`
      return httpDel<Deleted>(path)
    }

    /** Upload a file for a template to use, and get its URL (admin only). */
    export async function uploadAsset(templateId: string, params: { collectionId: string; file: File | Blob }
    ): Promise<{ url: string }> {
      checkArgs("templates.admin.uploadAsset(templateId, { collectionId, file })", arguments, true)
      const { collectionId, file } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/addFile`
      const form = new FormData()
      form.append("file", file)
      return post<{ url: string }>(path, form)
    }

    // Render a template by ID (admin)
    /** Render a saved template with the data given (admin only). */
    export async function render(templateId: string, params: { collectionId: string } & TemplateRenderRequest
    ): Promise<TemplateRenderResponse> {
      checkArgs("templates.admin.render(templateId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/${encodeURIComponent(templateId)}/render`
      return post<TemplateRenderResponse>(path, body)
    }

    // Render from source (admin)
    /** Render template source that hasn't been saved, with the data given (admin only). */
    export async function renderSource(params: { collectionId: string } & TemplateRenderSourceRequest
    ): Promise<TemplateRenderSourceResponse> {
      checkArgs("templates.admin.renderSource({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/template/render/source`
      return post<TemplateRenderSourceResponse>(path, body)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `templates.adminIf(isAdmin).get(…)`. Always admin is `templates.admin.get(…)`; always public is
   * `templates.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof templates
  export function adminIf(isAdmin: boolean): typeof admin | typeof templates
  export function adminIf(isAdmin: boolean): typeof admin | typeof templates {
    return pickAdmin('templates', isAdmin, admin, templates)
  }
}
