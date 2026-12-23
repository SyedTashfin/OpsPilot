# OpsPilot direction

An incident investigation is a working engineering report, not a SaaS dashboard. The source of this design is Syed's own https://ai.syedtashfin.com/ coaching system and its Hermes anti-ai-slop-design directive. The prior generic pale-grey dashboard, blue accents, boxed metrics and icon tile are deliberately removed.

White paper, #16181a ink, #5f6367 secondary text, #e4e5e6 hairlines, one #f2c14e marker. Barlow Condensed (500/600/700) for headings and figures, Instrument Sans (400–600) for reading and controls. Exact existing coaching-site WOFF2 assets are reproduced with the corresponding upstream SIL OFL licences. No rounded decoration, colour-coded state, shadow, gradient, decorative icon or remote font. Structure comes from white space, type and hairlines.

The first view names the detected incident, displays actual aggregated p95 min/max/mean and sample count from the recorded query, and offers investigation actions. The chart compares minimum with maximum; it deliberately does not imply a time series. The source report, evidence, tables, filters, timeline and API-powered local mode remain functional; hosted mode is still explicitly recorded and read-only.
