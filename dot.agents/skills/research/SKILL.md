---
name: research
description: Run bounded, evidence-led research when the user needs to answer a real-world, scientific, mathematical, technical, or ecosystem question. Use this whenever a task needs internet research, comparison across sources, correlation, validation of a suspected pattern, discovery of unmet demand, or a defensible recommendation. Start by interviewing the user about the goal, inputs, constraints, and desired outputs; then gather and cross-check evidence, classify false positives, use subagents for independent work when available, and finish with a sourced decision-ready report and explicit uncertainty.
compatibility: Works in Codex, Claude Code, OpenCode, and other skill-capable harnesses. Uses available search, browser, repository, and subagent tools; degrades to one agent when delegation is unavailable.
---

# Evidence Research

Turn a broad question into a bounded research job, gather evidence that could change the answer, test apparent patterns against alternatives, and return a useful conclusion with a traceable basis. The objective is to learn what is supported, what is contradicted, what remains unknown, and what action (if any) follows. Research is not successful merely because many sources were read.

## 1. Interview the user before researching

Begin with an intake conversation. Do not search until the research question and intended deliverable are clear enough to define a stopping rule. Ask concise, relevant questions in one or two batches; do not dump a generic questionnaire. Ask about information already in the conversation first, and only ask for missing decisions.

Establish these points:

1. **Goal and decision:** What is the user trying to learn, decide, build, prove, rule out, or prioritize? What decision will the result inform?
2. **Question and scope:** What is in scope and out of scope? Which population, ecosystem, time period, geography, codebase, mathematical setting, or scientific field matters?
3. **Starting inputs:** What observations, links, repositories, papers, data, code, prior hypotheses, or constraints should be treated as inputs? Which are leads rather than facts?
4. **Evidence standard:** What would count as adequate support or disconfirmation? Are primary sources, reproducible data, formal proofs, maintainer statements, user reports, or independent replications required?
5. **Deliverable:** What should be returned: a short answer, evidence map, opportunity shortlist, proof sketch, implementation proposal, decision memo, or another format? How much detail is useful?
6. **Limits:** What time/browsing/compute/delegation budget applies? If none is given, choose a modest bounded budget and state it. Ask before accessing private or connected material that the user has not made part of the task.
7. **Action threshold:** What finding would make the user act, stop, or change direction? If no threshold is known, propose one for the user to accept or correct.

If the user’s goal is still fuzzy, use a short, progressive interview: ask the highest-value next question, reflect back the answer in plain language, and resolve ambiguity with examples. “Grill” means persistent and specific, not adversarial or endless. Do not force the user to answer irrelevant fields. If the user wants exploration, turn that into an explicit discovery goal and agree on a bounded output (for example, a ranked set of leads with evidence and disconfirming checks).

Before searching, write a compact **research contract** in the conversation and invite correction without making the user approve routine details:

- Goal / decision
- Research question and boundaries
- Inputs and assumptions
- Evidence standard
- Deliverable
- Search/delegation budget and stop rule
- Presentation form (text, table, diagram, evidence map, or a focused visual/HTML explainer)

Proceed when these are clear. If an important detail cannot be supplied, mark it as an assumption and make the research plan robust to it.

## 2. Frame claims and alternatives

Break the question into a small set of answerable subquestions. For each consequential claim, distinguish:

- **Observation:** directly present in a source, dataset, repository, or user-provided material.
- **Interpretation:** a reasoned reading of observations.
- **Hypothesis:** a plausible explanation or forecast that is not established.
- **Recommendation:** an action based on the evidence, uncertainty, costs, and user’s decision threshold.

For each leading explanation, name at least one credible alternative and identify evidence that would weaken the leading explanation. Avoid turning the user’s framing into a premise. Seek a disconfirming check early enough that it can change the plan.

## 3. Make a lean research plan

Choose a small number of searches and checks that can materially affect the answer. Prefer high-information actions: primary documents, original datasets, code or issue history, methods sections, formal statements, direct user reports, and independent replication. Use secondary summaries to locate and interpret primary evidence, not as automatic confirmation.

Define completion before doing the work. Stop when the required evidence standard is met, a decision threshold is resolved, the agreed budget is exhausted, or successive targeted searches and checks add no material evidence. A practical default is at most three substantive rounds; extend only when new evidence creates a concrete unresolved question or the user expands the budget. Never repeat near-identical searches just to increase source count.

## 4. Delegate for independent coverage when possible

