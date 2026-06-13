/**
 * Pure data module: ingredients, recipes, and substitution suggestions.
 * No logic lives here — see src/planner.js for the planning engine.
 */

/** Default number of servings every recipe's ingredient quantities are written for. */
export const BASE_SERVINGS = 2;

/** Lower rank = more restrictive diet. A diet can eat any recipe with rank <= its own rank. */
export const DIET_RANK = {
  vegan: 0,
  veg: 1,
  nonveg: 2,
};

/**
 * Ingredient catalogue. Prices are in INR per `unit`
 * (kg for solids/liquids by weight/volume, piece for countable items, l for liquids by volume).
 */
export const INGREDIENTS = {
  rice: { label: 'Rice', unit: 'kg', price: 60 },
  poha: { label: 'Poha (flattened rice)', unit: 'kg', price: 70 },
  semolina: { label: 'Semolina (Rava)', unit: 'kg', price: 70 },
  moong_dal: { label: 'Moong Dal', unit: 'kg', price: 120 },
  toor_dal: { label: 'Toor Dal', unit: 'kg', price: 140 },
  rajma: { label: 'Rajma (Kidney Beans)', unit: 'kg', price: 150 },
  chole: { label: 'Chole (Chickpeas)', unit: 'kg', price: 110 },
  paneer: { label: 'Paneer', unit: 'kg', price: 380 },
  tofu: { label: 'Tofu', unit: 'kg', price: 320 },
  chicken: { label: 'Chicken', unit: 'kg', price: 280 },
  egg: { label: 'Egg', unit: 'piece', price: 8 },
  onion: { label: 'Onion', unit: 'kg', price: 40 },
  tomato: { label: 'Tomato', unit: 'kg', price: 50 },
  garlic_ginger_paste: { label: 'Garlic-Ginger Paste', unit: 'kg', price: 200 },
  oil: { label: 'Cooking Oil', unit: 'l', price: 150 },
  mustard_seeds: { label: 'Mustard Seeds', unit: 'kg', price: 300 },
  turmeric: { label: 'Turmeric Powder', unit: 'kg', price: 250 },
  salt: { label: 'Salt', unit: 'kg', price: 20 },
  green_chilli: { label: 'Green Chilli', unit: 'kg', price: 80 },
  coriander_leaves: { label: 'Coriander Leaves', unit: 'kg', price: 100 },
  curry_leaves: { label: 'Curry Leaves', unit: 'kg', price: 100 },
  bread: { label: 'Bread Slice', unit: 'piece', price: 5 },
  oats: { label: 'Oats', unit: 'kg', price: 150 },
  carrot: { label: 'Carrot', unit: 'kg', price: 60 },
  peas: { label: 'Green Peas', unit: 'kg', price: 80 },
  capsicum: { label: 'Capsicum', unit: 'kg', price: 90 },
  soy_sauce: { label: 'Soy Sauce', unit: 'l', price: 250 },
  wheat_flour: { label: 'Wheat Flour (Atta)', unit: 'kg', price: 50 },
};

/**
 * Recipe catalogue. `ingredients` quantities are written for BASE_SERVINGS
 * and scaled at plan time. `prepTime` is in minutes.
 */
