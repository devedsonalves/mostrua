import { Link } from 'react-router'
import type { StorefrontCategory } from '@mostrua/contracts'
import { imageSet } from '@/shared/lib/utils'
import { useStorefront } from '../lib/context'

export const CategoryNav = ({ categories }: { categories: StorefrontCategory[] }) => {
  const { store, base } = useStorefront()
  const { style } = store.theme.nav
  if (style === 'chips') {
    return (
      <ul className="flex flex-wrap gap-2">
        {categories.map((c) => <li key={c.id}><Link to={`${base}/categoria/${c.slug}`} className="sf-chip pl-2!">{c.coverUrl && <img src={imageSet(c.coverUrl).src.replace('-1600.', '-480.')} alt="" className="size-8 rounded-full object-cover" />}{c.name}</Link></li>)}
      </ul>
    )
  }
  const capsule = style === 'capsule'
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:gap-5 md:px-0">
      {categories.map((c) => (
        <li key={c.id} className="w-[42vw] shrink-0 snap-start md:w-auto md:min-w-40 md:flex-1">
          <Link to={`${base}/categoria/${c.slug}`} className="block">
            <div className="sf-img" style={{ aspectRatio: capsule ? '3/5' : '1/1', borderRadius: capsule ? 999 : undefined, maxHeight: 460, width: '100%' }}>{c.coverUrl && <img {...imageSet(c.coverUrl)} sizes="(min-width: 768px) 25vw, 42vw" alt="" loading="lazy" className="size-full object-cover" />}</div>
            <span className="mt-3 block text-center text-lg font-semibold">{c.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
