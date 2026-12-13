# App Data Storage Guide

The SmartLinks platform provides two distinct types of data storage for apps:

> **Not what you're looking for?** This guide covers app-owned config/records scoped to a collection or product. For the core product/proof documents themselves — `product.data`/`.admin`, `proof.data`/`.admin`/`.values` (owner/personal) — see [proof-product-data-scoping.md](proof-product-data-scoping.md).

## Choose the Right Model First

There are now two different families of flexible app data in SmartLinks, and they solve different problems:

| Need | Best Fit | Why |
|------|----------|-----|
| One settings blob per scope | `appConfiguration.getConfig` / `setConfig` | Simple app setup and feature flags |
| Lists the admin keeps (machines, desks, hold reasons) | Declared set-up types and value lists | Studio edits them, pickers read them fast, saves are checked: [admin-lists-and-pickers.md](admin-lists-and-pickers.md) |
| Rich app-owned entities with filtering, visibility, ownership, or lifecycle | `app.records` | Better default for real domain objects |
| Workflow items that move through resolution | `app.cases` | Status, priority, assignment, history |
| Discussions, comments, reply chains | `app.threads` | Built around replies and conversation flow |

### Rule of Thumb

- Use `appConfiguration` settings (`getConfig` / `setConfig`) when the thing you are storing is basically config.
- Use a declared set-up type or value list when it's a list the admin keeps. **Keyed data items (`listData` / `setDataItem`) are being retired:** don't use them in new apps, and `smartlinks-doctor` warns on them.
- Use `app.records` when the thing you are storing is a real object in your app.
- Use `app.cases` when the object represents work to resolve.
- Use `app.threads` when the object is conversational.

This matters for AI-generated apps too: builders overused `setDataItem` when it was the only thing documented. `app.records` is the default for real objects; lists the admin keeps are declared types and value lists.

## 1. User-Specific Data (Global per User+App)

**Use the `userAppData` namespace for all user-specific data.**

User data is **shared across all collections** for a given user and app. This is perfect for storing user preferences, personal settings, and user-generated content that should persist regardless of which collection they're viewing.

### Use Cases
- User allergies in an allergy tracking app
- Garden bed layouts in a garden planning app
- User preferences and settings
- Shopping lists, wishlists, favorites
- Personal notes and annotations

### API Endpoints
```
GET    /public/auth/app/:appId              - Get user's single config blob
POST   /public/auth/app/:appId              - Set user's single config blob
DELETE /public/auth/app/:appId              - Delete user's config blob

GET    /public/auth/app/:appId/data         - Get all user's data items
GET    /public/auth/app/:appId/data/:itemId - Get a specific user data item
POST   /public/auth/app/:appId/data         - Create/update a user data item
DELETE /public/auth/app/:appId/data/:itemId - Delete a user data item
```

### SDK Usage

#### Single Config Blob (Simple Key-Value)
```typescript
import { userAppData } from '@proveanything/smartlinks';

// Get user's config
const config = await userAppData.getConfig('allergy-tracker');

// Save user's config
await userAppData.setConfig('allergy-tracker', {
  config: { allergies: ['peanuts', 'shellfish'], notifications: true },
});

// Delete user's config
await userAppData.removeConfig('allergy-tracker');
```

#### Multiple Keyed Data Items (Recommended)
```typescript
// Get all user's garden beds
const { items: beds } = await userAppData.list({ appId: 'garden-planner' });
// beds: [{ id: 'bed-1', name: 'Vegetables', ... }, { id: 'bed-2', ... }]

// Get specific bed
const bed = await userAppData.get('bed-1', { appId: 'garden-planner' });

// Save/update a bed
await userAppData.set({
  appId: 'garden-planner',
  item: { 
    id: 'bed-1', 
    name: 'Vegetable Bed', 
    plants: ['tomatoes', 'peppers'],
    location: { x: 10, y: 20 }
  },
});

// Delete a bed
await userAppData.remove('bed-1', { appId: 'garden-planner' });
```

### Important Notes
- ✅ **Clean, simple API** - Just pass the `appId` (no collection/product scoping)
- ✅ User data requires authentication (Bearer token)
- ✅ Data is automatically scoped to the authenticated user
- ✅ Impossible to accidentally scope to collections

---

## 2. Collection/Product-Scoped Data (Admin Configuration)

**Use the `appConfiguration` namespace for collection/product-scoped config and simple keyed documents.**

This data is scoped to specific collections, products, variants, or batches. It's typically configured by collection admins/owners and applies to all users viewing that collection/product.

If you need richer app-owned entities with querying, lifecycle, access zones, parent-child relationships, or workflow semantics, use [app-objects.md](app-objects.md) instead of forcing everything through `setDataItem`.

### Critical: `appConfiguration.admin` Picks the Endpoint, Not Field Privacy

This is the part that often gets misunderstood by apps and AI tools:

- `appConfiguration.admin.getConfig` (and the other `appConfiguration.admin` reads) means "call the admin endpoint". Writes (`setConfig`, `setDataItem`, …) always go as the business.
- It does **not** mean "everything I wrote is now admin-only".
- For app config and collection settings, root-level fields are usually part of the public payload.
- If you need confidential values, store them under a top-level `admin` object.
- Public reads omit that `admin` block; admin reads include it.

Example for app config:

