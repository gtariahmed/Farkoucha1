import { useState } from 'react';
import { IconEye, IconEyeOff } from './Icons';

export default function PasswordInput({ className = '', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={`input pr-10 ${className}`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer' : 'Afficher'}
        className="absolute right-2 top-1/2 flex -translate-y-1/2 p-1 text-muted hover:text-white">
        {show ? <IconEye size={16} /> : <IconEyeOff size={16} />}
      </button>
    </div>
  );
}
