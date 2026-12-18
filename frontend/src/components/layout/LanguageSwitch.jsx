import { LANGUAGES, changeLanguage, lang } from '../../i18n'
import { cn } from '../../utils/cn'

export default function LanguageSwitch({ className }) {
  return (
    <div role="group" aria-label="Dil / Language" className={cn('flex shrink-0 overflow-hidden rounded-sm border border-border', className)}>
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={label}
          aria-label={label}
          aria-pressed={code === lang}
          onClick={() => changeLanguage(code)}
          className={cn('px-2 py-1.5 text-xs font-semibold uppercase transition-colors', code === lang ? 'bg-text text-white' : 'bg-white text-muted hover:text-primary')}
        >
          {code}
        </button>
      ))}
    </div>
  )
}
