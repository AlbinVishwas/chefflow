/**
 * Optional Gemini-powered "chef's note" layer. The app must work fully
 * without this module — every function here fails gracefully and returns
 * null instead of throwing so the core plan is never blocked on it.
 *
 * The API key is bring-your-own: it is passed in at call time only,
 * never stored, persisted, or logged.
 */

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Builds a short prompt summarising the plan for the model.
 * @param {{meals: object, groceryList: Array<object>, budgetAssessment: object}} plan
 * @returns {string}
 */
function buildPrompt(plan) {
  const mealNames = Object.entries(plan.meals)
    .map(([slot, recipe]) => `${slot}: ${recipe ? recipe.name : 'none'}`)
    .join(', ');
  const total = plan.budgetAssessment.total;
  const budget = plan.budgetAssessment.budget;

  return (
    `You are a friendly Indian home-cooking assistant. ` +
    `Today's plan is ${mealNames}. ` +
    `Estimated grocery cost is INR ${total} against a budget of INR ${budget}. ` +
    `In 2 short sentences, give an encouraging, practical chef's note for the day.`
  );
}

/**
 * Asks Gemini for a short, friendly note about the day's plan.
 * Returns null on any failure (missing key, network error, bad response)
 * so callers can simply skip rendering the note.
 * @param {{meals: object, groceryList: Array<object>, budgetAssessment: object}} plan
 * @param {string} apiKey - user-supplied Gemini API key, used once and not stored
 * @returns {Promise<string|null>}
 */
export async function getChefNote(plan, apiKey) {
  if (!apiKey || typeof apiKey !== 'string') return null;

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(plan) }] }],
      }),
    });

    if (!response.ok) return null;

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' && text.trim() ? text.trim() : null;
  } catch {
    return null;
  }
}
