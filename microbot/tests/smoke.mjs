import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const base = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(base,"index.html"),"utf8");
const app = readFileSync(join(base,"assets/app.js"),"utf8");
const css = readFileSync(join(base,"assets/style.css"),"utf8");
test("standalone entrypoint points at local assets",()=>{
 assert.match(html,/\.\/assets\/style\.css/);
 assert.match(html,/\.\/assets\/app\.js/);
 assert.match(html,/lang="hu"/);
});
test("navigation declares all 43 modules",()=>{
 const inner=app.match(/inner:\s*\[([^\]]+)\]/)?.[1];
 const micro=app.match(/micro:\s*\[([^\]]+)\]/)?.[1];
 assert.equal((inner?.match(/"/g)?.length||0)/2,23);
 assert.equal((micro?.match(/"/g)?.length||0)/2,20);
});
test("no external JavaScript or stylesheet URLs",()=>{
 assert.doesNotMatch(html,/<script[^>]+src="https?:/);
 assert.doesNotMatch(html,/<link[^>]+href="https?:/);
 assert.match(css,/prefers-reduced-motion/);
});
