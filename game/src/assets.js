// Offline asset loader for all 7 bespoke Sundial Reach painterly world vistas, atlas chart, and transparent hero sprites.

const ASSET_PATHS = {
  vistaHarbor: './assets/vista-harbor.webp',
  vistaShoals: './assets/vista-shoals.webp',
  vistaCanyon: './assets/vista-canyon.webp',
  atlasChart: './assets/atlas-chart.webp',
  heroCartographer: './assets/hero-cartographer.webp',
  heroWindskiff: './assets/hero-windskiff.webp',
  heroGlider: './assets/hero-glider.webp',
};

function loadSingleImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load local asset: ${src}`));
    img.src = src;
  });
}

export async function loadPainterlyAssets() {
  const entries = await Promise.all(
    Object.entries(ASSET_PATHS).map(async ([key, path]) => {
      const image = await loadSingleImage(path);
      return [key, image];
    })
  );
  return Object.fromEntries(entries);
}
