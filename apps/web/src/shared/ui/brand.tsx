import '@fontsource/righteous/latin-400.css'
import logo from '@/assets/logo.webp'

export const Brand = () => (
  <span className="inline-flex items-center gap-2.5 font-brand text-2xl font-normal">
    <img src={logo} alt="" width={40} height={40} className="size-10" />
    Mostrua
  </span>
)
