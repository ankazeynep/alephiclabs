/**
 * Illustrative example: how a monthly budget split shifts toward the channels
 * that bring customers at the lowest cost, and what that does to the cost per
 * customer. Numbers are fictional and labeled as such.
 */
const channels = [
  { label: "Google Ads", color: "#D9D9D9" },
  { label: "Meta Ads", color: "#8A8A8A" },
  { label: "LinkedIn Ads", color: "#5A5A5A" },
  { label: "TikTok Ads", color: "#3A3A3A" },
];

const months = [
  { label: "Month 1", split: [25, 25, 25, 25], cost: 142 },
  { label: "Month 2", split: [32, 30, 22, 16], cost: 121 },
  { label: "Month 3", split: [39, 32, 19, 10], cost: 101 },
  { label: "Month 4", split: [44, 31, 17, 8], cost: 86 },
];

const usd = (n: number) => `$${n}`;

export default function BudgetShiftChart() {
  const first = months[0].cost;
  const last = months[months.length - 1].cost;
  const drop = Math.round((1 - last / first) * 100);
  return (
    <div className="panel-diagram p-5 sm:p-8">
      <ul className="mb-6 flex flex-wrap gap-x-5 gap-y-2" aria-hidden="true">
        {channels.map((c) => (
          <li key={c.label} className="flex items-center gap-2 text-[12px] text-fg-2">
            <span className="h-[8px] w-[8px] rounded-[2px]" style={{ background: c.color }} />
            {c.label}
          </li>
        ))}
      </ul>
      <div
        className="bar-anim"
        role="img"
        aria-label={`Illustrative example. ${months
          .map(
            (m) =>
              `${m.label}: ${m.split.map((v, i) => `${channels[i].label} ${v}%`).join(", ")}; cost per new customer ${usd(m.cost)}`,
          )
          .join(". ")}.`}
      >
        <div className="mb-2 grid grid-cols-[60px_minmax(0,1fr)_84px] gap-3" aria-hidden="true">
          <span />
          <span className="d-label text-fg-3">Budget split</span>
          <span className="d-label whitespace-nowrap text-right text-fg-3">Per customer</span>
        </div>
        <ol className="space-y-3.5" aria-hidden="true">
          {months.map((m, row) => {
            let left = 0;
            return (
              <li key={m.label} className="grid grid-cols-[60px_minmax(0,1fr)_84px] items-center gap-3">
                <span className="t-label text-fg-muted">{m.label}</span>
                <span className="relative block h-[14px] overflow-hidden rounded-[3px] bg-[#161616]">
                  {m.split.map((v, i) => {
                    const start = left;
                    left += v;
                    return (
                      <span
                        key={i}
                        className="bar-fill absolute inset-y-0 border-r border-[#0d0d0d]"
                        style={{
                          left: `${start}%`,
                          width: `${v}%`,
                          background: channels[i].color,
                          transitionDelay: `${row * 90}ms`,
                        }}
                      />
                    );
                  })}
                </span>
                <span className={`t-label text-right text-[13px] ${row === months.length - 1 ? "text-fg" : "text-fg-2"}`}>
                  {usd(m.cost)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-8 border-t border-line pt-6">
        <p className="t-h3 text-fg">{drop}% lower cost per customer.</p>
        <p className="t-caption mt-1.5 text-fg-muted">
          Illustrative example, not client data. Same total budget each month, moved toward what performs.
        </p>
      </div>
    </div>
  );
}
