import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { MemberLoad, RiskStatus } from '@/lib/types';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-[#1c3aa3] shadow-[0_2px_0_#16307f]',
  secondary: 'bg-sheet text-ink border border-line hover:border-ink-soft',
  ghost: 'text-ink-soft hover:text-ink hover:bg-grid/60',
  danger: 'text-over hover:bg-over-bg',
};

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-bold text-[15px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    />
  );
}

export const linkButton = (variant: Variant = 'primary') =>
  `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-bold text-[15px] transition-colors ${VARIANTS[variant]}`;

const RISK: Record<RiskStatus, { label: string; cls: string }> = {
  'on-track': { label: 'On track', cls: 'bg-ok-bg text-ok' },
  'at-risk': { label: 'At risk', cls: 'bg-near-bg text-near' },
  'will-miss': { label: 'Will miss the deadline', cls: 'bg-over-bg text-over' },
};

export function RiskPill({ status, size = 'md' }: { status: RiskStatus; size?: 'sm' | 'md' }) {
  const r = RISK[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-bold ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'} ${r.cls}`}>
      <span className="size-2 rounded-full bg-current" aria-hidden />
      {r.label}
    </span>
  );
}

export const riskLabel = (s: RiskStatus) => RISK[s].label;

export const LEVEL_BAR: Record<MemberLoad['level'], string> = { ok: 'bg-ok', near: 'bg-near-bar', over: 'bg-over' };
export const LEVEL_TEXT: Record<MemberLoad['level'], string> = { ok: 'text-ok', near: 'text-near', over: 'text-over' };

/** "64%" or "No time left" — never Infinity. */
export function loadPercent(l: MemberLoad): string {
  if (!Number.isFinite(l.ratio)) return 'No time left';
  return `${Math.round(l.ratio * 100)}%`;
}

export const hours = (h: number) => `${Math.round(h * 10) / 10}h`;

export function Sheet({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`bg-sheet border border-line rounded-2xl ${className}`}>{children}</section>;
}

export const inputCls =
  'w-full rounded-lg border border-line bg-sheet px-3 py-2 text-ink placeholder:text-ink-soft/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';
