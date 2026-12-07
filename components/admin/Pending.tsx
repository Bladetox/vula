'use client'

import { useRouter } from 'next/navigation'
import { createContext, useContext, useTransition } from 'react'
import s from './admin.module.css'

const NavigateContext = createContext<(href: string) => void>(() => {})

/** Filters navigate inside a transition; the content keeps its last render, dimmed, until the new data arrives. */
export function PendingFrame({ filters, children }: { filters: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const navigate = (href: string) => startTransition(() => router.push(href, { scroll: false }))

  return (
    <NavigateContext.Provider value={navigate}>
      {filters}
      <div className={`${s.content} ${pending ? s.pending : ''}`} aria-busy={pending}>
        {children}
      </div>
    </NavigateContext.Provider>
  )
}

export function useNavigate() {
  return useContext(NavigateContext)
}

type Option = { value: string; label: string; href: string }

export function Segmented({ label, options, value }: { label: string; options: Option[]; value: string }) {
  const navigate = useNavigate()
  return (
    <div className={s.pills} role="group" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            className={`${s.pill} ${active ? s.pillActive : ''}`}
            aria-pressed={active}
            onClick={() => !active && navigate(option.href)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function NavSelect({
  label,
  value,
  options,
}: {
  label: string
  value: string
  options: { value: string; label: string; href: string }[]
}) {
  const navigate = useNavigate()
  return (
    <select
      className={s.select}
      aria-label={label}
      value={value}
      onChange={(e) => {
        const option = options.find((o) => o.value === e.target.value)
        if (option) navigate(option.href)
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
