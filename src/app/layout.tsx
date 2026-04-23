import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'GlicemiaApp',
  description: 'Monitoramento de glicemia e insulina',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
