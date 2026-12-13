/**
  * spriteUtils.ts
  * Pure async helpers for loading and cropping icons from Mapillary
  * sprite sheets (PNG + JSON metadata).
  * No React, no ArcGIS - only browser Canvas/DOM APIs.
*/

// Types

/** One entry from a Mapillary sprite JSON file */
export interface SpriteMeta {
  x:          number;
  y:          number;
  width:      number;
  height:     number;
  pixelRatio: number;
}

// Low-level helpers

/** Reject missing deployment assets before parsing the server's 404/HTML response. */
export async function loadSpriteMetadata(url: string, signal?: AbortSignal): Promise<Record<string, SpriteMeta>> {
  const response = await fetch(url, signal ? {signal} : undefined);
  if (!response.ok) throw new Error(`Sprite metadata unavailable (HTTP ${response.status}): ${url}`);
  let data: unknown;
  try { data = await response.json(); } catch { throw new Error(`Invalid JSON sprite metadata response: ${url}`); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`Invalid sprite metadata object: ${url}`);
  return data as Record<string, SpriteMeta>;
}

/**
  * Loads an <img> element from a URL, with crossOrigin = 'anonymous'
  * (also supports widget assets hosted on an approved cross-origin widget CDN).
*/
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload  = () => resolve(img);
    img.onerror = reject;
    img.src     = url;
  });
}

/**
  * Crops a single icon out of a sprite sheet PNG and returns it
  * as a base64 PNG data URL.
  * @param spriteImg  Already-loaded sprite HTMLImageElement
  * @param meta       Position / size metadata from the sprite JSON
*/
export function cropSpriteImage(
  spriteImg: HTMLImageElement,
  meta: SpriteMeta
): string {
  const canvas = document.createElement('canvas');
  canvas.width  = meta.width;
  canvas.height = meta.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  ctx.drawImage(
    spriteImg,
    meta.x, meta.y, meta.width, meta.height, // source rect in sprite
    0, 0,  meta.width, meta.height            // destination rect on canvas
  );

  return canvas.toDataURL();
}

// Only retain pending work. Browser caching handles subsequent visits without
// pinning another decoded 2x atlas in the widget.
type SpritePair = { image: HTMLImageElement; json: Record<string, SpriteMeta> };
const pendingPairs = new Map<string, Promise<SpritePair>>();

export function loadScaleSprites(base: string, ratio: 1 | 2, pngOnly: boolean): Promise<SpritePair> {
  const path = base + (ratio === 2 ? '@2x' : '');
  const key = path + (pngOnly ? '.png' : '.webp');
  const pending = pendingPairs.get(key);
  if (pending) return pending;
  const task = Promise.all([
    loadSpriteMetadata(path + '.json'),
    pngOnly ? loadImage(key) : loadImage(key).catch(() => loadImage(path + '.png'))
  ]).then(([json, image]) => {
    const size = 32 * ratio;
    const cells = Object.values(json);
    if (!cells.length || cells.some(cell => !cell || cell.pixelRatio !== ratio ||
        cell.width !== size || cell.height !== size || !Number.isInteger(cell.x) ||
        !Number.isInteger(cell.y) || cell.x < 0 || cell.y < 0 ||
        cell.x + size > image.naturalWidth || cell.y + size > image.naturalHeight)) {
      throw new Error('Sprite metadata does not match the requested resolution.');
    }
    return {image, json};
  }).finally(() => pendingPairs.delete(key));
  pendingPairs.set(key, task);
  return task;
}

/** CSS coordinates are in atlas cells, independent of the list or chip size. */
export interface SpriteThumbnail {
  url: string;
  column: number;
  row: number;
  columns: number;
  rows: number;
}

interface SpriteSheet { url: string; width: number; height: number }
// Store dimensions, never image elements. Failed loads are retryable.
const sheets = new Map<string, Promise<SpriteSheet>>();

export function resolveSpriteSheet(url: string): Promise<SpriteSheet> {
  const existing = sheets.get(url);
  if (existing) return existing;
  const pending = new Promise<SpriteSheet>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve({url, width: img.naturalWidth, height: img.naturalHeight});
    img.onerror = reject;
    img.src = url;
  }).catch(error => {
    if (url.endsWith('.webp')) return resolveSpriteSheet(url.slice(0, -5) + '.png');
    throw error;
  }).catch(error => { sheets.delete(url); throw error; });
  sheets.set(url, pending);
  return pending;
}

export function deferredSpriteThumbnails(url: string, metadata: Record<string, SpriteMeta>) {
  return async (codes: readonly string[], signal: AbortSignal): Promise<ReadonlyMap<string, SpriteThumbnail>> => {
    const icons = new Map<string, SpriteThumbnail>();
    const known = codes.filter(code => Object.prototype.hasOwnProperty.call(metadata, code));
    if (signal.aborted || !known.length) return icons;
    const atlas = await resolveSpriteSheet(url);
    if (signal.aborted) return icons;
    for (const code of known) {
      const rect = metadata[code];
      if (!rect) continue;
      const {x,y,width,height} = rect;
      if (![x,y,width,height].every(Number.isInteger) || x < 0 || y < 0 ||
          width <= 0 || height <= 0 || x + width > atlas.width || y + height > atlas.height) continue;
      icons.set(code, {url: atlas.url, column: x / width, row: y / height,
        columns: atlas.width / width, rows: atlas.height / height});
    }
    return icons;
  };
}

