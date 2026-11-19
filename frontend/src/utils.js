// Small formatting helpers shared across components.
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (n) => (Number(n) === 0 ? 'Free' : currency.format(Number(n) || 0));
export const formatMoney = (n) => currency.format(Number(n) || 0);

export const formatDate = (d, opts = { year: 'numeric', month: 'short', day: 'numeric' }) => {
  if (!d) return '';
  // 'YYYY-MM-DD' strings are dates without a timezone; parse them as local dates.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00`) : new Date(d);
  return date.toLocaleDateString('en-US', opts);
};

export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [name, secs] of units) {
    const v = Math.floor(s / secs);
    if (v >= 1) return `${v} ${name}${v > 1 ? 's' : ''} ago`;
  }
  return 'just now';
};

export const cn = (...classes) => classes.filter(Boolean).join(' ');
