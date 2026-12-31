'use client';
import { Lost } from '@/components/Lost';
export default function Oops({ reset }: { error: Error; reset: () => void }) { return <Lost oops retry={reset} />; }
