import DiagramCanvas, { type EdgeSpec } from "./DiagramCanvas";

const features = ["Audit", "Strategy", "Technical optimization", "Content", "Authority building", "Measurement"];
const edges: EdgeSpec[] = features.slice(0, -1).map((_, i) => ({ id: `f${i}`, from: `f${i}`, to: `f${i + 1}` }));

/** Shared scope of every execution engagement, as a connected sequence. */
export default function FeatureStrip() {
  return (
    <div className="panel-diagram px-5 py-6 sm:px-6">
      <DiagramCanvas edges={edges} className="strip-d">
        <ol className="strip-list" aria-label="Included in every execution engagement">
          {features.map((f, i) => (
            <li
              key={f}
              data-node={`f${i}`}
              className="d-node flex min-h-[48px] items-center justify-center px-3 py-2 text-center text-[13px] leading-[1.3] text-fg-2"
            >
              {f}
            </li>
          ))}
        </ol>
      </DiagramCanvas>
    </div>
  );
}
