import { RevealItem } from '../motion/Reveal'
import { tx } from '../../i18n'

export default function CampaignCard({ campaign: c, headingLevel = 'h3', large = false }) {
  const Heading = headingLevel
  return (
    <RevealItem as="li" className="group flex flex-col overflow-hidden rounded-md border border-border bg-white shadow-card transition-colors hover:border-primary">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface">
        <img src={c.image} alt="" loading="lazy" decoding="async" width="800" height="450"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
        <span className="absolute left-3 top-3 rounded-sm bg-white/95 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-primary">{c.tag}</span>
      </div>
      <div className={`flex flex-1 flex-col border-t-[3px] border-primary ${large ? 'p-6' : 'p-5'}`}>
        <Heading className={`${large ? 'text-xl' : 'text-lg'} font-semibold text-text`}>{c.title}</Heading>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.text}</p>
        {c.code && (
          <p className="mt-4 text-sm text-muted">
            {tx('Kupon kodu:')} <span className="rounded-sm border border-dashed border-primary bg-white px-2 py-0.5 font-mono font-semibold text-primary">{c.code}</span>
          </p>
        )}
      </div>
    </RevealItem>
  )
}
