---
name: create-folio
description: Convert a research paper, PDF, manuscript or arXiv link into an interactive Folio reading with the original typography, synchronized source passages, results, definitions and references. Use for requests to make a Folio or a guided interactive paper reader.
---

# Create Folio

Create a complete local edition. Use the bundled reader, fonts, KaTeX and stylesheet unchanged for the layout. Keep the cover, header order, split view, vermilion thread, overlays, keyboard navigation and grouped progress bar. The original paper and earlier editions stay intact.

Use the navigation’s sans serif for author names, the “Abstract” heading, scroll hints, labels, table headings and figure labels that previously used small caps. Set the entire location line above each scene title (for example, “§2.1 · Equation (14)”) in regular, upright sans serif. Keep titles and body text in serif and preserve the math fonts.

## Read and map the source

Resolve the requested version. Use the supplied PDF or obtain the corresponding PDF. For editable manuscripts, compile or print a faithful PDF when necessary and identify generated pagination. Read the entire paper, including figures, appendices and bibliography. Verify notation and data against the rendered pages. OCR scanned pages when necessary, keeping the original images for display.

Set S to the absolute directory containing this SKILL.md. Use Python with PyMuPDF, or run the helper through uv as below. Keep working files outside the output folder.

```sh
uv run --with pymupdf python "$S/scripts/folio.py" paper.pdf > lines.txt
uv run --with pymupdf python "$S/scripts/folio.py" paper.pdf edition.json activation-thresholds
```

The first command gives one-based page indices and line rectangles from the upper left, scaled to width 612 on every page. Use these coordinates throughout. For the second command, replace `activation-thresholds` with a short, descriptive folder name based on the paper title. Use lowercase words separated by hyphens. The builder creates that folder with `folio.html` and all its assets. If the folder exists, choose a fresh name, for example by appending the paper version. [Read the edition format](edition.md) before writing the JSON.

## Back arrow

If the user asks for a back arrow, append `--back-arrow` to the build command. This adds a top-left ← linking to `../index.html`, the collection page one folder above the folio. Check that the link opens the collection. Omit the arrow by default or use `--no-back-arrow` when the user asks to leave it out.

## Write the reading

- Write the prelude as described below. A reader who stops there should know what the paper proves.
- Make the scenes feel like an excellent talk. Assume a master's student who reads only the slides and will not open the paper. Say what a good speaker would say at the blackboard, put the main ideas first and leave routine details to the paper. The deck should be a distilled miniature of the paper, beautiful to read. [Four scenes of a finished folio](examples/reading.json), with its titles and groups, show the level, the flow and the markup.
- Do not follow the paper closely. Choose the order in which a listener would discover the argument. The reader visits scenes in the order of their passages, so when you move an idea, choose passages that still run forwards through the paper.
- A highlight only shows roughly which part of the paper a scene covers, so that the reader can look up details there. It may be a large block or a whole section, also over several pages (`toPage`).
- Use at most 20 scenes, usually 15 to 18. Fewer, fuller scenes are better than many thin ones. Let a scene be as long as its idea needs, as long as it does not scroll at 1440×900 with its question closed. Group the scenes into short named parts.
- Open the first scene after the prelude gently, with a little history or motivation. Why should anyone care? Then state the main theorem and what it gives.
- Connect the scenes. Each should follow from the one before, often by answering a question raised there. Say where the argument stands when it turns.
- State a result before you prove it, also when the highlighted passage is only the proof.
- Before a long proof, give the proof strategy, usually in a scene and group of that name: what we look for, why finding it is enough, and the main steps in plain words. Later scenes should refer back to it, and the last one should sum up the whole argument.
- The deck as a whole must be self-contained. Explain each notion when it first appears and restate results in the notation of the folio. Single scenes may build on earlier ones.
- State the main theorems and key corollaries in boxes, with every hypothesis. Not every scene needs a box. Break up long stretches of general talk with a precise statement, a displayed formula or a worked case.
- Write proofs as ordinary paragraphs, starting with *Proof.* in italics as in LaTeX when you give a full one. Otherwise explain the idea and say what is left out or quoted. Keep numbered steps for one or two scenes at most.
- Keep the reader's effort low. Justify each claim at once or say where it will be justified. Use little notation, define it before use and recall distant definitions. Use := for definitions and `\mathrm` for named functions. Avoid jargon and vague words. Follow the project’s writing guide when there is one.
- Take care over the typography. Put important formulas on their own line, keep paragraphs short and avoid a last line of one word.
- Preserve the source's meaning, numbering, hypotheses, units and uncertainty. Distinguish an illustrative example from reported evidence, and do not attribute your own examples to the authors. Never promote an association to a causal claim.
- Populate `results` with precise statements and plain explanations in source order. For empirical or qualitative papers use actual findings with their scope and evidence. Keep unnumbered findings descriptive. Populate Definitions with the paper's meanings and useful aliases. Map symbols locally when their meaning changes.
- Include the complete bibliography. Explain how each work enters this paper and link citations where used. Use the actual printed passage for each result.

## Record how the results depend on each other

