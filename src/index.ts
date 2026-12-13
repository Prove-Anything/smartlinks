// src/index.ts
// Top-level entrypoint of the npm package. Re-export initializeApi + all namespaces.

export { initializeApi, isInitialized, hasAuthCredentials, configureSdkCache, invalidateCache, getHttpCacheDiagnostics, resetHttpCacheDiagnostics, request, post, put, patch, del, sendCustomProxyMessage, getApiHeaders, getClientHeaders, getApiVersion, getBaseURL, isProxyEnabled, setBearerToken, getBearerToken, setGrantToken, getGrantToken, getAppContext, setAppContext, getAppChannel, setAppChannel } from "./http"
export * from "./api"
export * from "./types"
// Iframe namespace
export { iframe } from "./iframe"
// App context reader (props → hash → search), for pages and containers alike
export { readContext } from "./context"

// An app's own words in the person's language (docs/i18n.md).
export * as i18n from "./i18n"
// Admin views: an app's admin screens by name, host → app navigate, chrome=none (docs/admin-views.md)
export * as adminViews from "./adminViews"
export type { NavigateRequest, NavigateTarget, OpenAppRequest, Destination, DestinationInfo, DestinationAbout, OpenParams, OpenResult } from "./adminViews"
// Data changed: the host tells an open screen to read again (docs/data-changed.md)
export { onDataChanged, postDataChanged } from "./dataChanged"
export type { DataChange, DataChangedEvent, DataChangedMessage } from "./dataChanged"
export { widgetStyleVars, widgetStyleControls, readableOn, WIDGET_STYLE_VARS } from "./widgetStyle"
export type { WidgetStyling } from "./widgetStyle"
export type { SmartLinksContext } from "./context"
export type { InvalidateCacheOptions } from "./http"
// Cache utilities
export * as cache from './cache'
// IframeResponder (also exported via iframe namespace)
export { 
  IframeResponder,
  isAdminFromRoles,
  buildIframeSrc,
} from './iframeResponder'
// Utility functions
export * as utils from './utils'
// Apps served as websites: per-route head tags + structured data, and the site a request renders
export * as seo from './seo'
export * as site from './site'
// Headless providers: validate an app's `data` + `headless` declaration
export * as headless from './headless'
// Admin cards: the shared renderer (bind it to your React) and the payload trimmer — docs/admin-cards.md
export { createAdminCardViews, collectAdminCardTodo, adminCardAge, injectAdminCardStyles, ADMIN_CARD_CSS } from './adminCardsView'
export type { AdminCardViewProps, AdminCardTodoItem } from './adminCardsView'
export { normaliseAdminCardPayload, ADMIN_CARD_MAX_BYTES } from './adminCardPayload'
// Shared dependency contract (host↔app) — one source of truth for externalized deps
export {
  SHARED_DEPENDENCY_CONTRACT_VERSION,
  SHARED_DEPENDENCIES,
  SHARED_DEPENDENCY_SPECIFIERS,
  importMapPathFor,
  getHostSharedDependencies,
} from './shared-dependencies'
export type { SharedDependency, HostSharedDependencies } from './shared-dependencies'
// Built-in AI tool catalog (design-time discovery of the core agentic toolset)
// The customer guide, what's on screen for AI, and the live client (ai.guide / ai.content / ai.live).
export type { GuideSurface, GuideInfo, ScreenContent, GuideWhere, GuideNavigate, GuideCard, GuideConfirm, GuideHandOver, GuideCardResult, GuideStartOptions, GuideTurn, GuideTeamMessage, GuideTeamChat, GuideTeamChatOptions } from './api/aiGuide'
export type { LiveState, LiveHandle, LiveOptions, LiveEndpoints, LiveEvent, LiveMintReply, LiveToolReply, LiveToolHandler, LiveUsageReport } from './live'
// API versions: the contract this SDK release is built for, and the headers that carry it (docs/api-versions.md)
export { API_VERSION, SDK_VERSION, API_VERSION_HEADER, SDK_HEADER, APP_HEADER, CLIENT_HEADER_NAMES } from './apiVersion'
export { AI_TOOL_NAMES, BUILTIN_AI_TOOLS, getBuiltinAiTool } from './ai-tools'
export type { BuiltinAiToolDescriptor } from './ai-tools'

