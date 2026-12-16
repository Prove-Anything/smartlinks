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
import { pickAdmin } from "../adminIf.js";
import { request, post, put, del, requestWithOptions, setBearerToken, invalidateCache } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Namespace containing helper functions for the new AuthKit API.
 * Legacy collection-based authKit helpers retained (marked as *Legacy*).
 */
export var authKit;
(function (authKit) {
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
    async function login(clientId, params) {
        checkArgs("authKit.login(clientId, { email, password, trustedDeviceToken })", arguments, true);
        const { email, password, trustedDeviceToken } = params;
        const body = { email, password };
        if (trustedDeviceToken)
            body.trustedDeviceToken = trustedDeviceToken;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/login`, body);
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.login = login;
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
    async function register(clientId, data) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/register`, data);
    }
    authKit.register = register;
    /**
     * Google OAuth login via ID token (public).
     *
     * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
     *
     * @param trustedDeviceToken - Optional. Pass a token previously returned by
     *   {@link mfaChallengeVerify}/{@link mfaRecoveryCode} (with `trustDevice: true`) to skip
     *   the challenge on this device, same as {@link login}.
     */
    async function googleLogin(clientId, params) {
        checkArgs("authKit.googleLogin(clientId, { idToken, trustedDeviceToken })", arguments, true);
        const { idToken, trustedDeviceToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/google`, { idToken, trustedDeviceToken });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.googleLogin = googleLogin;
    /** Google OAuth login via server-side authorization code (public). */
    async function googleCodeLogin(clientId, params) {
        checkArgs("authKit.googleCodeLogin(clientId, { code, redirectUri })", arguments, true);
        const { code, redirectUri } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/google-code`, { code, redirectUri });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.googleCodeLogin = googleCodeLogin;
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
    async function linkedInLogin(clientId, params) {
        checkArgs("authKit.linkedInLogin(clientId, { code, redirectUri, trustedDeviceToken })", arguments, true);
        const { code, redirectUri, trustedDeviceToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/linkedin`, { code, redirectUri, trustedDeviceToken });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.linkedInLogin = linkedInLogin;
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
    async function appleLogin(clientId, params) {
        checkArgs("authKit.appleLogin(clientId, { identityToken, … })", arguments, true);
        const { identityToken } = params, opts = __rest(params, ["identityToken"]);
        const body = Object.assign({ identityToken }, opts);
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/apple`, body);
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.appleLogin = appleLogin;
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
    async function microsoftLogin(clientId, params) {
        checkArgs("authKit.microsoftLogin(clientId, { idToken, … })", arguments, true);
        const { idToken } = params, opts = __rest(params, ["idToken"]);
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/microsoft`, Object.assign({ idToken }, opts));
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.microsoftLogin = microsoftLogin;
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
    async function refreshToken(clientId, params) {
        checkArgs("authKit.refreshToken(clientId, { refreshToken })", arguments, true);
        const { refreshToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/refresh`, { refreshToken });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.refreshToken = refreshToken;
    /**
     * Revoke a refresh token's entire family server-side (that device's whole rotation
     * chain) and clear the in-memory bearer token. Idempotent — always resolves to
     * `{ success: true }`, never revealing whether the token existed. Call on explicit
     * sign-out. Persisted tokens in the host's own storage must be cleared separately.
     */
    async function logout(clientId, params) {
        checkArgs("authKit.logout(clientId, { refreshToken })", arguments, true);
        const { refreshToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/logout`, { refreshToken });
        setBearerToken(undefined);
        invalidateCache();
        return res;
    }
    authKit.logout = logout;
    /** Send a magic link email to the user (public). */
    async function sendMagicLink(clientId, data) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/magic-link/send`, data);
    }
    authKit.sendMagicLink = sendMagicLink;
    /**
     * Verify a magic link token and authenticate/create the user (public).
     *
     * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
     *
     * @param trustedDeviceToken - Optional. See {@link login}.
     */
    async function verifyMagicLink(clientId, params) {
        checkArgs("authKit.verifyMagicLink(clientId, { token, trustedDeviceToken })", arguments, true);
        const { token, trustedDeviceToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/magic-link/verify`, { token, trustedDeviceToken });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.verifyMagicLink = verifyMagicLink;
    /** Send phone verification code (public). */
    async function sendPhoneCode(clientId, params) {
        checkArgs("authKit.sendPhoneCode(clientId, { phoneNumber })", arguments, true);
        const { phoneNumber } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/phone/send-code`, { phoneNumber });
    }
    authKit.sendPhoneCode = sendPhoneCode;
    /**
     * Verify phone verification code (public).
     *
     * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape.
     *
     * @param trustedDeviceToken - Optional. See {@link login}.
     */
    async function verifyPhoneCode(clientId, params) {
        checkArgs("authKit.verifyPhoneCode(clientId, { phoneNumber, code, trustedDeviceToken })", arguments, true);
        const { phoneNumber, code, trustedDeviceToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/phone/verify`, { phoneNumber, code, trustedDeviceToken });
        setBearerToken(res.token);
        invalidateCache();
        return res;
    }
    authKit.verifyPhoneCode = verifyPhoneCode;
    /** Send a WhatsApp verification deep-link (public). */
    async function sendWhatsApp(clientId, body = {}) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/send`, body);
    }
    authKit.sendWhatsApp = sendWhatsApp;
    /**
     * Manually verify WhatsApp token if inbound webhook path is unavailable (legacy/public fallback).
     *
     * Not gated by step-up MFA — this endpoint only confirms the code, it never issues a
     * session/bearer token, so there is nothing to challenge. {@link exchangeWhatsAppSession}
     * is the WhatsApp method that's gated.
     */
    async function verifyWhatsApp(clientId, params) {
        checkArgs("authKit.verifyWhatsApp(clientId, { token, phoneNumber })", arguments, true);
        const { token, phoneNumber } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/verify`, { token, phoneNumber });
    }
    authKit.verifyWhatsApp = verifyWhatsApp;
    /** Poll WhatsApp verification status for a token (public). */
    async function getWhatsAppStatus(clientId, params) {
        checkArgs("authKit.getWhatsAppStatus(clientId, { token })", arguments, true);
        const { token } = params;
        const encodedToken = encodeURIComponent(token);
        return request(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/status?token=${encodedToken}`);
    }
    authKit.getWhatsAppStatus = getWhatsAppStatus;
    /**
     * Exchange a verified WhatsApp token for an Auth Kit session (public).
     *
     * Gated by step-up MFA — see {@link login} for the `MFA_REQUIRED` error shape. This is
     * the WhatsApp method that needs `trustedDeviceToken`, not {@link verifyWhatsApp} (which
     * never issues a session).
     *
     * @param trustedDeviceToken - Optional. See {@link login}.
     */
    async function exchangeWhatsAppSession(clientId, params) {
        checkArgs("authKit.exchangeWhatsAppSession(clientId, { token, sessionKey, trustedDeviceToken })", arguments, true);
        const { token, sessionKey, trustedDeviceToken } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/whatsapp/exchange-session`, { token, sessionKey, trustedDeviceToken });
        setBearerToken(res.token);
        invalidateCache();
        return res;
    }
    authKit.exchangeWhatsAppSession = exchangeWhatsAppSession;
    /** Send an SMS click-to-verify link (public). */
    async function sendSmsVerify(clientId, body) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/sms/send`, body);
    }
    authKit.sendSmsVerify = sendSmsVerify;
    /** Verify an SMS click-to-verify token via API (public). */
    async function verifySms(clientId, params) {
        checkArgs("authKit.verifySms(clientId, { token, phoneNumber })", arguments, true);
        const { token, phoneNumber } = params;
        const payload = { token };
        if (phoneNumber)
            payload.phoneNumber = phoneNumber;
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/sms/verify`, payload);
    }
    authKit.verifySms = verifySms;
    /** Upsert contact identity after lightweight verification (public). */
    async function upsertContact(params) {
        checkArgs("authKit.upsertContact({ clientId, … })", arguments, false);
        const { clientId } = params, body = __rest(params, ["clientId"]);
        return post(`/authkit/${encodeURIComponent(clientId)}/contact/upsert`, body);
    }
    authKit.upsertContact = upsertContact;
    /* ===================================
     * Password Reset (Public flows)
     * =================================== */
    /** Email a password-reset link to a person who signs in with this kit. */
    async function requestPasswordReset(clientId, data) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/reset-password`, data);
    }
    authKit.requestPasswordReset = requestPasswordReset;
    /** Check that a password-reset token is still good, before asking for the new password. */
    async function verifyResetToken(clientId, params) {
        checkArgs("authKit.verifyResetToken(clientId, { token })", arguments, true);
        const { token } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/verify-reset-token`, { token });
    }
    authKit.verifyResetToken = verifyResetToken;
    /**
     * Complete a password reset / invite acceptance. On invite acceptance under
     * `verify-auto-login` the server returns a session — adopt it so the caller is logged
     * straight in (plain resets return no token and leave the bearer untouched).
     */
    async function completePasswordReset(clientId, params) {
        checkArgs("authKit.completePasswordReset(clientId, { token, newPassword })", arguments, true);
        const { token, newPassword } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/complete-reset`, { token, newPassword });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.completePasswordReset = completePasswordReset;
    /* ===================================
     * Email Verification
     * =================================== */
    /** Email a person the link that verifies their address. */
    async function sendEmailVerification(clientId, data) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/send-verification`, data);
    }
    authKit.sendEmailVerification = sendEmailVerification;
    /** Verify an email token; under `verify-auto-login` the server returns a session — adopt it. */
    async function verifyEmail(clientId, params) {
        checkArgs("authKit.verifyEmail(clientId, { token })", arguments, true);
        const { token } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/auth/verify-email`, { token });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.verifyEmail = verifyEmail;
    /** Send the address-verification email again. */
    async function resendEmailVerification(clientId, data) {
        return post(`/authkit/${encodeURIComponent(clientId)}/auth/resend-verification`, data);
    }
    authKit.resendEmailVerification = resendEmailVerification;
    /* ===================================
     * Account Management (Authenticated)
     * =================================== */
    /** The signed-in person's own profile on this kit. */
    async function getProfile(clientId) {
        return request(`/authkit/${encodeURIComponent(clientId)}/account/profile`);
    }
    authKit.getProfile = getProfile;
    /** Update the authenticated user's profile and replace the bearer token when refreshed claims are returned. */
    async function updateProfile(clientId, data) {
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/account/update-profile`, data);
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.updateProfile = updateProfile;
    /** Change the signed-in person's password; they give the current one. */
    async function changePassword(clientId, params) {
        checkArgs("authKit.changePassword(clientId, { currentPassword, newPassword })", arguments, true);
        const { currentPassword, newPassword } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/account/change-password`, { currentPassword, newPassword });
    }
    authKit.changePassword = changePassword;
    /**
     * Start changing the signed-in person's email address: a link is sent to the new address, and
     * `verifyEmailChange` completes it.
     */
    async function changeEmail(clientId, params) {
        checkArgs("authKit.changeEmail(clientId, { newEmail, password, redirectUrl })", arguments, true);
        const { newEmail, password, redirectUrl } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/account/change-email`, { newEmail, password, redirectUrl });
    }
    authKit.changeEmail = changeEmail;
    /** Complete an email-address change with the token from the link. */
    async function verifyEmailChange(clientId, params) {
        checkArgs("authKit.verifyEmailChange(clientId, { token })", arguments, true);
        const { token } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/account/verify-email-change`, { token });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.verifyEmailChange = verifyEmailChange;
    /** Set the signed-in person's phone number, with the code that was sent to it. */
    async function updatePhone(clientId, params) {
        checkArgs("authKit.updatePhone(clientId, { phoneNumber, verificationCode })", arguments, true);
        const { phoneNumber, verificationCode } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/account/update-phone`, { phoneNumber, verificationCode });
    }
    authKit.updatePhone = updatePhone;
    /**
     * Delete the signed-in person's own account, for good. Needs their password and the word "DELETE" as
     * `confirmText`. Answers `{ id, deleted: true }`, where `id` is the account's user id.
     */
    async function removeAccount(clientId, params) {
        checkArgs("authKit.removeAccount(clientId, { password, confirmText })", arguments, true);
        const { password, confirmText } = params;
        // The route is a DELETE that reads a body, which del() doesn't send. (SDK 2 sent a POST here, which
        // the API has no route for: the call could not succeed.)
        const path = `/authkit/${encodeURIComponent(clientId)}/account/delete`;
        return requestWithOptions(path, { method: 'DELETE', body: JSON.stringify({ password, confirmText }) });
    }
    authKit.removeAccount = removeAccount;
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
    async function mfaChallengeSend(clientId, params) {
        checkArgs("authKit.mfaChallengeSend(clientId, { mfaSessionToken, factor })", arguments, true);
        const { mfaSessionToken, factor } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/send`, { mfaSessionToken, factor });
    }
    authKit.mfaChallengeSend = mfaChallengeSend;
    /**
     * Verify an MFA challenge code and finalize the login (public). On success this behaves
     * like {@link login} — the bearer token is adopted and the cache invalidated.
     *
     * @param trustDevice - When `true`, the response includes `trustedDeviceToken` — persist
     *   it and pass it to future {@link login} calls to skip the challenge on this device.
     */
    async function mfaChallengeVerify(clientId, params) {
        checkArgs("authKit.mfaChallengeVerify(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })", arguments, true);
        const { mfaSessionToken, code, trustDevice, deviceLabel } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/verify`, { mfaSessionToken, code, trustDevice, deviceLabel });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.mfaChallengeVerify = mfaChallengeVerify;
    /**
     * Finalize a challenged login using a single-use recovery code instead of a sent code
     * (public). Same finalize-session behaviour as {@link mfaChallengeVerify}.
     */
    async function mfaRecoveryCode(clientId, params) {
        checkArgs("authKit.mfaRecoveryCode(clientId, { mfaSessionToken, code, trustDevice, deviceLabel })", arguments, true);
        const { mfaSessionToken, code, trustDevice, deviceLabel } = params;
        const res = await post(`/authkit/${encodeURIComponent(clientId)}/mfa/challenge/recovery-code`, { mfaSessionToken, code, trustDevice, deviceLabel });
        if (res.token) {
            setBearerToken(res.token);
            invalidateCache();
        }
        return res;
    }
    authKit.mfaRecoveryCode = mfaRecoveryCode;
    /* ===================================
     * Step-up MFA — factor management (Authenticated)
     * =================================== */
    /** List enrolled factors and recovery-code count for the current user (authenticated). */
    async function getMfaFactors(clientId) {
        return request(`/authkit/${encodeURIComponent(clientId)}/mfa/factors`);
    }
    authKit.getMfaFactors = getMfaFactors;
    /** Begin email-factor enrollment; sends a code to the account's existing email (authenticated). */
    async function enrollEmailMfa(clientId) {
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/email/enroll`, {});
    }
    authKit.enrollEmailMfa = enrollEmailMfa;
    /** Confirm email-factor enrollment with the code sent by {@link enrollEmailMfa} (authenticated). */
    async function confirmEmailMfa(clientId, params) {
        checkArgs("authKit.confirmEmailMfa(clientId, { mfaSessionToken, code })", arguments, true);
        const { mfaSessionToken, code } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/email/confirm`, { mfaSessionToken, code });
    }
    authKit.confirmEmailMfa = confirmEmailMfa;
    /** Begin SMS-factor enrollment; sends a code to the given phone number (authenticated). */
    async function enrollSmsMfa(clientId, params) {
        checkArgs("authKit.enrollSmsMfa(clientId, { phoneNumber })", arguments, true);
        const { phoneNumber } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/sms/enroll`, { phoneNumber });
    }
    authKit.enrollSmsMfa = enrollSmsMfa;
    /** Confirm SMS-factor enrollment with the code sent by {@link enrollSmsMfa} (authenticated). */
    async function confirmSmsMfa(clientId, params) {
        checkArgs("authKit.confirmSmsMfa(clientId, { mfaSessionToken, code })", arguments, true);
        const { mfaSessionToken, code } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/sms/confirm`, { mfaSessionToken, code });
    }
    authKit.confirmSmsMfa = confirmSmsMfa;
    /**
     * Begin authenticator-app enrollment (authenticated): a new secret for Google Authenticator,
     * Microsoft Authenticator, 1Password and the like. Show `otpauthUri` as a QR code (and `secret` for
     * typing in), then {@link confirmTotpMfa} with the code the app shows. Nothing is kept until then;
     * setting up again replaces the previous app once confirmed.
     */
    async function enrollTotpMfa(clientId) {
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/totp/enroll`, {});
    }
    authKit.enrollTotpMfa = enrollTotpMfa;
    /** Confirm authenticator-app enrollment with the 6-digit code the app shows (authenticated). */
    async function confirmTotpMfa(clientId, params) {
        checkArgs("authKit.confirmTotpMfa(clientId, { mfaSessionToken, code })", arguments, true);
        const { mfaSessionToken, code } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/factors/totp/confirm`, { mfaSessionToken, code });
    }
    authKit.confirmTotpMfa = confirmTotpMfa;
    /**
     * Generate a fresh set of recovery codes, invalidating any previous set (authenticated).
     * Returned **in plaintext, exactly once** — nothing else in the API ever returns them
     * again, so the caller must display/export them immediately.
     */
    async function generateMfaRecoveryCodes(clientId, params) {
        checkArgs("authKit.generateMfaRecoveryCodes(clientId, { password })", arguments, true);
        const { password } = params;
        return post(`/authkit/${encodeURIComponent(clientId)}/mfa/recovery-codes/generate`, { password });
    }
    authKit.generateMfaRecoveryCodes = generateMfaRecoveryCodes;
    /** Remove an enrolled MFA factor (authenticated). Server route is DELETE with a body. */
    async function removeMfaFactor(clientId, params) {
        checkArgs("authKit.removeMfaFactor(clientId, { factor, password })", arguments, true);
        const { factor, password } = params;
        const path = `/authkit/${encodeURIComponent(clientId)}/mfa/factors/${factor}`;
        return requestWithOptions(path, { method: 'DELETE', body: JSON.stringify({ password }) });
    }
    authKit.removeMfaFactor = removeMfaFactor;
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
    async function listTrustedDevices(params) {
        checkArgs("authKit.listTrustedDevices({ clientId, … })", arguments, false);
        const { clientId } = params, options = __rest(params, ["clientId"]);
        return request(`/authkit/${encodeURIComponent(clientId)}/mfa/trusted-devices${listQuery(options)}`);
    }
    authKit.listTrustedDevices = listTrustedDevices;
    /** Revoke a single trusted device by id (authenticated). */
    async function revokeTrustedDevice(id, params) {
        checkArgs("authKit.revokeTrustedDevice(id, { clientId })", arguments, true);
        const { clientId } = params;
        return del(`/authkit/${encodeURIComponent(clientId)}/mfa/trusted-devices/${encodeURIComponent(id)}`);
    }
    authKit.revokeTrustedDevice = revokeTrustedDevice;
    /* ===================================
     * Collection-based AuthKit
     * =================================== */
    /**
     * Load the **public** AuthKit config for a client (no auth). Returns branding +
     * the public security subset (`security.passwordPolicy` + `security.session`);
     * `security.lockout` is admin-only and never included here. Use this in the login
     * UI to render password checklists and drive idle sign-out.
     */
    async function get(authKitId) {
        const path = `/authKit/${encodeURIComponent(authKitId)}/config`;
        return request(path);
    }
    authKit.get = get;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /** Get the full AuthKit config, including admin-only fields like `security.lockout` (admin auth). */
        async function get(authKitId, params) {
            checkArgs("authKit.admin.get(authKitId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`;
            return request(path);
        }
        admin.get = get;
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
        async function list(params) {
            checkArgs("authKit.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit${listQuery(options)}`;
            return request(path);
        }
        admin.list = list;
        /** Create an AuthKit client config (admin). Accepts the account `security` policy — see {@link AuthKitConfigInput}. */
        async function create(params) {
            checkArgs("authKit.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Update an AuthKit client config (admin). This is how the account **security
         * policy** is written — pass a `security` block ({@link AuthKitSecurityConfig}).
         * The server validates it and enforces it; the login UI reads the public subset
         * back via {@link publicGet}.
         */
        async function update(authKitId, params) {
            checkArgs("authKit.admin.update(authKitId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`;
            return put(path, data);
        }
        admin.update = update;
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
        async function setIdentity(authKitId, params) {
            checkArgs("authKit.admin.setIdentity(authKitId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/identity`;
            return post(path, body);
        }
        admin.setIdentity = setIdentity;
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
        async function invite(authKitId, params) {
            checkArgs("authKit.admin.invite(authKitId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/invite`;
            return post(path, body);
        }
        admin.invite = invite;
        /* ===================================
         * Setting up sign-in (admin) — everything an assistant needs; see docs/auth-kit.md "Setting up sign-in"
         * =================================== */
        /** Every sign-in setting: its path, default, what reads it (`screens` / `server` / `both`), in plain words. */
        async function schema(params) {
            checkArgs("authKit.admin.schema({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/schema`);
        }
        admin.schema = schema;
        /**
         * Set up the collection's sign-in in one call, safe to repeat: finds its sign-in (or makes one, with
         * email + Google and confirm-then-signed-in, and makes it the collection's default), optionally gives it
         * its own logins (ONE WAY — members of this site only; needed for invite-only) and saves a first
         * settings patch. Errors: `INVALID_CONFIG` (400, `problems`), `OWN_LOGINS_REQUIRED` (409),
         * `MEMBER_POOL_CONFLICT` (409), `SECRET_IN_SETTINGS` (400).
         */
        async function setup(params) {
            checkArgs("authKit.admin.setup({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/setup`, body);
        }
        admin.setup = setup;
        /** What sign-in does now: the stored config, every default filled in, which secrets are set (masked), and checks. */
        async function settings(authKitId, params) {
            checkArgs("authKit.admin.settings(authKitId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/settings`);
        }
        admin.settings = settings;
        /**
         * Where this sign-in may send emailed links (password reset, magic link, verification): the domains that
         * are automatic (connected to its own collections), the extra ones in its settings, and the connected
         * domains of the caller's other collections it could also allow (offered only to an Owner of both).
         * A page on a domain that isn't allowed still gets its link, via the same page on smartlinks.app.
         */
        async function redirectDomains(authKitId, params) {
            checkArgs("authKit.admin.redirectDomains(authKitId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/redirect-domains`);
        }
        admin.redirectDomains = redirectDomains;
        /**
         * A one-time SmartLinks page where the PERSON types a secret (e.g. `linkedInClientSecret`) — so it never
         * passes through a chat or your code. Give them the `url`; it works once, for 30 minutes. Asking again
         * replaces the link. Check it landed with {@link settings} (`secrets.<name>.set`).
         */
        async function secretEntryLink(authKitId, params) {
            checkArgs("authKit.admin.secretEntryLink(authKitId, { collectionId, name, … })", arguments, true);
            const { collectionId, name } = params, opts = __rest(params, ["collectionId", "name"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}/link`, opts);
        }
        admin.secretEntryLink = secretEntryLink;
        /** Store a secret you already hold (server-side code only — never ask a person to paste one to you). Returns the masked hint. */
        async function setSecret(authKitId, params) {
            checkArgs("authKit.admin.setSecret(authKitId, { collectionId, name, value })", arguments, true);
            const { collectionId, name, value } = params;
            return put(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}`, { value });
        }
        admin.setSecret = setSecret;
        /** Remove a secret (that provider then uses SmartLinks' own app). */
        async function removeSecret(authKitId, params) {
            checkArgs("authKit.admin.removeSecret(authKitId, { collectionId, name })", arguments, true);
            const { collectionId, name } = params;
            return del(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/secrets/${encodeURIComponent(name)}`);
        }
        admin.removeSecret = removeSecret;
        /**
         * An account email as it would be sent now — or with draft settings (`emailTemplates`, `emailBranding`,
         * `branding`; checked like a save, nothing stored). Sample values stand in for the person and the link.
         */
        async function previewEmail(authKitId, params) {
            checkArgs("authKit.admin.previewEmail(authKitId, { collectionId, kind, draft })", arguments, true);
            const { collectionId, kind, draft = {} } = params;
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}/emails/${encodeURIComponent(kind)}/preview`, draft);
        }
        admin.previewEmail = previewEmail;
        /** Delete a sign-in kit from a collection (admin only). */
        async function remove(authKitId, params) {
            checkArgs("authKit.admin.remove(authKitId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/authKit/${encodeURIComponent(authKitId)}`;
            return del(path);
        }
        admin.remove = remove;
    })(admin = authKit.admin || (authKit.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('authKit', isAdmin, admin, authKit);
    }
    authKit.adminIf = adminIf;
})(authKit || (authKit = {}));
