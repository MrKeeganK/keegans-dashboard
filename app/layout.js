import './globals.css'

export const metadata = {
  title: "Keegan's Auto Parts — Agent Dashboard",
  description: 'AI Phone Agent Control Panel',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
