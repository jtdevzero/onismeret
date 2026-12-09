const STORE = 'drink-photos';
const rasterUrl = /^data:image\/(?:webp|png|jpeg);base64,/;
let connection;

function database() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('etrend-media', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('A képtár foglalt.'));
  }).catch((error) => { connection = undefined; throw error; });
  return connection;
}

async function photosTransaction(mode, operate) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = operate(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function loadDrinkPhotos() {
  const rows = await photosTransaction('readonly', (store) => store.getAll());
  return new Map(rows.filter(({ src }) => rasterUrl.test(src)).map(({ id, src }) => [id, src]));
}

export async function saveDrinkPhoto(id, file) {
  if (!/^image\/(?:jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Legfeljebb 15 MB-os JPG, PNG, WebP vagy AVIF kép tölthető fel.');
  }
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('Ezt a képfájlt nem sikerült megnyitni.'); }
  let src;
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    src = canvas.toDataURL('image/webp', .86);
  } finally { bitmap.close(); }
  if (!rasterUrl.test(src)) throw new Error('A képet nem sikerült átalakítani.');
  await photosTransaction('readwrite', (store) => store.put({ id, src }));
  return src;
}

export const recipePhotoId = (id) => `recipe:${id}`;
export const removeDrinkPhoto = (id) => photosTransaction('readwrite', (store) => store.delete(id));
export const clearDrinkPhotos = () => photosTransaction('readwrite', (store) => store.clear());