// Explicitly re-export types for documentation
export type {
  PortalPathParams,
  Gs1DigitalLinkParams,
  ConditionParams,
  ConditionDebugOptions,
  ConditionDebugLogger,
  ConditionSet,
  Condition,
  UserInfo,
  ProductInfo,
  ProofInfo,
  CollectionInfo,
} from './utils'

export type {
  LoginResponse,
  VerifyTokenResponse,
  AccountInfoResponse,
  AuthLocation,
} from "./api/auth"

export type {
  UserAccountRegistrationRequest,
} from "./types/auth"
export type {
  CommunicationEvent,
  CommsQueryByUser,
  CommsRecipientIdsQuery,
  CommsRecipientsWithoutActionQuery,
  CommsRecipientsWithActionQuery,
  RecipientId,
  RecipientWithOutcome,
  LogCommunicationEventBody,
  LogBulkCommunicationEventsBody,
  AppendResult,
  AppendBulkResult,
  CommsSettings,
  TopicConfig,
  CommsSettingsGetResponse,
  CommsSettingsPatchBody,
  CommsPublicTopicsResponse,
  UnsubscribeQuery,
  UnsubscribeResponse,
  CommsConsentUpsertRequest,
  CommsPreferencesUpsertRequest,
  CommsSubscribeRequest,
  CommsSubscribeResponse,
  CommsSubscriptionCheckQuery,
  CommsSubscriptionCheckResponse,
  CommsListMethodsQuery,
  CommsListMethodsResponse,
  RegisterEmailMethodRequest,
  RegisterSmsMethodRequest,
  RegisterMethodResponse,
  SubscriptionsResolveRequest,
  SubscriptionsResolveResponse,
} from "./types/comms"
export type {
  BatchResponse,
  BatchCreateRequest,
  BatchUpdateRequest,
} from "./types/batch"
export type {
  Lot,
  LotStatus,
  LotSelector,
  LotPayload,
  LotCreateInput,
  LotUpdateInput,
  ListLotsParams,
  ListLotsResponse,
  LotMemberDiff,
  ResolveLotResponse,
  LotProductSummary,
  ListLotProductsResponse,
  LotResolutionResult,
} from "./types/lots"
export type {
  VariantResponse,
  VariantCreateRequest,
  VariantUpdateRequest,
} from "./types/variant"
export type { BroadcastSendRequest } from "./types/broadcasts"
export type { AppConfigOptions } from "./api/appConfiguration"
export type {
  AdditionalGtin,
  ISODateString,
  JsonPrimitive,
  JsonValue,
  ProductCreateRequest,
  ProductClaimCreateInput,
  ProductClaimCreateRequestBody,
  ProductClaimLookupInput,
  ProductFacetMap,
  ProductFacetValue,
  ProductImageUrlInput,
  ProductKey,
  ProductQueryRequest,
  ProductQueryResponse,
  ProductUpdateRequest,
  Product,
  ProductWriteInput,
  PublicProduct,
} from "./types/product"

export type {
  TranslationLookupMode,
  TranslationContentType,
  TranslationQuality,
  TranslationItemStatus,
  TranslationContextValue,
  TranslationContext,
  TranslationLookupRequestBase,
  TranslationLookupSingleRequest,
  TranslationLookupBatchRequest,
  TranslationLookupRequest,
  TranslationLookupItem,
  TranslationLookupResponse,
  ResolvedTranslationItem,
  ResolvedTranslationResponse,
  TranslationHashOptions,
  TranslationResolveOptions,
  TranslationRecord,
  TranslationListParams,
  TranslationListResponse,
  TranslationUpdateRequest,
  TranslationRules,
  TranslationTerm,
} from "./types/translations"
export type { TranslationActivity } from "./translationActivity"

export type {
  FacetBucket,
  FacetDefinition,
  FacetDefinitionWriteInput,
  FacetGetParams,
  FacetListParams,
  FacetListResponse,
  FacetNamespaceListResponse,
  FacetQueryRequest,
  FacetQueryResponse,
  FacetValue,
  FacetValueDefinition,
  FacetValueGetParams,
  FacetValueListParams,
  FacetValueListResponse,
  FacetValueResponse,
  FacetValueWriteInput,
  PublicFacetListParams,
} from "./types/facets"


