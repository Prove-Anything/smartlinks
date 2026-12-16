// src/api/serviceAccounts.ts
//
// A collection's service accounts: identities for the systems that work with it (an ERP, a warehouse
// system, an agency's integration), each with its own key and access level. A service account is a member of
// its HOME collection, like a person on the team, and optionally of other collections too ("also works on"),
// each with its own access. It belongs to its home collection — not to whoever made it — so it keeps working
// when people leave. (A personal API key is different: it IS its person, with everything they can do.) Use its key as the bearer (`initializeApi({ bearerToken: key })` or an
// `Authorization: Bearer <key>` header); it can do what a person with the same access can on that collection
// it works on only. It can't invite people, change anyone's access, make keys or other service accounts, make
// collections or hand a collection over.
//
// Only the home collection renames it, gives it a new key, deletes it (everywhere) or adds it to another
// collection — and adding needs you to be an admin of that collection too. A collection it also works on can
// change its access there or remove it from there.
//
// Managed by the collection's admins (Studio → Team → Service accounts). The key is shown ONCE, when the
// account is made or given a new key; only its hash is kept.
//
// Endpoints: /admin/collection/:collectionId/service-accounts

import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import type {
  ServiceAccount,
  ServiceAccountList,
  CreateServiceAccountInput,
  CreateServiceAccountResult,
  UpdateServiceAccountInput,
  ServiceAccountKeyResult,
  ServiceAccountAccess,
} from "../types/serviceAccounts"
import type { ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

function enc(v: string) { return encodeURIComponent(v) }

/** Accounts for programs, not people: create one, give it a key, and say which collections it may reach. */
export namespace serviceAccounts {
  const base = (collectionId: string) => `/admin/collection/${enc(collectionId)}/service-accounts`

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The service accounts that work on this collection — its own (`home: true`, with `alsoOn`) and other
     * collections' (`home: false`, with `homeCollection`) — never their keys, and the access levels that can be
     * given (`access`). A page at a time (`limit` and `cursor`; 50 unless you say otherwise).
     * GET /service-accounts
     *
     * @example
     * ```typescript
     * let page = await serviceAccounts.admin.list({ collectionId: 'coll_123' })
     * page.items  // ServiceAccount[]
     * page.access // ["User", "Reporter", "Assigner", "Admin"]
     * while (page.nextCursor) page = await serviceAccounts.admin.list({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListOptions): Promise<ServiceAccountList> {
      checkArgs("serviceAccounts.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return request<ServiceAccountList>(`${base(collectionId)}${listQuery(options)}`)
    }

    /**
     * Make a service account → `{ serviceAccount, key }`. Show the key once — it can't be read again. You can't
     * give it more access than you have. POST /service-accounts
     */
    export async function create(params: { collectionId: string } & CreateServiceAccountInput): Promise<CreateServiceAccountResult> {
      checkArgs("serviceAccounts.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...input } = params
      return post<CreateServiceAccountResult>(base(collectionId), input)
    }

    /** Rename it (home collection only) and/or change its access on this collection. PUT /service-accounts/:id */
    export async function update(id: string, params: { collectionId: string } & UpdateServiceAccountInput): Promise<ServiceAccount> {
      checkArgs("serviceAccounts.admin.update(id, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      const out = await put<{ serviceAccount: ServiceAccount }>(`${base(collectionId)}/${enc(id)}`, input)
      return out.serviceAccount
    }

    /** Give it a new key → `{ key }` (shown once; home collection only); the old key stops working within a minute. POST /service-accounts/:id/key */
    export async function newKey(id: string, params: { collectionId: string }): Promise<ServiceAccountKeyResult> {
      checkArgs("serviceAccounts.admin.newKey(id, { collectionId })", arguments, true)
      const { collectionId } = params
      return post<ServiceAccountKeyResult>(`${base(collectionId)}/${enc(id)}/key`, {})
    }

    /**
     * Let it work on another collection too, or change its access there. Call on its home collection; you must
     * be an admin of `input.collectionId` as well, and can't give more access than you have there.
     * POST /service-accounts/:id/collections
     */
    export async function addTo(id: string, params: { collectionId: string; otherCollectionId: string; access: ServiceAccountAccess }): Promise<ServiceAccount> {
      checkArgs("serviceAccounts.admin.addTo(id, { collectionId, otherCollectionId, access })", arguments, true)
      const { collectionId, otherCollectionId, access } = params
      const out = await post<{ serviceAccount: ServiceAccount }>(`${base(collectionId)}/${enc(id)}/collections`, { collectionId: otherCollectionId, access })
      return out.serviceAccount
    }

    /** Stop it working on `otherCollectionId` (call on its home collection). DELETE /service-accounts/:id/collections/:otherId */
    export async function removeFrom(id: string, params: { collectionId: string; otherCollectionId: string }): Promise<{ ok: true }> {
      checkArgs("serviceAccounts.admin.removeFrom(id, { collectionId, otherCollectionId })", arguments, true)
      const { collectionId, otherCollectionId } = params
      return del<{ ok: true }>(`${base(collectionId)}/${enc(id)}/collections/${enc(otherCollectionId)}`)
    }

    /**
     * On its home collection: delete it — its key stops working and its access is removed everywhere. On another
     * collection it works on: remove it from that collection only. DELETE /service-accounts/:id
     */
    export async function remove(id: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("serviceAccounts.admin.remove(id, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${base(collectionId)}/${enc(id)}`)
    }
  }
}
