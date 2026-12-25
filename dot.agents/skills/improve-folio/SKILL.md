---
name: improve-folio
description: Substantially improve an existing Folio (the interactive paper reader with folio.html, edition.js and figures.js, as made by create-folio) without changing the site around it. Rewrites the scenes to be clearer and more intuitive, sets worked examples as displayed mathematics, corrects errors against the paper, builds a three-pane prelude around one vivid example and a visual drawn from the paper, adds a few questions and toy examples that open in place, and keeps only a few quiet, purposeful figures or animations. Use whenever the user wants a folio, folio edition or its slides, scenes, text, figures or animations made better, clearer, more instructive, more intuitive, less cluttered or less distracting, even if they only say "improve the folio" or "fix the slides of this paper". Not for creating a folio from a paper; that is create-folio.
---

# Improve Folio

A folio sets the printed paper on the left and a sequence of scenes on the right. Your job is the scenes. The finished folio should feel like an excellent talk: a little motivation, the main results, the strategy of the proof, then the main ideas with the decisive calculations in full view. Assume a master's student who reads only the slides. The mathematics carries the page. Pictures and motion support it in a few places.

## What you may change

Scenes, figures and the links between results: `edition.js` (cover abstract, story, question, context and answer; scene titles, intro, formula, answer, takeaway, aside; `name`, `uses` and `terms` of the results) and `figures.js`. Apart from the reader update below, leave `folio.css`, `folio.js` and `folio.html` alone, and with them the fonts, top bar, progress bar, layout and transitions. Keep the reader’s design intact.

You may merge, split, reorder, retitle and regroup scenes when that gives a better talk, with at most 20 in the end. Page anchors (`page`, `from`, `toPage`, `to`) may grow to a large block or a whole section, but must still run forwards through the paper. Keep result ids and the bibliography unless one is wrong, and keep the keys of scenes whose figures stay. If the user asks only for a local fix, leave the structure alone. The check script will report the structural changes against the baseline. Make sure that each one is intended.

Older folios split the content differently, for example `folio-reading.js` and `folio-figures.js`. Read `folio.html` for the script list and work out which files hold content. If several folios exist, choose the one the user names; otherwise use the most recent and say which.

For a prelude-only request, limit edits to the requested cover text and artwork. Preserve hand edits outside that scope. Skip reader upgrades and checks of unrelated scenes.

### Update an older reader first

The current reader has a Dependencies panel that shows only the graph of results (formerly Results, with a list), no Outline in the menu, an Original view that shows only the paper and a Close button, a brief fade back to the reading when Original or a panel is closed, a prelude with the abstract beside a captioned Figure 1, questions that open in place, highlights that can run over several pages, styles for boxed statements and proofs, and scrolling that stops at every passage while the old red line fades and then the new one is drawn. A folio whose `folio.js` lacks any of `withAside`, `dependenciesOverlay`, `titlepage`, `passThread` or `lastPage` predates this. If it has an `edition.js`, copy `folio.js` and `folio.css` from the `assets` folder of the create-folio skill, installed next to this one, delete the `b-outline` button from `folio.html`, and replace its `b-results` button with `<button id="b-deps">Dependencies</button>`. Keep everything else in `folio.html`, including a back arrow. First compare the folio's two files with the bundled ones. If it has changes of its own, carry over by hand whichever of these features it lacks instead of overwriting them. Do the same for folios that split the content differently; they may have the features under other names, such as `folio-cover.js` for the prelude and `withAsides` for the questions. If create-folio is not installed, skip this and say so.

Do this before copying the baseline, so that the check script compares against the updated reader.

## 1. Read before writing

1. Copy the folio to a scratch directory as the baseline.
2. Read all of the edition text, `figures.js`, and enough of `folio.js` to know how scenes are built.
3. Read the paper in full (`pdftotext -layout paper.pdf`), not only the highlighted passages. Render a page to an image when a formula matters, because text extraction mangles fractions and exponents.
4. Follow the project’s writing guide and any applicable `CLAUDE.md`.
5. Run the check script below on the baseline and look at the screenshots.

Compare every formula, number and hypothesis in the folio with the paper as you go. Folios contain transcription errors. In one, the bound printed as 6k² − 7k + 1 − k(k−1)/A had become 6k² − 6k + 1 − k(k−1)/A, which no amount of nicer prose would have repaired.

## 2. Rewrite the scenes

