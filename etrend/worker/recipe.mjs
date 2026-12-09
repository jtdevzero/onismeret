const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const isRecipe = (value) => [value?.['@type']].flat().some((type) =>
  typeof type === 'string' && /^(?:https?:\/\/schema\.org\/)?Recipe$/.test(type));

function findRecipe(root) {
  const values = Array.isArray(root) ? [...root] : [root];
  for (let i = 0; i < values.length && i < 10_000; i++) {
    const node = values[i];
    if (!node || typeof node !== 'object') continue;
    if (isRecipe(node)) return node;
    for (const key of ['@graph', 'mainEntity', 'itemListElement']) {
      const children = node[key];
      if (children) values.push(...[children].flat().slice(0, 1000));
    }
  }
}

function instructions(input) {
  const stack = [input];
  const steps = [];
  let processed = 0;
  while (stack.length && steps.length < 50 && processed++ < 1000) {
    const entry = stack.pop();
    if (typeof entry === 'string') {
      // JSON-LD sometimes embeds HTML headings or paragraph tags.
      const lines = entry.replace(/<\/(?:p|div|li)>|<br\s*\/?>/gi, '\n')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&(?:amp|nbsp|quot|apos|lt|gt);/g, (entity) => ({
          '&amp;': '&', '&nbsp;': ' ', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>',
        })[entity]);
      steps.push(...lines.split('\n').map((line) => text(line, 480)).filter(Boolean).slice(0, 50 - steps.length));
    } else if (Array.isArray(entry)) {
      stack.push(...entry.slice(0, 100).reverse());
    } else if (entry && typeof entry === 'object') {
      stack.push(entry.itemListElement || entry.text);
    }
  }
  return steps;
}

export function readRecipePage(html, source) {
  const scripts = html.matchAll(/<script\b[^>]*\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json\b)[^>]*>([\s\S]*?)<\/script\s*>/gi);
  for (const [, body] of scripts) {
    let candidate;
    try { candidate = findRecipe(JSON.parse(body)); } catch { continue; }
    if (!candidate) continue;
    const name = text(candidate.name, 100);
    const ingredients = Array.isArray(candidate.recipeIngredient)
      ? candidate.recipeIngredient.slice(0, 50).map((line) => text(line, 200)).filter(Boolean) : [];
    const steps = instructions(candidate.recipeInstructions);
    if (!name || !ingredients.length || !steps.length) continue;
    const duration = text(candidate.totalTime || candidate.cookTime, 40);
    const [, hours = 0, minutes = 0] = duration.match(/^PT(?:(\d{1,2})H)?(?:(\d{1,3})M)?$/) || [];
    return {
      name, source, ingredients, steps, minutes: Math.min(1440, Number(hours) * 60 + Number(minutes)),
      yield: text(String([candidate.recipeYield].flat()[0] || ''), 80),
    };
  }
  return null;
}
