'use client'

import { useActionState } from 'react'
import { signIn, type SignInState } from '@/app/admin/actions'
import s from './admin.module.css'

const initial: SignInState = { error: null }

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, initial)
  return (
    <form action={action} noValidate>
      {state.error && (
        <p className={s.error} role="alert">
          {state.error}
        </p>
      )}
      <div className={s.field}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={s.input} />
      </div>
      <div className={s.field}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={s.input}
        />
      </div>
      <button type="submit" className={s.primaryBtn} disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