/**
  * Fetches a single named icon from a Mapillary sprite sheet and returns
  * it as a base64 PNG data URL, ready to use in an ArcGIS picture-marker
  * symbol `url` property.
  * @param spriteJSONUrl  URL to the sprite JSON file (coordinates + sizes)
  * @param spritePNGUrl   URL to the sprite PNG image
  * @param iconName       Key name of the icon inside the JSON
*/
export async function loadSpriteIconDataURL(
  spriteJSONUrl: string,
  spritePNGUrl:  string,
  iconName:      string
): Promise<string> {
  const spriteData = await loadSpriteMetadata(spriteJSONUrl);

  if (!spriteData[iconName]) {
    throw new Error(`Icon '${iconName}' not found in sprite JSON`);
  }

  const { x, y, width, height, pixelRatio } = spriteData[iconName];
  const ratio = pixelRatio || 1;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = spritePNGUrl;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = width  / ratio;
      canvas.height = height / ratio;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      ctx.drawImage(
        img,
        x, y, width, height,                    // source rect
        0, 0, width / ratio, height / ratio      // dest rect
      );

      resolve(canvas.toDataURL('image/png'));
    };

    img.onerror = reject;
  });
}

// Batch helpers

/**
  * Processes an array in small synchronous chunks, yielding to the browser's
  * main thread between chunks via `setTimeout(fn, 0)`.
  * This prevents long-running loops from freezing UI animations (e.g. the
  * splash-screen progress bar) while iterating over hundreds of sprite codes.
  * @param items      Array of items to process
  * @param chunkSize  How many items to process before yielding
  * @param iterator   Called for each item; may return a value or null/undefined
  * @param onComplete Called once with all non-null results when done
*/
export function processInChunks<T, R>(
  items:      T[],
  chunkSize:  number,
  iterator:   (item: T) => Promise<R | null | undefined> | (R | null | undefined),
  onComplete: (results: R[]) => void,
  signal?: AbortSignal
): void {
  let index = 0;
  const results: R[] = [];

  const nextChunk = async () => {
    if (signal?.aborted) return;
    const end = Math.min(index + chunkSize, items.length);
    for (let i = index; i < end; i++) {
      if (signal?.aborted) return;
      const res = await iterator(items[i]);
      if (signal?.aborted) return;
      if (res != null) results.push(res as R);
    }
    index = end;

    if (index < items.length) {
      // Yield to main thread then continue
      setTimeout(nextChunk, 0);
    } else {
      onComplete(results);
    }
  };

  nextChunk();
}

/**
  * Loads icons for every entry in `codes` from a sprite sheet and returns
  * an array of `{ value, label, iconUrl }` option objects, ready to use
  * in a GlassSelect dropdown.
  * Skips any code that has no matching entry in the sprite JSON, or whose
  * cropped image fails to produce a valid data URL.
  * @param codes           Array of raw Mapillary value codes to load
  * @param spriteBaseUrl   Base URL without extension (`.json` / `.png` appended)
  * @param labelFn         Converts a raw code to a human-friendly label string
*/
export async function loadSpriteOptions(
  codes:         string[],
  spriteBaseUrl: string,
  labelFn:       (code: string) => string
): Promise<Array<{ value: string; label: string; iconUrl: string }>> {
  const [spriteData, img] = await Promise.all([
    loadSpriteMetadata(`${spriteBaseUrl}.json`),
    loadImage(`${spriteBaseUrl}.png`),
  ]);

  const options: Array<{ value: string; label: string; iconUrl: string }> = [];

  for (const code of codes) {
    if (!spriteData[code]) continue;
    try {
      const iconUrl = cropSpriteImage(img, spriteData[code]);
      if (iconUrl) {
        options.push({ value: labelFn(code), label: labelFn(code), iconUrl });
      }
    } catch {
      // silently skip icons that fail to crop
    }
  }

  return options;
}

/** A local catalog thumbnail. No canvas crops or data URLs. */
export function paintDetectionIcon(node: HTMLElement, sprite: SpriteThumbnail, size: number): void {
  node.style.cssText = `display:inline-block;flex:none;width:${size}px;height:${size}px;background-repeat:no-repeat`;
  node.style.backgroundImage = `url(${JSON.stringify(sprite.url)})`;
  node.style.backgroundPosition = `${-sprite.column * size}px ${-sprite.row * size}px`;
  node.style.backgroundSize = `${sprite.columns * size}px ${sprite.rows * size}px`;
}

// Keep metadata only. A standard-density preview requests the larger atlas
// only when explicitly enlarged or when the map already uses large icons.
const previewIndexes = new Map<string, Promise<Record<string, SpriteMeta>>>();
export async function detailedDetectionIcon(base: string, code: string, signal: AbortSignal) {
  const path = base + '@2x';
  let index = previewIndexes.get(path);
  if (!index) {
    index = loadSpriteMetadata(path + '.json').catch(error => { previewIndexes.delete(path); throw error; });
    previewIndexes.set(path, index);
  }
  const metadata = await index;
  if (signal.aborted) return;
  return (await deferredSpriteThumbnails(path + '.webp', metadata)([code], signal)).get(code);
}
