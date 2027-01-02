# Data changed: an open screen reads again

Since 2.2.3.

An admin screen is not the only thing that changes records. The assistant applies a change, another app
saves, another person edits. The screen that is open keeps showing what it loaded, and the person has to
reload to see the change. **Data changed** is the host telling the app, so it can read again.

It is one message, host to app:

```js
{ type: 'smartlinks:data-changed', collectionId: 'acme', changes: [{ type: 'product', id: 'p_1', status: 'updated' }], source: 'assistant' }
```

Ids only, never data. The app reads again through the normal API, with the normal permissions.

## In an app

```tsx
import * as SL from '@proveanything/smartlinks'

useEffect(() => SL.onDataChanged((e) => {
  if (e.collectionId && e.collectionId !== collectionId) return
  if (e.touches({ type: 'product' })) queryClient.invalidateQueries({ queryKey: ['products'] })
  if (e.touches({ type: 'product', id: productId })) queryClient.invalidateQueries({ queryKey: ['product', collectionId, productId] })
}), [collectionId, productId])
```

- `SL.onDataChanged(listener)` returns a function that stops listening. It does nothing outside a frame.
- Before your listener runs, the SDK has already forgotten the reads it kept for what changed, so the
  next read returns what the server has now. This happens even in an app that never calls `onDataChanged`.
- `e.changes` is what changed. It is **empty when the host can't say**: treat everything you show from
  the collection as possibly changed.
- `e.touches({ type, id })` answers "might this be about my record?". It is true when a change matches
  every field you give, and always true when `e.changes` is empty.
- `e.source` is who made the change when the host knows (`'assistant'`, `'app'`, `'person'`).

### A form the person is filling in

Reading again must not throw away typing.

- **Untouched form:** fill it again from the new record.
- **Form with changes in it:** keep what the person typed. Say plainly that the record was changed
  elsewhere, and offer to load the new version. Do not save the old copy over the new one without asking.

Compare the record you loaded with the one you just read (its `updatedAt`, or the fields the form shows)
before saying anything: "something changed" is not always about the record on screen.

### One change word per kind of record

`type` uses the same words as realtime changes (`docs/realtime.md`): `product`, `proof`, `asset`, `record`,
`collection`, `collection.apps`, `settings`. A host may also send its own words for other records
(`contact`, `appConfig`, `booking`, `conversation`). `id` is the record's id; `productId`, `proofId`, `appId` and `recordType` say
where it lives when that helps.

## In a host

Send it after a change the app did not make itself.

```ts
// Any host
SL.postDataChanged(iframe.contentWindow, { collectionId, changes: [{ type: 'product', id }], source: 'assistant' })

// With IframeResponder
responder.dataChanged({ collectionId, changes: [{ type: 'product', id }] })

// When you can't say what changed
SL.postDataChanged(iframe.contentWindow, { collectionId })
```

Studio sends it to every open app frame when an assistant change set is applied or undone, when the
assistant finishes a step that writes, and when its turn ends.

## What it is not

- It is not the realtime feed. `SL.realtime.onChange` (`docs/realtime.md`) is the server telling a page
  that something changed, over a live connection. Data changed is the host passing a change it already
  knows about into a frame, with no connection of the app's own. A host that listens to the realtime
  feed can pass those changes on with the same message, so an app needs only `onDataChanged`.
- It does not carry data and it is not a save. Nothing is written by sending or hearing it.

## What the SDK forgets

| The host says | The SDK forgets |
|---|---|
| Only products and proofs changed | Everything kept under that collection's products (the product, its lists, its proofs) |
| Anything else, or nothing specific | Everything kept for that collection |
| No collection given | Everything kept |

Admin reads are never kept in the first place (`docs/caching.md`), so this matters for public reads an
admin screen makes, and for apps on an SDK before 2.2.2.
