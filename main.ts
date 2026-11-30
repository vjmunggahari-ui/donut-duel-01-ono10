// Donut Duel — 1 kg high-protein donut recipe (make.fun program/v1).
//
// Prints the recipe to stdout and writes recipe.txt + recipe.json into
// $MAKEFUN_OUTPUT_DIR, plus entry.txt — the graded artifact: the sealed
// gate reads ONLY /output/entry.txt (UTF-8, 1 to 1000 characters).
// Fully deterministic: no clock, no randomness, no
// network, no file reads outside the repo. Node 22 type-stripping safe
// (erasable TypeScript only: no enums, no namespaces, no parameter
// properties). Exit 0 on success; throws on any self-check failure.
//
// Nutrition basis (per 100 g, standard tables): Greek yogurt 0% 10 g
// protein / 55 kcal; whole egg 13 g / 143 kcal; vanilla whey 80 g /
// 390 kcal; oat flour 13.3 g / 389 kcal; plain flour 10 g / 364 kcal;
// milk 3.3 g / 61 kcal; coconut oil 0 g / 862 kcal; baking powder
// 0 g / 53 kcal; vanilla extract 0 g / 288 kcal; erythritol 0 / 0.
// Rounded per-ingredient values sum to exactly 1000 g / 210 g / 2290 kcal.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Ingredient {
  display: string; // text fragment used in the recipe line
  grams: number;
  protein: number; // grams, rounded
  kcal: number; // rounded
}

const TITLE = "1 kg Protein Donuts — 210 g Protein, 8 Donuts";
const SERVINGS = 8;

const INGREDIENTS: Ingredient[] = [
  { display: "Greek yogurt 0%", grams: 250, protein: 25, kcal: 138 },
  { display: "whole eggs (about 4)", grams: 200, protein: 26, kcal: 286 },
  { display: "vanilla whey", grams: 160, protein: 128, kcal: 624 },
  { display: "oat flour", grams: 150, protein: 20, kcal: 584 },
  { display: "plain flour", grams: 100, protein: 10, kcal: 364 },
  { display: "erythritol", grams: 60, protein: 0, kcal: 0 },
  { display: "milk", grams: 30, protein: 1, kcal: 18 },
  { display: "melted coconut oil", grams: 28, protein: 0, kcal: 241 },
  { display: "baking powder", grams: 12, protein: 0, kcal: 6 },
  { display: "vanilla", grams: 10, protein: 0, kcal: 29 },
];

const METHOD: string[] = [
  "Whisk yogurt, eggs, milk, oil, vanilla.",
  "Fold in whey, flours, erythritol, baking powder — don't overmix.",
  "Pipe into greased donut pan.",
  "Bake 180°C 18-20 min until springy.",
  "Cool 10 min.",
  "Optional glaze: 30g whey + splash of milk, dip tops.",
];

function sum(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

const totalGrams = sum(INGREDIENTS.map((item) => item.grams));
const totalProtein = sum(INGREDIENTS.map((item) => item.protein));
const totalKcal = sum(INGREDIENTS.map((item) => item.kcal));
const perDonutProtein = Math.round(totalProtein / SERVINGS);
const perDonutKcal = Math.round(totalKcal / SERVINGS);

// Self-checks: the duel is won on the numbers. If any total drifts, the
// recipe is wrong and the run must fail loudly instead of shipping it.
if (totalGrams !== 1000) {
  throw new Error(`dough total is ${totalGrams} g, expected exactly 1000 g`);
}
if (totalProtein !== 210) {
  throw new Error(`protein total is ${totalProtein} g, expected 210 g`);
}
if (totalKcal !== 2290) {
  throw new Error(`energy total is ${totalKcal} kcal, expected 2290 kcal`);
}

const ingredientList = INGREDIENTS.map(
  (item) => `${item.grams}g ${item.display}`,
).join(", ");

const recipe =
  `1KG HIGH-PROTEIN DONUTS (~${totalProtein}g protein, ~${totalKcal} kcal, ` +
  `makes ${SERVINGS}; dough totals exactly 1 kg): ${ingredientList}. ` +
  `${METHOD.join(" ")} ~${perDonutProtein}g protein per donut.`;

// The winning line is 532 chars; guard the exact text byte-for-byte.
if (recipe.length !== 532) {
  throw new Error(`recipe is ${recipe.length} chars, expected 532`);
}

// Entry gate (competition.yaml): /output/entry.txt must be UTF-8 text of
// 1 to 1000 characters, not only whitespace. Checked here, before any
// file is written, so a bad text fails loudly and writes nothing.
if (recipe.length < 1 || recipe.length > 1000) {
  throw new Error(`entry text is ${recipe.length} chars, expected 1-1000`);
}
if (recipe.trim().length === 0) {
  throw new Error("entry text is only whitespace");
}

// Consistency check: the text must state the totals the table computed.
// If a label or a number ever drifts from the data, fail loudly instead
// of shipping a recipe whose words disagree with its own math.
for (const item of INGREDIENTS) {
  if (!recipe.includes(`${item.grams}g ${item.display}`)) {
    throw new Error(`recipe text missing ingredient: ${item.display}`);
  }
}
if (!recipe.includes(`~${totalProtein}g protein`)) {
  throw new Error("recipe text does not state the computed protein total");
}
if (!recipe.includes(`~${totalKcal} kcal`)) {
  throw new Error("recipe text does not state the computed energy total");
}
if (!recipe.includes("dough totals exactly 1 kg")) {
  throw new Error("recipe text does not state the 1 kg dough total");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(process.cwd(), "output");
mkdirSync(outDir, { recursive: true });

const structured = {
  title: TITLE,
  servings: SERVINGS,
  doughGrams: totalGrams,
  proteinGrams: totalProtein,
  kcal: totalKcal,
  perDonut: { proteinGrams: perDonutProtein, kcal: perDonutKcal },
  ingredients: INGREDIENTS.map((item) => ({
    name: item.display,
    grams: item.grams,
    proteinGrams: item.protein,
    kcal: item.kcal,
  })),
  method: METHOD,
  glaze: "Optional glaze: 30g whey + splash of milk, dip tops. Glaze sits on top and is not counted in the 1 kg dough.",
  recipe,
};

writeFileSync(join(outDir, "recipe.txt"), recipe + "\n", "utf8");
writeFileSync(join(outDir, "entry.txt"), recipe, "utf8");
writeFileSync(
  join(outDir, "recipe.json"),
  JSON.stringify(structured, null, 2) + "\n",
  "utf8",
);

console.log(recipe);