Use subagents only when they can reduce blind spots or elapsed time. First check whether the current harness supports subagents and whether the question has separable work. Never pretend delegation occurred when it did not. When unavailable, do the same checks serially and say so only if it affects timing or coverage.

For a substantive research task, delegate at most three independent workstreams by default, with non-overlapping questions such as:

- **Primary evidence:** locate original sources, data, papers, specifications, repository history, or direct statements.
- **Counterevidence / false positives:** search for failed replications, contradictory cases, selection effects, confounds, abandoned or superseded work, and alternative explanations.
- **Independent synthesis / domain check:** assess whether the evidence supports the claim and identify missing assumptions or domain-specific traps.

Give every subagent the same research contract, its own narrow question, required source links/locations, and an instruction to report both supporting and disconfirming evidence. Ask them to return claims with evidence, caveats, and source provenance, not a general essay. Avoid asking several agents to perform the same broad search. Do not treat agreement among agents as independent evidence: they may share search results, training-data priors, or sources.

The lead researcher owns the evidence ledger, resolves duplicates and contradictions, checks important citations, and writes the final synthesis. If agents disagree, preserve and investigate the disagreement instead of majority-voting. If a claim is important and the agent’s evidence is not inspectable, lower confidence and label it unverified.

## 5. Track claims, sources, and dependence

Keep a compact evidence ledger for consequential claims. A table is usually sufficient:

| Claim | Evidence and source | Evidence type/date | Supports, weakens, or contextualizes | Independence / dependency | Caveat | Confidence |
|---|---|---|---|---|---|---|

Use direct links or precise repository/file/section references. Record publication or event dates when they matter. Label sources as primary, secondary, or anecdotal. Separate the date a source was published from the date of the event it describes.

Correlate signals only after checking whether they are truly separate observations. Trace reports back to their underlying paper, dataset, survey, incident, author, organization, or copied announcement. Group derivative coverage under its origin. Ten posts repeating one benchmark are one underlying signal, not ten confirmations. When possible, corroborate with evidence produced by a different method, population, dataset, or source lineage.

Never infer causation from co-occurrence alone. State the unit of analysis, denominator, comparison, and time window where applicable. Check base rates and missing cases. In mathematical work, distinguish a proved implication from a pattern observed in examples or computation. In scientific work, distinguish association, mechanism, and causal evidence. In ecosystem research, distinguish repeated complaints from independent demand and from actual willingness to adopt or maintain a solution.

## 6. Actively screen for false positives

For each apparent pattern, opportunity, or result, check the failure modes that fit the domain. At minimum consider:

- **Source duplication:** multiple reports trace to one source or dataset.
- **Selection / visibility bias:** visible users, papers, issues, or projects are not representative; silent users and failed attempts are missing.
- **Measurement and denominator error:** counts lack a meaningful baseline, population, exposure, or time window.
- **Confounding and reverse direction:** another factor explains the relationship, or the presumed effect may cause the presumed cause.
- **Temporal mismatch:** stale information, a trend that reversed, or a proposed feature already shipped or abandoned.
- **Survivorship and publication bias:** successful projects or positive results are easier to observe than failures or null findings.
- **Incentive and reporting bias:** advocacy, marketing, status, funding, or social contagion affects what is reported.
- **One-off versus repeated signal:** a memorable anecdote or single issue is mistaken for broad demand.
- **Search/tool artifact:** query wording, ranking, scraping, or model-generated summaries created an apparent consensus.
- **Counterexamples and boundary conditions:** the pattern fails in nearby cases or only applies under narrow conditions.

Do not mechanically list every category. Select relevant checks and report the checks that materially affect confidence. Mark a lead **false positive** only when evidence shows it fails the stated criterion; otherwise call it **unconfirmed**, **weak**, or **inconclusive**. Do not hide excluded evidence. Record why an apparent signal was discounted.

## 7. Match methods to the field

