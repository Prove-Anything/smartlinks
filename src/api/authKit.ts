import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, put, del, requestWithOptions, setBearerToken, invalidateCache } from "../http"
import type {
  AuthLoginResponse,
  AppleLoginOptions,
  MicrosoftLoginOptions,
  RefreshResponse,
  LogoutResponse,
  PhoneSendCodeResponse,
  PhoneVerifyResponse,
  PasswordResetRequestResponse,
  VerifyResetTokenResponse,
  PasswordResetCompleteResponse,
  EmailVerificationActionResponse,
  EmailVerifyTokenResponse,
  AuthKitConfig,
  AuthKitConfigInput,
  AuthKitSetIdentityResponse,
  AuthKitInviteRequest,
  AuthKitInviteResponse,
  AuthKitSchema,
  AuthKitSettingsResponse,
  AuthKitRedirectDomainsResponse,
  AuthKitSetupRequest,
  AuthKitSetupResponse,
  AuthKitEmailKind,
  AuthKitEmailPreview,
  AuthKitSecretLink,
  MagicLinkSendResponse,
  MagicLinkVerifyResponse,
  UserProfile,
  UpdateProfileResponse,
  ProfileUpdateData,
  SuccessResponse,
  SendWhatsAppRequest,
  SendWhatsAppResponse,
  ExchangeWhatsAppSessionResponse,
  VerifyWhatsAppResponse,
  WhatsAppStatusResponse,
  SendSmsVerifyRequest,
  SendSmsVerifyResponse,
  VerifySmsResponse,
  UpsertContactRequest,
  UpsertContactResponse,
  MfaChallengeSendResponse,
  MfaFinalizeResponse,
  MfaEnrollSendResponse,
  MfaTotpEnrollResponse,
  MfaEnrolledResponse,
  MfaFactor,
  MfaFactorsResponse,
  TrustedDevice,
} from "../types/authKit"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Namespace containing helper functions for the new AuthKit API.
 * Legacy collection-based authKit helpers retained (marked as *Legacy*).
 */
export namespace authKit {
 

  /* ===================================
   * Authentication (Per client)
   * =================================== */

