import { type Priced, effectivePrice, formatCents, isPromoActive } from '@mostrua/contracts'
import { cx } from '../lib/utils'

export const Price = ({ product, className }: { product: Priced; className?: string }) => (
  <span className={cx('tabular-nums', className)}>
    {isPromoActive(product) && <><span className="sr-only">De </span><s className="mr-2 font-normal opacity-70">{formatCents(product.priceCents)}</s><span className="sr-only">por </span></>}
    {formatCents(effectivePrice(product))}
  </span>
)
