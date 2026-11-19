// <img> with lazy loading, a fade-in, and a branded fallback if the URL fails.
import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';

export default function GameImage({ src, alt, className = '', eager = false }) {
  const [state, setState] = useState('loading'); // loading | loaded | error

  if (!src || state === 'error') {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-vault-800 via-vault-850 to-violet/20 ${className}`} role="img" aria-label={alt}>
        <div className="flex flex-col items-center gap-2 px-3 text-center text-slate-500">
          <Gamepad2 className="h-8 w-8" />
          <span className="line-clamp-2 text-xs font-medium">{alt}</span>
        </div>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      onLoad={() => setState('loaded')}
      onError={() => setState('error')}
      className={`${className} bg-vault-800 object-cover transition-opacity duration-500 ${state === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
