import * as THREE from 'three';

const maxConcurrent = 3;
let active = 0;
const queue = [];
const cache = new Map(); // url -> Promise<Texture|null>

const textureLoader = new THREE.TextureLoader();

function scheduleWork() {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(processQueue, { timeout: 500 });
  } else {
    window.setTimeout(processQueue, 0);
  }
}

function processQueue() {
  while (active < maxConcurrent && queue.length > 0) {
    const job = queue.shift();
    active++;

    textureLoader.load(
      job.url,
      (texture) => {
        // Three r160+ uses colorSpace instead of encoding.
        try {
          if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
        } catch {
          // Non-fatal; keep texture as-is.
        }
        active--;
        scheduleWork();
        job.resolve(texture);
      },
      undefined,
      (err) => {
        console.warn(`Texture load failed: ${job.url}`, err);
        active--;
        scheduleWork();
        job.resolve(null);
      }
    );
  }
}

export function enqueueTexture(url) {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return cache.get(url);

  const promise = new Promise((resolve) => {
    queue.push({ url, resolve });
    scheduleWork();
  });

  cache.set(url, promise);
  return promise;
}

