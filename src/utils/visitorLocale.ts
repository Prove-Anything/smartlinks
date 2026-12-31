// The page's language with the visitor's own region, for dates and numbers. `Intl` reads a bare "en" as
// American, so a UK visitor to an English page would see 6/1/2027 for 1 June 2027.

type LocaleParts = { language: string; script?: string; region?: string; maximize(): LocaleParts; toString(): string }
type LocaleClass = new (tag: string, options?: { region?: string }) => LocaleParts

let lastKey: string | undefined
let lastAnswer = ''

/**
 * `lang` with the region of the first browser language that is the same language: page "en" + browser
 * "en-GB" gives "en-GB". The page's language always wins: page "de" + browser "en-GB" stays "de", and a
 * `lang` that already has a region is kept. The script must match too, so a Simplified Chinese page
 * ("zh-Hans") takes "zh-CN" but never "zh-TW". With no browser to ask, `lang` comes back as it was.
 */
export function visitorLocale(lang: string): string {
  try {
    if (typeof navigator === 'undefined') return lang
    const wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]
    const key = `${lang}|${wanted.join()}`
    if (key !== lastKey) {
      lastAnswer = withRegion(lang, wanted)
      lastKey = key
    }
    return lastAnswer
  } catch {
    return lang // not a language tag, or a browser without Intl.Locale
  }
}

function withRegion(lang: string, wanted: readonly string[]): string {
  const Locale = (Intl as unknown as { Locale: LocaleClass }).Locale
  const page = new Locale(lang)
  if (page.region) return lang
  const full = page.maximize() // "zh-Hans" and "zh-CN" both say script Hans once filled in
  for (const tag of wanted) {
    try {
      const theirs = new Locale(tag)
      const their = theirs.maximize()
      if (theirs.region && their.language === full.language && their.script === full.script) {
        return new Locale(lang, { region: theirs.region }).toString()
      }
    } catch { /* not a language tag: try the next */ }
  }
  return lang
}
