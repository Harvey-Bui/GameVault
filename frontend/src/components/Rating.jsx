// Read-only star display and an interactive 1–5 star picker.
import { useState } from 'react';
import { Star } from 'lucide-react';

export function RatingStars({ value = 0, size = 'h-4 w-4', showValue = false, count }) {
  const v = Number(value) || 0;
  return (
    <div className="flex items-center gap-1.5" aria-label={`Rated ${v.toFixed(1)} out of 5`}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, v - (i - 1)));
          return (
            <span key={i} className={`relative ${size}`}>
              <Star className={`absolute inset-0 ${size} text-vault-600`} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={`${size} fill-amber-400 text-amber-400`} />
              </span>
            </span>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm text-slate-400">
          {v > 0 ? v.toFixed(1) : 'No ratings'}{count !== undefined && v > 0 ? ` (${count})` : ''}
        </span>
      )}
    </div>
  );
}

export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const labels = ['', 'Poor', 'Fair', 'Good', 'Great', 'Masterpiece'];
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            type="button"
            key={i}
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <Star className={`h-7 w-7 ${i <= shown ? 'fill-amber-400 text-amber-400' : 'text-vault-600'}`} />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-slate-300">{labels[shown]}</span>
    </div>
  );
}