```typescript
await appConfiguration.setConfig({
  appId: 'warranty-portal',
  collectionId: 'my-collection',
  config: {
    theme: 'gold',
    supportEmail: 'support@example.com',
    admin: {
      accessToken: 'secret-token',
      webhookSecret: 'top-secret'
    }
  }
})

const publicView = await appConfiguration.getConfig({
  appId: 'warranty-portal',
  collectionId: 'my-collection'
})
// { theme: 'gold', supportEmail: 'support@example.com' }

const adminView = await appConfiguration.admin.getConfig({
  appId: 'warranty-portal',
  collectionId: 'my-collection'
})
// { theme: 'gold', supportEmail: 'support@example.com', admin: { ... } }
```

The same visibility pattern applies to collection settings via `collections.getSettings()` / `collections.updateSettings()`.

### Use Cases
- App-specific settings for a collection
- Product-level configuration
- Feature flags and toggles
- Theme and branding settings
- Public content that all users see
- (Lists such as FAQs or menu items: app records; lists the admin keeps: set-up types and value lists, see admin-lists-and-pickers.md)

### API Endpoints
```
GET    /public/collection/:collectionId/app/:appId
POST   /admin/collection/:collectionId/app/:appId
DELETE /admin/collection/:collectionId/app/:appId

GET    /public/collection/:collectionId/product/:productId/app/:appId/data
POST   /admin/collection/:collectionId/product/:productId/app/:appId/data
...
```

### SDK Usage

```typescript
import { appConfiguration } from '@proveanything/smartlinks';

// Get collection-level app config
const collectionConfig = await appConfiguration.getConfig({ 
  appId: 'warranty-portal', 
  collectionId: 'my-collection'
});

// Set collection-level config (requires admin auth)
await appConfiguration.setConfig({ 
  appId: 'warranty-portal', 
  collectionId: 'my-collection',
  config: { 
    warrantyPeriod: 24, 
    supportEmail: 'support@example.com' 
  }
});

// Get product-level data items
const { items } = await appConfiguration.listData({ 
  appId: 'product-docs', 
  collectionId: 'my-collection',
  productId: 'product-123'
});

// Set product-level data item (requires admin auth)
await appConfiguration.setDataItem({ 
  appId: 'product-docs', 
  collectionId: 'my-collection',
  productId: 'product-123',
  data: { 
    id: 'manual-1', 
    title: 'User Manual',
    url: 'https://...' 
  }
});
```

---

## Comparison Table

| Feature | User Data | Scoped Config/Data | App Objects |
|---------|-----------|--------------------|-------------|
| **Namespace** | `userAppData` | `appConfiguration` | `app.records` / `app.cases` / `app.threads` |
| **Scope** | User + App (global) | Collection/Product/Variant/Batch | Collection + App |
| **Best for** | Personal preferences and user-owned items | Config blobs and small keyed documents | Rich entities and workflows |
| **Shared across collections?** | ✅ Yes | ❌ No | ❌ No |
| **Requires auth?** | ✅ Yes (user token) | ✅ Yes (admin token for write) | Depends on public/admin endpoint and visibility |
| **Querying / filtering** | Minimal | Minimal | Strong |
| **Access control zones** | User-scoped only | Root fields + reserved `admin` block for settings/config | `data` / `owner` / `admin` zones |
| **Admin write required?** | ❌ No | ✅ Yes (for write operations) | Only for admin endpoints / admin fields |

---

## When `setDataItem` Is Still the Right Answer

`setDataItem` is still valuable and should not be treated as deprecated. It is the right fit when:

- You need a handful of documents attached to a collection or product
- Each item has a stable known ID
- You mostly fetch by exact ID or list all items
- You do not need rich lifecycle fields, reply chains, assignment, or advanced querying

Examples:

- Product FAQs
- Menu definitions
- Marketing content blocks
- Widget registry entries
- Static lookup tables for an app

If the object starts needing richer semantics, migrate that use case to `app.records`, `app.cases`, or `app.threads` rather than stretching scoped data items too far.

---

## Complete API Reference

### `userAppData` (User-Specific Data)

| Function | Signature | Description |
|----------|-----------|-------------|
| `getConfig` | `(appId: string) => Promise<any>` | Get user's config blob |
| `setConfig` | `(appId: string, config: any) => Promise<any>` | Set user's config blob |
| `removeConfig` | `(appId: string) => Promise<void>` | Delete user's config blob |
| `list` | `(appId: string) => Promise<any[]>` | List all user's data items |
| `get` | `(appId: string, itemId: string) => Promise<any>` | Get specific data item |
| `set` | `(appId: string, item: any) => Promise<any>` | Create/update data item |
| `remove` | `(appId: string, itemId: string) => Promise<void>` | Delete data item |

### `appConfiguration` (Collection/Product-Scoped Data)

| Function | Signature | Description |
|----------|-----------|-------------|
| `getConfig` | `(opts: AppConfigOptions) => Promise<any>` | Get config for scope |
| `setConfig` | `(opts: AppConfigOptions) => Promise<any>` | Set config for scope |
| `removeConfig` | `(opts: AppConfigOptions) => Promise<void>` | Delete config for scope |
| `listData` | `(opts: AppConfigOptions) => Promise<ListResult<any>>` | List data items in scope |
| `getDataItem` | `(opts: AppConfigOptions) => Promise<any>` | Get specific data item |
| `setDataItem` | `(opts: AppConfigOptions) => Promise<any>` | Create/update data item |
| `removeDataItem` | `(opts: AppConfigOptions) => Promise<void>` | Delete data item |
