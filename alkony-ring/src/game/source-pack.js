// The model and its resources are read only from the ZIP chosen by the player.
import { extractEntry } from './zip.js';

export function sourceEntries(index, maxBytes) {
  const folders = new Map();
  for (const entry of index) {
    if (!/\.(dae|obj)$/i.test(entry.name) || !entry.size || entry.size > maxBytes) continue;
    const slash = entry.name.lastIndexOf('/');
    const dir = entry.name.slice(0, slash + 1);
    if (!folders.has(dir)) folders.set(dir, []);
    folders.get(dir).push(entry);
  }
  return Array.from(folders, ([dir, models]) => {
    // A folder can contain alternate formats or separate pieces (body, helmet).
    const dae = models.filter(e => /\.dae$/i.test(e.name));
    const parts = dae.length ? dae : models;
    const name = dir.split('/').filter(Boolean).pop() || parts[0].name.replace(/\.[^.]+$/, '');
    return { label: name, dir, parts, index };
  });
}

function filename(path) { return path.replaceAll('\\', '/').split('/').pop().toLowerCase(); }

export async function convertSource(blob, item, limit) {
  const THREE = await import('three');
  const { GLTFExporter } = await import('./formats/exporters/GLTFExporter.js');
  const resources = item.index.filter(e => e.name.startsWith(item.dir) && /\.(png|jpe?g|mtl)$/i.test(e.name));
  const files = [...item.parts, ...resources];
  if (files.length > 512 || files.reduce((n, e) => n + e.size, 0) > 64 * 1024 * 1024)
    throw Error('Túl nagy a modell és a textúráinak összmérete.');
  const urls = new Map(), paths = new Map(), mtls = new Map();
  const decoder = new TextDecoder();
  const scene = new THREE.Group();
  const manager = new THREE.LoadingManager();
  const errors = [];
  let finish;
  const ready = new Promise(resolve => { finish = resolve; });
  manager.onLoad = finish;
  manager.onError = () => errors.push('Olvashatatlan textúra.');
  manager.setURLModifier(url => {
    const target = decodeURIComponent(url).replaceAll('\\', '/');
    if (/^(?:[a-z][\w+.-]*:|\/)/i.test(target)) throw Error('Külső textúrahivatkozás tiltva.');
    const relative = target.replace(/^\.\//, '').toLowerCase();
    const match = paths.get(relative) || urls.get(filename(target));
    if (!match) throw Error('Hiányzó vagy többértelmű textúra: ' + filename(target));
    return match;
  });
  try {
    for (const e of resources) {
      const data = await extractEntry(blob, e, limit);
      if (/\.mtl$/i.test(e.name)) { mtls.set(filename(e.name), decoder.decode(data)); continue; }
      const url = URL.createObjectURL(new Blob([data], {type:/\.png$/i.test(e.name) ? 'image/png' : 'image/jpeg'}));
      paths.set(e.name.slice(item.dir.length).toLowerCase(), url);
      const key = filename(e.name);
      urls.set(key, urls.has(key) ? null : url);
    }
    manager.itemStart('local-model');
    for (const part of item.parts) {
      const source = decoder.decode(await extractEntry(blob, part, limit));
      if (/\.dae$/i.test(part.name)) {
        const { ColladaLoader } = await import('./formats/loaders/ColladaLoader.js');
        const result = new ColladaLoader(manager).parse(source, '');
        if (!result?.scene) throw Error('Hibás DAE-modell.');
        scene.add(result.scene);
      } else {
        const { OBJLoader } = await import('./formats/loaders/OBJLoader.js');
        const loader = new OBJLoader(manager);
        const lib = source.match(/^mtllib[ \t]+(.+)$/m);
        if (lib) {
          const mtl = mtls.get(filename(lib[1].trim()));
          if (!mtl) throw Error('Hiányzó MTL-anyagfájl.');
          const { MTLLoader } = await import('./formats/loaders/MTLLoader.js');
          loader.setMaterials(new MTLLoader(manager).parse(mtl, ''));
        }
        scene.add(loader.parse(source));
      }
    }
    manager.itemEnd('local-model');
    await ready;
    if (errors.length) throw Error(errors[0]);
    if (new THREE.Box3().setFromObject(scene, true).isEmpty()) throw Error('A modell nem tartalmaz geometriát.');
    const result = await new GLTFExporter().parseAsync(scene, {binary:true, maxTextureSize:2048});
    if (result.byteLength > limit) throw Error('Az átalakított GLB túl nagy.');
    return result;
  } finally {
    for (const url of paths.values()) URL.revokeObjectURL(url);
    scene.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
        m.dispose();
      }
    });
  }
}
