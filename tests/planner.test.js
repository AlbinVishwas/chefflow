import test from 'node:test';
import assert from 'node:assert/strict';
import { DIET_RANK } from '../data/recipes.js';
import {
  lineCost,
  selectMeals,
  buildGroceryList,
  estimateCost,
  suggestSubstitutions,
  assessBudget,
  generatePlan,
} from '../src/planner.js';

test('diet filtering: vegan diet only selects vegan recipes', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'vegan', exclusions: [] });
  for (const recipe of Object.values(meals)) {
    assert.ok(recipe, 'every meal slot should be filled');
    assert.equal(DIET_RANK[recipe.diet], DIET_RANK.vegan);
  }
});

test('diet filtering: nonveg diet may include any diet rank', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'nonveg', exclusions: [] });
  for (const recipe of Object.values(meals)) {
    assert.ok(DIET_RANK[recipe.diet] <= DIET_RANK.nonveg);
  }
});

test('busy day picks recipes within the time limit, or the quickest fallback', () => {
  const meals = selectMeals({ dayType: 'busy', diet: 'nonveg', exclusions: [] });

  // breakfast and dinner have options within 20 minutes
  assert.ok(meals.breakfast.prepTime <= 20);
  assert.ok(meals.dinner.prepTime <= 20);

  // no lunch recipe fits within 20 minutes, so the quickest overall lunch is used
  assert.equal(meals.lunch.prepTime, 30);
  assert.ok(meals.lunch.prepTime > 20);
});

test('relaxed day has no time limit pressure', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'nonveg', exclusions: [] });
  for (const recipe of Object.values(meals)) {
    assert.ok(recipe.prepTime > 0);
  }
});

test('exclusions are respected for every selected meal', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'nonveg', exclusions: ['paneer', 'chicken'] });
  for (const recipe of Object.values(meals)) {
    assert.ok(!('paneer' in recipe.ingredients));
    assert.ok(!('chicken' in recipe.ingredients));
  }
});

test('grocery list scales linearly with servings', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'vegan', exclusions: [] });
  const base = buildGroceryList(meals, 2);
  const doubled = buildGroceryList(meals, 4);

  const baseByKey = new Map(base.map((item) => [item.key, item.qty]));
  for (const item of doubled) {
    const baseQty = baseByKey.get(item.key);
    assert.ok(Math.abs(item.qty - baseQty * 2) < 1e-6);
  }
});

test('grocery list aggregates duplicate ingredients across meals', () => {
  const meals = selectMeals({ dayType: 'relaxed', diet: 'vegan', exclusions: [] });
  meals.lunch = { ingredients: { onion: 0.05 }, id: 'lunch_test', name: 'Lunch Test', meal: 'lunch', diet: 'vegan', prepTime: 10 };
  meals.breakfast = { ingredients: { onion: 0.1 }, id: 'breakfast_test', name: 'Breakfast Test', meal: 'breakfast', diet: 'vegan', prepTime: 10 };
  meals.dinner = null;

  const list = buildGroceryList(meals, 2);
  const onion = list.find((item) => item.key === 'onion');

  assert.ok(onion);
  assert.equal(list.filter((item) => item.key === 'onion').length, 1);
  assert.ok(Math.abs(onion.qty - 0.15) < 1e-6);
});

test('estimateCost sums per-item costs correctly', () => {
  const list = [
    { key: 'rice', label: 'Rice', unit: 'kg', qty: 0.5 },
    { key: 'onion', label: 'Onion', unit: 'kg', qty: 0.2 },
  ];

  const { items, total } = estimateCost(list);

  assert.equal(items.find((item) => item.key === 'rice').cost, lineCost('rice', 0.5));
  assert.equal(items.find((item) => item.key === 'onion').cost, lineCost('onion', 0.2));
  assert.equal(total, lineCost('rice', 0.5) + lineCost('onion', 0.2));
});

test('budget assessment: feasible plan needs no swaps', () => {
  const list = [
    { key: 'paneer', label: 'Paneer', unit: 'kg', qty: 0.4 },
    { key: 'rice', label: 'Rice', unit: 'kg', qty: 0.6 },
  ];

  const result = assessBudget(list, 300);

  assert.equal(result.feasible, true);
  assert.equal(result.total, 188);
  assert.deepEqual(result.swapsApplied, []);
  assert.deepEqual(result.list, list);
});

test('budget assessment: over-budget plan applies cheaper swaps and lowers total', () => {
  const list = [
    { key: 'paneer', label: 'Paneer', unit: 'kg', qty: 0.4 },
    { key: 'rice', label: 'Rice', unit: 'kg', qty: 0.6 },
  ];

  const result = assessBudget(list, 150);

  assert.equal(result.total, 80);
  assert.equal(result.feasible, true);
  assert.ok(result.total < 188);
  assert.ok(result.swapsApplied.length > 0);
  assert.equal(result.swapsApplied[0].from, 'paneer');
  assert.equal(result.swapsApplied[0].to, 'chole');
});

test('substitutions flag cheaper and diet-suitable swaps from real prices', () => {
  const list = [{ key: 'paneer', label: 'Paneer', unit: 'kg', qty: 0.4 }];
  const suggestions = suggestSubstitutions(list, { diet: 'vegan' });

  const toTofu = suggestions.find((s) => s.to === 'tofu');
  const toChole = suggestions.find((s) => s.to === 'chole');

  assert.equal(toTofu.cheaper, true);
  assert.equal(toTofu.suitsDiet, true);
  assert.equal(toChole.cheaper, true);
  assert.equal(toChole.suitsDiet, true);
});

test('substitutions can be unsuitable for a diet or not cheaper', () => {
  const list = [{ key: 'chicken', label: 'Chicken', unit: 'kg', qty: 0.3 }];
  const suggestions = suggestSubstitutions(list, { diet: 'nonveg' });

  const toPaneer = suggestions.find((s) => s.to === 'paneer');
  const toEgg = suggestions.find((s) => s.to === 'egg');

  assert.equal(toPaneer.suitsDiet, false);
  assert.equal(toEgg.suitsDiet, true);
  // different units (kg vs piece) means "cheaper" cannot be derived directly
  assert.equal(toEgg.cheaper, false);
});

test('generatePlan returns all four required outputs', () => {
  const plan = generatePlan({ dayType: 'moderate', diet: 'veg', servings: 2, budget: 500, exclusions: [] });

  assert.ok(plan.meals.breakfast && plan.meals.lunch && plan.meals.dinner);
  assert.ok(Array.isArray(plan.groceryList) && plan.groceryList.length > 0);
  assert.ok(Array.isArray(plan.substitutions));
  assert.ok(typeof plan.budgetAssessment.total === 'number');
  assert.ok(typeof plan.budgetAssessment.feasible === 'boolean');
});

test('generatePlan sanitises invalid input instead of throwing', () => {
  const plan = generatePlan({
    dayType: 'extremely-busy',
    diet: 'carnivore',
    servings: -5,
    budget: 'lots',
    exclusions: 'not-an-array',
  });

  assert.ok(plan.meals.breakfast && plan.meals.lunch && plan.meals.dinner);
  assert.ok(Array.isArray(plan.groceryList) && plan.groceryList.length > 0);
  assert.ok(typeof plan.budgetAssessment.total === 'number');
  assert.ok(plan.budgetAssessment.budget > 0);
});

test('generatePlan with no input at all does not throw', () => {
  assert.doesNotThrow(() => generatePlan());
  assert.doesNotThrow(() => generatePlan(undefined));
});
