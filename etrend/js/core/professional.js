// Becsült receptköltség és nettó/bruttó ár; adókulcsot a felhasználó ad meg.
export function professionalCost({ingredientCost, portions=1, yieldRate=1, overhead=0, labor=0, foodCostRate=0.3, vatRate=0}) {
  const values=[ingredientCost,portions,yieldRate,overhead,labor,foodCostRate,vatRate];
  if (!values.every(Number.isFinite) || ingredientCost<0 || portions<=0 || yieldRate<=0 || yieldRate>1 || overhead<0 || labor<0 || foodCostRate<=0 || foodCostRate>1 || vatRate<0) throw new RangeError('Érvénytelen kalkulációs adat');
  const ingredients=ingredientCost*portions/yieldRate;
  const total=ingredients+overhead+labor;
  const ingredientPerServing=ingredients/portions;
  const costPerServing=total/portions;
  const netPrice=Math.max(costPerServing,ingredientPerServing/foodCostRate);
  return {ingredients,total,ingredientPerServing,costPerServing,netPrice,grossPrice:netPrice*(1+vatRate),contribution:netPrice-costPerServing,margin:netPrice?(netPrice-costPerServing)/netPrice:0,actualFoodCostRate:netPrice?ingredientPerServing/netPrice:0};
}
