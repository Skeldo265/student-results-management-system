import { ChevronRight } from 'lucide-react'

export function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-[var(--text-muted)]">
      {items.map((item, index) => (
        <span key={item.label} className="flex items-center gap-1">
          {index > 0 ? <ChevronRight className="h-4 w-4" /> : null}
          {item.href ? (
            <a className="hover:text-[var(--text)]" href={item.href}>
              {item.label}
            </a>
          ) : (
            <span className="font-medium text-[var(--text)]">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}