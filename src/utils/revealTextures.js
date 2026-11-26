import * as THREE from "three";

const textureCache = new Map();
const pendingLoads = new Map();

function loadSingleTexture(url) {
    return new Promise((resolve, reject) => {
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin("anonymous");
        loader.load(
            url,
            (tex) => resolve(tex),
            undefined,
            (err) => reject(err)
        );
    });
}

/**
 * Loads and caches a Three.js texture safely with CORS retry fallback.
 * Never throws; resolves to null if the URL is unreachable or CORS-blocked.
 */
export function loadRevealTexture(url) {
    if (!url) return Promise.resolve(null);
    if (textureCache.has(url)) {
        return Promise.resolve(textureCache.get(url));
    }
    if (pendingLoads.has(url)) {
        return pendingLoads.get(url);
    }

    const promise = (async () => {
        try {
            const tex = await loadSingleTexture(url);
            textureCache.set(url, tex);
            return tex;
        } catch {
            // Retry external URLs with a cache-buster in case a non-CORS <img> cached the same URL first
            if (/^https?:\/\//i.test(url)) {
                try {
                    const separator = url.includes("?") ? "&" : "?";
                    const tex = await loadSingleTexture(
                        `${url}${separator}_glcors=1`
                    );
                    textureCache.set(url, tex);
                    return tex;
                } catch {
                    return null;
                }
            }
            return null;
        } finally {
            pendingLoads.delete(url);
        }
    })();

    pendingLoads.set(url, promise);
    return promise;
}

export function getCachedRevealTexture(url) {
    return textureCache.get(url) ?? null;
}

export function preloadRevealAssets(urls = []) {
    loadRevealTexture("/smoke_mask.png");
    urls.forEach((url) => {
        if (url) loadRevealTexture(url);
    });
}
