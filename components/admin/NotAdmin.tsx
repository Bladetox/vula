import { signOut } from '@/app/admin/actions'
import s from './admin.module.css'

export function NotAdmin() {
  return (
    <main className={s.loginWrap}>
      <div className={`${s.card} ${s.loginCard}`}>
        <h1 className={s.cardTitle} style={{ fontSize: 22, marginBottom: 6 }}>
          This account is not the admin
        </h1>
        <p className={s.cardHint} style={{ marginBottom: 20 }}>
          You are signed in, but only the Vula admin account can see the dashboard. Sign out and sign in with the
          admin account.
        </p>
        <form action={signOut}>
          <button type="submit" className={s.primaryBtn}>
            Sign out
          </button>
        </form>
      </div>
    </main>
  )
}

export function LoadError({ message }: { message: string }) {
  return (
    <div className={s.notice} role="alert">
      The dashboard could not load its numbers: {message}. Refresh the page to try again.
    </div>
  )
}