- **Rust/ecosystem opportunity research:** inspect issue and discussion histories, release notes, crate activity and maintenance, existing alternatives, dependency/API constraints, user workarounds, and evidence of adoption or willingness to migrate. Separate “people mention pain” from “a new crate would be adopted.” Look for existing solutions, dormant projects, and reasons prior attempts stalled. Do not invent a market from a handful of loud posts.
  - **Name the operation before measuring it.** Separate serialization/deserialization, construction, row access, column access, filtering, projection, compute, and conversion. A benchmark for one operation cannot establish a bottleneck in another.
  - **Write a workload card before comparing performance:** row count; column count and types; null rate; nesting/dictionary use; batch size; owned or borrowed access; operation measured; cold/warm conditions; output consumed; hardware/toolchain; crate versions; and baseline implementation. Mark unknown fields. Keep workload shape identical across candidates.
  - **Check the present baseline after reported fixes.** Read the current implementation and release/PR history, then benchmark the current released version and relevant alternatives. Historical reports identify a lead; they do not prove a current bottleneck. Include correctness checks and report throughput/latency plus allocations or memory where feasible. Disclose setup and repeatability limits.
  - **Run a prior-art API coverage gate before proposing a new crate.** Compare the needed operations, ownership model, schema support, builders, row/column views, validation, and Arrow interop against each credible existing project. Mark each capability as supported, partial, absent, or unverified, with source references. If an existing crate already covers most of the proposed API, test whether a narrow extension or contribution is more useful than a new crate.
  - **Keep two proof tracks separate:** performance proof asks whether a reproducible workload improves against current alternatives; adoption proof asks whether real users have this workload, would use the API, and would migrate or depend on a new crate. A benchmark win does not establish demand, and issue volume does not establish a performance win.
- **Scientific research:** prioritize primary studies and data, inspect methods and limitations, distinguish replication from citation, account for study dependence, and search for null/contradictory results. Do not treat abstracts or review counts as proof of a mechanism.
- **Mathematical research:** state definitions and assumptions precisely; locate the closest known theorem or counterexample; check whether cited work proves the same statement under the same conditions; distinguish proof, heuristic, computation, and conjecture. Use computation to find errors or examples, never as proof of a universal claim. Do not claim novelty from an incomplete search.
- **Codebase / design research:** inspect the actual repository, history, tests, and user-facing behavior when available. Separate what the code does from why it was designed that way. Validate an alleged gap against current APIs and alternatives.

## 8. Synthesize without overstating

Lead with the answer to the user’s decision, then show the shortest evidence trail that makes it reviewable. Include:

1. **Finding:** what the evidence currently supports.
2. **Evidence:** the strongest independent supporting sources and their direct links or locations.
3. **Counterevidence / false positives:** strongest challenge and what was discounted, with reason.
4. **Correlation quality:** whether signals are independent, partially dependent, or mostly repetitions.
5. **Uncertainty:** what remains unknown and how it limits the conclusion.
6. **Decision / next step:** the action justified by the agreed threshold, or the cheapest next check that would change the decision.
7. **Coverage and stop reason:** scope searched, meaningful gaps, and why research stopped.

Choose the presentation that makes the evidence easiest to inspect. A concise text answer is often right, but it is not a goal in itself. For a dense comparison, correlation structure, causal alternatives, timeline, dependency map, or decision with several tradeoffs, a focused visual can be much clearer than a block of prose. A useful diagram or slide-style explainer may take more space and tokens than text; use it when the added visual structure meaningfully improves understanding. Do not shrink or omit important evidence merely to keep the response short.

When the `show-me` skill is available, use its visual patterns when they fit: a claim/evidence map, a timeline, a comparison matrix, a causal diagram, a flow, or a focused HTML explainer. Honor the user's preference for real Excalidraw diagrams in multi-part visual explanations, with back/next navigation, and serve every HTML artifact through a local Python HTTP server as specified by `show-me`. Keep citations, caveats, and confidence labels attached to the claims they support; a visual is a presentation of the evidence, not evidence by itself. Pair it with a short plain-language takeaway and make the artifact accessible in the current harness. If visuals would add decoration without clarifying a real relationship, use text or a table instead.

If producing a research presentation, make it a full companion to the report rather than a teaser: show the question, assumptions, research path, evidence, counterevidence, alternatives, uncertainty, and decision. Preserve useful source code and API details in readable monospace Excalidraw panels; label proposals and conceptual diffs clearly. Do not shrink or omit evidence just to reduce slide count.

Use calibrated language: “observed,” “supported by,” “consistent with,” “suggests,” “not established,” and “unknown.” Attach confidence to individual claims rather than using one confidence label for the whole report. Do not present polished speculation as a fact, or a lack of found evidence as proof of absence. If no concrete conclusion is supported, say so and identify what evidence would resolve it.

## 9. Keep the loop finite

At the end of each research round, state what changed: new evidence, a changed confidence, a contradiction, or no material change. Search again only to resolve a named gap that could change the result. If the last round found no material evidence, stop and deliver the current result. Do not reopen settled subquestions without new evidence, a changed scope, or a user request.

If the user changes the goal, inputs, or output during the work, update the research contract and stop work that no longer serves it. Preserve useful evidence but do not silently broaden the task.
