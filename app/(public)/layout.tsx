import Navbar from "@/components/main/Navbar"
import Footer from "@/components/main/Footer"
import WhatsAppButton from "@/components/main/WhatsAppButton"
import BackgroundMusic from "@/components/main/BackgroundMusic"
import ThemeProvider from "@/components/theme/ThemeProvider"

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // ThemeProvider renders the `.site-theme` wrapper and runs the
    // Doomsday <-> Dune loop (see components/theme/ThemeProvider.tsx). The
    // theme, its heading font, glow and scenes are all scoped to this wrapper
    // so the admin area is unaffected.
    <ThemeProvider>
      <Navbar />
      {children}
      <Footer />
      <WhatsAppButton />
      <BackgroundMusic />
    </ThemeProvider>
  )
}
