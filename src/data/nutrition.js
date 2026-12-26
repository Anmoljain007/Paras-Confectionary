const CATEGORY_PROFILES = {
  Cakes: { serving: "100 g", kcal: 385, protein: 5.0, carbs: 51, sugar: 32, addedSugar: 24, fat: 18, saturated: 9.4, fibre: 1.8, sodium: 245 },
  Pastries: { serving: "1 piece (approx. 100 g)", kcal: 360, protein: 4.8, carbs: 49, sugar: 29, addedSugar: 22, fat: 16.5, saturated: 8.8, fibre: 1.6, sodium: 235 },
  Chocolates: { serving: "25 g portion", kcal: 142, protein: 2.0, carbs: 15.5, sugar: 11.8, addedSugar: 10.5, fat: 8.4, saturated: 5.0, fibre: 1.4, sodium: 32 },
  Cookies: { serving: "30 g portion", kcal: 148, protein: 2.4, carbs: 19, sugar: 8.3, addedSugar: 6.4, fat: 6.8, saturated: 3.7, fibre: 1.2, sodium: 105 },
  Donuts: { serving: "1 piece (approx. 75 g)", kcal: 285, protein: 4.2, carbs: 38, sugar: 13.5, addedSugar: 11.2, fat: 12.6, saturated: 5.4, fibre: 1.2, sodium: 245 },
  Cupcakes: { serving: "1 piece (approx. 75 g)", kcal: 305, protein: 4.0, carbs: 42, sugar: 23, addedSugar: 18.5, fat: 13.2, saturated: 6.8, fibre: 1.0, sodium: 220 },
  Snacks: { serving: "1 serving (approx. 80 g)", kcal: 295, protein: 7.0, carbs: 34, sugar: 5.5, addedSugar: 2.5, fat: 14, saturated: 6.0, fibre: 1.8, sodium: 360 },
  Beverages: { serving: "1 serving", kcal: 195, protein: 6.0, carbs: 29, sugar: 24, addedSugar: 17, fat: 6.5, saturated: 3.8, fibre: 0.4, sodium: 115 },
  "Gift Boxes": { serving: "50 g assorted portion", kcal: 238, protein: 3.8, carbs: 30, sugar: 19, addedSugar: 15, fat: 11.5, saturated: 6.1, fibre: 1.8, sodium: 82 },
  "Traditional Sweets": { serving: "50 g portion", kcal: 205, protein: 4.0, carbs: 27, sugar: 18, addedSugar: 13, fat: 9.4, saturated: 4.5, fibre: 1.5, sodium: 72 },
};

const keywordAdjustments = [
  { test: /dark chocolate|double chocolate|chocolate truffle|chocolate fudge|belgian chocolate|cocoa|mocha|chocolate croissant|chocolate lover/i, change: { kcal: 14, protein: 0.4, carbs: 1.5, sugar: 2.5, fat: 1.2, saturated: 0.8, fibre: 0.5 } },
  { test: /hazelnut|almond|pistachio|peanut|kaju|dry fruit|praline|nut/i, change: { kcal: 16, protein: 1.2, carbs: -1.5, sugar: -1.0, fat: 2.2, saturated: 0.4, fibre: 1.0 } },
  { test: /strawberry|blueberry|mango|pineapple|cranberry|lemon|orange|fruit/i, change: { kcal: -8, protein: 0.1, carbs: 1.2, sugar: 2.1, fat: -0.6, saturated: -0.3, fibre: 0.4 } },
  { test: /caramel|biscoff|glazed|sugar|gulab jamun|motichoor|laddoo|peda/i, change: { kcal: 12, carbs: 2.4, sugar: 3.2, addedSugar: 3.0, fat: 0.3, saturated: 0.2 } },
  { test: /cheese|paneer|cream|milk|rasmalai|malai|latte|cold coffee|milkshake|hot chocolate/i, change: { kcal: 8, protein: 0.8, carbs: 0.8, fat: 0.8, saturated: 0.6, sodium: 18 } },
  { test: /oat|coconut|wholegrain|herb/i, change: { protein: 0.4, carbs: -1.0, sugar: -1.0, fibre: 1.0 } },
];

const round1 = (value) => Math.round((value + Number.EPSILON) * 10) / 10;
const positive = (value, minimum = 0) => Math.max(minimum, value);

function servingFor(category, name, weight) {
  if (category === "Beverages") return weight || "1 serving";
  if (category === "Cakes") return "100 g";
  if (category === "Pastries") return "1 piece (approx. 100 g)";
  if (category === "Chocolates") return "25 g portion";
  if (category === "Cookies") return "30 g portion";
  if (category === "Donuts") return "1 piece (approx. 75 g)";
  if (category === "Cupcakes") return "1 piece (approx. 75 g)";
  if (category === "Snacks") return /2 pieces/i.test(weight) ? "2 pieces (approx. 100 g)" : "1 piece (approx. 80 g)";
  if (category === "Gift Boxes") return "50 g assorted portion";
  if (category === "Traditional Sweets") return "50 g portion";
  return weight || "1 serving";
}