// Collections & Proofs
export type {
  Collection,
  CollectionResponse,
  CollectionCreateRequest,
  CollectionUpdateRequest,
  DomainTarget,
  HubAvailabilityResponse,
} from "./types/collection"
export type {
  Proof,
  ProofResponse,
  ProofWrite,
  ProofCreateRequest,
  ProofUpdateRequest,
  ProofClaimRequest,
  ProofGrant,
  GrantScope,
  GrantAudience,
  CreateGrantOptions,
  RedeemGrantOptions,
  RedeemGrantResult,
  ProofTransfer,
  ProofTransferType,
  ProofTransferState,
  TransferProofOptions,
  TransferProofResult,
} from "./types/proof"

// QR & Short Codes
export type {
  QrShortCodeLookupResponse,
} from "./types/qr"

// Tags — polymorphic ref additions
export type {
  ReverseTagLookupParams,
  ReverseTagLookupResponse,
} from "./types/tags"

// Mobile Admin Container types & errors
export type {
  AdminMobileCapability,
  ActionableCapability,
  AdminMobileHostId,
  AdminMobileEvent,
  AdminMobileEventCallback,
  AdminMobileEventSubscriber,
  NfcTapRequestOptions,
  QrScanRequestOptions,
  CameraPhotoRequestOptions,
  AdminMobileRfid,
  RfidRead,
  RfidReaderStatus,
  RfidFilter,
  RfidReadOptions,
  RfidReadSession,
  RfidReadOneOptions,
  RfidLocateOptions,
  RfidLocateUpdate,
  RfidLocateSession,
  ScannerEventSubscriber, // @deprecated — use AdminMobileEventCallback
  AdminMobileHostContext,
  AdminMobileComponentManifest,
  AdminMobileBundleManifest,
  MobileAdminComponentManifest, // @deprecated — use AdminMobileComponentManifest
  MobileAdminBundleManifest, // @deprecated — use AdminMobileBundleManifest
} from './mobile-admin/types';
export {
  HostCapabilityUnavailableError,
  HostPermissionDeniedError,
  HostTimeoutError,
  HostCancelledError,
} from './mobile-admin/errors';

// Native capability facade — contract types only (implementations are host-side)
export type {
  NativeCapability,
  NativeFacade,
  ShareFacade,
  ClipboardFacade,
  HapticImpactStyle,
  HapticNotificationStyle,
  HapticsFacade,
  NetworkStatus,
  NetworkFacade,
  DeviceInfo,
  DeviceFacade,
  StorageFacade,
  QrScanOptions,
  QrFacade,
  AuthFacade,
  NfcReadResult,
  NfcFacade,
  RfidScanOptions,
  RfidFacade,
  EventsFacade,
  WebSourceMode,
  WebSourceConfig,
  WebSourceFacade,
} from './native/types';

// AuthKit — explicit root-level exports so consumers can import these types
// directly from '@proveanything/smartlinks' without relying on export* chain resolution.
export type {
  AuthKitUser,
  UserProfile,
  ProfileUpdateData,
  UpdateProfileResponse,
  SuccessResponse,
  AuthLoginResponse,
  AppleLoginOptions,
  AuthKitErrorCode,
  RefreshResponse,
  LogoutResponse,
  RefreshErrorCode,
  MagicLinkSendResponse,
  MagicLinkVerifyResponse,
  PhoneSendCodeResponse,
  PhoneVerifyResponse,
  PasswordResetRequestResponse,
  VerifyResetTokenResponse,
  PasswordResetCompleteResponse,
  EmailVerificationActionResponse,
  EmailVerifyTokenResponse,
  VerifyStatus,
  WhatsAppReplyCta,
  WhatsAppReplyOptions,
  WhatsAppContactData,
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
  AuthKitBrandingConfig,
  AuthKitConfig,
  AuthKitConfigInput,
  AuthKitSecurityConfig,
  AuthKitIdentity,
  AuthKitSetIdentityResponse,
  AuthKitPasswordPolicy,
  AuthKitSessionPolicy,
  AuthKitLockoutPolicy,
  PasswordPolicyErrorCode,
  LoginSecurityErrorCode,
  AuthKitProvider,
  AuthKitEmailTemplate,
  AuthKitEmailKind,
  AuthKitTextKey,
  AuthKitMfaConfig,
  AuthKitSchema,
  AuthKitCheck,
  AuthKitSettingsResponse,
  AuthKitSetupRequest,
  AuthKitSetupResponse,
  AuthKitEmailPreview,
  AuthKitSecretLink,
} from './types/authKit';