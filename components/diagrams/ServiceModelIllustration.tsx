import SvgPlayer from "./SvgPlayer";

type Variant = "learn" | "guide" | "execute";

const NODE = { fill: "#161616", stroke: "#353535" };

function Node({
  x,
  y,
  w,
  h = 30,
  label,
  strong = false,
  index,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  strong?: boolean;
  index?: string;
}) {
  return (
    <g>
      <rect x={x + 0.5} y={y + 0.5} width={w} height={h} rx={6} fill={NODE.fill} stroke={strong ? "#8A8A8A" : NODE.stroke} />
      <text x={x + 10.5} y={y + h / 2 + 4.5} className="svg-label" fill={strong ? "#F2F2F2" : "#C4C4C4"}>
        {label}
      </text>
      {index && (
        <text x={x + w - 6} y={y + h / 2 + 4.5} textAnchor="end" className="svg-label" fill="#858585">
          {index}
        </text>
      )}
    </g>
  );
}

const line = { fill: "none", stroke: "#414141", strokeWidth: 1 } as const;

function Learn({ id }: { id: string }) {
  const mods = [
    { x: 22, y: 110, label: "Foundations", i: "01" },
    { x: 92, y: 68, label: "Application", i: "02" },
    { x: 162, y: 26, label: "Independence", i: "03" },
  ];
  return (
    <>
      {/* stacked layers behind each module */}
      {mods.map((m) => (
        <g key={`${m.label}-stack`}>
          <rect x={m.x + 8.5} y={m.y + 8.5} width={116} height={30} rx={6} fill="#0E0E0E" stroke="#262626" />
          <rect x={m.x + 4.5} y={m.y + 4.5} width={116} height={30} rx={6} fill="#121212" stroke="#2C2C2C" />
        </g>
      ))}
      {/* ascending connectors */}
      <path d="M44.5,110 V91 Q44.5,83.5 52,83.5 H92" {...line} markerEnd={`url(#${id}-a)`} />
      <path d="M114.5,68 V49 Q114.5,41.5 122,41.5 H162" {...line} markerEnd={`url(#${id}-a)`} />
      {mods.map((m, n) => (
        <Node key={m.label} x={m.x} y={m.y} w={116} label={m.label} index={m.i} strong={n === 2} />
      ))}
    </>
  );
}

function Guide({ id }: { id: string }) {
  const kids = [
    { y: 16, label: "Research" },
    { y: 65, label: "Priorities" },
    { y: 114, label: "Execution plan" },
  ];
  return (
    <>
      {kids.map((k) => {
        const ty = k.y + 15.5;
        const d =
          Math.abs(ty - 80.5) < 1
            ? "M124,80.5 H176"
            : `M124,80.5 H144.5 ${ty < 80.5 ? `V${ty + 8} Q144.5,${ty} 152.5,${ty}` : `V${ty - 8} Q144.5,${ty} 152.5,${ty}`} H176`;
        return <path key={k.label} d={d} {...line} markerEnd={`url(#${id}-a)`} />;
      })}
      <g>
        <rect x={18.5} y={60.5} width={105} height={40} rx={6} fill="#181818" stroke="#8A8A8A" />
        <rect x={22.5} y={64.5} width={97} height={32} rx={4} fill="none" stroke="#2A2A2A" />
        <text x={71} y={85} textAnchor="middle" className="svg-label" fill="#F2F2F2">
          Strategy
        </text>
      </g>
      {kids.map((k) => (
        <Node key={k.label} x={176} y={k.y} w={114} label={k.label} />
      ))}
    </>
  );
}

function Execute({ id }: { id: string }) {
  const loop = "M78,37 H218 Q222,37 222,41 V119 Q222,123 218,123 H82 Q78,123 78,119 V41 Q78,37 82,37 Z";
  return (
    <>
      <path d="M126,37.5 H174" {...line} markerEnd={`url(#${id}-a)`} />
      <path d="M222.5,52 V108" {...line} markerEnd={`url(#${id}-a)`} />
      <path d="M174,123.5 H126" {...line} markerEnd={`url(#${id}-a)`} />
      <path d="M78.5,108 V52" {...line} strokeDasharray="2 3" markerEnd={`url(#${id}-a)`} />
      <text x={86} y={84} className="svg-label" fill="#858585">
        repeat
      </text>
      <circle r={1.5} fill="#D9D9D9" className="svg-signal">
        <animateMotion dur="8s" repeatCount="indefinite" path={loop} />
      </circle>
      <Node x={30} y={22} w={96} label="Audit" />
      <Node x={174} y={22} w={96} label="Strategy" />
      <Node x={174} y={108} w={96} label="Execution" />
      <Node x={30} y={108} w={96} label="Measurement" strong />
    </>
  );
}

const descriptions: Record<Variant, string> = {
  learn: "Three stacked learning modules connected by an ascending path: Foundations, Application, Independence.",
  guide: "A central Strategy node connected to Research, Priorities and Execution plan.",
  execute: "A repeating workflow: Audit, Strategy, Execution and Measurement, which returns to Audit.",
};

export default function ServiceModelIllustration({ variant }: { variant: Variant }) {
  const id = `svc-${variant}`;
  return (
    <div className="panel-illustration tech-grid flex h-[160px] items-center justify-center">
      <SvgPlayer
        viewBox="0 0 300 160"
        width="100%"
        height="160"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={descriptions[variant]}
        className="max-w-[300px]"
      >
        <defs>
          <marker id={`${id}-a`} viewBox="0 0 5 5" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto" markerUnits="userSpaceOnUse">
            <path d="M0,0 L5,2.5 L0,5 z" fill="#414141" />
          </marker>
        </defs>
        {variant === "learn" && <Learn id={id} />}
        {variant === "guide" && <Guide id={id} />}
        {variant === "execute" && <Execute id={id} />}
      </SvgPlayer>
    </div>
  );
}
