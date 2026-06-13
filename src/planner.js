/**
 * Pure planning engine. No DOM access — every function here is a plain
 * data transformation so it can be unit tested in isolation.
 */
import { BASE_SERVINGS, DIET_RANK, INGREDIENTS, RECIPES, SUBSTITUTIONS } from '../data/recipes.js';

/** Max prep time (minutes) allowed per meal for each day type. */
const DAY_TIME_LIMITS = {
  busy: 20,
  moderate: 35,
  relaxed: Infinity,
};

const MEALS = ['breakfast', 'lunch', 'dinner'];
const VALID_DAY_TYPES = Object.keys(DAY_TIME_LIMITS);
const VALID_DIETS = Object.keys(DIET_RANK);
const DEFAULT_SERVINGS = BASE_SERVINGS;
const DEFAULT_BUDGET = 600;
const MIN_SERVINGS = 1;
const MAX_SERVINGS = 20;

/**
 * Cost of `qty` units of an ingredient, in INR.
 * @param {string} key - ingredient key from INGREDIENTS
 * @param {number} qty - quantity in the ingredient's unit
 * @returns {number} cost in INR (0 for unknown ingredients or invalid quantities)
 */
export function lineCost(key, qty) {
  const ingredient = INGREDIENTS[key];
  if (!ingredient || !Number.isFinite(qty)) return 0;
  return ingredient.price * qty;
}

/**
 * Total cost of a recipe's ingredients at BASE_SERVINGS.
 * @param {object} recipe - a RECIPES entry
 * @returns {number} cost in INR
 */
function recipeCost(recipe) {
  return Object.entries(recipe.ingredients).reduce(
    (sum, [key, qty]) => sum + lineCost(key, qty),
    0
  );
}

/** @returns {boolean} true if the recipe uses any excluded ingredient */
function usesExcluded(recipe, exclusions) {
  return Object.keys(recipe.ingredients).some((key) => exclusions.includes(key));
}

/**
 * Picks one recipe per meal, matched to how busy the day is.
 * Recipes over the day's time limit are dropped first; if that leaves
 * nothing, the quickest eligible recipe is used instead. Among the
 * remaining candidates the cheapest (at BASE_SERVINGS) is chosen, which
 * biases the whole plan toward lower cost.
 * @param {object} input
 * @param {'busy'|'moderate'|'relaxed'} input.dayType
 * @param {'vegan'|'veg'|'nonveg'} input.diet
 * @param {string[]} input.exclusions - ingredient keys to avoid entirely
 * @returns {{breakfast: object|null, lunch: object|null, dinner: object|null}}
 */
export function selectMeals({ dayType, diet, exclusions }) {
  const timeLimit = DAY_TIME_LIMITS[dayType] ?? DAY_TIME_LIMITS.moderate;
  const dietRank = DIET_RANK[diet] ?? DIET_RANK.veg;
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];

  const plan = {};
  for (const meal of MEALS) {
    const eligible = RECIPES.filter(
      (recipe) =>
        recipe.meal === meal &&
        DIET_RANK[recipe.diet] <= dietRank &&
        !usesExcluded(recipe, safeExclusions)
    );

    const withinTime = eligible.filter((recipe) => recipe.prepTime <= timeLimit);

    plan[meal] =
      withinTime.length > 0
        ? withinTime.reduce(
            (cheapest, recipe) =>
              !cheapest || recipeCost(recipe) < recipeCost(cheapest) ? recipe : cheapest,
            null
          )
        : eligible.reduce(
            (quickest, recipe) =>
              !quickest || recipe.prepTime < quickest.prepTime ? recipe : quickest,
            null
          );
  }

  return plan;
}

/** Rounds a quantity to 3 decimal places to avoid floating-point noise. */
function roundQty(value) {
  return Math.round(value * 1000) / 1000;
}

/** Rounds a money value (INR) to 2 decimal places. */
function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Aggregates a meal plan's ingredients into a de-duplicated grocery list,
 * scaled from BASE_SERVINGS to the requested servings.
 * @param {{breakfast: object|null, lunch: object|null, dinner: object|null}} meals
 * @param {number} servings - desired number of servings
 * @returns {Array<{key: string, label: string, unit: string, qty: number}>}
 */
export function buildGroceryList(meals, servings) {
  const scale = servings / BASE_SERVINGS;
  const totals = new Map();

  for (const recipe of Object.values(meals)) {
    if (!recipe) continue;
    for (const [key, qty] of Object.entries(recipe.ingredients)) {
      totals.set(key, (totals.get(key) ?? 0) + qty * scale);
    }
  }

  return Array.from(totals.entries()).map(([key, qty]) => ({
    key,
    label: INGREDIENTS[key].label,
    unit: INGREDIENTS[key].unit,
    qty: roundQty(qty),
  }));
}

/**
 * Computes per-item and total cost for a grocery list.
 * @param {Array<{key: string, qty: number}>} list
 * @returns {{items: Array<object>, total: number}}
 */
export function estimateCost(list) {
  const items = list.map((item) => ({
    ...item,
    cost: roundMoney(lineCost(item.key, item.qty)),
  }));
  const total = roundMoney(items.reduce((sum, item) => sum + item.cost, 0));
  return { items, total };
}