The Dependencies panel shows the results as a graph, with no list beside it. An arrow runs from a result to each result whose proof cites it. Fill in `name`, `uses` and `terms` for the results as described in the edition format.

- Take the arrows from the printed proofs. Read every proof on the rendered page, including proofs placed later or in an appendix, because text extraction drops citations inside or next to displays. Record what the proof cites, also when it only adapts another proof ("the proof of Lemma 3 applies"). Do not add arrows for shared themes, order of presentation, or remarks that compare two results.
- List direct citations only. The reader traces indirect ones.
- Use `terms` for definitions that a statement is phrased in. These links appear only for the selected result.
- If a proof goes through a lemma missing from `results`, add that lemma, so that the chain has no gaps.
- For papers without proofs, use arrows only where the paper explicitly derives one finding from another. If it never does, leave `uses` out and the menu has no Dependencies entry.

## Make the prelude

Keep the title, authors and abstract in view on the left. Copy the abstract word for word into `cover.abstract`, checking the rendered page and undoing line-break hyphens. If the paper has none, write a short summary and say so in the report.

**Write a miniature argument.** On the right, take one concrete example through three panes in `cover.story`. Draft the titles first. Read together, they should tell the story even to someone who skips the abstract. A useful pattern is

1. **Ask a question the reader can take a guess at.** Show why the answer was elusive. A surprising contrast, a failed prediction or a verified historical detail can make the gap between what was known and what was missing vivid.
2. **Name the move that unlocks it.** Give the general result in the paper’s own terms, with the essential hypotheses and a live result label. Explain the crucial technical term in the same breath. End by putting the example into the reader’s hands.
3. **Answer the opening question in the title.** Show the decisive inference. If space permits, widen the view with a striking consequence or a glimpse of how the proof works. Distinguish the paper’s contribution from earlier results it uses.

For example, “Is $e+\pi$ irrational?” → “Count the exponentials too.” → “And $e+\pi$ is irrational.” The middle pane explains the guarantee for $m$ inputs and their exponentials, then invites the reader to try $1$ and $i\pi$. Of the four numbers, $1$ and $-1$ are algebraic, so the independent pair must be $e$ and $i\pi$. This is the step to show. Keep each caption to a short paragraph. Cut background before cutting the reasoning. For empirical work, let the question lead to the comparison and then to the measured effect with its uncertainty.

**Design a visual for this paper.** Give the first pane a striking, legible image between the title and caption. Ask what the reader should recognise again in the last pane. Draw those objects generously, using detail drawn from the subject itself. Keep their identities clear through position, colour or shape. When a table comes to mind, ask whether the reader needs to look up values or follow a transformation. For the latter, let the objects move into the argument.

In the [worked example](examples/panes.js), the digits of $e$ and $\pi$ encircle the two terms of the sum. The same symbols slide into two exponential maps, then reunite in the conclusion. Reuse the continuity and navigation. Invent a visual language suited to the new paper. A carefully set equation or a still illustration can carry the whole idea.

- Implement `figuresByKey.cover` in `figures.js`. For a continuous figure, keep one SVG across panes and change its state with the caption. Give each state an accessible description. See “Make figures look professional” below.
- Drive changes only by reader input. Check forward and backward transitions, including direct jumps with the dots. Each resting state should explain itself with motion disabled.
- Check the opening composition and all three captions at desktop and phone sizes. Keep the figure steady when titles wrap. Leave room for the longest caption, dots and cue. Verify plotted values and labels against the paper at every step.

## Offer a few questions

An `aside` is a short underlined question inside the text that opens its answer in place. Use it mainly for toy examples worked out with small numbers, and sometimes for the step a careful reader would stop at. Keep it discreet, without a label such as “Example” or “Remark”, and do not collect questions in a list at the foot of a scene.

- At most one in a scene, and in no more than about half of the scenes.
- Ask what a curious reader would ask: “What goes wrong at degree four?”, “Can two small networks agree?”, “What does a wrong guess look like?”. Avoid “More details” or “Proof”.
- Keep the answer to two to four sentences and at most one display. It must stand alone, since nobody has to open the others.
- The scene must read completely without it. Never hide a hypothesis or a needed step there.
- Compute every number in a toy example with a script.

## Choose figures sparingly

Inside the scenes, default to text. Use motion only when the reader learns something specific by watching a quantity change, a construction unfold or an invariant persist. Identify the varying quantity and the inference first. If prose, a formula, a table or a still communicates it equally well, use that. Keep the argument understandable without motion. Avoid decorative loops and unrelated examples. A figure that repeats what the text already says is redundant, so leave it out. One to three good figures in a folio are enough, and none is better than an awkward one.

### Make figures look professional

A figure should look as if it came from a well-made textbook, not from a generated web page. `figuresByKey.roots` in the [worked example](examples/panes.js) shows the style.

- Draw in SVG with thin lines, faint axes and red for the one thing to look at. No boxes, gradients, shadows or glow.
- Set mathematical labels with KaTeX, close to what they name and clear of every line. Scope the label styles so that they do not reach inside the KaTeX markup.
- Choose example values with simple names, and open on a state that already shows the idea.
- For choices, use a quiet row of words or numbers instead of a browser slider or boxed buttons. Put the result in a one-line serif caption, never in a monospace readout.

