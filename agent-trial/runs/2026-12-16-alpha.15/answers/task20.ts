import { translations } from '@proveanything/smartlinks'

export async function toFrench(collectionId: string, texts: string[]): Promise<string[]> {
  if (texts.length === 0) return []

  const response = await translations.resolve({
    collectionId,
    targetLanguage: 'fr',
    texts,
  })

  // Start from the source texts, so a text that came back with no translation stays as it was.
  const result = [...texts]
  for (const item of response.items) {
    if (item.index >= 0 && item.index < result.length && typeof item.translatedText === 'string') {
      result[item.index] = item.translatedText
    }
  }
  return result
}