Follow “Write the reading” in the create-folio skill. It describes the talk the scenes should give, and its [example](../create-folio/examples/reading.json) shows the level and the markup. In particular, do not follow the paper closely, box the main theorems and key corollaries, state a result before its proof, and give a proof strategy before every long proof. Plan the whole talk first, as a list of titles, before rewriting single scenes.

For each scene, ask what a reader would not see from the current text, and what smallest example would show it.

- **Pick one running example** small enough to compute by hand, preferably the paper's own, and return to it. The reader then recognises the objects and only the idea is new.
- **Put the concrete case before the general statement.** Six monomials listed out explain a binomial coefficient better than a sentence about distributing powers.
- **Show the calculation.** If the text says two things cancel, display the cancellation. If a matrix loses rank, display the matrix and the vector it kills. If a proof works backwards from a kernel vector, display that chain with numbers.
- **Give the reason, not just the step.** "Squaring fails because squares can be rotated" teaches more than "the determinant vanishes at two".
- **Use titles that state the point** of the scene.
- **Link the scenes.** The end of one should raise the question the next one answers.
- **Keep to the main ideas.** One idea per scene, as long as it needs. Break up general talk with a statement, a display or a worked case. Plain words, no hype, no jargon left undefined. If a scene needs scrolling at 1440×900 with its question closed, cut it or split it.

Keep hypotheses, quantifiers and uncertainty intact when simplifying. Where your example or explanation is not in the paper, do not attribute it to the authors. Verify every new number by computing it, with a script when it is not obvious by hand. If the paper itself seems inconsistent, say so carefully in the scene and report it to the user.

Text mechanics, which are easy to get wrong:

- In `intro` and `answer`, `$…$` is inline and `$$…$$` is a centred display. `formula` is bare TeX between the two, and `theorem` layout hides it, so put displays for theorem scenes inside the text.
- Neither `$…$` nor `$$…$$` may contain a dollar sign. Tables work as `\begin{array}{c|ccc}`. Use `\color{#b32b16}` sparingly to mark the entry that matters.
- Keep each paragraph or display on one source line. Keep citations such as `[24, 27]` and exact result labels such as `Lemma 4`, since the reader turns them into links.
- In `theorem` layout the figure comes before the text, and in `stack` layout it comes between intro and answer. Word any reference to it accordingly.
- `edition.js` is `const edition = {JSON};`. Edit it with a short Node script that loads the object, assigns the changed fields and writes it back with two-space indentation, so the diff shows only what you changed. Check first that an unedited round trip reproduces the file.

### Link the results

The graph in Dependencies draws an arrow from each result to every result whose proof cites it. In `edition.js`, `uses` lists the ids a result's proof cites, `terms` the definitions its statement is phrased in, and `name` is a label of at most 28 characters. Add them if they are missing, and check them against the paper if they are there. Read each proof on the rendered page, since text extraction drops citations near displays. List direct citations only, and add no arrow that the paper does not support. Uses may not be circular. If a proof goes through a lemma missing from the results, add that lemma with its page and position; the check script will report the new id as a change, which is expected. Leave `uses` out when the paper never derives one result from another.

### Write the prelude and the questions

Read “Make the prelude” in [create-folio](../create-folio/SKILL.md) and use its [edition format](../create-folio/edition.md). Keep the title, authors and verbatim abstract on the left. Review the existing right-hand panes before rewriting.

- Read just the three titles. Can you follow a concrete question through the key idea to its answer? Keep strong lines. Where the story skips a step, use the captions to explain what made the question hard, state the general result with its conditions, and show why it settles this example. Keep room for a surprising consequence or a glimpse of the proof.
- Compare the three pictures side by side. What can the reader recognise from the opening in the conclusion? Build on the best existing artwork. If a table hides a transformation, let the same objects move into place as the reader advances. The [Schanuel example](../create-folio/examples/panes.js) shows how to keep one SVG across panes. Choose imagery specific to this paper.
- Keep each state complete at rest. Only reader input should trigger motion. Remove unrelated side plots and automatic animation.

For questions inside the reading, follow “Offer a few questions” in create-folio.

- At most one question in a scene, in no more than about half of the scenes, preferably toy examples with small numbers. They stay discreet, inside the text and without labels. If there are more, remove the weakest. Add no other controls for depth or detail: the prelude is the gist, the scenes are the reading, and the questions go further.

## 3. Choose a few figures for the scenes after the prelude

