---
name: show-me
description: Show the user an idea with a visual explanation. For multi-step or dense topics, make an Excalidraw presentation with Back and Next controls.
---

# Show Me

Make the idea legible through the diagram itself. Prefer a full-screen, real Excalidraw presentation whenever the topic has structure, sequence, contrast, causes, evidence, or relationships. Use Excalidraw scene data and its renderer; do not draw a lookalike in SVG/CSS. Keep prose to short labels and callouts.

- Let the visual structure carry meaning: use frames and containers for groups or boundaries; boxes for stages/components; diamonds for decisions; circles for actors, states, or events; sticky notes/callouts for evidence, caveats, and insights; and spatial position for sequence, hierarchy, or comparison. Use freehand strokes when they clarify emphasis or a human sketch; keep alignment and spacing intentional.
- Make connectors precise. Use arrows for direction, causality, dependency, or data flow; choose start/end arrowheads to show one-way or two-way relationships. Route connectors around nodes, bind them to shapes where possible, and label ambiguous edges. Use plain lines for dividers and shared structure.
- Use line style as a second visual channel: solid for established/active/direct relationships; dashed for proposed, optional, indirect, or uncertain relationships; dotted for lightweight association or a boundary. Define a tiny legend when the distinction matters, and apply it consistently.
- Use color semantically and sparingly: assign distinct colors to meaningful categories, states, evidence, or risk; keep the same meaning across slides; maintain readable contrast. Do not rely on color alone—pair it with labels, shape, or line style. Follow `references/excalidraw-diagram/color-palette.md` as a starting palette, adapting it to the subject.
- One main claim or question per slide, but use as much of the canvas as the idea needs. Prefer a complete visual argument over an arbitrary small diagram. Use a short title, concise labels, and at most one brief takeaway; avoid explanatory paragraphs. Split only when a new step or view makes the story clearer.
- When code, commands, schemas, or diffs are part of the evidence, show the relevant complete snippet in a clearly labeled Excalidraw code panel. Preserve meaningful syntax and use a monospace font at readable presentation size; never abbreviate away the part needed to understand the claim. Mark invented API sketches as proposals and diffs as conceptual unless they come from a real source.
- For research presentations, make the deck a full visual version of the report: include the question and assumptions, research path and why, alternatives inspected, strongest evidence and counterevidence, uncertainty, and recommendation. Keep the same substantive claims as the accompanying chat report. Add slides when needed; don't compress the evidence into a teaser.
- Build slides for the full viewport, not inside a card. Balance the composition across the canvas, keep text readable at presentation size, and check for overlaps, crossing arrows, clipped labels, and excessive empty space. On narrow screens, reflow the scene or provide a mobile scene.
- For a multi-slide HTML presentation, provide visible Back/Next buttons, Left/Right keys, a slide count, and a fullscreen toggle. Each slide contains one Excalidraw scene. Start the presentation at the opening slide and make controls usable without obscuring the diagram.
- Use the files in `references/excalidraw-diagram/` for Excalidraw element data and rendering. The tested `exportToSvg` import is pinned to Excalidraw 0.17.6; do not use the broken unpinned esm.sh bundle. Reuse `assets/excalidraw-deck-template.html`. Save each scene as `.excalidraw` alongside the presentation when useful.
- Always launch finished HTML on a local Python HTTP server bound to `127.0.0.1` and give the user its URL. Keep the server running.
