import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { Risk } from '@/lib/types';
import { RiskPill } from '@/components/ui';

const STYLE = {
  'on-track': { icon: CheckCircle2, cls: 'border-ok/40 bg-ok-bg/60', text: 'text-ok' },
  'at-risk': { icon: AlertTriangle, cls: 'border-near-bar/50 bg-near-bg/70', text: 'text-near' },
  'will-miss': { icon: XCircle, cls: 'border-over/40 bg-over-bg/70', text: 'text-over' },
};

export function RiskBanner({ risk }: { risk: Risk }) {
  const s = STYLE[risk.status];
  const Icon = s.icon;
  return (
    <div className={`flex items-start gap-3 rounded-2xl border-2 p-4 ${s.cls}`} role="status" aria-live="polite">
      <Icon className={`${s.text} shrink-0 mt-0.5`} size={26} aria-hidden />
      <div>
        <RiskPill status={risk.status} />
        <p className="mt-1.5 font-bold">{risk.reason}</p>
      </div>
    </div>
  );
}
