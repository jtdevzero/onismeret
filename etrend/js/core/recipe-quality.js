// Local validation, not AI or medical advice.
export function recipeQuality(recipe, ingredients) {
 const issues=[], missing=[];
 if(!recipe || typeof recipe.name!=='string'||!recipe.name.trim()) issues.push('Hiányzó receptnév');
 const items=Array.isArray(recipe?.items)?recipe.items:[];
 if(!items.length)issues.push('Hiányzó alapanyaglista');
 const seen=new Set();
 for(const row of items){
 if(!Array.isArray(row)||row.length!==2){issues.push('Hibás alapanyagsor');continue;}
 const [id,g]=row;
 if(!Object.hasOwn(ingredients,id))missing.push(id);
 if(!Number.isFinite(g)||g<=0)issues.push('Érvénytelen mennyiség');
 if(seen.has(id))issues.push('Ismétlődő alapanyag: '+id);
 seen.add(id);
 }
 if(!Array.isArray(recipe?.steps)||recipe.steps.filter(s=>typeof s==='string'&&s.trim()).length<2)issues.push('Hiányos elkészítési útmutató');
 if(!Number.isFinite(recipe?.time)||recipe.time<=0)issues.push('Hiányzó elkészítési idő');
 return {issues,missing,complete:issues.length===0&&missing.length===0};
}
