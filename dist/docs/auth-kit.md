# SmartLinks Auth Kit (`@proveanything/smartlinks` — `authKit` namespace)

> End-user authentication flows for SmartLinks microapps. Covers email/password, magic links, phone OTP, Google OAuth, profile management, and password/email change flows.
>
> **This is part of the core SDK** — no separate install required. Import from `@proveanything/smartlinks`.

---

## What is Auth Kit for?

Auth Kit is the **end-user identity layer** for microapps that need users to sign in. It is distinct from the admin/platform authentication (Bearer tokens) used to call admin endpoints.

Use Auth Kit when:
- Your app has a login/register screen for end users (not collection admins)
- You need to gate features behind a verified user identity
- You want to store user-specific data with the `userAppData` API (see [app-data-storage.md](app-data-storage.md))

Do **not** use Auth Kit for:
- Admin-side API calls (those use Bearer tokens set by the platform shell)
- Claiming proofs (see proof claiming methods)

---

## Setting up sign-in (admin) — everything by API

Every sign-in setting can be read and written through the API: nothing needs a person to click
through screens. This is the section an assistant (Juno in Studio, the Forge build agent) follows when
someone says "set up login".

A collection's sign-in is one **AuthKit config** — one shape, validated by the server on every write
(`INVALID_CONFIG` 400 lists every problem as `problems: [{ path, message }]`), with safe defaults for
everything left out. `authKit.schema({ collectionId })` returns every field with its default and what reads
it (`screens` = the sign-in UI `@proveanything/smartlinks-auth-ui`, `server` = the API enforces it).

### The calls

| Call | What it does |
|---|---|
| `authKit.setup({ collectionId, name?, ownLogins?, settings? })` | Find the collection's sign-in, or make one (email + Google; confirm the email, then signed in) and make it the collection's default. `ownLogins: true` gives it its own members (**one way**, needed for invite-only). `settings` = a first patch. Safe to repeat; `changed` says what it did. |
| `authKit.settings(authKitId, { collectionId })` | What sign-in does now: `config` (stored), `effective` (defaults filled in), `secrets` (set or not, masked hint), `checks` (problems / warnings in plain words, each naming the setting to change). **Read this before and after every change.** |
| `authKit.update(authKitId, { collectionId, ...patch })` | Change settings. Each top-level field replaces the stored one (send the whole `branding`, `emailTemplates`, `mfa`… object you want). |
| `authKit.previewEmail(authKitId, { collectionId, kind, draft? })` | `{ subject, html }` of an account email as it will be sent — with draft `emailTemplates` / `emailBranding` / `branding` if given (nothing saved). |
| `authKit.secretEntryLink(authKitId, { collectionId, name })` | `{ url, expiresAt }`: a SmartLinks page where the **person** types a secret. Works once, 30 minutes. Never ask anyone to paste a secret into a chat. |
| `authKit.schema({ collectionId })` | The field list (paths, defaults, descriptions). |
| `authKit.invite(authKitId, { collectionId, email, firstName?, customFields? })` | Invite a member (invite-only sites). |

The collection's sign-in id: `collection.defaultAuthKitId` (`setup` returns it as `authKit.id`).

### The settings

**Sign-in methods** — `enabledProviders`: any of `email` (email + password), `magic-link` (an emailed
sign-in link), `phone` (a text-message code), `whatsapp` (a WhatsApp code), `google`, `apple`,
`microsoft`, `linkedin`. `providerOrder`: the order they show in. `emailDisplayMode`: `form` (the email
form straight away) or `button` ("Continue with email" first).

What each provider needs from the owner:

