/**
 * Illustrative example: the share of tasks an agent completes on its own
 * grows week by week as it proves reliable; the rest go to a person for
 * approval. Numbers are fictional and labeled as such.
 */
const autonomous = [10, 14, 21, 29, 38, 46, 54, 61, 67, 72, 76, 79];

const W = 520;
const H = 230;
const pad = { l: 48, r: 12, t: 12, b: 34 };
const x = (i: number) => pad.l + (i / (autonomous.length - 1)) * (W - pad.l - pad.r);
const y = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

export default function AutonomyChart() {
  const review = autonomous.map((v) => 100 - v);
  const area = `${line(autonomous)} L${x(autonomous.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const last = autonomous.length - 1;
  return (
    <div className="panel-diagram p-5 sm:p-8">
      <ul className="mb-5 flex flex-wrap gap-x-6 gap-y-2" aria-hidden="true">
        <li className="flex items-center gap-2 text-[12px] text-fg-2">
          <span className="h-[2px] w-4 rounded-full bg-[#D9D9D9]" />
          Done by the agent on its own
        </li>
        <li className="flex items-center gap-2 text-[12px] text-fg-2">
          <span className="h-0 w-4 border-t border-dashed border-[#8A8A8A]" />
          Sent to a person for approval
        </li>
      </ul>
      <div
        className="bar-anim"
        role="img"
        aria-label={`Illustrative example over 12 weeks. The share of tasks the agent completes on its own rises from ${autonomous[0]}% in week 1 to ${autonomous[last]}% in week 12, while the share sent to a person for approval falls from ${review[0]}% to ${review[last]}%.`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#242424" strokeWidth="1" />
              <text x={pad.l - 8} y={y(v) + 3.5} textAnchor="end" className="chart-tick">
                {v}%
              </text>
            </g>
          ))}
          {[0, 3, 7, 11].map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor={i === autonomous.length - 1 ? "end" : i === 0 ? "start" : "middle"} className="chart-tick">
              Week {i + 1}
            </text>
          ))}
          <path d={area} fill="rgba(217, 217, 217, 0.06)" className="area-fade" />
          <path
            d={line(review)}
            fill="none"
            stroke="#8A8A8A"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className="area-fade"
          />
          <path d={line(autonomous)} fill="none" stroke="#D9D9D9" strokeWidth="2" pathLength={1} className="line-draw" />
          <circle cx={x(last)} cy={y(autonomous[last])} r="3.5" fill="var(--brand-accent)" className="area-fade" />
        </svg>
      </div>
      <div className="mt-6 border-t border-line pt-6">
        <p className="t-h3 text-fg">More independence, earned week by week.</p>
        <p className="t-caption mt-1.5 text-fg-muted">
          Illustrative example, not client data. How fast autonomy grows depends on the task and the stakes.
        </p>
      </div>
    </div>
  );
}
