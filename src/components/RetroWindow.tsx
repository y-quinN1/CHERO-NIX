import React from 'react';
import type { CSSProperties, ReactNode } from 'react';

export interface RetroWindowProps {
  title: ReactNode;
  headerBg?: string;
  headerText?: string;
  rightSlot?: ReactNode;
  bodyClassName?: string;
  className?: string;
  style?: CSSProperties;
  lift?: boolean;
  children: ReactNode;
}

export default function RetroWindow({
  title,
  headerBg = '#313E5E',
  headerText = '#FBF8F1',
  rightSlot = null,
  bodyClassName = 'p-4',
  className = '',
  style = undefined,
  lift = false,
  children,
}: RetroWindowProps) {
  return (
    <section
      style={style}
      className={`retro-window ${lift ? 'retro-window-lift' : ''} overflow-hidden ${className}`}
    >
      <header
        style={{ backgroundColor: headerBg, color: headerText }}
        className="px-3 py-2 border-b-2 border-[var(--border-ink)] flex items-center justify-between gap-2 select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 bg-[#D95B43] border border-[#2B2638] inline-block" />
            <span className="w-2.5 h-2.5 bg-[#E6A13C] border border-[#2B2638] inline-block" />
            <span className="w-2.5 h-2.5 bg-[#2E8B75] border border-[#2B2638] inline-block" />
          </span>
          <span className="font-pixel text-[10px] sm:text-[11px] tracking-wide uppercase truncate">
            {title}
          </span>
        </div>

        <div className="flex-1 min-w-0 h-2.5 retro-titlebar-stripes opacity-55 hidden md:block mx-2" />

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </header>

      <div className={`relative ${bodyClassName}`}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6A13C]/45 to-transparent" />
        {children}
      </div>
    </section>
  );
}