/**
 * Suggests substitutions for items on the grocery list. "cheaper" is
 * derived by comparing INGREDIENTS prices (only meaningful when both
 * ingredients share a unit); "suitsDiet" checks the candidate's dietTags
 * against the requested diet.
 * @param {Array<{key: string}>} list
 * @param {{diet: 'vegan'|'veg'|'nonveg'}} options
 * @returns {Array<{from: string, fromLabel: string, to: string, toLabel: string, reason: string, cheaper: boolean, suitsDiet: boolean}>}
 */
export function suggestSubstitutions(list, { diet }) {
  const suggestions = [];

  for (const item of list) {
    const candidates = SUBSTITUTIONS[item.key];
    if (!candidates) continue;

    for (const candidate of candidates) {
      const from = INGREDIENTS[item.key];
      const to = INGREDIENTS[candidate.to];
      const sameUnit = from.unit === to.unit;

      suggestions.push({
        from: item.key,
        fromLabel: from.label,
        to: candidate.to,
        toLabel: to.label,
        reason: candidate.reason,
        cheaper: sameUnit && to.price < from.price,
        suitsDiet: candidate.dietTags.includes(diet),
      });
    }
  }

  return suggestions;
}

/** Merges a grocery list, combining duplicate ingredient keys. */
function mergeGroceryList(list) {
  const totals = new Map();
  for (const item of list) {
    totals.set(item.key, (totals.get(item.key) ?? 0) + item.qty);
  }
  return Array.from(totals.entries()).map(([key, qty]) => ({
    key,
    label: INGREDIENTS[key].label,
    unit: INGREDIENTS[key].unit,
    qty: roundQty(qty),
  }));
}

/**
 * Checks whether a grocery list's cost fits a budget. If it doesn't,
 * repeatedly applies the cheapest available same-unit substitution
 * (largest INR saving first) and re-checks until the list fits the
 * budget or no further cheaper swap exists.
 * @param {Array<{key: string, label: string, unit: string, qty: number}>} list
 * @param {number} budget - budget in INR
 * @returns {{feasible: boolean, total: number, budget: number, list: Array<object>, swapsApplied: Array<{from: string, to: string, reason: string}>}}
 */
export function assessBudget(list, budget) {
  const safeBudget = Number.isFinite(budget) && budget > 0 ? budget : Infinity;
  let currentList = list.map((item) => ({ ...item }));
  let total = estimateCost(currentList).total;
  const swapsApplied = [];

  while (total > safeBudget) {
    let bestSwap = null;
    let bestSavings = 0;

    for (const item of currentList) {
      const candidates = SUBSTITUTIONS[item.key] ?? [];
      for (const candidate of candidates) {
        const from = INGREDIENTS[item.key];
        const to = INGREDIENTS[candidate.to];
        if (from.unit !== to.unit || to.price >= from.price) continue;

        const savings = (from.price - to.price) * item.qty;
        if (savings > bestSavings) {
          bestSavings = savings;
          bestSwap = { item, candidate };
        }
      }
    }

    if (!bestSwap) break;

    const { item, candidate } = bestSwap;
    swapsApplied.push({ from: item.key, to: candidate.to, reason: candidate.reason });
    currentList = mergeGroceryList(
      currentList.map((entry) =>
        entry.key === item.key ? { ...entry, key: candidate.to } : entry
      )
    );
    total = estimateCost(currentList).total;
  }

  return {
    feasible: total <= safeBudget,
    total,
    budget: safeBudget,
    list: currentList,
    swapsApplied,
  };
}

/** Clamps a value to [min, max], falling back when not a finite number. */
function clamp(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

/**
 * Single orchestrator: sanitises raw form input and produces the four
 * required outputs (meal plan, grocery list, substitutions, budget
 * assessment). Never throws — invalid input is clamped to safe defaults.
 * @param {object} input
 * @param {string} [input.dayType]
 * @param {string} [input.diet]
 * @param {number} [input.servings]
 * @param {number} [input.budget]
 * @param {string[]} [input.exclusions]
 * @returns {{meals: object, groceryList: Array<object>, substitutions: Array<object>, budgetAssessment: object}}
 */
export function generatePlan(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};

  const dayType = VALID_DAY_TYPES.includes(safeInput.dayType) ? safeInput.dayType : 'moderate';
  const diet = VALID_DIETS.includes(safeInput.diet) ? safeInput.diet : 'veg';
  const servings = clamp(Number(safeInput.servings), MIN_SERVINGS, MAX_SERVINGS, DEFAULT_SERVINGS);
  const budgetNumber = Number(safeInput.budget);
  const budget = Number.isFinite(budgetNumber) && budgetNumber > 0 ? budgetNumber : DEFAULT_BUDGET;
  const exclusions = Array.isArray(safeInput.exclusions)
    ? safeInput.exclusions.filter((key) => typeof key === 'string' && key in INGREDIENTS)
    : [];

  const meals = selectMeals({ dayType, diet, exclusions });
  const groceryList = buildGroceryList(meals, servings);
  const substitutions = suggestSubstitutions(groceryList, { diet });
  const budgetAssessment = assessBudget(groceryList, budget);

  return { meals, groceryList, substitutions, budgetAssessment };
}
