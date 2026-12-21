import { IconStar } from './Icons';

export default function Stars({ value = 0, size = 14 }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IconStar key={i} size={size} className={i <= Math.round(value) ? '' : 'opacity-25'} />
      ))}
    </span>
  );
}
