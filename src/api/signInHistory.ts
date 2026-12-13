// src/api/signInHistory.ts
//
// Sign-in history: a record of every sign-in — when, how, whether it worked (and why not), the site, a short
// device summary, the IP address and country, and whether the device or country is new for the person. Kept a
// year. Never a password, code or token. Guide: docs/sign-in-history.md.
//
// Who sees what:
//   mine     — the signed-in person: their own sign-ins, everywhere their login is used
//   contact  — a business: one contact's sign-ins on the business's own sign-ins
//   staff    — a business's owners and admins: their team's sign-ins on the business's sign-ins and on Studio
//   platform — platform admins: any person's sign-ins

import { request } from "../http"
import type { SignInHistoryPage, SignInHistoryParams, StaffSignInHistoryParams } from "../types/signInHistory"

function enc(v: string) { return encodeURIComponent(v) }

function query(params?: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

export namespace signInHistory {
  /**
   * Your own recent sign-ins, newest first: on every site that uses your login (the shared SmartLinks login),
   * or on this site when it has its own logins. Needs you signed in. GET /authkit/:clientId/account/sign-ins
   */
  export async function mine(clientId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage> {
    return request<SignInHistoryPage>(`/authkit/${enc(clientId)}/account/sign-ins${query({ ...params })}`)
  }

  /**
   * A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with
   * their email or phone). Admin. GET /admin/collection/:collectionId/contacts/:contactId/sign-ins
   */
  export async function contact(collectionId: string, contactId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage> {
    return request<SignInHistoryPage>(`/admin/collection/${enc(collectionId)}/contacts/${enc(contactId)}/sign-ins${query({ ...params })}`)
  }

  /**
   * The business's staff sign-ins — on its own sign-ins and on SmartLinks Studio — each with `person`. An
   * audit view: owners and admins only, people only (not agents or service accounts).
   * GET /admin/collection/:collectionId/sign-ins/staff
   */
  export async function staff(collectionId: string, params?: StaffSignInHistoryParams): Promise<SignInHistoryPage> {
    return request<SignInHistoryPage>(`/admin/collection/${enc(collectionId)}/sign-ins/staff${query({ ...params })}`)
  }

  /** Platform admins: any person's sign-ins on the shared SmartLinks login. GET /platform/sign-ins */
  export async function platform(userId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage> {
    return request<SignInHistoryPage>(`/platform/sign-ins${query({ userId, ...params })}`)
  }
}
