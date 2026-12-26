import { createInstance, type Resource } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { hydrateNotation } from './notation'

// Each file is an i18next namespace. Marked keeps heading IDs separate from prose.
const resources: Resource = {}
const files = import.meta.glob<string>('./*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
for (const [path, source] of Object.entries(files)) {
  const [, language, file] = path.split('/')
  const sections: Record<string, string> = Object.create(null)
  let key = ''
  for (const token of marked.lexer(source)) {
    if (token.type === 'space') continue
    if (token.type === 'heading') {
      key = token.depth === 1 ? 'title' : token.text
      if (key in sections) throw new Error(path + ' has duplicate heading ' + key)
      sections[key] = token.depth === 1 ? token.text : ''
    } else if (key && token.type === 'paragraph') {
      sections[key] += (sections[key] ? '\n\n' : '') + token.text
    } else throw new Error('Expected a Markdown heading or paragraph in ' + path)
  }
  const translations = (resources[language] ??= {})
  translations[file.slice(0, -3)] = sections
}

const i18n = createInstance()
void i18n.use(LanguageDetector).init({
  resources,
  initAsync: false,
  fallbackLng: 'en',
  returnEmptyString: false,
  keySeparator: false,
  detection: {
    order: ['querystring', 'sessionStorage', 'navigator'],
    lookupQuerystring: 'lang',
    lookupSessionStorage: 'spacetime.tutorialLanguage',
    caches: ['sessionStorage'],
  },
})

export function tutorialText(id: string, key: string, values: Record<string, string> = {}) {
  if (import.meta.env.DEV && !i18n.exists(key, { ns: id }))
    throw new Error('Missing tutorial passage ' + id + '/' + key)
  return i18n.t(key, { ns: id, ...values })
}

// Only allow the typography used by the game, even in translated content.
// Backtick formulas (`A & B`, `B -> (A & B)`, `~~A`) render via fitch-js in notation.ts.
// <sup>, <u> and raw operator glyphs (⚭, ○, ≡) remain supported as well.
const SANITIZE_OPTIONS = {
  ALLOWED_TAGS: ['p', 'strong', 'em', 'sup', 'u', 'code'],
  ALLOWED_ATTR: [] as string[],
  RETURN_DOM_FRAGMENT: true as const,
}

export function tutorialMarkup(text: string) {
  const frag =
    DOMPurify.sanitize(marked.parse(text, { async: false }), SANITIZE_OPTIONS) ??
    document.createDocumentFragment()
  return hydrateNotation(frag)
}
