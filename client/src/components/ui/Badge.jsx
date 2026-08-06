import { classNames } from '../../utils/classNames'

const tones = {
  success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  danger: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  info: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  neutral: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
}

export function Badge({ className, tone = 'neutral', children }) {
  return (
    <span className={classNames('inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold', tones[tone], className)}>
      {children}
    </span>
  )
}