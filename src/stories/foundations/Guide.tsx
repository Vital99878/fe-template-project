import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme', 'style'] })
  motion.addEventListener('change', notify)
  return () => {
    observer.disconnect()
    motion.removeEventListener('change', notify)
  }
}

// Декоратор применяет тему в layout effect после рендера истории.
export function useTokens() {
  const root = document.documentElement
  useSyncExternalStore(subscribe, () => root.dataset.theme + root.style.cssText + motion.matches)
  const styles = getComputedStyle(root)
  return (name: string) => styles.getPropertyValue(name).trim()
}

export function Values({ names }: { names: Array<string> }) {
  const value = useTokens()
  return (
    <dl className="text-caption space-y-1 font-mono wrap-anywhere">
      {names.map((name) => (
        <div key={name} className="flex flex-wrap gap-x-3">
          <dt>{name}</dt>
          <dd className="text-muted" data-token={name}>
            {value(name)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Guide({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8 sm:py-12">
      <header className="space-y-3">
        <p className="text-ui font-label text-link flex items-center gap-2">
          <span aria-hidden="true" className="bg-link size-icon-sm rounded-full" />
          Foundations
        </p>
        <h1 className="font-heading text-3xl tracking-tight">{title}</h1>
        <p className="text-muted max-w-2xl">{intro}</p>
      </header>
      {children}
    </main>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-heading font-heading">{title}</h2>
      {children}
    </section>
  )
}
