import { app } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

/** Admin. Every `repair` record whose data.status is `open`, newest first, across all pages. */
export async function openRepairs(collectionId: string): Promise<Array<{ id: string; fault: string }>> {
  const repairs: Array<{ id: string; fault: string }> = []
  let cursor: string | undefined

  do {
    const page = await app.records.admin.list({
      collectionId,
      appId: APP_ID,
      recordType: 'repair',
      dataFilter: { status: 'open' }, // data.status = 'open', filtered by the API
      orderBy: [{ createdAt: 'desc' }],
      limit: 100, // the most a dataFilter list gives in a page
      cursor,
    })

    for (const record of page.items) {
      const fault = record.data['fault']
      repairs.push({ id: record.id, fault: typeof fault === 'string' ? fault : '' })
    }

    cursor = page.nextCursor ?? undefined
  } while (cursor)

  return repairs
}
