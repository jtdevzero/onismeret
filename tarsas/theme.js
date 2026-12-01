/* Shared preference. No game-state keys are modified. Runs before first paint. */
(()=>{'use strict';const key='tarsas.theme.v1';let value='light';try{value=localStorage.getItem(key)==='dark'?'dark':'light';}catch{}
function apply(theme){value=theme==='dark'?'dark':'light';document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=value==='dark'?'#241b39':'#f8f4ff';document.querySelectorAll('[data-theme-toggle]').forEach(b=>{b.textContent=value==='dark'?'☀':'☾';b.setAttribute('aria-label',value==='dark'?'Világos mód bekapcsolása':'Sötét mód bekapcsolása');b.setAttribute('aria-pressed',String(value==='dark'));});document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value)));}
function set(theme){try{localStorage.setItem(key,theme);}catch{}apply(theme);}
window.TarsasTheme={set,get:()=>value};apply(value);
function mount(){const host=document.querySelector('header.top,.topline,header')||document.querySelector('main');if(!host||document.querySelector('[data-theme-toggle]'))return;const button=document.createElement('button');button.type='button';button.className='theme-toggle';button.dataset.themeToggle='';button.onclick=()=>set(value==='dark'?'light':'dark');host.appendChild(button);apply(value);}
function start(){mount();if(window.MutationObserver)new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('header,.topline')||n.querySelector('header,.topline')))))mount();}).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
// Standalone games replace their header as part of each round.
document.addEventListener('click',()=>queueMicrotask(mount));window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue);});})();
