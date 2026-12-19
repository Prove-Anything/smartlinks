import { appConfiguration } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

interface RepairsConfig {
  openingMessage?: string
}

/** Public. The app's `openingMessage` setting for the collection, or `''` when it isn't set. */
export async function getOpeningMessage(collectionId: string): Promise<string> {
  // Nothing saved answers `{}`, never an error.
  const config = await appConfiguration.getConfig<RepairsConfig>({ appId: APP_ID, collectionId })
  return typeof config.openingMessage === 'string' ? config.openingMessage : ''
}

/** Admin. Save the setting; `setConfig` merges, so the app's other settings are kept. */
export async function setOpeningMessage(collectionId: string, message: string): Promise<void> {
  await appConfiguration.admin.setConfig<RepairsConfig>({
    appId: APP_ID,
    collectionId,
    config: { openingMessage: message },
  })
}
