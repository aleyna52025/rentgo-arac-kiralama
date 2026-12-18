import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn'

function Item({ question, answer, open, onToggle }) {
  const id = useId()
  return (
    <div className="border-b border-border last:border-0">
      <h3>
        <button
          type="button"
          id={`${id}-btn`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold text-text hover:text-primary"
        >
          {question}
          <ChevronDown size={20} className={cn('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h3>
      <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-btn`} hidden={!open} className="pb-5 pr-8 text-muted leading-relaxed">
        {answer}
      </div>
    </div>
  )
}

export default function Accordion({ items, className }) {
  const [openIndex, setOpenIndex] = useState(null)
  return (
    <div className={cn('rounded-md border border-border bg-white px-6 shadow-card', className)}>
      {items.map((item, i) => (
        <Item key={item.question} {...item} open={openIndex === i} onToggle={() => setOpenIndex(openIndex === i ? null : i)} />
      ))}
    </div>
  )
}
