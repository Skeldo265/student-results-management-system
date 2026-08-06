export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-2xl bg-black/5 dark:bg-white/10 ${className}`} />
}