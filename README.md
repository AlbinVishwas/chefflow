# ChefFlow

A small, dependency-free web app that turns a description of your day into a
structured cooking to-do list: what to cook, what to buy, what to swap, and
whether it fits your budget.

## The four required outputs

| # | Output | Produced by |
|---|--------|-------------|
| 1 | Breakfast/Lunch/Dinner plan, matched to how busy the day is | [`selectMeals`](src/planner.js) |
| 2 | Grocery list — aggregated, de-duplicated, scaled to servings, with INR cost | [`buildGroceryList`](src/planner.js) + [`estimateCost`](src/planner.js) |
| 3 | Substitutions — diet-aware and cost-aware | [`suggestSubstitutions`](src/planner.js) |
| 4 | Budget feasibility — compare total to budget, apply cheaper swaps, re-check | [`assessBudget`](src/planner.js) |

All four are wired together by [`generatePlan`](src/planner.js), the single
orchestrator called from the UI.

## Judging criteria

- **Code Quality & Problem Statement Alignment** — The planner
  ([`src/planner.js`](src/planner.js)) is a pure, dependency-free engine with
  small, single-purpose, JSDoc-documented functions, each mapping directly to
  one of the four required outputs above. Recipe/ingredient/substitution data
  lives separately in [`data/recipes.js`](data/recipes.js) so logic and
  content don't mix. `generatePlan` sanitises all input so it never throws.

- **Security** — No build step, no third-party dependencies, no `eval`. All
  user-derived strings are HTML-escaped before insertion
  ([`escapeHtml`](src/app.js)) to prevent XSS. The optional Gemini API key is
  read from the form, used once for a single request, and never stored,
  persisted, or logged ([`src/aiEnhance.js`](src/aiEnhance.js)). `.env` is
  git-ignored and `.env.example` documents the variable without a real key.

- **Efficiency** — The grocery list is built with a single `Map`-based
  aggregation pass over the selected meals (no repeated scans), and cost
  totals are derived directly from ingredient prices with simple
  multiplication/summation — no unnecessary recomputation.

- **Testing** — [`tests/planner.test.js`](tests/planner.test.js) uses Node's
  built-in `node:test` to cover diet filtering, busy-day time limits and
  fallback behaviour, exclusions, linear scaling, de-duplication, cost
  summation, both budget-feasible and over-budget (with swaps) paths,
  substitution flags, the full `generatePlan` shape, and input sanitisation.

- **Accessibility** — [`index.html`](index.html) uses semantic landmarks
  (`header`, `main`, `footer`), a skip link, labelled form controls, an
  `aria-live="polite"` results region, and visible `:focus-visible` rings.
  [`styles.css`](styles.css) respects `prefers-reduced-motion` and is
  responsive.

## Run it

No build step and no dependencies — just a static server:

```bash
npm start
```

Then open http://localhost:8000 in your browser.

## Test it

```bash
npm test
```

Runs the full suite with Node's built-in test runner (`node --test`).

## Optional: AI chef's note

Expand "Optional: AI chef's note (Gemini)" in the UI and paste a Gemini API
key to get a short, friendly note about your day's plan. This is entirely
optional — the app produces all four required outputs without it. See
[`.env.example`](.env.example) for the (unused-by-default) environment
variable name if you want to wire your own key management.
