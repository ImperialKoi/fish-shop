'use client';
import { useEffect, useState } from 'react';
import { add } from '@/lib/cart';

export function AddButton({ id, variant, qty = 1, children, w, small, label, disabled }: { id: number; variant: number | null; qty?: number; children: React.ReactNode; w: { added: string }; small?: boolean; label?: string; disabled?: boolean }) {
  const [done, set] = useState(0); useEffect(() => { if (!done) return; const t = setTimeout(() => set(0), 1800); return () => clearTimeout(t); }, [done]);
  return <><button type="button" className={small ? 'btn small' : 'btn'} aria-label={label} disabled={disabled} data-done={done ? '' : undefined} onClick={() => { add(id, variant, qty); set(n => n + 1); }}><span className="face">{children}</span><span className="okay" aria-hidden="true">{w.added}</span></button><span className="sr" role="status">{done ? w.added : ''}</span></>;
}
