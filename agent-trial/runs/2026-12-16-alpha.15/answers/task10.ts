import { appConfiguration, SmartlinksApiError } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

type RepairsConfig = Record<string, unknown>

function isNotFound(error: unknown): boolean {
  return error instanceof SmartlinksApiError && error.statusCode === 404
}

/** Public. The app's `openingMessage` setting for the collection, or '' when it isn't set. */
export async function getOpeningMessage(collectionId: string): Promise<string> {
  let config: RepairsConfig | null | undefined
  try {
    config = await appConfiguration.getConfig<RepairsConfig>({ appId: APP_ID, collectionId })
  } catch (error) {
    // The docs don't say what a config that was never saved answers; treat "not found" as not set.
    if (isNotFound(error)) return ''
    throw error
  }
  const message = config?.['openingMessage']
  return typeof message === 'string' ? message : ''
}

/** Admin. Save `openingMessage` without losing the app's other settings. */
export async function setOpeningMessage(collectionId: string, message: string): Promise<void> {
  // setConfig replaces the whole config, so start from what is saved. The admin read is the one
  // that includes the config's `admin` block; a public read would leave it out and the save would lose it.
  let current: RepairsConfig = {}
  try {
    const saved: RepairsConfig | null | undefined = await appConfiguration.admin.getConfig<RepairsConfig>({
      appId: APP_ID,
      collectionId,
    })
    current = saved ?? {}
  } catch (error) {
    if (!isNotFound(error)) throw error
  }

  await appConfiguration.setConfig<RepairsConfig>({
    appId: APP_ID,
    collectionId,
    config: { ...current, openingMessage: message },
  })
}
