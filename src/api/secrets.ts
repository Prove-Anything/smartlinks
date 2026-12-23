// src/api/secrets.ts
//
// Sealed-secret store — the credentials that back integration flows and other
// server-side handlers. WRITE-ONLY from the client: you can set, rotate, list
// (refs + masked hints + metadata) and delete, but a value NEVER comes back over the
// API. It is sealed at rest and resolved server-side only, at execution time.
//
// Two kinds:
//   - an APP's own secret (`put` / `listOwn` / `removeOwn`): saved by name from the app's admin
//     screen, read by that app's server functions with ctx.secrets.get('<name>'). Another app's
//     secret of the same name is a different secret.
//   - a collection secret (`set` / `rotate` / ...): `set` returns a generated `ref` to put on an
//     integration flow's config.connection.auth.credentialRef.
//
// Endpoints: /admin/collection/:collectionId/app/:appId/secrets, /admin/collection/:collectionId/secrets

import { checkArgs } from "../args"
import { request, post, put as put_, del, getAppContext } from "../http"
import type {
  SecretMeta,
  SetSecretInput,
  SetSecretResult,
  SecretListOptions,
} from "../types/integrations"
import type { ListResult } from "../types/list"
import type { Deleted } from "../types/common"

function enc(v: string) { return encodeURIComponent(v) }
function encodeQuery(params: Record<string, any> = {}): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ""
}

export interface AppSecretOptions {
  /** The app whose secret this is. Defaults to the SDK's app context (`initializeApi({ appId })`). */
  appId?: string
}

/**
 * Sealed secrets: credentials kept on the server for integration flows and server functions. Write-only from a
 * browser: set, rotate and list them, never read a value back.
 */
export namespace secrets {
  const base = (collectionId: string) => `/admin/collection/${enc(collectionId)}/secrets`
  const appBase = (collectionId: string, opts: AppSecretOptions) => {
    const app = opts.appId ?? getAppContext()
    if (!app) throw new Error("secrets: no app — pass { appId } or initializeApi({ appId })")
    return `/admin/collection/${enc(collectionId)}/app/${enc(app)}/secrets`
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Save this app's secret `name` on the collection (create or replace) — what the app's server
     * functions read with `ctx.secrets.get(name)` (declare `secrets:<name>` in the manifest). Call it
     * from your admin screen as a collection admin. Write-only: returns `{ ref: name, hint }`, never
     * the value. PUT /app/:appId/secrets/:name
     */
    export async function setValue(name: string, params: { collectionId: string; value: string } & AppSecretOptions): Promise<SetSecretResult> {
      checkArgs("secrets.admin.setValue(name, { collectionId, value, … })", arguments, true)
      const { collectionId, value, ...opts } = params
      return put_<SetSecretResult>(`${appBase(collectionId, opts)}/${enc(name)}`, { value })
    }

    /**
     * This app's secrets on the collection: names + masked hints (never values). Returns
     * `{ items, nextCursor }`: the secrets are in `items`, each `ref` being the name you saved it under. The
     * list is not paged, so `nextCursor` is always `null`. GET /app/:appId/secrets
     *
     * @example
     * ```typescript
     * const { items } = await secrets.admin.listOwn({ collectionId: 'coll_123' })
     * // items: [{ ref: 'shop-api-key', hint: '••••1234', ... }]
     * ```
     */
    export async function listOwn(params: { collectionId: string } & AppSecretOptions): Promise<ListResult<SecretMeta>> {
      checkArgs("secrets.admin.listOwn({ collectionId, … })", arguments, false)
      const { collectionId, ...opts } = params
      return request<ListResult<SecretMeta>>(appBase(collectionId, opts))
    }

    /** Delete this app's secret `name`. DELETE /app/:appId/secrets/:name */
    export async function removeOwn(name: string, params: { collectionId: string } & AppSecretOptions): Promise<Deleted> {
      checkArgs("secrets.admin.removeOwn(name, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      return del<Deleted>(`${appBase(collectionId, opts)}/${enc(name)}`)
    }

    /**
     * List secrets as refs + masked hints + metadata (never values). Returns `{ items, nextCursor }`: the
     * secrets are in `items`, newest first. The list is not paged, so `nextCursor` is always `null`.
     * `purpose` narrows it to one purpose. GET /secrets
     *
     * @example
     * ```typescript
     * const { items } = await secrets.admin.list({ collectionId: 'coll_123', purpose: 'integration' })
     * ```
     */
    export async function list(params: { collectionId: string } & SecretListOptions): Promise<ListResult<SecretMeta>> {
      checkArgs("secrets.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      return request<ListResult<SecretMeta>>(`${base(collectionId)}${encodeQuery(query as any)}`)
    }

    /**
     * Create a collection secret with a GENERATED ref. POST /secrets → { ref, hint }. Store the ref on a
     * flow. For a secret your app's server functions read by name, use `put` instead.
     */
    export async function create(params: { collectionId: string } & SetSecretInput): Promise<SetSecretResult> {
      checkArgs("secrets.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...input } = params
      return post<SetSecretResult>(base(collectionId), input)
    }

    /** Metadata for one secret (never the value). GET /secrets/:ref */
    export async function get(ref: string, params: { collectionId: string }): Promise<SecretMeta> {
      checkArgs("secrets.admin.get(ref, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<SecretMeta>(`${base(collectionId)}/${enc(ref)}`)
    }

    /** Rotate/update a secret's value (and optionally name/purpose). PUT /secrets/:ref → { ref, hint } */
    export async function rotate(ref: string, params: { collectionId: string } & SetSecretInput): Promise<SetSecretResult> {
      checkArgs("secrets.admin.rotate(ref, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      return put_<SetSecretResult>(`${base(collectionId)}/${enc(ref)}`, input)
    }

    /** Soft-delete a secret. DELETE /secrets/:ref */
    export async function remove(ref: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("secrets.admin.remove(ref, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${base(collectionId)}/${enc(ref)}`)
    }
  }
}
