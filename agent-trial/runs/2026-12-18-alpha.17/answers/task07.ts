import { app } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

/** Admin. Every `repair` record whose `data.status` is `open`, newest first, across all pages. */
export async function openRepairs(collectionId: string): Promise<Array<{ id: string; fault: string }>> {
  const repairs: Array<{ id: string; fault: string }> = []
  let cursor: string | undefined

  do {
    const page = await app.records.admin.list({
      collectionId,
      appId: APP_ID,
      recordType: 'repair',
      dataFilter: { status: 'open' }, // the API filters on data.status
      orderBy: [{ createdAt: 'desc' }],
      limit: 100,
      cursor,
    })
    for (const record of page.items) {
      const fault = record.data.fault
      repairs.push({ id: record.id, fault: typeof fault === 'string' ? fault : '' })
    }
    cursor = page.nextCursor ?? undefined
  } while (cursor)

  return repairs
}
