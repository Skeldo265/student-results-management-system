import { classNames } from '../../utils/classNames'

const tones = {
  success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  danger: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  info: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  neutral: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
  active: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  inactive: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
  pending: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  published: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  draft: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  passed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  failed: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
}

export function Badge({ className, tone = 'neutral', children }) {
  return (
    <span className={classNames('inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold', tones[tone] ?? tones.neutral, className)}>
      {children}
    </span>
  )
}