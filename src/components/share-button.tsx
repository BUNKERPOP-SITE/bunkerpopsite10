'use client';
import { useState } from 'react';
import { Share2 } from 'lucide-react';
export function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState('Compartilhar');
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setMessage('Link copiado!');
      }
    } catch {
      setMessage('Não foi possível compartilhar');
    }
  }
  return (
    <button className="text-button" onClick={share}>
      <Share2 size={17} />
      <span aria-live="polite">{message}</span>
    </button>
  );
}