| Method | Works with nothing else? | What only the owner can give |
|---|---|---|
| email, magic-link, phone, whatsapp | yes | — |
| google | yes (SmartLinks' Google app) | Their own Google OAuth **web client id** (`googleClientId`, public — **no secret**: sign-in verifies Google's ID token against it) and the site domains registered on it (`whitelistedGoogleDomains`). |
| microsoft | yes (SmartLinks' Microsoft app) | Only to show their own name on Microsoft's screen: `microsoftClientId` (redirect URI `https://smartlinks.app/apps/account/stable/microsoft-proxy.html`). No secret. |
| apple | **no** | Their Apple **Services ID** (and app bundle ids): `appleClientIds`. No secret. |
| linkedin | yes (SmartLinks' LinkedIn app) | Their own app: `linkedInClientId` + the client **secret** through `secretEntryLink(…, 'linkedInClientSecret')`. |

**Who may join** — `signUp`: `open` (default) or `invite` (only people invited; every sign-up route
refuses others with `SIGN_UP_CLOSED`; needs `ownLogins`). `signupProminence`: `none` (no sign-up link),
`minimal` (default), `balanced`, `emphasized`. `access`: `{ mode: 'anyone' }` or
`{ mode: 'organisation', domains: ['acme.com'], emails: [...] }` — who can sign in at all (allowed
domains). `registrationFields`: extra contact fields on the sign-up form.
`collectNameOnPasswordlessSignup` (default true).

**Email confirmation** — `emailVerificationMode`: `verify-auto-login` (default: confirm, then signed
straight in), `verify-manual-login`, `immediate`. `emailVerificationGracePeriod` (hours),
`lockUnverifiedAfterGrace`.

**Passwords** — `security.passwordPolicy` `{ minLength (8), requireUppercase, requireLowercase,
requireNumber, requireSymbol, blockCommonPasswords (true), expiryDays (0 = never), historyCount }`;
`security.lockout` `{ enabled, maxFailedAttempts, attemptWindowMinutes, lockoutMinutes,
notifyUserOnLockout }`; `security.session` `{ inactivityTimeoutMinutes, absoluteTimeoutHours,
rememberMe }`. `allowPasswordReset` (default true; `false` hides "Forgot password?" and the reset
request answers `PASSWORD_RESET_DISABLED`).

**Second step** — `mfa`: `{ mode: 'off' | 'optional' | 'risk-based' | 'always', factorsEnabled: {
email, sms, totp, recoveryCodes } }`. `optional` lets people add an authenticator app (TOTP) without
being asked; `always` asks everyone who has one at every sign-in.

**Redirects** — `redirectUrl`: the site's sign-in page (where invitations open; the default for
emailed links). `afterSignInUrl`: where the site sends people after they sign in (the screens hand the session to the
page's `onAuthSuccess`; the page reads `afterSignInUrl` from `authKit.publicGet()` and goes there). `allowedRedirectDomains`: extra domains emailed links may return to (smartlinks.app, the connected
domains of the sign-in's own collections and their site addresses on smartlinks.host are always allowed).
`authKit.redirectDomains(authKitId, { collectionId })` lists the automatic ones, the extra ones, and the
connected domains of your other collections you could add (offered only to an Owner of both — say a sister
collection's links domain where this collection's tags open). An emailed link for a page of one of the
sign-in's own collections (`/p/<collectionId>/…`) on a domain that isn't allowed is not refused: it opens
the same page on smartlinks.app.

**The screens' look** — `branding`: `title`, `subtitle`, `registerTitle`, `registerSubtitle`,
`logoUrl` (absent = SmartLinks logo, `''` = none), `primaryColor`, `secondaryColor`,
`backgroundColor`, `fontFamily`, `buttonStyle`, `theme` (`light` | `dark` | `auto`),
`inheritHostStyles` (default **true** — the host page's colours win; set `false` for your colours to
show), `minimal`, `customCss`. `termsUrl`, `privacyUrl`, `supportEmail`. **Wording** — `texts`:
`signInTitle`, `signInSubtitle`, `registerTitle`, `registerSubtitle`, `emailLabel`, `passwordLabel`,
`signInButton`, `registerButton`, `forgotPassword`, `noAccount`, `haveAccount`, `continueWithEmail`,
`continueWithGoogle`, `continueWithApple`, `continueWithMicrosoft`, `continueWithLinkedIn`,
`continueWithPhone`, `continueWithWhatsApp`, `continueWithMagicLink`, `sendMagicLink`, `magicLinkSent`, `inviteOnlyNotice` (a key
left out keeps the built-in words).

**Languages.** The screens' own words come in English, Simplified Chinese, French, German, Dutch,
Spanish, Portuguese and Italian, and follow the page's `<html lang>` (or the `language` prop of
`SmartlinksAuthUI`); other languages show English. `texts` is shown only in the language it is written
in: `textsLanguage` (default `en`). For other languages give `textsByLanguage`, e.g.
`{ fr: { signInTitle: 'Connexion membres' }, de: { signInTitle: 'Mitglieder-Anmeldung' } }`.

**The account emails** — `emailTemplates.<kind>`: `{ subject, header, introText, buttonText,
footerText }` for `passwordReset`, `emailVerification`, `magicLink`, `memberInvite` (site member
invitations), `invite` / `addedToCollection` (staff), `mfaCode`, `providerLinked`. `emailBranding`:
`{ logoUrl, buttonColor, footerHtml }`. The sender is the collection's email settings (its verified
domain), not set here. Plain words only — scripts and event handlers are refused.

### Worked example: an invite-only club with magic link

```ts
const { authKit: kit } = await authKit.setup({
  collectionId,
  name: 'Riverside Club sign-in',
  ownLogins: true,                       // members are the club's own (one way) — invite-only needs it
  settings: {
    enabledProviders: ['magic-link'],
    signUp: 'invite',
    signupProminence: 'none',
    redirectUrl: 'https://riverside.smartlinks.host/sign-in',
    branding: { title: 'Riverside Club', subtitle: 'Members only', theme: 'dark', primaryColor: '#0f766e', inheritHostStyles: false },
    texts: { signInTitle: 'Members sign in', sendMagicLink: 'Email me a sign-in link', inviteOnlyNotice: 'Members only — ask us for an invitation.' },
    emailTemplates: {
      magicLink: { subject: 'Your Riverside sign-in link', header: 'Welcome back', buttonText: 'Sign in to Riverside' },
      memberInvite: { subject: "You're invited to Riverside Club", introText: "The committee has invited you to join. One click and you're in." },
    },
    emailBranding: { buttonColor: '#0f766e' },
  },
})
const s = await authKit.settings(kit.id, { collectionId })
// s.checks: nothing at level 'problem' → done. Show the owner the invitation:
const { subject, html } = await authKit.previewEmail(kit.id, { collectionId, kind: 'memberInvite' })
await authKit.invite(kit.id, { collectionId, email: 'sam@example.com', firstName: 'Sam', customFields: { level: 'member' } })
```

### Worked example: Google + password with a branded reset email

