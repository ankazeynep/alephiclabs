import DiagramCanvas, { type EdgeSpec } from "./DiagramCanvas";

export const curriculum = [
  {
    stage: "Understand",
    items: [
      "Foundations of GEO, AEO and SEO",
      "How AI Search and Answer Engines Work",
      "The GEO & AEO Platform Ecosystem",
    ],
  },
  {
    stage: "Build",
    items: [
      "Audience Intelligence and Generative Search Behavior",
      "Technical Foundations for GEO & AEO",
      "Content Engineering for AEO",
    ],
  },
  {
    stage: "Strengthen",
    items: [
      "Content Engineering for GEO",
      "Entity Optimization and Brand Representation",
      "Authority, Credibility and Off-Site GEO",
    ],
  },
  {
    stage: "Validate",
    items: [
      "GEO & AEO Auditing and Competitive Intelligence",
      "GEO & AEO Performance Measurement",
      "GEO & AEO Experimentation and Validation",
    ],
  },
  {
    stage: "Execute",
    items: [
      "GEO & AEO Strategy Development and Execution",
      "Tools, Workflows and Operationalization",
      "Risks, Anti-Patterns and Ethical Considerations",
    ],
  },
];

const edges: EdgeSpec[] = [0, 1, 2, 3].map((i) => ({ id: `r${i}`, from: `r${i}`, to: `r${i + 1}` }));
const compactEdges: EdgeSpec[] = [0, 1, 2, 3].map((i) => ({
  id: `b${i}`,
  from: `b${i}`,
  to: `b${i + 1}`,
  fromSide: "bottom",
  toSide: "top",
}));

export default function LearningRoadmap() {
  return (
    <DiagramCanvas edges={edges} compactEdges={compactEdges} compactBelow={900} draw className="road-d">
      <ol className="road-list">
        {curriculum.map((c, i) => (
          <li key={c.stage} className="road-item">
            <span data-node={`b${i}`} className="road-badge d-label text-fg" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div data-node={`r${i}`} className="d-node road-module p-4">
              <p className="road-num d-label text-fg-3">
                <span className="sr-only">Stage </span>
                {String(i + 1).padStart(2, "0")}
              </p>
              <h4 className="t-h4 mt-1">{c.stage}</h4>
              <ul className="mt-3 space-y-2.5">
                {c.items.map((item) => (
                  <li key={item} className="flex gap-2 text-[13px] leading-[1.45] text-fg-2">
                    <span aria-hidden="true" className="mt-[8px] h-px w-2 flex-none bg-fg-3" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </DiagramCanvas>
  );
}