export const RECIPES = [
  // ---- Breakfast ----
  {
    id: 'poha',
    name: 'Poha',
    meal: 'breakfast',
    diet: 'vegan',
    prepTime: 15,
    ingredients: {
      poha: 0.2,
      onion: 0.1,
      mustard_seeds: 0.01,
      turmeric: 0.005,
      oil: 0.02,
      green_chilli: 0.01,
      salt: 0.005,
      coriander_leaves: 0.01,
      peas: 0.05,
    },
  },
  {
    id: 'veg_upma',
    name: 'Vegetable Upma',
    meal: 'breakfast',
    diet: 'vegan',
    prepTime: 15,
    ingredients: {
      semolina: 0.2,
      onion: 0.1,
      mustard_seeds: 0.01,
      oil: 0.02,
      carrot: 0.05,
      peas: 0.05,
      salt: 0.005,
      curry_leaves: 0.005,
    },
  },
  {
    id: 'moong_dal_chilla',
    name: 'Moong Dal Chilla',
    meal: 'breakfast',
    diet: 'vegan',
    prepTime: 20,
    ingredients: {
      moong_dal: 0.2,
      onion: 0.05,
      green_chilli: 0.01,
      salt: 0.005,
      oil: 0.02,
      coriander_leaves: 0.01,
    },
  },
  {
    id: 'masala_oats',
    name: 'Masala Oats',
    meal: 'breakfast',
    diet: 'vegan',
    prepTime: 10,
    ingredients: {
      oats: 0.15,
      onion: 0.05,
      carrot: 0.05,
      peas: 0.03,
      oil: 0.01,
      salt: 0.005,
      turmeric: 0.002,
    },
  },
  {
    id: 'bread_omelette',
    name: 'Bread Omelette',
    meal: 'breakfast',
    diet: 'nonveg',
    prepTime: 10,
    ingredients: {
      bread: 4,
      egg: 3,
      onion: 0.05,
      green_chilli: 0.01,
      oil: 0.02,
      salt: 0.005,
    },
  },
  {
    id: 'paneer_bhurji_toast',
    name: 'Paneer Bhurji Toast',
    meal: 'breakfast',
    diet: 'veg',
    prepTime: 15,
    ingredients: {
      paneer: 0.15,
      bread: 4,
      onion: 0.08,
      tomato: 0.05,
      oil: 0.02,
      salt: 0.005,
      turmeric: 0.002,
    },
  },

  // ---- Lunch ----
  {
    id: 'dal_rice',
    name: 'Dal Rice',
    meal: 'lunch',
    diet: 'vegan',
    prepTime: 30,
    ingredients: {
      toor_dal: 0.2,
      rice: 0.3,
      onion: 0.05,
      tomato: 0.05,
      garlic_ginger_paste: 0.02,
      turmeric: 0.005,
      oil: 0.02,
      salt: 0.005,
      coriander_leaves: 0.01,
    },
  },
  {
    id: 'rajma_chawal',
    name: 'Rajma Chawal',
    meal: 'lunch',
    diet: 'vegan',
    prepTime: 40,
    ingredients: {
      rajma: 0.2,
      rice: 0.3,
      onion: 0.1,
      tomato: 0.1,
      garlic_ginger_paste: 0.02,
      oil: 0.03,
      turmeric: 0.005,
      salt: 0.005,
    },
  },
  {
    id: 'chole_rice',
    name: 'Chole Rice',
    meal: 'lunch',
    diet: 'vegan',
    prepTime: 35,
    ingredients: {
      chole: 0.2,
      rice: 0.3,
      onion: 0.1,
      tomato: 0.1,
      garlic_ginger_paste: 0.02,
      oil: 0.03,
      turmeric: 0.005,
      salt: 0.005,
    },
  },
  {
    id: 'veg_pulao',
    name: 'Vegetable Pulao',
    meal: 'lunch',
    diet: 'vegan',
    prepTime: 30,
    ingredients: {
      rice: 0.3,
      carrot: 0.05,
      peas: 0.05,
      onion: 0.08,
      oil: 0.03,
      salt: 0.005,
    },
  },
  {
    id: 'paneer_masala_roti',
    name: 'Paneer Masala with Roti',
    meal: 'lunch',
    diet: 'veg',
    prepTime: 35,
    ingredients: {
      paneer: 0.2,
      onion: 0.1,
      tomato: 0.15,
      garlic_ginger_paste: 0.02,
      oil: 0.03,
      turmeric: 0.005,
      salt: 0.005,
      wheat_flour: 0.2,
    },
  },
  {
    id: 'chicken_curry_rice',
    name: 'Chicken Curry with Rice',
    meal: 'lunch',
    diet: 'nonveg',
    prepTime: 45,
    ingredients: {
      chicken: 0.3,
      rice: 0.3,
      onion: 0.15,
      tomato: 0.1,
      garlic_ginger_paste: 0.03,
      oil: 0.03,
      turmeric: 0.005,
      salt: 0.005,
    },
  },

  // ---- Dinner ----
  {
    id: 'khichdi',
    name: 'Khichdi',
    meal: 'dinner',
    diet: 'vegan',
    prepTime: 25,
    ingredients: {
      rice: 0.15,
      moong_dal: 0.15,
      oil: 0.01,
      turmeric: 0.005,
      salt: 0.005,
      carrot: 0.05,
      peas: 0.05,
    },
  },
  {
    id: 'tofu_stir_fry',
    name: 'Tofu Stir-Fry',
    meal: 'dinner',
    diet: 'vegan',
    prepTime: 20,
    ingredients: {
      tofu: 0.2,
      capsicum: 0.1,
      carrot: 0.05,
      onion: 0.05,
      oil: 0.02,
      soy_sauce: 0.02,
      salt: 0.002,
    },
  },
  {
    id: 'paneer_bhurji_roti',
    name: 'Paneer Bhurji with Roti',
    meal: 'dinner',
    diet: 'veg',
    prepTime: 20,
    ingredients: {
      paneer: 0.2,
      onion: 0.08,
      tomato: 0.08,
      oil: 0.02,
      turmeric: 0.002,
      salt: 0.005,
      wheat_flour: 0.2,
    },
  },
  {
    id: 'egg_curry_rice',
    name: 'Egg Curry with Rice',
    meal: 'dinner',
    diet: 'nonveg',
    prepTime: 25,
    ingredients: {
      egg: 4,
      rice: 0.25,
      onion: 0.1,
      tomato: 0.1,
      garlic_ginger_paste: 0.02,
      oil: 0.02,
      turmeric: 0.005,
      salt: 0.005,
    },
  },
  {
    id: 'veg_soup_toast',
    name: 'Vegetable Soup with Toast',
    meal: 'dinner',
    diet: 'vegan',
    prepTime: 15,
    ingredients: {
      carrot: 0.1,
      peas: 0.05,
      onion: 0.05,
      bread: 4,
      oil: 0.01,
      salt: 0.005,
      garlic_ginger_paste: 0.01,
    },
  },
  {
    id: 'chicken_stir_fry',
    name: 'Chicken Stir-Fry',
    meal: 'dinner',
    diet: 'nonveg',
    prepTime: 20,
    ingredients: {
      chicken: 0.25,
      capsicum: 0.1,
      onion: 0.05,
      carrot: 0.05,
      oil: 0.02,
      soy_sauce: 0.02,
      salt: 0.002,
    },
  },
];

/**
 * Substitution candidates keyed by ingredient. Each candidate names a
 * replacement ingredient, a human-readable reason, and which diets it
 * suits. Whether a swap is *cheaper* is derived from INGREDIENTS prices
 * at plan time, never stated here.
 */
export const SUBSTITUTIONS = {
  paneer: [
    { to: 'tofu', reason: 'Plant-based protein with a similar texture', dietTags: ['vegan'] },
    { to: 'chole', reason: 'Legume-based protein alternative', dietTags: ['vegan', 'veg'] },
  ],
  chicken: [
    { to: 'paneer', reason: 'Vegetarian protein alternative', dietTags: ['veg'] },
    { to: 'tofu', reason: 'Vegan protein alternative', dietTags: ['vegan'] },
    { to: 'egg', reason: 'Lighter protein alternative', dietTags: ['nonveg'] },
  ],
  rajma: [
    { to: 'chole', reason: 'Similar legume with a shorter cook time', dietTags: ['vegan', 'veg', 'nonveg'] },
  ],
  tofu: [
    { to: 'paneer', reason: 'Dairy-based protein alternative', dietTags: ['veg', 'nonveg'] },
  ],
};
