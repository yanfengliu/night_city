// Headless inspection uses the same model builders and local assets as Follow.html.
import { readFileSync } from 'node:fs';

export async function scene({ directing = false } = {}) {
  const html = readFileSync(new URL('../Follow.html', import.meta.url), 'utf8');
  for (const [, src] of html.matchAll(/<script src="(follow\/[^"]+\.js)"/g)) {
    if (src === 'follow/view.js' || (directing && src === 'follow/cameras.js')) continue;
    await import('../' + src);
  }
  const K = globalThis.Kasumi;
  const meshes = new Map();
  function save(data) {
    if (meshes.has(data.name)) throw Error('Duplicate asset ' + data.name);
    meshes.set(data.name, data);
  }
  K.type = {
    get() {
      return [0, 0, 1, 1];
    },
  };
  K.models((b) => save(b.finish()));
  for (const a of K.assets) save(await K.unpack(a));
  return { K, meshes };
}
