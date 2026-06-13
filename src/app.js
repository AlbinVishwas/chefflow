/**
 * DOM controller. Reads the form, calls the planning engine, and renders
 * the four required outputs into the results panel.
 */
import { generatePlan, lineCost } from './planner.js';
import { getChefNote } from './aiEnhance.js';

const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' };

/**
 * Escapes a string for safe insertion as HTML text content.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Reads and validates all form inputs into a plain plan-input object. */
function readFormInput() {
  const dayType = document.getElementById('dayType').value;
  const diet = document.getElementById('diet').value;
  const servings = Number(document.getElementById('servings').value);
  const budget = Number(document.getElementById('budget').value);
  const apiKey = document.getElementById('apiKey').value.trim();

  const exclusions = Array.from(
    document.querySelectorAll('input[name="exclusions"]:checked')
  ).map((checkbox) => checkbox.value);

  return { dayType, diet, servings, budget, exclusions, apiKey };
}

/** Renders the breakfast/lunch/dinner plan as a list. */
function renderMealPlan(meals) {
  const items = Object.entries(meals)
    .map(([slot, recipe]) => {
      if (!recipe) return '';
      return `
        <li class="meal-item">
          <span class="meal-slot">${escapeHtml(MEAL_LABELS[slot] ?? slot)}</span>
          <span>${escapeHtml(recipe.name)}</span>
          <span class="tag">${escapeHtml(recipe.prepTime)} min</span>
        </li>`;
    })
    .join('');

  return `
    <section class="result-section" aria-labelledby="meal-plan-heading">
      <h3 id="meal-plan-heading">Meal Plan</h3>
      <ul class="meal-list">${items}</ul>
    </section>`;
}

/** Renders the grocery list with quantities and INR cost. */
function renderGroceryList(groceryList, estimate) {
  const costByKey = new Map(estimate.items.map((item) => [item.key, item.cost]));

  const items = groceryList
    .map((item) => {
      const cost = costByKey.get(item.key) ?? 0;
      return `
        <li class="grocery-item">
          <span>${escapeHtml(item.label)}</span>
          <span>${escapeHtml(item.qty)} ${escapeHtml(item.unit)}</span>
          <span>₹${escapeHtml(cost.toFixed(2))}</span>
        </li>`;
    })
    .join('');

  return `
    <section class="result-section" aria-labelledby="grocery-heading">
      <h3 id="grocery-heading">Grocery List</h3>
      <ul class="grocery-list">${items}</ul>
      <p><strong>Estimated total: ₹${escapeHtml(estimate.total.toFixed(2))}</strong></p>
    </section>`;
}

/** Renders diet- and cost-aware substitution suggestions. */
function renderSubstitutions(substitutions) {
  if (substitutions.length === 0) {
    return `
      <section class="result-section" aria-labelledby="subs-heading">
        <h3 id="subs-heading">Substitutions</h3>
        <p>No substitutions suggested for this plan.</p>
      </section>`;
  }

  const items = substitutions
    .map((sub) => {
      const tags = [
        sub.cheaper ? '<span class="tag cheaper">Cheaper</span>' : '',
        sub.suitsDiet ? '<span class="tag">Diet-friendly</span>' : '',
      ].join(' ');

      return `
        <li class="sub-item">
          <span>${escapeHtml(sub.fromLabel)} → ${escapeHtml(sub.toLabel)}: ${escapeHtml(sub.reason)}</span>
          <span>${tags}</span>
        </li>`;
    })
    .join('');

  return `
    <section class="result-section" aria-labelledby="subs-heading">
      <h3 id="subs-heading">Substitutions</h3>
      <ul class="sub-list">${items}</ul>
    </section>`;
}

/** Renders the budget feasibility check, including any applied swaps. */
function renderBudget(budgetAssessment, originalTotal) {
  const { feasible, total, budget, swapsApplied } = budgetAssessment;
  const wasAdjusted = swapsApplied.length > 0;

  let statusClass = 'feasible';
  let statusText = `Within budget (₹${total.toFixed(2)} of ₹${budget.toFixed(2)})`;

  if (wasAdjusted) {
    statusClass = feasible ? 'adjusted' : 'over';
    statusText = feasible
      ? `Adjusted to fit budget: ₹${originalTotal.toFixed(2)} → ₹${total.toFixed(2)} (budget ₹${budget.toFixed(2)})`
      : `Still over budget after swaps: ₹${total.toFixed(2)} (budget ₹${budget.toFixed(2)})`;
  } else if (!feasible) {
    statusClass = 'over';
    statusText = `Over budget: ₹${total.toFixed(2)} (budget ₹${budget.toFixed(2)})`;
  }

  const swapsList = wasAdjusted
    ? `<ul class="sub-list">${swapsApplied
        .map(
          (swap) =>
            `<li class="sub-item"><span>Swapped ${escapeHtml(swap.from)} → ${escapeHtml(swap.to)}: ${escapeHtml(swap.reason)}</span></li>`
        )
        .join('')}</ul>`
    : '';

  return `
    <section class="result-section" aria-labelledby="budget-heading">
      <h3 id="budget-heading">Budget Feasibility</h3>
      <div class="budget-summary">
        <span class="budget-status ${escapeHtml(statusClass)}">${escapeHtml(statusText)}</span>
        ${swapsList}
      </div>
    </section>`;
}

/** Computes per-item and total cost for the original (pre-swap) grocery list. */
function estimateOriginalTotal(groceryList) {
  const items = groceryList.map((item) => ({
    key: item.key,
    cost: lineCost(item.key, item.qty),
  }));
  const total = items.reduce((sum, item) => sum + item.cost, 0);
  return { items, total };
}

/** Renders the full results panel for a generated plan. */
function renderPlan(plan) {
  const originalEstimate = estimateOriginalTotal(plan.groceryList);
  const resultsEl = document.getElementById('results');

  resultsEl.innerHTML = [
    renderMealPlan(plan.meals),
    renderGroceryList(plan.groceryList, originalEstimate),
    renderSubstitutions(plan.substitutions),
    renderBudget(plan.budgetAssessment, originalEstimate.total),
  ].join('');
}

/** Renders an AI-generated chef's note, if available. */
function renderChefNote(note) {
  if (!note) return;
  const resultsEl = document.getElementById('results');
  const noteEl = document.createElement('p');
  noteEl.className = 'chef-note';
  noteEl.textContent = note;
  resultsEl.appendChild(noteEl);
}

/** Wires up the generate button and handles the click → render flow. */
async function handleGenerate() {
  const button = document.getElementById('generateBtn');
  const originalLabel = button.textContent;

  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.innerHTML = '<span class="spinner" aria-hidden="true"></span>Generating…';

  try {
    const input = readFormInput();
    const plan = generatePlan(input);
    renderPlan(plan);

    if (input.apiKey) {
      const note = await getChefNote(plan, input.apiKey);
      renderChefNote(note);
    }
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.textContent = originalLabel;
  }
}

/** Initialises the app: wires the generate button. */
export function init() {
  document.getElementById('generateBtn').addEventListener('click', handleGenerate);
}

init();