```ts
const { authKit: kit } = await authKit.setup({ collectionId, name: 'Shop sign-in' })
await authKit.update(kit.id, {
  collectionId,
  enabledProviders: ['email', 'google'],
  providerOrder: ['google', 'email'],
  googleClientId: '1234-abc.apps.googleusercontent.com',   // from the owner (public, no secret)
  whitelistedGoogleDomains: ['shop.example.com'],
  security: { passwordPolicy: { minLength: 10, requireNumber: true } },
  branding: { title: 'Example Shop', logoUrl: 'https://cdn.example.com/logo.png', inheritHostStyles: false, primaryColor: '#111827' },
  emailTemplates: { passwordReset: { subject: 'Reset your Example Shop password', introText: 'Tap the button to choose a new password.', buttonText: 'Choose a new password' } },
  emailBranding: { logoUrl: 'https://cdn.example.com/logo.png', buttonColor: '#111827', footerHtml: 'Example Shop Ltd' },
})
const preview = await authKit.previewEmail(kit.id, { collectionId, kind: 'passwordReset' })
```

### Worked example: their own LinkedIn app (a secret)

```ts
await authKit.update(kitId, { collectionId, enabledProviders: ['email', 'linkedin'], linkedInClientId: '86abc123' })
const { url } = await authKit.secretEntryLink(kitId, { collectionId, name: 'linkedInClientSecret', label: 'LinkedIn sign-in' })
// Tell the person: "Open this link and paste your LinkedIn client secret there — it works once."
// Later: (await authKit.settings(kitId, { collectionId })).secrets.linkedInClientSecret.set === true
```

### Rules for assistants

- Ask only for what must come from the owner (their Google client id, Apple Services ID, their own
  LinkedIn app). For a **secret**, give them an entry link — never ask them to paste it to you.
- Read `settings` first; change; read `settings` again and tell the owner what sign-in now does and any
  `checks` left. Preview the emails you changed.
- `ownLogins` and `signUp: 'invite'` change who can get in: say so plainly before doing it.
- On a site built in Forge, write sign-in through `cloud/sign-in.json` (the site-cloud skill), not ad-hoc calls.

---

## Key flows

### Email / password

```ts
import { authKit } from '@proveanything/smartlinks';

// Register
const session = await authKit.register(clientId, {
  email: 'user@example.com',
  password: 'securePassword123',
  displayName: 'Alice',
});

// Login
const session = await authKit.login(clientId, { email: 'user@example.com', password: 'securePassword123' });

// session.token — store this; pass to initializeApi for subsequent calls
```

### Magic link (passwordless email)

```ts
await authKit.sendMagicLink(clientId, {
  email: 'user@example.com',
  redirectUrl: 'https://myapp.example.com/auth/verify',
});

// On callback page, extract token from URL and verify
const session = await authKit.verifyMagicLink(clientId, { token: tokenFromUrl });
```

### Phone OTP

```ts
await authKit.sendPhoneCode(clientId, { phoneNumber: '+61400000000' });
const session = await authKit.verifyPhoneCode(clientId, { phoneNumber: '+61400000000', code: '123456' });
```

### Lightweight verification (WhatsApp + SMS)

Use these flows when you want low-friction verification before or without full account sign-in.

WhatsApp verification is token-first. The user does not type their phone number in your app for this flow; phone ownership is proven by the inbound WhatsApp sender number.

```ts
import { authKit } from '@proveanything/smartlinks';

// 1) Send WhatsApp verification deep link
const wa = await authKit.sendWhatsApp(clientId);

// Optional: pass redirect context and/or a post-verification reply
// const wa = await authKit.sendWhatsApp(clientId, {
//   redirectUrl: 'https://app.example.com/checkout/continue',
//   prefillMessage: 'Please let me bid in this auction. Code: {{token}}',
//   contactData: {
//     name: 'Jane Doe',
//     email: 'jane@example.com',
//     source: 'auction-checkout',
//     customFields: { agreedToTerms: true },
//   },
//   reply: {
//     cta: {
//       body: "You're verified and ready to bid.",
//       buttonLabel: 'Back to Auction',
//       buttonUrl: '{{returnUrl}}',
//       // mediaUrl: 'https://cdn.example.com/bid-confirmed.jpg',  // optional: include to use image card template
//     },
//     text: "You're verified. Return to the app to continue.",
//   },
// });

// wa.waLink can be opened directly by the app/browser
// Poll status while user switches to WhatsApp and back
const status = await authKit.getWhatsAppStatus(clientId, { token: wa.token });

// Optional: exchange verified WhatsApp proof for an Auth Kit session
if (status.status === 'verified' && wa.sessionKey) {
  const session = await authKit.exchangeWhatsAppSession(clientId, { token: wa.token, sessionKey: wa.sessionKey });
  // session.token can be used as the authenticated bearer token
}

// Optional legacy fallback path if webhook confirmation is unavailable
await authKit.verifyWhatsApp(clientId, { token: wa.token, phoneNumber: '+447911123456' });

// 2) Or send SMS click-to-verify link
await authKit.sendSmsVerify(clientId, {
  phoneNumber: '+447911123456',
  redirectUrl: 'https://app.example.com/raffle/checkout',
  ctaText: 'Tap to continue',
});

// Optional API verification path
await authKit.verifySms(clientId, { token: '<token>', phoneNumber: '+447911123456' });
```

`contactData` is optional and is useful when you collect name/email before the customer switches to WhatsApp.

- Auth Kit stores `contactData` on the verification token metadata first.
- Contact details are written to durable contact storage only after WhatsApp verification succeeds.
- If the user abandons before verification, no contact is created.
- `contactData` must not include phone; the verified inbound WhatsApp sender number is always authoritative.

### Contact bootstrap / durable identity

After verification, upsert contact identity and store `contactId` on downstream records (raffle ticket, bid, claim intent).

