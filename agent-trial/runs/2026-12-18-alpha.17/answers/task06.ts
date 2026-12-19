import { app } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

/** Admin. Create a `repair` record attached to the product. Returns the new record's id. */
export async function openRepair(collectionId: string, productId: string, fault: string): Promise<string> {
  const record = await app.records.admin.create({
    collectionId,
    appId: APP_ID,
    recordType: 'repair',
    productId,
    data: { fault, status: 'open' },
  })
  return record.id
}

/** Admin. Set the record's status to `closed`, keeping its fault. */
export async function closeRepair(collectionId: string, recordId: string): Promise<void> {
  // `data` is one field: giving it replaces the whole document, so read it and send all of it back.
  const record = await app.records.admin.get(recordId, { collectionId, appId: APP_ID })
  await app.records.admin.update(recordId, {
    collectionId,
    appId: APP_ID,
    data: { ...record.data, status: 'closed' },
  })
}

/** Admin. Delete the record. Returns whether the API says it was deleted. */
export async function deleteRepair(collectionId: string, recordId: string): Promise<boolean> {
  const result = await app.records.admin.remove(recordId, { collectionId, appId: APP_ID })
  return result.deleted === true
}
