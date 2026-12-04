import { useState } from 'react';
import { Star } from 'lucide-react';

export default function Stars({ initial = 5, onChange }) {
  const [rating, setRating] = useState(initial);
  const [hover, setHover] = useState(0);

  const pick = n => {
    setRating(n);
    onChange?.(n);
  };

  return (
    <div className="stars" role="radiogroup" aria-label="Rate your experience">
      {[1, 2, 3, 4, 5].map(n => {
        const active = (hover || rating) >= n;
        return (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => pick(n)}
            role="radio"
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            aria-checked={rating === n}
            style={{
              background: 'none',
              border: 'none',
              padding: 4,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 8,
            }}
          >
            <Star
              size={32}
              color={active ? '#F59E0B' : 'var(--border)'}
              fill={active ? '#F59E0B' : 'none'}
            />
          </button>
        );
      })}
    </div>
  );
}
