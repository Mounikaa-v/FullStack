import './globals.css'
import { Toaster } from 'sonner'

export const metadata = {
  title: 'Front Desk System - Clinic Management',
  description: 'A comprehensive front desk system for managing patient queues and appointments at a clinic',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}