// Pixel ratio of the exported image: sharper than the screen on most displays
const EXPORT_SCALE = 2;
// Transparent space between two parts of the card in the exported image (CSS pixels)
const PARTS_GAP = 32;

/** File name built from the card name, e.g. "Super Saiyan Goku!" -> "super-saiyan-goku.png" */
function toFileName(cardName: string): string {
  const slug = cardName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'dokkan-card'}.png`;
}

/** Draws the captures next to each other on a single canvas */
function combineSideBySide(captures: HTMLCanvasElement[]): HTMLCanvasElement {
  const gap = PARTS_GAP * EXPORT_SCALE;
  const canvas = document.createElement('canvas');
  canvas.width =
    captures.reduce((total, capture) => total + capture.width, 0) +
    gap * (captures.length - 1);
  canvas.height = Math.max(...captures.map((capture) => capture.height));

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not supported');

  let x = 0;
  for (const capture of captures) {
    context.drawImage(capture, x, 0);
    x += capture.width + gap;
  }
  return canvas;
}

function downloadCanvas(canvas: HTMLCanvasElement, fileName: string): Promise<void> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('The image could not be encoded'));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      // Released after the download has started
      setTimeout(() => URL.revokeObjectURL(url));
      resolve();
    }, 'image/png'),
  );
}

/**
 * Captures the card once per view (stats, passive, links... and the domain
 * when there is one) and downloads the captures side by side in a single PNG.
 * The capture library is loaded on demand to keep it out of the initial bundle.
 * The artwork is fetched again by the library: the image server must allow
 * this site in its CORS settings.
 * @param element - the card element, captured as it is displayed
 * @param views - each one displays a view of the card, rendered when it returns
 */
export async function downloadCardAsPng(
  element: HTMLElement,
  cardName: string,
  views: (() => void)[],
): Promise<void> {
  const { domToCanvas } = await import('modern-screenshot');

  const captures: HTMLCanvasElement[] = [];
  for (const showView of views) {
    showView();
    captures.push(await domToCanvas(element, { scale: EXPORT_SCALE }));
  }

  await downloadCanvas(combineSideBySide(captures), toFileName(cardName));
}
