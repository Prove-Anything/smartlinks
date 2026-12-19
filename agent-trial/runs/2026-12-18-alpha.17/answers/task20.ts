import { translations } from '@proveanything/smartlinks'

export async function toFrench(collectionId: string, texts: string[]): Promise<string[]> {
  if (texts.length === 0) return []
  const response = await translations.resolve({
    collectionId,
    targetLanguage: 'fr',
    texts,
  })
  // Start from the originals, so a text with no translation comes back as it was.
  const out = [...texts]
  for (const item of response.items) {
    if (item.translatedText !== undefined && item.index >= 0 && item.index < out.length) {
      out[item.index] = item.translatedText
    }
  }
  return out
}
