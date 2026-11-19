// Price display: discount badge + strikethrough original price + current price.
import { formatPrice } from '../utils';

export function DiscountBadge({ percent, className = '' }) {
  if (!percent) return null;
  return (
    <span className={`rounded-md bg-gradient-to-r from-cyan to-electric px-1.5 py-0.5 text-xs font-bold text-vault-950 ${className}`}>
      -{percent}%
    </span>
  );
}

export default function Price({ price, finalPrice, discount, size = 'md', showBadge = true, className = '' }) {
  const big = size === 'lg';
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      {showBadge && discount > 0 && <DiscountBadge percent={discount} className={big ? 'px-2 py-1 text-sm' : ''} />}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 leading-none">
        {discount > 0 && (
          <span className={`text-slate-500 line-through ${big ? 'text-sm' : 'text-xs'}`}>{formatPrice(price)}</span>
        )}
        <span className={`font-semibold ${Number(finalPrice) === 0 ? 'text-emerald-400' : 'text-white'} ${big ? 'text-2xl' : 'text-sm'}`}>
          {formatPrice(finalPrice)}
        </span>
      </div>
    </div>
  );
}