## Look at every slide

Do this whenever the folio is finished, without being asked, and again after any later change. A clean run of the check script is not enough, since it cannot see most of these faults.

Take screenshots of the whole deck at 1440×900 and 390×844 with `scripts/check.mjs` from the improve-folio skill, installed next to this one (its section “Check” gives the commands). The two sizes can run at the same time with separate output folders. If the skill is missing, use any browser. Open the desktop screenshot of every slide at full size, including the three panes of the prelude and each opened question. Contact sheets are too small to judge type, but show whether the deck looks like one piece. They are enough for the phone, unless something looks off. On each slide check

- **Typography.** Running text has one size and colour. No last line of a single word or formula, no bracket or punctuation mark separated from what it belongs to, no title with one word on its second line. Inline formulas do not look larger than the text or break awkwardly, and long ones are displayed. Quotation marks, dashes, minus signs and named functions are set properly.
- **Capitals.** Titles, panes, questions, group names and labels are in sentence case, with capitals for proper names and for numbered results such as “Theorem 1.1”. Every sentence starts with a capital, also after a display, while a sentence that continues after a display does not. The same term is written the same way throughout.
- **Layout.** Margins and the space around displays, boxes and figures are even. Nothing is clipped, crowded, overlapping or lost in empty space. Paragraphs are short enough that the slide does not look like a wall of text, and the important formula or statement catches the eye first.
- **Visuals.** Each one belongs to the story at that point, and the text leads into it. Labels are legible and clear of the lines, and an animation ends on a complete still. Remove a visual that interrupts. Where several slides of plain text follow each other, ask whether a figure or short animation would show something the prose cannot, and add it only then.

Fix what you find, by rewording, splitting a paragraph, displaying a formula or wrapping a short phrase in `<span class="nw">…</span>`. Then take new screenshots of the changed slides and look again, until a full pass finds nothing. Would you be happy to see each slide printed in a beautifully made book? Say in the report what you corrected and what you could not check.

## Verify and deliver

Keep the bundled scrolling, scene transitions and red line. The reader changes scenes when a passage comes level with the title of its scene, so the line between them starts out straight:

- Every passage is a stop. Scrolling down, the paper is caught as the first line of a passage nears the height of its title, glides to rest there and brings in the scene. Scrolling up, it is caught at the end of the previous passage. Until then the present scene stays, even across long unmarked stretches.
- A stop cannot be scrolled past. It holds until the scene has arrived and the line is drawn, and it absorbs the leftover momentum of a flick, so one flick moves at most one passage. Original has no stops.
- Arrow keys, clicks and the progress bar bring the paper to rest with the passage level with the title, so the line is straight there too.
- Between neighbouring passages the line glides along with the highlight. When the old line points up or down to a passage that has left the pane, or the next passage is far off, the old line first fades away slowly and only then is the new one drawn. The two never overlap.
- The pace is set by `HOLD`, `DRAW` and `FADE` at the top of `folio.js`, in milliseconds. Keep them at 1000 unless the user asks for another pace.

Check this by scrolling through the whole paper in both directions, over each pane, with slow scrolls and hard flicks, and by reversing direction between stops. Every scene should appear, in the order of its passages in the paper. A bend of a few lines is normal where passages are very short or close together. Where it is larger, or a scene flashes by, look for passages that overlap or start too close together. Check also that the line points toward an offscreen passage and that a long scene can scroll to its end. With reduced motion enabled, jumps should be immediate.

Open **Original**. Only the paper and a small Close button in the top right corner should be visible, with no top or bottom bar. Check that Close and Escape both return to the reading with a brief fade. Open it again and click the orange highlight. The paper should shrink back into its pane over 420 ms, keeping the passage in view beside its scene. Scroll to another passage and repeat. Check that dragging scrolls the paper and that reduced motion makes the return instant.

Open the new folder’s `folio.html` in a browser. Check the three panes of the prelude by scrolling, swiping, arrow keys and dots, that the abstract matches the paper and can be read in full (a very long one scrolls by itself), that nothing moves until the reader scrolls, points or chooses, and that the text and figure fit at 1440×900, 1512×860, 1280×720 and 390×844, every question that opens in place, each scene and highlighted passage, spine, back navigation, previews and jumps from result labels, Dependencies, Definitions, References, Original and PDF. The menu has no Outline entry. Original must also work from the cover, where it opens the paper at page 1 and Close returns to the cover. Open Dependencies, compare every arrow with the proof it comes from, and check that no name is cut off. Verify that Dependencies, Definitions and References each have a working Close button in the original muted monospace style, with no border or background, and fade briefly back to the reading when closed, or close at once with reduced motion. Escape should leave these panels open. Check math, loaded fonts, narrow screens, reduced motion and console errors. Compare numbers and citations to the source. Fix issues before delivery, then finish with “Look at every slide” above. Link the entry page and keep the entire folder together for offline use. When a portable artifact is needed, zip the folder. State any source or verification limitations.