```ts
const contact = await authKit.upsertContact({
  clientId,
  phone: '+447911123456',
  name: 'Jane Doe',
  source: 'raffle-checkout',
  customFields: { channelVerified: 'whatsapp' },
  externalIds: { raffleSessionId: 'rfl_123' },
});

// Persist these on your business record
// contact.contactId, contact.collectionId, verified channel, verifiedAt
```

Verification status values returned by `authKit.getWhatsAppStatus` are:
- `pending`
- `verified`
- `failed`
- `expired`
- `unknown`

#### Post-verification reply

Pass a `reply` object in `sendWhatsApp` to send a message back to the user after they confirm `CONFIRM <token>`. Reply resolution order:

1. `reply.contentSid` — explicit Twilio Content SID
2. `reply.cta` — CTA shorthand:
   - If `cta.mediaUrl` is present (valid public `https://` URL), uses the **image card** Twilio Content template (`TWILIO_WHATSAPP_IMAGE_CTA_SID`)
   - Otherwise uses the **text CTA** template (`TWILIO_WHATSAPP_GENERIC_CTA_SID`)
3. `reply.text` — plain-text fallback
4. Per-client default (`authKit/{clientId}.whatsapp` config)
5. Built-in default text

> **Important:** Only pass `mediaUrl` when you have a valid, publicly reachable `https://` JPEG or PNG. If the field is absent or blank, the text-only CTA template is selected automatically. Never pass an empty string — omit the field entirely to avoid Twilio rejecting the send.

The following template placeholders are available in `reply.text`, `reply.cta` fields, and `reply.contentVariables` values:

| Placeholder | Description |
|---|---|
| `{{returnUrl}}` | The resolved redirect URL |
| `{{phoneNumber}}` | The verified phone number |
| `{{clientId}}` | The Auth Kit client ID |
| `{{token}}` | The verification token |

You can also set `prefillMessage` on `sendWhatsApp` to customize the text pre-filled in the `wa.me` deep link. If `{{token}}` is not present, the token is appended to the message.

#### Session exchange after verification

After polling returns `status === 'verified'`, exchange the verification proof for an Auth Kit login session:

```ts
const session = await authKit.exchangeWhatsAppSession(clientId, { token: wa.token, sessionKey: wa.sessionKey! });
// session: { success, token, user, accountData? }
```

`sessionKey` is returned by `sendWhatsApp` and is used to mitigate token replay from contexts that did not initiate the browser flow.

When `contactData.name` or explicit name parts were supplied on the original `sendWhatsApp` call, `session.user.displayName` and the returned bearer token claims are now seeded from the verified contact record instead of staying `null`.

> **Note:** `redirectUrl` is optional. WhatsApp tokens are short hex strings (16 chars) for better UX.
>
> **Legacy note:** `verifyWhatsApp` is for older phone-bound token flows. Prefer inbound WhatsApp token confirmation plus status polling for new implementations.

### Google OAuth

```ts
// After Google sign-in, pass the id_token to Auth Kit
const session = await authKit.googleLogin(clientId, { idToken: googleIdToken });
```

### Sign in with Apple

Pass the Apple **identity token** (a JWT). On iOS/native it's
`ASAuthorizationAppleIDCredential.identityToken` (UTF-8 decoded); on web it's
`response.authorization.id_token` from Apple JS.

```ts
const session = await authKit.appleLogin(clientId, {
  identityToken: appleIdentityToken,
  // All optional:
  nonce,                                  // raw nonce, if you used nonce binding
  userInfo: { name, email },              // first authorization callback ONLY — Apple never resends it
  trustedDeviceToken,                     // skip an MFA step-up challenge on a recognized device — see "Step-up MFA" below
});
// session.isNewUser and session.expiresAt (ms epoch) are populated by this endpoint.
```

Apple returns the user's name/email **only on the very first authorization, ever**, and
never inside the token. Capture it from that first callback and forward it via `userInfo`
so the server can seed the display name — it's treated as untrusted and never used for identity.

Apple login requires the client's AuthKit config to list allowed audiences in
`appleClientIds`; until then the endpoint returns `400 APPLE_AUTH_NOT_CONFIGURED`.

#### Verified-to-verified account linking (affects Google too)

Both `appleLogin` and `googleLogin` now refuse to silently merge a federated login into a
pre-existing account whose email is **unverified**. Instead they throw
`SmartlinksApiError` with `errorCode === 'ACCOUNT_EXISTS_UNVERIFIED'` (409) and
`err.details?.requiresEmailVerification === true`. Treat this as recoverable, not fatal:

```ts
try {
  const session = await authKit.appleLogin(clientId, { identityToken: appleIdentityToken });
} catch (err) {
  if (err instanceof SmartlinksApiError && err.errorCode === 'ACCOUNT_EXISTS_UNVERIFIED') {
    // "An account with this email exists but isn't verified. Sign in with your
    //  password (or reset it), then link Apple/Google from settings."
  }
}
```

> ⚠️ This is a behaviour change for `googleLogin`, which previously merged silently in
> this case. Handle the 409 for both methods.

### Sign in with Microsoft

Work or school accounts from **any** organisation, and personal Microsoft accounts (Outlook, Hotmail,
Live). Add `'microsoft'` to `enabledProviders` — that's all: SmartLinks' own Microsoft app serves every
organisation, so neither you nor your users' IT registers anything.

```ts
const session = await authKit.microsoftLogin(clientId, { idToken: microsoftIdToken, returnOrigin });
```