  /**
   * Login with email + password (public).
   *
   * When the client's MFA policy requires a step-up, the server returns **403
   * `MFA_REQUIRED`** instead of a session — `login()` throws a `SmartlinksApiError` with
   * `err.errorResponse?.errorCode === 'MFA_REQUIRED'` and the challenge details in
   * `err.details` (see {@link MfaRequiredDetails}). Route the caller to
   * {@link mfaChallengeSend} on that error; this method's return type is unchanged.
   *
   * @param trustedDeviceToken - Optional. If a previous MFA challenge on this device
   *   returned one (via {@link mfaChallengeVerify}/{@link mfaRecoveryCode} with
   *   `trustDevice: true`), pass it here to skip the challenge entirely as long as it's
   *   still valid. If it's revoked/expired, the server silently falls back to requiring a
   *   fresh challenge — `login()` just returns `MFA_REQUIRED` again, no special handling.
   *
   * Security errors (thrown as `SmartlinksApiError`, see {@link LoginSecurityErrorCode}):
   * - `ACCOUNT_TEMPORARILY_LOCKED` (429) — `err.details.retryAfterSeconds` says how long to wait.
   * - `PASSWORD_EXPIRED` (403) — `err.details.resetToken` is short-lived; route into
   *   {@link completePasswordReset} to change the password in place.
   */
  export async function login(clientId: string, params: { email: string; password: string; trustedDeviceToken?: string }): Promise<AuthLoginResponse> {
    checkArgs("authKit.login(clientId, { email, password, trustedDeviceToken })", arguments, true)
    const { email, password, trustedDeviceToken } = params
    const body: { email: string; password: string; trustedDeviceToken?: string } = { email, password }
    if (trustedDeviceToken) body.trustedDeviceToken = trustedDeviceToken
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/login`, body)
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Register a new user (public).
   *
   * Not gated by step-up MFA — a brand-new user has no enrolled factors yet, so there's
   * nothing to challenge against.
   *
   * The new password is validated against the collection's `passwordPolicy` — may throw
   * a {@link PasswordPolicyErrorCode} (400). The same validation applies to
   * {@link completePasswordReset} and {@link changePassword}. Read the policy for a live
   * checklist from `authKit.get(clientId)` → `config.security.passwordPolicy`.
   */
  export async function register(clientId: string, data: { email: string; password: string; displayName?: string; accountData?: Record<string, any> }): Promise<AuthLoginResponse> {
    return post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/register`, data)
  }

  /**
   * Google OAuth login via ID token (public).
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
   *
   * @param trustedDeviceToken - Optional. Pass a token previously returned by
   *   {@link mfaChallengeVerify}/{@link mfaRecoveryCode} (with `trustDevice: true`) to skip
   *   the challenge on this device, same as {@link login}.
   */
  export async function googleLogin(clientId: string, params: { idToken: string; trustedDeviceToken?: string }): Promise<AuthLoginResponse> {
    checkArgs("authKit.googleLogin(clientId, { idToken, trustedDeviceToken })", arguments, true)
    const { idToken, trustedDeviceToken } = params
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/google`, { idToken, trustedDeviceToken })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /** Google OAuth login via server-side authorization code (public). */
  export async function googleCodeLogin(clientId: string, params: { code: string; redirectUri: string }): Promise<AuthLoginResponse> {
    checkArgs("authKit.googleCodeLogin(clientId, { code, redirectUri })", arguments, true)
    const { code, redirectUri } = params
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/google-code`, { code, redirectUri })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Sign in with LinkedIn (OpenID Connect) via a server-side authorization code (public).
   *
   * LinkedIn has no client-side ID-token SDK, so this is always the authorization-code flow:
   * redirect the browser to LinkedIn's authorize endpoint, then pass the returned one-time
   * `code` (and the exact `redirectUri` used) here — the server exchanges it (with the app's
   * client secret) and verifies the id_token. Mirrors {@link googleCodeLogin}: on success the
   * bearer token is stored and the cache invalidated.
   *
   * Notable error codes (thrown as `SmartlinksApiError`, read via `err.errorCode`):
   * - `MISSING_LINKEDIN_CODE` (400), `LINKEDIN_AUTH_NOT_CONFIGURED` (400),
   *   `INVALID_LINKEDIN_TOKEN` (400), `LINKEDIN_AUTH_FAILED` (500)
   * - `ACCOUNT_EXISTS_UNVERIFIED` (409) — same shared verified-to-verified linking policy as
   *   {@link googleLogin}/{@link appleLogin}.
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
   */
  export async function linkedInLogin(clientId: string, params: { code: string; redirectUri: string; trustedDeviceToken?: string }): Promise<AuthLoginResponse> {
    checkArgs("authKit.linkedInLogin(clientId, { code, redirectUri, trustedDeviceToken })", arguments, true)
    const { code, redirectUri, trustedDeviceToken } = params
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/linkedin`, { code, redirectUri, trustedDeviceToken })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Sign in with Apple via an Apple identity token (public).
   *
   * Mirrors {@link googleLogin}. On success the returned bearer token is stored
   * automatically and the cache is invalidated.
   *
   * Notable error codes (thrown as `SmartlinksApiError`, read via `err.errorCode`):
   * - `MISSING_APPLE_TOKEN` (400), `APPLE_AUTH_NOT_CONFIGURED` (400),
   *   `INVALID_APPLE_TOKEN` (401), `APPLE_AUTH_FAILED` (500)
   * - `ACCOUNT_EXISTS_UNVERIFIED` (409) — an unverified account already owns this
   *   email; the server refuses to silently link. `err.details.requiresEmailVerification`
   *   is `true`. Recoverable: the user should sign in with their password (or reset it),
   *   then link Apple from settings. **The same 409 can now come back from
   *   {@link googleLogin}** under the shared verified-to-verified linking policy.
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. Pass
   * `opts.trustedDeviceToken` to skip the challenge on a recognized device.
   *
   * @see AppleLoginOptions
   */
  export async function appleLogin(clientId: string, params: { identityToken: string } & AppleLoginOptions): Promise<AuthLoginResponse> {
    checkArgs("authKit.appleLogin(clientId, { identityToken, … })", arguments, true)
    const { identityToken, ...opts } = params
    const body: { identityToken: string } & AppleLoginOptions = { identityToken, ...opts }
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/apple`, body)
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Sign in with Microsoft — work or school accounts from any organisation, and personal Microsoft
   * accounts — via a Microsoft ID token (public). Mirrors {@link appleLogin}: on success the bearer
   * token is stored and the cache invalidated.
   *
   * Get the ID token from Microsoft's sign-in (response_type `id_token`, scope `openid profile email`)
   * against the app in the public config's `microsoftClientId`. A site on its own domain can't be a
   * registered address of that app, so the SmartLinks sign-in UI opens SmartLinks' Microsoft sign-in
   * page in a popup, which calls this with `opts.returnOrigin` and hands the result back.
   *
   * Notable error codes: `MISSING_MICROSOFT_TOKEN` (400), `MICROSOFT_AUTH_NOT_CONFIGURED` (400),
   * `INVALID_MICROSOFT_TOKEN` (401), `MICROSOFT_ORIGIN_NOT_ALLOWED` (403), `NOT_IN_ORGANISATION` (403 —
   * the login setup's {@link AuthKitAccess} rule), `ACCOUNT_EXISTS_UNVERIFIED` (409),
   * `MICROSOFT_AUTH_FAILED` (500). Gated by step-up MFA like every sign-in.
   */
  export async function microsoftLogin(clientId: string, params: { idToken: string } & MicrosoftLoginOptions): Promise<AuthLoginResponse> {
    checkArgs("authKit.microsoftLogin(clientId, { idToken, … })", arguments, true)
    const { idToken, ...opts } = params
    const res = await post<AuthLoginResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/microsoft`, { idToken, ...opts })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /* ===================================
   * Native session refresh (public)
   * =================================== */

  /**
   * Exchange a refresh token for a fresh access token (public — the refresh token IS
   * the credential). **Native sessions only**; refresh tokens are issued only when the
   * host opted in via `initializeApi({ platform: 'native' })`.
   *
   * On success the new access token is stored automatically (`setBearerToken`). The
   * returned `refreshToken` is **rotated** — the caller must persist it and discard the
   * old one before refreshing again.
   *
   * ⚠️ **Single-use, no retry, serialize calls.** This method issues exactly one request
   * and never retries: replaying a consumed refresh token triggers
   * `REFRESH_TOKEN_REUSE_DETECTED` (the whole session family is revoked). The caller is
   * responsible for ensuring only one refresh is in flight at a time (e.g. across tabs or
   * resume events).
   *
   * Errors (thrown as `SmartlinksApiError`, read via `err.errorCode`):
   * `MISSING_REFRESH_TOKEN` (400), `INVALID_REFRESH_TOKEN` (401),
   * `REFRESH_TOKEN_REUSE_DETECTED` (401) — the last two mean a hard logout.
   *
   * @see RefreshErrorCode
   */
  export async function refreshToken(clientId: string, params: { refreshToken: string }): Promise<RefreshResponse> {
    checkArgs("authKit.refreshToken(clientId, { refreshToken })", arguments, true)
    const { refreshToken } = params
    const res = await post<RefreshResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/refresh`, { refreshToken })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Revoke a refresh token's entire family server-side (that device's whole rotation
   * chain) and clear the in-memory bearer token. Idempotent — always resolves to
   * `{ success: true }`, never revealing whether the token existed. Call on explicit
   * sign-out. Persisted tokens in the host's own storage must be cleared separately.
   */
  export async function logout(clientId: string, params: { refreshToken: string }): Promise<LogoutResponse> {
    checkArgs("authKit.logout(clientId, { refreshToken })", arguments, true)
    const { refreshToken } = params
    const res = await post<LogoutResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/logout`, { refreshToken })
    setBearerToken(undefined)
    invalidateCache()
    return res
  }

  /** Send a magic link email to the user (public). */
  export async function sendMagicLink(clientId: string, data: { email: string; redirectUrl: string; accountData?: Record<string, any> }): Promise<MagicLinkSendResponse> {
    return post<MagicLinkSendResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/magic-link/send`, data)
  }

  /**
   * Verify a magic link token and authenticate/create the user (public).
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
   *
   * @param trustedDeviceToken - Optional. See {@link login}.
   */
  export async function verifyMagicLink(clientId: string, params: { token: string; trustedDeviceToken?: string }): Promise<MagicLinkVerifyResponse> {
    checkArgs("authKit.verifyMagicLink(clientId, { token, trustedDeviceToken })", arguments, true)
    const { token, trustedDeviceToken } = params
    const res = await post<MagicLinkVerifyResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/magic-link/verify`, { token, trustedDeviceToken })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /** Send phone verification code (public). */
  export async function sendPhoneCode(clientId: string, params: { phoneNumber: string }): Promise<PhoneSendCodeResponse> {
    checkArgs("authKit.sendPhoneCode(clientId, { phoneNumber })", arguments, true)
    const { phoneNumber } = params
    return post<PhoneSendCodeResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/phone/send-code`, { phoneNumber })
  }

  /**
   * Verify phone verification code (public).
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
   *
   * @param trustedDeviceToken - Optional. See {@link login}.
   */
  export async function verifyPhoneCode(clientId: string, params: { phoneNumber: string; code: string; trustedDeviceToken?: string }): Promise<PhoneVerifyResponse> {
    checkArgs("authKit.verifyPhoneCode(clientId, { phoneNumber, code, trustedDeviceToken })", arguments, true)
    const { phoneNumber, code, trustedDeviceToken } = params
    const res = await post<PhoneVerifyResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/phone/verify`, { phoneNumber, code, trustedDeviceToken })
    setBearerToken(res.token)
    invalidateCache()
    return res
  }

  /** Send a WhatsApp verification deep-link (public). */
  export async function sendWhatsApp(clientId: string, body: SendWhatsAppRequest = {}): Promise<SendWhatsAppResponse> {
    return post<SendWhatsAppResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/send`, body)
  }

  /**
   * Manually verify WhatsApp token if inbound webhook path is unavailable (legacy/public fallback).
   *
   * Not gated by step-up MFA — this endpoint only confirms the code, it never issues a
   * session/bearer token, so there is nothing to challenge. {@link exchangeWhatsAppSession}
   * is the WhatsApp method that's gated.
   */
  export async function verifyWhatsApp(clientId: string, params: { token: string; phoneNumber: string }): Promise<VerifyWhatsAppResponse> {
    checkArgs("authKit.verifyWhatsApp(clientId, { token, phoneNumber })", arguments, true)
    const { token, phoneNumber } = params
    return post<VerifyWhatsAppResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/verify`, { token, phoneNumber })
  }

  /** Poll WhatsApp verification status for a token (public). */
  export async function getWhatsAppStatus(clientId: string, params: { token: string }): Promise<WhatsAppStatusResponse> {
    checkArgs("authKit.getWhatsAppStatus(clientId, { token })", arguments, true)
    const { token } = params
    const encodedToken = encodeURIComponent(token)
    return request<WhatsAppStatusResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/status?token=${encodedToken}`)
  }

  /**
   * Exchange a verified WhatsApp token for an Auth Kit session (public).
   *
   * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. This is
   * the WhatsApp method that needs `trustedDeviceToken`, not {@link verifyWhatsApp} (which
   * never issues a session).
   *
   * @param trustedDeviceToken - Optional. See {@link login}.
   */
  export async function exchangeWhatsAppSession(clientId: string, params: { token: string; sessionKey: string; trustedDeviceToken?: string }): Promise<ExchangeWhatsAppSessionResponse> {
    checkArgs("authKit.exchangeWhatsAppSession(clientId, { token, sessionKey, trustedDeviceToken })", arguments, true)
    const { token, sessionKey, trustedDeviceToken } = params
    const res = await post<ExchangeWhatsAppSessionResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/exchange-session`, { token, sessionKey, trustedDeviceToken })
    setBearerToken(res.token)
    invalidateCache()
    return res
  }

  /** Send an SMS click-to-verify link (public). */
  export async function sendSmsVerify(clientId: string, body: SendSmsVerifyRequest): Promise<SendSmsVerifyResponse> {
    return post<SendSmsVerifyResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/sms/send`, body)
  }

  /** Verify an SMS click-to-verify token via API (public). */
  export async function verifySms(clientId: string, params: { token: string; phoneNumber?: string }): Promise<VerifySmsResponse> {
    checkArgs("authKit.verifySms(clientId, { token, phoneNumber })", arguments, true)
    const { token, phoneNumber } = params
    const payload: { token: string; phoneNumber?: string } = { token }
    if (phoneNumber) payload.phoneNumber = phoneNumber
    return post<VerifySmsResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/sms/verify`, payload)
  }

  /** Upsert contact identity after lightweight verification (public). */
  export async function upsertContact(params: { clientId: string } & UpsertContactRequest): Promise<UpsertContactResponse> {
    checkArgs("authKit.upsertContact({ clientId, … })", arguments, false)
    const { clientId, ...body } = params
    return post<UpsertContactResponse>(`/authkit/${encodeURIComponent(clientId)}/contact/upsert`, body)
  }

  /* ===================================
   * Password Reset (Public flows)
   * =================================== */
  /** Email a password-reset link to a person who signs in with this kit. */
  export async function requestPasswordReset(clientId: string, data: { email: string; redirectUrl?: string; clientName?: string }): Promise<PasswordResetRequestResponse> {
    return post<PasswordResetRequestResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/reset-password`, data)
  }

  /** Check that a password-reset token is still good, before asking for the new password. */
  export async function verifyResetToken(clientId: string, params: { token: string }): Promise<VerifyResetTokenResponse> {
    checkArgs("authKit.verifyResetToken(clientId, { token })", arguments, true)
    const { token } = params
    return post<VerifyResetTokenResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/verify-reset-token`, { token })
  }

  /**
   * Complete a password reset / invite acceptance. On invite acceptance under
   * `verify-auto-login` the server returns a session — adopt it so the caller is logged
   * straight in (plain resets return no token and leave the bearer untouched).
   */
  export async function completePasswordReset(clientId: string, params: { token: string; newPassword: string }): Promise<PasswordResetCompleteResponse> {
    checkArgs("authKit.completePasswordReset(clientId, { token, newPassword })", arguments, true)
    const { token, newPassword } = params
    const res = await post<PasswordResetCompleteResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/complete-reset`, { token, newPassword })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /* ===================================
   * Email Verification
   * =================================== */
  /** Email a person the link that verifies their address. */
  export async function sendEmailVerification(clientId: string, data: { userId: string; email: string; redirectUrl?: string; clientName?: string }): Promise<EmailVerificationActionResponse> {
    return post<EmailVerificationActionResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/send-verification`, data)
  }

  /** Verify an email token; under `verify-auto-login` the server returns a session — adopt it. */
  export async function verifyEmail(clientId: string, params: { token: string }): Promise<EmailVerifyTokenResponse> {
    checkArgs("authKit.verifyEmail(clientId, { token })", arguments, true)
    const { token } = params
    const res = await post<EmailVerifyTokenResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/verify-email`, { token })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /** Send the address-verification email again. */
  export async function resendEmailVerification(clientId: string, data: { userId: string; email: string; redirectUrl?: string; clientName?: string }): Promise<EmailVerificationActionResponse> {
    return post<EmailVerificationActionResponse>(`/authkit/${encodeURIComponent(clientId)}/auth/resend-verification`, data)
  }

  /* ===================================
   * Account Management (Authenticated)
   * =================================== */
  /** The signed-in person's own profile on this kit. */
  export async function getProfile(clientId: string): Promise<UserProfile> {
    return request<UserProfile>(`/authkit/${encodeURIComponent(clientId)}/account/profile`)
  }

  /** Update the authenticated user's profile and replace the bearer token when refreshed claims are returned. */
  export async function updateProfile(clientId: string, data: ProfileUpdateData): Promise<UpdateProfileResponse> {
    const res = await post<UpdateProfileResponse>(`/authkit/${encodeURIComponent(clientId)}/account/update-profile`, data)
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /** Change the signed-in person's password; they give the current one. */
  export async function changePassword(clientId: string, params: { currentPassword: string; newPassword: string }): Promise<SuccessResponse> {
    checkArgs("authKit.changePassword(clientId, { currentPassword, newPassword })", arguments, true)
    const { currentPassword, newPassword } = params
    return post<SuccessResponse>(`/authkit/${encodeURIComponent(clientId)}/account/change-password`, { currentPassword, newPassword })
  }

  /**
   * Start changing the signed-in person's email address: a link is sent to the new address, and
   * `verifyEmailChange` completes it.
   */
  export async function changeEmail(clientId: string, params: { newEmail: string; password: string; redirectUrl: string }): Promise<SuccessResponse> {
    checkArgs("authKit.changeEmail(clientId, { newEmail, password, redirectUrl })", arguments, true)
    const { newEmail, password, redirectUrl } = params
    return post<SuccessResponse>(`/authkit/${encodeURIComponent(clientId)}/account/change-email`, { newEmail, password, redirectUrl })
  }

  /** Complete an email-address change with the token from the link. */
  export async function verifyEmailChange(clientId: string, params: { token: string }): Promise<SuccessResponse> {
    checkArgs("authKit.verifyEmailChange(clientId, { token })", arguments, true)
    const { token } = params
    const res = await post<SuccessResponse>(`/authkit/${encodeURIComponent(clientId)}/account/verify-email-change`, { token })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /** Set the signed-in person's phone number, with the code that was sent to it. */
  export async function updatePhone(clientId: string, params: { phoneNumber: string; verificationCode: string }): Promise<SuccessResponse> {
    checkArgs("authKit.updatePhone(clientId, { phoneNumber, verificationCode })", arguments, true)
    const { phoneNumber, verificationCode } = params
    return post<SuccessResponse>(`/authkit/${encodeURIComponent(clientId)}/account/update-phone`, { phoneNumber, verificationCode })
  }

  /**
   * Delete the signed-in person's own account, for good. Needs their password and the word "DELETE" as
   * `confirmText`. Answers `{ id, deleted: true }`, where `id` is the account's user id.
   */
  export async function removeAccount(clientId: string, params: { password: string; confirmText: string }): Promise<Deleted> {
    checkArgs("authKit.removeAccount(clientId, { password, confirmText })", arguments, true)
    const { password, confirmText } = params
    // The route is a DELETE that reads a body, which del() doesn't send. (SDK 2 sent a POST here, which
    // the API has no route for: the call could not succeed.)
    const path = `/authkit/${encodeURIComponent(clientId)}/account/delete`
    return requestWithOptions<Deleted>(path, { method: 'DELETE', body: JSON.stringify({ password, confirmText }) })
  }

  /* ===================================
   * Step-up MFA — completing a challenged login (public)
   *
   * Called after login() throws MFA_REQUIRED. mfaSessionToken is short-lived (10 min) and
   * single-use — burned on 5 failed attempts (MFA_TOO_MANY_ATTEMPTS) or on success.
   * challenge/send can be called again on the same token (while unexpired/unburned) to
   * switch factors or resend.
   * =================================== */

  /**
   * Send (or resend) an MFA challenge code to the given factor (public). For `totp` nothing is sent —
   * it tells the server the code will come from their authenticator app; then {@link mfaChallengeVerify}.
   */
  export async function mfaChallengeSend(clientId: string, params: { mfaSessionToken: string; factor: MfaFactor }): Promise<MfaChallengeSendResponse> {
    checkArgs("authKit.mfaChallengeSend(clientId, { mfaSessionToken, factor })", arguments, true)
    const { mfaSessionToken, factor } = params
    return post<MfaChallengeSendResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/send`, { mfaSessionToken, factor })
  }

  /**
   * Verify an MFA challenge code and finalize the login (public). On success this behaves
   * like {@link login} — the bearer token is adopted and the cache invalidated.
   *
   * @param trustDevice - When `true`, the response includes `trustedDeviceToken` — persist
   *   it and pass it to future {@link login} calls to skip the challenge on this device.
   */
  export async function mfaChallengeVerify(clientId: string, params: { mfaSessionToken: string; code: string; trustDevice?: boolean; deviceLabel?: string }): Promise<MfaFinalizeResponse> {
    checkArgs("authKit.mfaChallengeVerify(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })", arguments, true)
    const { mfaSessionToken, code, trustDevice, deviceLabel } = params
    const res = await post<MfaFinalizeResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/verify`, { mfaSessionToken, code, trustDevice, deviceLabel })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /**
   * Finalize a challenged login using a single-use recovery code instead of a sent code
   * (public). Same finalize-session behaviour as {@link mfaChallengeVerify}.
   */
  export async function mfaRecoveryCode(clientId: string, params: { mfaSessionToken: string; code: string; trustDevice?: boolean; deviceLabel?: string }): Promise<MfaFinalizeResponse> {
    checkArgs("authKit.mfaRecoveryCode(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })", arguments, true)
    const { mfaSessionToken, code, trustDevice, deviceLabel } = params
    const res = await post<MfaFinalizeResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/recovery-code`, { mfaSessionToken, code, trustDevice, deviceLabel })
    if (res.token) { setBearerToken(res.token); invalidateCache() }
    return res
  }

  /* ===================================
   * Step-up MFA — factor management (Authenticated)
   * =================================== */

  /** List enrolled factors and recovery-code count for the current user (authenticated). */
  export async function getMfaFactors(clientId: string): Promise<MfaFactorsResponse> {
    return request<MfaFactorsResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors`)
  }

  /** Begin email-factor enrollment; sends a code to the account's existing email (authenticated). */
  export async function enrollEmailMfa(clientId: string): Promise<MfaEnrollSendResponse> {
    return post<MfaEnrollSendResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/email/enroll`, {})
  }

  /** Confirm email-factor enrollment with the code sent by {@link enrollEmailMfa} (authenticated). */
  export async function confirmEmailMfa(clientId: string, params: { mfaSessionToken: string; code: string }): Promise<MfaEnrolledResponse> {
    checkArgs("authKit.confirmEmailMfa(clientId, { mfaSessionToken, code })", arguments, true)
    const { mfaSessionToken, code } = params
    return post<MfaEnrolledResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/email/confirm`, { mfaSessionToken, code })
  }

  /** Begin SMS-factor enrollment; sends a code to the given phone number (authenticated). */
  export async function enrollSmsMfa(clientId: string, params: { phoneNumber: string }): Promise<MfaEnrollSendResponse> {
    checkArgs("authKit.enrollSmsMfa(clientId, { phoneNumber })", arguments, true)
    const { phoneNumber } = params
    return post<MfaEnrollSendResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/sms/enroll`, { phoneNumber })
  }

  /** Confirm SMS-factor enrollment with the code sent by {@link enrollSmsMfa} (authenticated). */
  export async function confirmSmsMfa(clientId: string, params: { mfaSessionToken: string; code: string }): Promise<MfaEnrolledResponse> {
    checkArgs("authKit.confirmSmsMfa(clientId, { mfaSessionToken, code })", arguments, true)
    const { mfaSessionToken, code } = params
    return post<MfaEnrolledResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/sms/confirm`, { mfaSessionToken, code })
  }

  /**
   * Begin authenticator-app enrollment (authenticated): a new secret for Google Authenticator,
   * Microsoft Authenticator, 1Password and the like. Show `otpauthUri` as a QR code (and `secret` for
   * typing in), then {@link confirmTotpMfa} with the code the app shows. Nothing is kept until then;
   * setting up again replaces the previous app once confirmed.
   */
  export async function enrollTotpMfa(clientId: string): Promise<MfaTotpEnrollResponse> {
    return post<MfaTotpEnrollResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/totp/enroll`, {})
  }

  /** Confirm authenticator-app enrollment with the 6-digit code the app shows (authenticated). */
  export async function confirmTotpMfa(clientId: string, params: { mfaSessionToken: string; code: string }): Promise<MfaEnrolledResponse> {
    checkArgs("authKit.confirmTotpMfa(clientId, { mfaSessionToken, code })", arguments, true)
    const { mfaSessionToken, code } = params
    return post<MfaEnrolledResponse>(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/totp/confirm`, { mfaSessionToken, code })
  }

  /**
   * Generate a fresh set of recovery codes, invalidating any previous set (authenticated).
   * Returned **in plaintext, exactly once** — nothing else in the API ever returns them
   * again, so the caller must display/export them immediately.
   */
  export async function generateMfaRecoveryCodes(clientId: string, params: { password: string }): Promise<{ recoveryCodes: string[] }> {
    checkArgs("authKit.generateMfaRecoveryCodes(clientId, { password })", arguments, true)
    const { password } = params
    return post<{ recoveryCodes: string[] }>(`/authkit/${encodeURIComponent(clientId)}/mfa/recovery-codes/generate`, { password })
  }

  /** Remove an enrolled MFA factor (authenticated). Server route is DELETE with a body. */
  export async function removeMfaFactor(clientId: string, params: { factor: MfaFactor; password: string }): Promise<Deleted> {
    checkArgs("authKit.removeMfaFactor(clientId, { factor, password })", arguments, true)
    const { factor, password } = params
    const path = `/authkit/${encodeURIComponent(clientId)}/mfa/factors/${factor}`
    return requestWithOptions<Deleted>(path, { method: 'DELETE', body: JSON.stringify({ password }) })
  }

  /**
   * List devices trusted to skip MFA challenges for the current user (authenticated), a page at a
   * time. Returns `{ items, nextCursor }`: the devices are in `items`. Page with `limit` (50 unless
   * you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await authKit.listTrustedDevices({ clientId, limit: 50 })
   * page.items // TrustedDevice[]
   * while (page.nextCursor) page = await authKit.listTrustedDevices({ clientId, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function listTrustedDevices(params: { clientId: string } & ListOptions): Promise<ListResult<TrustedDevice>> {
    checkArgs("authKit.listTrustedDevices({ clientId, … })", arguments, false)
    const { clientId, ...options } = params
    return request<ListResult<TrustedDevice>>(`/authkit/${encodeURIComponent(clientId)}/mfa/trusted-devices${listQuery(options)}`)
  }

  /** Revoke a single trusted device by id (authenticated). */
  export async function revokeTrustedDevice(id: string, params: { clientId: string }): Promise<Deleted> {
    checkArgs("authKit.revokeTrustedDevice(id, { clientId })", arguments, true)
    const { clientId } = params
    return del<Deleted>(`/authkit/${encodeURIComponent(clientId)}/mfa/trusted-devices/${encodeURIComponent(id)}`)
  }



  /* ===================================
   * Collection-based AuthKit
   * =================================== */

  /**
   * Load the **public** AuthKit config for a client (no auth). Returns branding +
   * the public security subset (`security.passwordPolicy` + `security.session`);
   * `security.lockout` is admin-only and never included here. Use this in the login
   * UI to render password checklists and drive idle sign-out.
   */
  export async function get(authKitId: string): Promise<AuthKitConfig> {
    const path = `/authKit/${encodeURIComponent(authKitId)}/config`
    return request<AuthKitConfig>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /** Get the full AuthKit config, including admin-only fields like `security.lockout` (admin auth). */
    export async function get(authKitId: string, params: { collectionId: string }): Promise<AuthKitConfig> {
      checkArgs("authKit.admin.get(authKitId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`
      return request<AuthKitConfig>(path)
    }

    /**
     * List a collection's AuthKit configs (admin), a page at a time. Returns `{ items, nextCursor }`:
     * the configs are in `items`. Page with `limit` (50 unless you say) and `cursor`. There is no
     * public list.
     *
     * @example
     * ```typescript
     * let page = await authKit.admin.list({ collectionId: 'coll_123', limit: 50 })
     * page.items // AuthKitConfig[]
     * while (page.nextCursor) page = await authKit.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<AuthKitConfig>> {
      checkArgs("authKit.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit${listQuery(options)}`
      return request<ListResult<AuthKitConfig>>(path)
    }

    /** Create an AuthKit client config (admin). Accepts the account `security` policy — see {@link AuthKitConfigInput}. */
    export async function create(params: { collectionId: string } & AuthKitConfigInput): Promise<AuthKitConfig> {
      checkArgs("authKit.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit`
      return post<AuthKitConfig>(path, data)
    }

    /**
     * Update an AuthKit client config (admin). This is how the account **security
     * policy** is written — pass a `security` block ({@link AuthKitSecurityConfig}).
     * The server validates it and enforces it; the login UI reads the public subset
     * back via {@link publicGet}.
     */
    export async function update(authKitId: string, params: { collectionId: string } & AuthKitConfigInput): Promise<AuthKitConfig> {
      checkArgs("authKit.admin.update(authKitId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`
      return put<AuthKitConfig>(path, data)
    }

    /**
     * Give this AuthKit its **own logins** (admin): its members become accounts of this site only —
     * the same email can be a separate account, with its own password, on another site — rather than
     * SmartLinks accounts shared across sites. One way: a site with its own members can't go back to the
     * shared pool. Members who signed up before keep their SmartLinks account until moved across.
     *
     * Errors: `MEMBER_POOL_CONFLICT` (409) when another AuthKit already gives one of its collections its
     * own logins (one per collection); `PERMISSION_DENIED` (403) unless you administer every collection
     * it serves.
     */
    export async function setIdentity(authKitId: string, params: { collectionId: string } & { mode: 'own' }): Promise<AuthKitSetIdentityResponse> {
      checkArgs("authKit.admin.setIdentity(authKitId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/identity`
      return post<AuthKitSetIdentityResponse>(path, body)
    }

    /**
     * Invite someone to be a member of a site with its own logins (admin). Makes their account if they have
     * none (the only way in when the site is invitation only — `signUp: 'invite'`), finds or creates their
     * contact in this collection with the `customFields` you pass (their level), links the two, and emails
     * them a sign-in link to the site (`redirectUrl`, default the kit's) that works once for 7 days. The page
     * it opens handles it like any magic link: `mode=magicLink&token=…` → {@link verifyMagicLink}.
     * Inviting someone again sends a fresh link.
     *
     * Errors: `OWN_LOGINS_REQUIRED` (409), `INVALID_EMAIL` (400), `INVALID_REDIRECT_URL` (400, not one of
     * this site's addresses), `TOO_MANY_INVITES` (429, 5 an hour per address).
     */
    export async function invite(authKitId: string, params: { collectionId: string } & AuthKitInviteRequest): Promise<AuthKitInviteResponse> {
      checkArgs("authKit.admin.invite(authKitId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/invite`
      return post<AuthKitInviteResponse>(path, body)
    }

    /* ===================================
     * Setting up sign-in (admin) — everything an assistant needs; see docs/auth-kit.md "Setting up sign-in"
     * =================================== */

    /** Every sign-in setting: its path, default, what reads it (`screens` / `server` / `both`), in plain words. */
    export async function schema(params: { collectionId: string }): Promise<AuthKitSchema> {
      checkArgs("authKit.admin.schema({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<AuthKitSchema>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/schema`)
    }

    /**
     * Set up the collection's sign-in in one call, safe to repeat: finds its sign-in (or makes one, with
     * email + Google and confirm-then-signed-in, and makes it the collection's default), optionally gives it
     * its own logins (ONE WAY — members of this site only; needed for invite-only) and saves a first
     * settings patch. Errors: `INVALID_CONFIG` (400, `problems`), `OWN_LOGINS_REQUIRED` (409),
     * `MEMBER_POOL_CONFLICT` (409), `SECRET_IN_SETTINGS` (400).
     */
    export async function setup(params: { collectionId: string } & AuthKitSetupRequest): Promise<AuthKitSetupResponse> {
      checkArgs("authKit.admin.setup({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post<AuthKitSetupResponse>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/setup`, body)
    }

    /** What sign-in does now: the stored config, every default filled in, which secrets are set (masked), and checks. */
    export async function settings(authKitId: string, params: { collectionId: string }): Promise<AuthKitSettingsResponse> {
      checkArgs("authKit.admin.settings(authKitId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<AuthKitSettingsResponse>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/settings`)
    }

    /**
     * Where this sign-in may send emailed links (password reset, magic link, verification): the domains that
     * are automatic (connected to its own collections), the extra ones in its settings, and the connected
     * domains of the caller's other collections it could also allow (offered only to an Owner of both).
     * A page on a domain that isn't allowed still gets its link, via the same page on smartlinks.app.
     */
    export async function redirectDomains(authKitId: string, params: { collectionId: string }): Promise<AuthKitRedirectDomainsResponse> {
      checkArgs("authKit.admin.redirectDomains(authKitId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<AuthKitRedirectDomainsResponse>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/redirect-domains`)
    }

    /**
     * A one-time SmartLinks page where the PERSON types a secret (e.g. `linkedInClientSecret`) — so it never
     * passes through a chat or your code. Give them the `url`; it works once, for 30 minutes. Asking again
     * replaces the link. Check it landed with {@link settings} (`secrets.<name>.set`).
     */
    export async function secretEntryLink(authKitId: string, params: { collectionId: string; name: string } & { label?: string }): Promise<AuthKitSecretLink> {
      checkArgs("authKit.admin.secretEntryLink(authKitId, { collectionId, name, … })", arguments, true)
      const { collectionId, name, ...opts } = params
      return post<AuthKitSecretLink>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}/link`, opts)
    }

    /** Store a secret you already hold (server-side code only — never ask a person to paste one to you). Returns the masked hint. */
    export async function setSecret(authKitId: string, params: { collectionId: string; name: string; value: string }): Promise<{ name: string; hint: string; setAt: string }> {
      checkArgs("authKit.admin.setSecret(authKitId, { collectionId, name, value })", arguments, true)
      const { collectionId, name, value } = params
      return put<{ name: string; hint: string; setAt: string }>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}`, { value })
    }

    /** Remove a secret (that provider then uses SmartLinks' own app). */
    export async function removeSecret(authKitId: string, params: { collectionId: string; name: string }): Promise<Deleted> {
      checkArgs("authKit.admin.removeSecret(authKitId, { collectionId, name })", arguments, true)
      const { collectionId, name } = params
      return del<Deleted>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}`)
    }

    /**
     * An account email as it would be sent now — or with draft settings (`emailTemplates`, `emailBranding`,
     * `branding`; checked like a save, nothing stored). Sample values stand in for the person and the link.
     */
    export async function previewEmail(authKitId: string, params: { collectionId: string; kind: AuthKitEmailKind; draft?: Pick<AuthKitConfigInput, 'emailTemplates' | 'emailBranding' | 'branding'> }): Promise<AuthKitEmailPreview> {
      checkArgs("authKit.admin.previewEmail(authKitId, { collectionId, kind, draft })", arguments, true)
      const { collectionId, kind, draft = {} } = params
      return post<AuthKitEmailPreview>(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/emails/${encodeURIComponent(kind)}/preview`, draft)
    }

    /** Delete a sign-in kit from a collection (admin only). */
    export async function remove(authKitId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("authKit.admin.remove(authKitId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`
      return del<Deleted>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `authKit.adminIf(isAdmin).get(…)`. Always admin is `authKit.admin.get(…)`; always public is
   * `authKit.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof authKit
  export function adminIf(isAdmin: boolean): typeof admin | typeof authKit
  export function adminIf(isAdmin: boolean): typeof admin | typeof authKit {
    return pickAdmin('authKit', isAdmin, admin, authKit)
  }
}




  
