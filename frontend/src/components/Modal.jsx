import { useEffect } from 'react';
import { IconClose } from './Icons';

export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 animate-fadeIn" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="my-8 w-full max-w-[560px] animate-fadeUp rounded-lg border border-line bg-card p-6">
        <div className="mb-5 flex items-center justify-between"><h2 className="text-lg">{title}</h2>
          <button onClick={onClose} aria-label="Fermer" className="text-muted hover:text-white"><IconClose /></button></div>
        {children}
      </div>
    </div>
  );
}