- **In the SmartLinks sign-in UI** the Microsoft button opens SmartLinks' Microsoft sign-in page
  (`https://smartlinks.app/apps/account/stable/microsoft-proxy.html`) in a popup — the one address
  registered with Microsoft — which signs in and hands the session back to your site. Your site must be
  one of the login setup's own (its collections' domains or site addresses, or `allowedRedirectDomains`),
  else `MICROSOFT_ORIGIN_NOT_ALLOWED` (403).
- **Your own UI:** get an ID token from Microsoft (`response_type=id_token`, scope `openid profile email`,
  authority `https://login.microsoftonline.com/common`) for the app in the public config's
  `microsoftClientId`, and pass it here.
- **Some companies' IT approves new apps for their staff.** The first person from such a company sees
  "needs admin approval"; their IT approves SmartLinks once for the organisation and everyone can sign in.
- **Your own name on Microsoft's screen (optional):** register your own *multitenant* app in Microsoft
  Entra (Supported account types: any organisation + personal accounts; Web redirect URI as above, with
  "ID tokens" ticked; token configuration: optional claim `xms_edov` on the ID token) and set its
  Application (client) ID as `microsoftClientId`.
- A Microsoft account's email is trusted only when Microsoft vouches that its organisation owns the
  domain (or for personal accounts): an organisation can give its users any address. Linking to an
  existing account by email follows the same verified-to-verified rule as Google and Apple.

### Who can sign in (`access`)

Restrict a login setup to one organisation — no keys, no IT:

```ts
await authKit.update(clientId, {
  collectionId,
  access: { mode: 'organisation', domains: ['acme.com'], emails: ['contractor@gmail.com'] },
});
```

- Someone is from acme.com when their **verified** email is at acme.com, they're one of `emails`, or they
  signed in with Microsoft from acme's own Microsoft organisation (looked up from the domain when you
  save — `microsoftTenants` is filled in for you).
- Checked on **every** sign-in method each time a session is issued: everyone else gets
  `NOT_IN_ORGANISATION` (403) with a message naming the domain. Tighten the rule and people already in
  are refused from their next sign-in.
- `register` refuses outside addresses before making anything, and never signs an unverified address
  straight in (even in `immediate` mode) — it must be verified first.
- Phone-only and WhatsApp-only accounts have no email to prove an organisation, so they can't get in.
- The public config (`load`) returns `access: { mode, domains }` so your page can say who it's for; the
  `emails` list is never public. `{ mode: 'anyone' }` (or no `access`) lets everyone in, as before.

### Refresh tokens (native sessions)

Native/Capacitor hosts can hold long-lived sessions via refresh tokens. Opt in **once**
at startup so every request carries `X-Client-Platform: native`:

```ts
initializeApi({ baseURL, platform: 'native' });
```

With the opt-in active, the login endpoints (`login`, `register` in immediate mode,
`googleLogin`, `appleLogin`, `verifyPhoneCode`, `verifyMagicLink`,
`exchangeWhatsAppSession`) additionally return `refreshToken`, `refreshTokenExpiresAt`
(absolute, fixed, ms epoch), and a **short-lived** access `token`. Web clients are
unaffected and receive the unchanged response.

```ts
// Later — exchange the refresh token for a fresh access token.
const r = await authKit.refreshToken(clientId, { refreshToken: storedRefreshToken });
// r.refreshToken is ROTATED — persist it and discard the old one BEFORE the next call.
// The SDK already swapped in r.token as the active bearer for you.
persist(r.refreshToken, r.refreshTokenExpiresAt);

// On explicit sign-out — revokes the whole device family server-side + clears the bearer.
await authKit.logout(clientId, { refreshToken: storedRefreshToken });
clearPersistedTokens();
```

**Rotation rules the host MUST respect:**

1. **Single-use + rotation.** Every `refreshToken()` returns a new token. Persist it and
   overwrite the old one *before* the next call.
2. **Serialize refreshes.** Fire a single in-flight refresh and queue callers behind it —
   the SDK does **not** serialize for you, and racing two refreshes spends the same token.
3. **Reuse = family death.** Replaying a consumed token throws
   `SmartlinksApiError` with `errorCode === 'REFRESH_TOKEN_REUSE_DETECTED'`; treat as a
   hard logout (clear storage, force re-login). `INVALID_REFRESH_TOKEN` (expired/revoked)
   is handled the same way.
4. **Absolute expiry is fixed.** `refreshTokenExpiresAt` never moves on rotation; once it
   passes (default 90 days) the user must log in again.

> Resume-refresh scheduling and transparent refresh-on-401 are the responsibility of the
> host/auth-ui layer, not this SDK — the SDK only exposes the `refreshToken()` / `logout()`
> primitives and the `platform` opt-in.

---

## Step-up MFA

Factors: **email code, SMS code, authenticator app (`totp`), recovery codes**. The shared login UI
(`@proveanything/smartlinks-auth-ui`) has the challenge and the Settings → Security screens. WhatsApp
codes and passkeys are planned; don't build against them yet.

**Authenticator apps** (Google Authenticator, Microsoft Authenticator, 1Password, Authy…) are the
recommended second step: nothing is sent (no SMS cost, nothing to intercept), and they are offered first
when someone has one. A client can switch any factor off with `mfa.factorsEnabled` (e.g.
`{ totp: false }`).

The step-up gate applies to **every login method that issues a session**:

| Method | Gated? |
|---|---|
| `login()` | ✅ |
| `googleLogin()` | ✅ |
| `appleLogin()` | ✅ — pass `opts.trustedDeviceToken` |
| `verifyPhoneCode()` | ✅ |
| `verifyMagicLink()` | ✅ |
| `exchangeWhatsAppSession()` | ✅ — **this is the WhatsApp method that needs a trusted-device token, not `verifyWhatsApp()`** |
| `verifyWhatsApp()` | ❌ — only confirms the code, never issues a session, so there's nothing to gate |
| `register()` | ❌ — a brand-new user has no enrolled factors to challenge against |
| `googleCodeLogin()` | ❌ — no `/auth/google-code` route exists server-side |

All six gated methods accept an optional `trustedDeviceToken` param (the last positional
argument, or `opts.trustedDeviceToken` for `appleLogin()`) — same purpose everywhere: skip
the challenge on a device the user already verified.

### Handling `MFA_REQUIRED`

Every gated method's return type is unchanged. When the client's MFA policy requires a
step-up, the server returns 403 instead of a session, and the method throws — identically
for all six:

```ts
import { authKit, SmartlinksApiError } from '@proveanything/smartlinks';

try {
  const session = await authKit.login(clientId, { email, password });
  // logged in, no MFA required
} catch (err) {
  if (err instanceof SmartlinksApiError && err.errorCode === 'MFA_REQUIRED') {
    const { mfaSessionToken, availableFactors, preferredFactor, maskedDestinations } = err.details!;
    // → route to a challenge UI; call authKit.mfaChallengeSend(clientId, { mfaSessionToken, factor: preferredFactor })
  } else {
    throw err;
  }
}
```

### Completing the challenge

```ts
// Send (or resend, or switch factor) a code on the same mfaSessionToken
const sent = await authKit.mfaChallengeSend(clientId, { mfaSessionToken, factor: 'sms' });
// sent.destination is masked, e.g. "+1******1234"

// Verify the code — behaves like login() on success: bearer token is adopted automatically
const session = await authKit.mfaChallengeVerify(clientId, { mfaSessionToken, code: '123456', trustDevice: true, deviceLabel: 'My Laptop' });

// Or finalize with a single-use recovery code instead
const session = await authKit.mfaRecoveryCode(clientId, { mfaSessionToken, code: recoveryCode });
```

`mfaSessionToken` is short-lived (10 min) and single-use — burned on 5 failed attempts
(`MFA_TOO_MANY_ATTEMPTS`) or on success. Once burned/expired, there's no "resend within the
same session" — the caller must restart from `login()`.

### Trusted devices — "don't ask again on this device"

There's no fingerprinting involved: a "recognized device" is purely "the caller presented a
valid, unexpired, unrevoked `trustedDeviceToken`". Handle it like the native refresh token
above — same secure storage, same persist-before-next-call discipline:

```ts
// 1) Persist trustedDeviceToken from a successful challenge (trustDevice: true)
persistTrustedDeviceToken(session.trustedDeviceToken, session.trustedDeviceExpiresAt);

// 2) Send it on every subsequent call to ANY of the six gated methods — if still valid,
//    the challenge is skipped entirely. It isn't tied to which method the user challenged
//    through, so "remember this device" works no matter which login method they pick next.
const session = await authKit.login(clientId, { email, password, trustedDeviceToken: storedTrustedDeviceToken });
const session = await authKit.googleLogin(clientId, { idToken, trustedDeviceToken: storedTrustedDeviceToken });
const session = await authKit.exchangeWhatsAppSession(clientId, { token: waToken, sessionKey, trustedDeviceToken: storedTrustedDeviceToken });
// ...and so on for appleLogin (via opts), verifyPhoneCode, verifyMagicLink.
// If it's revoked/expired, the server silently falls back to requiring a fresh challenge —
// the method just throws MFA_REQUIRED again, no special-case handling needed.

// 3) Let users audit/revoke devices from a Settings screen
const { items: devices } = await authKit.listTrustedDevices({ clientId });
await authKit.revokeTrustedDevice(deviceId, { clientId });
```

### Factor management (Settings → Security)

Authenticated (bearer token) — same `mfaSessionToken` + code mechanism as login challenges,
just against a `purpose: 'enroll'` challenge instead of `'login'`.

```ts
// Enroll email (uses the account's existing email)
const { mfaSessionToken } = await authKit.enrollEmailMfa(clientId);
await authKit.confirmEmailMfa(clientId, { mfaSessionToken, code });

// Enroll SMS
const { mfaSessionToken: smsToken } = await authKit.enrollSmsMfa(clientId, { phoneNumber: '+61400000000' });
await authKit.confirmSmsMfa(clientId, { mfaSessionToken: smsToken, code });

// Enroll an authenticator app: show otpauthUri as a QR code (and secret for typing in),
// then confirm with the 6-digit code the app shows
const { mfaSessionToken: appToken, otpauthUri, secret } = await authKit.enrollTotpMfa(clientId);
await authKit.confirmTotpMfa(clientId, { mfaSessionToken: appToken, code: codeFromApp });

// Recovery codes — plaintext, shown exactly once; nothing else in the API returns them again
const { recoveryCodes } = await authKit.generateMfaRecoveryCodes(clientId, { password });

// Inspect / remove
const factors = await authKit.getMfaFactors(clientId);
// factors: { enrolledFactors: { email?, sms?, totp? }, recoveryCodesRemaining, mfaEnabledForClient }
await authKit.removeMfaFactor(clientId, { factor: 'sms', password });
```