Start with no figures. Add each one only when it helps explain the mathematics.

Draw a figure when the idea is spatial or structural and a formula would hide it. Good candidates:

- the standard picture of the central object, annotated with the paper's notation, such as a neural network with its matrices, layers and degrees;
- a surface or shape that makes a dimension or constraint visible, such as a cone of reachable points;
- a symmetry shown on the object it acts on.

Besides the prelude, one to three good figures in a folio are enough, and none is better than an awkward one. Remove any figure that repeats the text. Everything else is better as a display or a worked example. Charts of five numbers, bar charts, steppers through a proof and sliders that rescale a formula are usually a table or an equation in disguise.

Motion needs a second justification: something specific changes or stays fixed, and watching it is the point. Then:

- play once on arrival, then rest on a complete, meaningful still;
- take roughly 3 to 5 seconds, or up to about 10 for a slow tour of a shape;
- move one thing at a time, with no loops, pulses, counters or decorative movement;
- avoid control panels. Direct dragging is fine when it feels natural, and it should stop the automatic motion;
- show the final state at once when `reduce` is true.

Follow “Make figures look professional” in the create-folio skill. Build figures as inline SVG inside `.figure`, with the existing canvas hidden. A factory is `figuresByKey.key = (section, reduce) => ({activate(){…}, paint(now){…}})`. The reader calls `activate` each time the scene opens and `paint` on every frame while it is visible, so drive motion from `paint` and no timer needs cleaning up. A scene without a factory is set as text only. Match the house palette: ink `#17160f`, red `#b32b16` for the one thing to look at, blue `#36495f` for a second, muted `#6d665a`, hairlines `#c7bead`, paper `#faf7f0`. Set word labels such as "Input" in the site's sans serif, `var(--sans)`, and mathematics in `KaTeX_Main` with `KaTeX_Math` italic for variables. Give each SVG a `role="img"` and an `aria-label` that says what it shows.

## 4. Check

If the baseline supports it, check that clicking the orange highlight in **Original** still returns to the matching scene. Original should show only the paper and a small Close button. The paper should ease back into its pane over 420 ms, or return instantly with reduced motion. Dragging should still scroll the paper.

`scripts/check.mjs` opens every scene in Chromium, saves screenshots and contact sheets, and reports script errors, TeX errors, clipped formulas and scenes that scroll. It also steps through the prelude, opens every question, and tries Close and Escape in the Original view. With a baseline it also reports any change to the site files, scene order, anchors, results or references.

```sh
S="$HOME/.claude/skills/improve-folio"  # Adjust for other installations
mkdir -p "$SCRATCH/pw" && cd "$SCRATCH/pw" && npm init -y >/dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i playwright-core
node "$S/scripts/check.mjs" /abs/path/to/folio-dir "$SCRATCH/shots" --baseline "$SCRATCH/orig"
```

Run it from the directory where `playwright-core` is installed. It uses a cached Playwright Chromium or Google Chrome. Add `--size 390x844` for a phone, `--size 1280x720` for a small laptop, `--reduced` for reduced motion, `--scenes 2,5` for some scenes, and `--frames 500,2000,5000` to capture animations part way through. Screenshots are taken 1.2 seconds after a scene opens, so an animated figure may look unfinished; use `--frames` to see where it rests. A full run takes a minute or two, so allow a longer command timeout.

For the prelude alone use `--scenes 1`. Compare all three panes with the baseline on desktop and phone. Check the longest caption, navigation dots and cue for clipping. Try going backwards and jumping straight to the last pane. Check that the artwork and its accessible description match the caption even with reduced motion.

Open Dependencies by hand, select a few results and compare the arrows with the proofs. The script does not cover this panel.

Then follow “Look at every slide” in the [create-folio skill](../create-folio/SKILL.md), also for slides you did not change, unless the request is limited to a few scenes. Outside the scope of the request, report faults instead of fixing them. The script cannot see a stranded bracket, a wrong capital, a label sitting on a line, or a figure that says nothing. If a fault comes from the reader’s stylesheet, see “Update an older reader first” and otherwise report it. Reread the text once as a newcomer, and ask of each figure whether the scene would be worse without it. Remove it if not.

## 5. Report

Keep the report short: what changed in the approach, which figures remain and why, errors corrected against the paper with both versions shown, and which examples are yours and not the authors'. Mention a packaged zip of the folio that is now out of date, and offer to rebuild it. Do not commit unless asked.

