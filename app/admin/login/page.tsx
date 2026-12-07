import type { Metadata } from 'next'
import { VulaMark } from '@/components/VulaMark'
import { LoginForm } from '@/components/admin/LoginForm'
import s from '@/components/admin/admin.module.css'

export const metadata: Metadata = { title: 'Sign in · Vula Admin' }

export default function AdminLoginPage() {
  return (
    <main className={s.loginWrap}>
      <div className={`${s.card} ${s.loginCard}`}>
        <div className={s.brand} style={{ marginBottom: 22 }}>
          <span className={s.brandMark}>
            <VulaMark size={20} />
          </span>
          Vula <span className={s.brandSub}>Admin</span>
        </div>
        <h1 className={s.cardTitle} style={{ fontSize: 22, marginBottom: 4 }}>
          Sign in
        </h1>
        <p className={s.cardHint} style={{ marginBottom: 20 }}>
          Only the Vula admin account can open the dashboard.
        </p>
        <LoginForm />
      </div>
    </main>
  )
}
