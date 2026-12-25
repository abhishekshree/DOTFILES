# Color Palette & Brand Style

Use color to encode meaning, not to decorate. This palette is a starting point; choose a small set that fits the topic and keep each meaning stable across the deck. Pair color with a label, shape, or line style so meaning survives grayscale and color-vision differences.

---

## Shape Colors (Semantic)

Colors encode meaning, not decoration. Each semantic purpose has a fill/stroke pair.

| Semantic Purpose | Fill | Stroke |
|------------------|------|--------|
| Primary/Neutral | `#3b82f6` | `#1e3a5f` |
| Secondary | `#60a5fa` | `#1e3a5f` |
| Tertiary | `#93c5fd` | `#1e3a5f` |
| Start/Trigger | `#fed7aa` | `#c2410c` |
| End/Success | `#a7f3d0` | `#047857` |
| Warning/Reset | `#fee2e2` | `#dc2626` |
| Decision | `#fef3c7` | `#b45309` |
| AI/LLM | `#ddd6fe` | `#6d28d9` |
| Inactive/Disabled | `#dbeafe` | `#1e40af` (use dashed stroke) |
| Error | `#fecaca` | `#b91c1c` |

Pair a darker stroke with a lighter fill for contrast. Use neutral ink for most structure and reserve saturated colors for the parts the viewer should notice. Avoid giving every node a different color without a semantic reason.

## Line and Arrow Language

| Style | Meaning | Typical use |
|-------|---------|-------------|
| Solid line or arrow | Direct, active, or established | Data flow, sequence, dependency, observed relationship |
| Dashed line or arrow | Proposed, optional, indirect, or uncertain | Hypothesis, future step, fallback, caveat |
| Dotted line | Loose association or boundary | Context, grouping edge, weak connection |

Use arrowheads to make direction explicit. A single end arrow means one-way flow; arrowheads at both ends mean mutual influence or exchange. Use a plain line for structure without direction. Add a short edge label when the relationship is not obvious. If a diagram uses more than one line meaning, include a compact legend.

---

## Text Colors (Hierarchy)

Use color on free-floating text to create visual hierarchy without containers.

| Level | Color | Use For |
|-------|-------|---------|
| Title | `#1e40af` | Section headings, major labels |
| Subtitle | `#3b82f6` | Subheadings, secondary labels |
| Body/Detail | `#64748b` | Descriptions, annotations, metadata |
| On light fills | `#374151` | Text inside light-colored shapes |
| On dark fills | `#ffffff` | Text inside dark-colored shapes |

---

## Evidence Artifact Colors

Used for code snippets, data examples, and other concrete evidence inside technical diagrams.

| Artifact | Background | Text Color |
|----------|-----------|------------|
| Code snippet | `#1e293b` | Syntax-colored (language-appropriate) |
| JSON/data example | `#1e293b` | `#22c55e` (green) |

---

## Default Stroke & Line Colors

| Element | Color |
|---------|-------|
| Arrows | Use the stroke color of the source element's semantic purpose |
| Structural lines (dividers, trees, timelines) | Primary stroke (`#1e3a5f`) or Slate (`#64748b`) |
| Marker dots (fill + stroke) | Primary fill (`#3b82f6`) |

---

## Background

| Property | Value |
|----------|-------|
| Canvas background | `#ffffff` |
