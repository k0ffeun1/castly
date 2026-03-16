import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: {
    template: '%s · CASTLY',
    default: 'CASTLY — Social Network for Anglers',
  },
  description: 'Track catches, discover spots, forecast bites, compete in tournaments. The ultimate fishing social network.',
  keywords: ['fishing', 'angling', 'catch log', 'bite forecast', 'fishing spots', 'fishing social network'],
  authors: [{ name: 'CASTLY' }],
  creator: 'CASTLY',
  manifest: '/manifest.json',
  openGraph: {
    type: 'website',
    title: 'CASTLY — Social Network for Anglers',
    description: 'Your waters. Your stories. Your catch.',
    siteName: 'CASTLY',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CASTLY',
    description: 'Your waters. Your stories. Your catch.',
  },
}

export const viewport: Viewport = {
  themeColor: '#0d9488',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <Providers>
          {children}
          <Toaster
            theme="dark"
            position="top-center"
            toastOptions={{
              style: {
                background: '#0f2238',
                border: '1px solid #134e4a',
                color: '#f0fdfa',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
