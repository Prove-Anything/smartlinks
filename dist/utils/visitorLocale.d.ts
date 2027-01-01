/**
 * `lang` with the region of the first browser language that is the same language: page "en" + browser
 * "en-GB" gives "en-GB". The page's language always wins: page "de" + browser "en-GB" stays "de", and a
 * `lang` that already has a region is kept. The script must match too, so a Simplified Chinese page
 * ("zh-Hans") takes "zh-CN" but never "zh-TW". With no browser to ask, `lang` comes back as it was.
 */
export declare function visitorLocale(lang: string): string;
