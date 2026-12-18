import en from './en.json'

export const LANGUAGES = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
]
const STORAGE_KEY = 'rentgo.lang'

function readLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr'
  } catch {
    return 'tr'
  }
}

export const lang = readLanguage()
export const isEnglish = lang === 'en'

if (typeof document !== 'undefined') document.documentElement.lang = lang

const singular = (text) => (isEnglish ? text.replace(/\b(day|year|car|rental|reservation|photo)s\b/, '$1') : text)

// Türkçe metin anahtardır; İngilizce karşılığı en.json'dan okunur, karşılığı yoksa Türkçesi gösterilir.
export function tx(text, vars) {
  const template = isEnglish && Object.hasOwn(en, text ?? '') ? en[text] : text
  if (!vars) return template
  const filled = template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name] ?? '') : match))
  return isEnglish ? filled.replace(/(?<![\w.,])1 (?:completed )?(?:day|year|car|rental|reservation|photo)s\b/g, (m) => m.slice(0, -1)) : filled
}

// Sayının hemen ardından gelen sözcük; İngilizcede 1 için tekil yazılır (1 day, 2 days).
export const txCount = (count, text) => (Number(count) === 1 ? singular(tx(text)) : tx(text))

// Cümle sırası farklı olduğunda yalnızca İngilizcede gereken ek sözcükler.
export const enOnly = (text) => (isEnglish ? text : null)

export const lower = (text) => text.toLocaleLowerCase(isEnglish ? 'en' : 'tr')

export function changeLanguage(code) {
  if (code === lang) return
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    return
  }
  window.location.reload()
}
