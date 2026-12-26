const facts = [
  ["Energy", "energyKcal", "kcal"],
  ["Protein", "proteinG", "g"],
  ["Carbohydrates", "carbohydratesG", "g"],
  ["Total sugars", "totalSugarsG", "g"],
  ["Added sugars", "addedSugarsG", "g"],
  ["Total fat", "totalFatG", "g"],
  ["Saturated fat", "saturatedFatG", "g"],
  ["Trans fat", "transFatG", "g"],
  ["Dietary fibre", "dietaryFibreG", "g"],
  ["Sodium", "sodiumMg", "mg"],
];

export default function NutritionFacts({ nutrition, compact = false }) {
  if (!nutrition) return <p className="nutrition-disclaimer">Nutritional information is being prepared. Please contact the store for details.</p>;
  return (
    <div className={`nutrition-facts ${compact ? "nutrition-facts-compact" : ""}`}>
      <div className="nutrition-facts-heading">
        <strong>Estimated nutrition</strong>
        <span>Per {nutrition.servingSize}</span>
      </div>
      <dl className="nutrition-facts-grid">
        {facts.map(([label, key, unit]) => (
          <div className="nutrition-fact" key={key}>
            <dt>{label}</dt>
            <dd>{nutrition[key]} {unit}</dd>
          </div>
        ))}
      </dl>
      <p className="nutrition-disclaimer">{nutrition.disclaimer || "Approximate values; actual nutrition varies by recipe and portion."}</p>
    </div>
  );
}
