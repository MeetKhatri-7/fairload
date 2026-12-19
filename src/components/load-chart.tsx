import type { Member, MemberLoad } from '@/lib/types';
import { LEVEL_BAR, LEVEL_TEXT, loadPercent } from './ui';

const SCALE = 1.25; // the chart shows up to 125% so overload is visible above the 100% line
const pos = (ratio: number) => `${(Math.min(ratio, SCALE) / SCALE) * 100}%`;

/**
 * Everyone's load against their own free time, side by side.
 * The dashed line is 100% of a person's free time; the dotted line is the 85% warning level.
 */
export function LoadChart({ members, loads, height = 220, highlight }: { members: Member[]; loads: MemberLoad[]; height?: number; highlight?: Set<string> }) {
  const loadOf = new Map(loads.map((l) => [l.memberId, l]));
  return (
    <figure className="w-full" aria-label="Workload of each team member compared with their free time">
      <div className="relative" style={{ height }}>
        <div className="absolute inset-x-0 border-t-2 border-dashed border-over/60" style={{ bottom: pos(1) }}>
          <span className="absolute right-0 -top-5 text-xs text-over font-bold">100% of free time</span>
        </div>
        <div className="absolute inset-x-0 border-t border-dotted border-near-bar" style={{ bottom: pos(0.85) }}>
          <span className="absolute left-0 -top-5 text-xs text-near">85%</span>
        </div>
        <div className="absolute inset-0 flex items-end justify-around gap-2 sm:gap-4 px-1">
          {members.map((m) => {
            const l = loadOf.get(m.id);
            if (!l) return null;
            const ratio = Number.isFinite(l.ratio) ? l.ratio : SCALE;
            return (
              <div key={m.id} className="flex-1 max-w-20 h-full flex flex-col justify-end">
                <div
                  className={`w-full rounded-t-md transition-[height] duration-700 ease-out ${LEVEL_BAR[l.level]} ${highlight?.has(m.id) ? 'ring-4 ring-mark' : ''}`}
                  style={{ height: ratio === 0 ? 2 : pos(ratio) }}
                  title={`${m.name}: ${l.assigned}h of ${l.capacity}h`}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex justify-around gap-2 sm:gap-4 px-1 mt-2 border-t border-ink/70 pt-2">
        {members.map((m) => {
          const l = loadOf.get(m.id);
          if (!l) return null;
          return (
            <figcaption key={m.id} className="flex-1 max-w-20 text-center leading-tight">
              <div className="font-bold text-sm truncate">{m.name}</div>
              <div className={`text-xs font-bold ${LEVEL_TEXT[l.level]}`}>{loadPercent(l)}</div>
            </figcaption>
          );
        })}
      </div>
    </figure>
  );
}