At sign-in, `MFA_REQUIRED` lists `availableFactors` with `preferredFactor` (`totp`, then `sms`, then
`email`). For `totp`, `mfaChallengeSend(clientId, token, 'totp')` sends nothing; it just says the code
comes from the app. Then call `mfaChallengeVerify` with that code, as for the others. Each authenticator
code works once. The secret is sealed on the server and never returned after `enrollTotpMfa`.

> Enrollment endpoints don't currently check the client's `mfa.mode` — enrolling is possible
> even when MFA is configured `'off'` for a client. Those factors simply won't be challenged
> at login until an admin turns the mode on (via the existing admin AuthKit config update,
> no new admin route in this pass).

### MFA error codes

| `errorCode` | HTTP | Meaning / client action |
|---|---|---|
| `MFA_REQUIRED` | 403 | From any of the six gated login methods — see above |
| `INVALID_MFA_CODE` | 401 | Wrong code — let the user retry (attempts are capped) |
| `MFA_TOO_MANY_ATTEMPTS` | 429 | 5 wrong attempts — the challenge is burned; restart from `login()` |
| `MFA_FACTOR_NOT_ENROLLED` | 400 | Requested factor isn't enrolled — programming error if the UI only offers `availableFactors` |
| `MFA_SESSION_EXPIRED` | 401 | `mfaSessionToken` past its 10-minute TTL — restart from `login()` |
| `MFA_SESSION_INVALID` | 401 | Unknown/wrong-client/already-consumed token, or (on enroll confirm) mismatched user |
| `RECOVERY_CODE_INVALID` | 401 | Wrong or already-used recovery code |

---

## Profile management

```ts
import { authKit } from '@proveanything/smartlinks';

// Get current user's profile
const profile = await authKit.getProfile(clientId);

// Update profile
const updatedProfile = await authKit.updateProfile(clientId, {
  displayName: 'Alice B.',
  avatarUrl: '...'
});

// The SDK automatically swaps in updatedProfile.token so future auth.verify()
// and authenticated calls use fresh displayName/photoURL claims immediately.

// Change password
await authKit.changePassword(clientId, { currentPassword: 'currentPass', newPassword: 'newPass' });

// Change email (triggers verification)
await authKit.changeEmail(clientId, { newEmail: 'newemail@example.com', password: 'password', redirectUrl });

// Delete account
await authKit.removeAccount(clientId, { password: 'password', confirmText: 'DELETE' });
```

`updateProfile` now returns a fresh bearer token together with the updated profile fields. The SDK replaces the in-memory bearer token automatically so token-backed identity reads stay current without an extra refresh step.

---

## Email verification

Auth Kit can send and verify email addresses after registration:

```ts
await authKit.sendEmailVerification(clientId, {
  userId,
  email: 'user@example.com',
  redirectUrl: 'https://myapp.example.com/auth/verified',
});

// On callback page
await authKit.verifyEmail(clientId, { token: tokenFromUrl });
```

---

## Password reset

```ts
await authKit.requestPasswordReset(clientId, {
  email: 'user@example.com',
  redirectUrl: 'https://myapp.example.com/auth/reset',
  clientName: 'My App',
});

// On reset page — verify token is still valid before showing the form
await authKit.verifyResetToken(clientId, { token: tokenFromUrl });

// Complete reset
await authKit.completePasswordReset(clientId, { token: tokenFromUrl, newPassword: 'newSecurePassword' });
```

---

## Account security policy

Each collection can configure account-security rules. **The API enforces all of it**; your
login UI reads the policy for UX only (a live password checklist, idle sign-out). There are
two sides: an **admin** writes the policy, and the **login UI** reads the public subset.

**Read (login UI, public — no auth):**

```ts
const config = await authKit.publicGet(clientId);
const policy  = config.security?.passwordPolicy; // min length, char classes, block-common
const session = config.security?.session;        // inactivity + absolute timeouts, rememberMe
```

`lockout` values are admin-only and never returned by `load`.

**Write (admin):** set the whole `security` block with `authKit.update` (or `authKit.create`).
The shape is {@link AuthKitSecurityConfig}; see {@link AuthKitConfigInput}.

```ts
await authKit.update(clientId, {
  collectionId,
  security: {
    passwordPolicy: {
      minLength: 8,               // hard floor enforced server-side
      blockCommonPasswords: true, // reject the common/breached list
      requireUppercase: false, requireLowercase: false,
      requireNumber: false, requireSymbol: false,
      expiryDays: 0,              // 0 = never expires
      historyCount: 0,            // 0 = reuse allowed
    },
    lockout: {                    // admin-only; enforced server-side
      enabled: true, maxFailedAttempts: 5,
      attemptWindowMinutes: 15, lockoutMinutes: 15,
      notifyUserOnLockout: true,
    },
    session: {
      inactivityTimeoutMinutes: 0, // 0 = disabled (client-enforced when set)
      inactivityWarningSeconds: 60,
      absoluteTimeoutHours: 0,     // 0 = use token lifetime (server-enforced)
      rememberMe: true,
    },
  },
});
```

Defaults if a collection has never set a policy: 8-char minimum + block-common for everyone,
lockout disabled, no expiry/history, no idle/absolute timeout. Omit any field to take its default.

### Password policy

`register`, `completePasswordReset`, and `changePassword` validate the new password
server-side and throw a `SmartlinksApiError` with a {@link PasswordPolicyErrorCode}:

| `errorCode` (400) | Meaning |
|---|---|
| `PASSWORD_TOO_SHORT` | below `minLength` |
| `PASSWORD_REQUIREMENTS_NOT_MET` | missing a required character class |
| `PASSWORD_TOO_COMMON` | on the common/breached list |
| `PASSWORD_RECENTLY_USED` | matched one of the last `historyCount` passwords |

Render a live checklist from `policy` so users see the rules before submitting.

### Lockout

After too many failed logins the account is temporarily locked. `login` throws:

```ts
try {
  await authKit.login(clientId, { email, password });
} catch (err) {
  if (err.errorCode === 'ACCOUNT_TEMPORARILY_LOCKED') {
    const mins = Math.ceil(err.details.retryAfterSeconds / 60);
    show(`Too many attempts. Try again in ${mins} minute(s).`);
  }
}
```

Failed MFA challenges count toward the same lock. Locking responds identically for unknown
accounts (no enumeration).

### Password expiry

If a password is older than `passwordPolicy.expiryDays`, a valid login is refused with
**403 `PASSWORD_EXPIRED`** carrying a short-lived `resetToken` — send the user straight into
the reset form to change it in place:

```ts
catch (err) {
  if (err.errorCode === 'PASSWORD_EXPIRED') {
    await authKit.completePasswordReset(clientId, { token: err.details.resetToken, newPassword });
  }
}
```

### Session lifetime

- **Absolute timeout** (`session.absoluteTimeoutHours`) is enforced server-side on the native
  refresh path: once the session is too old, `refreshToken` throws **401 `SESSION_EXPIRED`**
  (see {@link RefreshErrorCode}) — clear storage and route to login. Web sessions use the
  stateless bearer token and rely on inactivity sign-out below.
- **Inactivity timeout** (`session.inactivityTimeoutMinutes` / `inactivityWarningSeconds`) is
  **client-enforced** — sign the user out after idle, warning first. Sync across tabs.
- **`session.rememberMe: false`** → don't persist tokens to durable storage; treat the session
  as browser-scoped.

---

## Own logins (a site's own members)

By default an Auth Kit signs people in with their **SmartLinks account**: one account, the same
everywhere a site uses the shared login. A site that manages its own members (a club, a league, a
membership site) can instead have **its own logins**: its members are accounts of that site only. The
same email can be a separate account, with a different password, on another site, and signing in on
one site doesn't sign anyone in elsewhere.

```ts
await authKit.setIdentity(authKitId, { collectionId, mode: 'own' })
// → { identity: { mode: 'own', tenantId }, message }
```

- **One way.** A site with its own members can't go back to the shared login (they would lose their
  accounts).
- **New sign-ups** after the switch go to the site's own members. People who signed up before keep their
  SmartLinks account until they are moved across.
- **One per collection.** Only one Auth Kit can give a collection its own logins (`MEMBER_POOL_CONFLICT`,
  409, otherwise). You must administer every collection the kit serves (`PERMISSION_DENIED`, 403).
- **Tokens stay on their site.** A member's session works on that site's Auth Kit and collections only.
- Every flow above (password, magic link, phone, Google, Apple, LinkedIn, WhatsApp, SMS, MFA, profile,
  resets) works the same way; nothing changes in the login UI or your code.
- `identity` is read-only on `create` / `update`; it is shown on the config (`authKit.get`).

### Invitation only

A site with its own logins can let in only the people it invites:

```ts
await authKit.update(authKitId, { collectionId, signUp: 'invite' })   // 'open' (default) | 'invite'
await authKit.invite(authKitId, { collectionId, email: 'jo@example.com', firstName: 'Jo', customFields: { level: 'member' } })
```

- **Enforced on the server, for every route.** Nobody without an account can get one: `register`,
  `verifyMagicLink`, `verifyPhoneCode`, Google, Apple, LinkedIn and WhatsApp answer `SIGN_UP_CLOSED`
  (403). `sendMagicLink` and `sendPhoneCode` answer as if sent, but send nothing to someone who isn't a
  member, so nobody can find out who is.
- **`invite`** makes the person's account if they have none, finds or creates their contact in that
  collection with the fields you pass, links the two, and emails a sign-in link to the site (`redirectUrl`,
  default the kit's) that works once for 7 days. It lands like any magic link (`mode=magicLink&token=…`).
  Inviting someone again sends a fresh link. The link is never returned to the admin.
- **Invited members then sign in any way the site offers.** A magic link, "forgot password" to set a
  password, or Google/Apple/LinkedIn with the same verified email: an invited account nobody has signed
  in to yet can be claimed that way.
- `signUp` is on the public config (`load`): hide "Create an account" when it's `invite`. Setting it
  needs own logins first (`OWN_LOGINS_REQUIRED`, 409).
- On any site, a member signing in with a verified email or phone is attached to the contact the
  collection already has for it, so fields the staff set beforehand (a level) are theirs.

## Relationship to other parts of the SDK

| Concern | Where it lives |
|---------|---------------|
| End-user sign-in / register | `authKit` namespace (this doc) |
| Admin Bearer token auth | Platform shell — not set by your app |
| Per-user data storage | `userAppData` namespace — see [app-data-storage.md](app-data-storage.md) |
| User identity in analytics | `userId` field on `analytics` and `interactions` calls |

---

## Further reading

- [members.md](members.md) — members with a level: clubs, leagues, members-only content
- [app-data-storage.md](app-data-storage.md) — storing user-specific data after login
- [app-manifest.md](app-manifest.md) — `app.admin.json` setup questions for configuring `clientId`