function beverageProfile(name, weight) {
  const serving = weight || "1 serving";
  if (/masala chai/i.test(name)) return { serving, kcal: 112, protein: 3.2, carbs: 14, sugar: 11, addedSugar: 8, fat: 4.6, saturated: 2.7, fibre: 0.2, sodium: 58 };
  if (/mango smoothie/i.test(name)) return { serving, kcal: 214, protein: 5.1, carbs: 42, sugar: 34, addedSugar: 13, fat: 3.2, saturated: 1.8, fibre: 2.4, sodium: 55 };
  if (/strawberry milkshake/i.test(name)) return { serving, kcal: 252, protein: 8.0, carbs: 38, sugar: 34, addedSugar: 17, fat: 7.2, saturated: 4.5, fibre: 0.7, sodium: 125 };
  if (/hot chocolate/i.test(name)) return { serving, kcal: 246, protein: 8.1, carbs: 35, sugar: 29, addedSugar: 19, fat: 9.2, saturated: 5.8, fibre: 2.1, sodium: 155 };
  if (/iced latte/i.test(name)) return { serving, kcal: 178, protein: 7.9, carbs: 25, sugar: 21, addedSugar: 12, fat: 5.9, saturated: 3.5, fibre: 0.2, sodium: 118 };
  return { serving, kcal: 222, protein: 7.2, carbs: 32, sugar: 26, addedSugar: 16, fat: 7.8, saturated: 4.6, fibre: 0.4, sodium: 122 };
}

function snackProfile(name, serving) {
  if (/butter croissant/i.test(name)) return { serving, kcal: 292, protein: 6.1, carbs: 32, sugar: 5.2, addedSugar: 2.4, fat: 15.8, saturated: 9.0, fibre: 1.6, sodium: 315 };
  if (/chocolate croissant/i.test(name)) return { serving, kcal: 354, protein: 7.0, carbs: 42, sugar: 14, addedSugar: 10, fat: 17.5, saturated: 9.2, fibre: 2.5, sodium: 340 };
  if (/cinnamon roll/i.test(name)) return { serving, kcal: 368, protein: 6.0, carbs: 54, sugar: 22, addedSugar: 17, fat: 13.5, saturated: 6.4, fibre: 2.0, sodium: 320 };
  if (/garlic cheese puff/i.test(name)) return { serving, kcal: 338, protein: 8.2, carbs: 29, sugar: 2.8, addedSugar: 0.8, fat: 21, saturated: 10.5, fibre: 1.7, sodium: 610 };
  if (/paneer puff/i.test(name)) return { serving, kcal: 326, protein: 9.5, carbs: 31, sugar: 3.2, addedSugar: 1.0, fat: 18.5, saturated: 8.4, fibre: 2.2, sodium: 560 };
  return { serving, kcal: 286, protein: 8.0, carbs: 38, sugar: 4.5, addedSugar: 1.5, fat: 10.8, saturated: 5.2, fibre: 2.1, sodium: 410 };
}

export function estimateNutrition(name, category, weight = "") {
  const serving = servingFor(category, name, weight);
  let profile;
  if (category === "Beverages") profile = beverageProfile(name, serving);
  else if (category === "Snacks") profile = snackProfile(name, serving);
  else profile = { serving, ...(CATEGORY_PROFILES[category] || CATEGORY_PROFILES.Cakes) };

  const nameChars = [...String(name)];
  const hash = nameChars.reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const weightedHash = nameChars.reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
  const variation = (hash % 7) - 3;
  const secondaryVariation = (weightedHash % 5) - 2;
  const result = { ...profile };
  result.kcal += variation * 2 + secondaryVariation;
  result.protein += secondaryVariation * 0.03;
  result.protein += variation * 0.08;
  result.carbs += variation * 0.35;
  result.sugar += variation * 0.22;
  result.fat += variation * 0.18;
  result.saturated += variation * 0.1;
  result.fibre += (hash % 3) * 0.1;
  result.sodium = (result.sodium ?? 0) + variation * 3 + secondaryVariation * 2;
  result.fibre = (result.fibre ?? 0) + (weightedHash % 3) * 0.1;

  for (const adjustment of keywordAdjustments) {
    if (adjustment.test.test(name)) {
      Object.entries(adjustment.change).forEach(([key, value]) => { result[key] = (result[key] ?? 0) + value; });
    }
  }

  const nutrition = {
    servingSize: result.serving,
    energyKcal: Math.round(positive(result.kcal, 20)),
    proteinG: round1(positive(result.protein, 0.2)),
    carbohydratesG: round1(positive(result.carbs, 1)),
    totalSugarsG: round1(positive(result.sugar, 0)),
    addedSugarsG: round1(positive(Math.min(result.sugar, result.addedSugar ?? result.sugar * 0.72), 0)),
    totalFatG: round1(positive(result.fat, 0.2)),
    saturatedFatG: round1(positive(result.saturated, 0)),
    transFatG: 0,
    dietaryFibreG: round1(positive(result.fibre, 0)),
    sodiumMg: Math.round(positive(result.sodium, 0)),
    estimate: true,
    disclaimer: "Approximate estimate based on typical recipes and serving sizes. These values are not laboratory-tested and may differ from the final recipe. Confirm ingredients and nutrition with the store before relying on this information.",
  };
  return nutrition;
}

export function formatNutritionSummary(nutrition) {
  if (!nutrition) return "Nutrition estimate unavailable.";
  return `Approx. ${nutrition.energyKcal} kcal per ${nutrition.servingSize}; protein ${nutrition.proteinG} g, carbohydrates ${nutrition.carbohydratesG} g, sugars ${nutrition.totalSugarsG} g, fat ${nutrition.totalFatG} g. Estimated values only.`;
}
