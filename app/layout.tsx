import type { Metadata, Viewport } from 'next'
import './globals.css'
import { AnalyticsTracker } from '@/components/analytics/AnalyticsTracker'

export const metadata: Metadata = {
  title: 'Vula — Find South African Business Funding',
  description:
    'Vula connects South African small business owners with verified funding opportunities. Registered or informal, find the funding you qualify for.',
  keywords:
    'South Africa funding, SMME grants, DSBD, small business funding SA, township business funding',
  openGraph: {
    title: 'Vula — Find South African Business Funding',
    description: 'Find the funding you qualify for. Registered or informal.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1a6b3c',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://api.fontshare.com/v2/css?f[]=plus-jakarta-sans@400,500,600,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <AnalyticsTracker />
      </body>
    </html>
  )
}
