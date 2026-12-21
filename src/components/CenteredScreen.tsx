import type { ReactNode } from 'react';
import { RacineBrand } from '@/components/RacineLogo';

/** Mise en page des écrans hors application : marque en tête, carte centrée. */
export function CenteredScreen({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-base text-ink font-sans flex flex-col items-center justify-center px-6 py-12">
      <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-md'}`}>
        <div className="mb-8 flex justify-center"><RacineBrand /></div>
        <main className="rounded-2xl border border-line bg-surface px-6 sm:px-8 py-8 sm:py-9">{children}</main>
        <p className="mt-6 text-center text-[12.5px] text-ink-soft">Racine, par Sentinelle Services</p>
      </div>
    </div>
  );
}
