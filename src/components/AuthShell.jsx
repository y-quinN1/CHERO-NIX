import React from 'react';
import { Gamepad2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative min-h-screen retro-crt-bg text-[var(--text-main)] flex flex-col">
      <div className="fixed inset-0 dp-tech-grid pointer-events-none" />
      <div className="relative z-10 flex-1 flex flex-col">
        <header className="bg-[#313E5E] text-[#FBF8F1] border-b-2 border-[var(--border-ink)] shadow-[0_3px_0px_var(--shadow-ink)]">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#E6A13C] border-2 border-[#2B2638] shadow-[2px_2px_0px_#2B2638] flex items-center justify-center">
                <Gamepad2 className="w-5 h-5 text-[#2B2638]" />
              </div>
              <div>
                <p className="font-pixel text-sm tracking-wider">CHERO-NIX</p>
                <p className="text-[11px] text-[#EDE5D5]/85">Cabina de acceso // autenticación</p>
              </div>
            </Link>
            <span className="font-pixel text-[9px] px-2 py-1 bg-[#2E8B75] border border-[#2B2638]">
              16-BIT CRT
            </span>
          </div>
        </header>

        <main className="flex-1 max-w-lg w-full mx-auto px-4 py-8">
          <section className="retro-window overflow-hidden">
            <header className="bg-[#313E5E] text-[#FBF8F1] px-3 py-2 border-b-2 border-[var(--border-ink)] flex items-center gap-2">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-2.5 h-2.5 bg-[#D95B43] border border-[#2B2638] inline-block" />
                <span className="w-2.5 h-2.5 bg-[#E6A13C] border border-[#2B2638] inline-block" />
                <span className="w-2.5 h-2.5 bg-[#2E8B75] border border-[#2B2638] inline-block" />
              </span>
              <span className="font-pixel text-[11px] tracking-wide uppercase truncate">{title}</span>
              <div className="flex-1 h-2.5 retro-titlebar-stripes opacity-55 hidden sm:block" />
            </header>
            <div className="p-5 space-y-4">
              {subtitle ? <p className="text-sm text-[var(--text-muted)]">{subtitle}</p> : null}
              {children}
            </div>
          </section>
          {footer}
        </main>
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="font-pixel text-[10px] text-[var(--text-muted)]">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  'w-full bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] px-3 py-2 text-sm focus:outline-none';
