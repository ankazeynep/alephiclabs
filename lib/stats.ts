export type StatChart =
  | { kind: "share"; value: number }
  | {
      kind: "compare";
      max: number;
      unit: string;
      rows: { label: string; value: number; emphasis: boolean }[];
    };

export const marketStats: {
  figure: string;
  text: string;
  source: string;
  url: string;
  chart: StatChart;
  chartLabel: string;
}[] = [
  {
    figure: "52%",
    text: "of US consumers used AI to find a local business within a 30-day period.",
    source: "SOCi, 2026 Local Discovery Index",
    url: "https://www.soci.ai/insights/local-discovery-index/",
    chart: { kind: "share", value: 52 },
    chartLabel: "52 percent of 100 percent",
  },
  {
    figure: "51%",
    text: "of US consumers used AI-powered tools to help them shop in the past month.",
    source: "NielsenIQ, September 2026",
    url: "https://nielseniq.com/global/en/news-center/2026/majority-of-u-s-consumers-now-use-ai-to-shop-niq-finds/",
    chart: { kind: "share", value: 51 },
    chartLabel: "51 percent of 100 percent",
  },
  {
    figure: "84%",
    text: "of surveyed B2B SaaS CMOs use AI to discover software vendors, up from 24% in 2025.",
    source: "Wynter, January 2026",
    url: "https://wynter.com/research/how-b2b-saas-cmos-buy-software",
    chart: {
      kind: "compare",
      max: 100,
      unit: "%",
      rows: [
        { label: "2025", value: 24, emphasis: false },
        { label: "2026", value: 84, emphasis: true },
      ],
    },
    chartLabel: "24 percent in 2025 compared with 84 percent in 2026",
  },
  {
    figure: "83% more",
    text: "revenue per visit from AI-referred visitors to US retail websites compared with non-AI visitors in September 2026.",
    source: "Adobe Analytics, 2026",
    url: "https://business.adobe.com/uk/blog/ai-traffic-higher-revenue-per-visit-retail-holiday",
    chart: {
      kind: "compare",
      max: 183,
      unit: "",
      rows: [
        { label: "Non-AI", value: 100, emphasis: false },
        { label: "AI-referred", value: 183, emphasis: true },
      ],
    },
    chartLabel: "Revenue per visit indexed: non-AI 100, AI-referred 183",
  },
];
