import { readFile } from 'node:fs/promises';

/**
 * Host half of the Raiden Shogun skin.
 *
 * Only the immutable artwork allow-listed below is exposed, at same-origin
 * URLs under /skin-assets/raiden-shogun. The route is removed with the plugin.
 */
const PREFIX = '/skin-assets/raiden-shogun';
const FILES = new Map([
  ['raiden-bg.jpg', 'image/jpeg'],
  ['raiden-full.png', 'image/png'],
  ['raiden-chibi.webp', 'image/webp'],
  ['raiden-electro.webp', 'image/webp'],
  ['favicon.png', 'image/png'],
]);
const ASSET_DIRECTORY = new URL('./assets/runtime/', import.meta.url);

export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const server = webCtx.get('webServer');
    webCtx.effect(() => server.register({
      kind: 'prefix',
      path: PREFIX,
      // Public, immutable presentation artwork. Making this explicit keeps
      // image requests independent of the page's session transport while the
      // allow-list still prevents reading any other package file.
      auth: 'anonymous',
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { Allow: 'GET, HEAD' }).end();
          return;
        }
        const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
        const file = pathname.slice(PREFIX.length + 1);
        const type = FILES.get(file);
        if (!pathname.startsWith(`${PREFIX}/`) || type === undefined) {
          res.writeHead(404).end();
          return;
        }
        let bytes;
        try {
          bytes = await readFile(new URL(file, ASSET_DIRECTORY));
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          res.writeHead(404).end();
          return;
        }
        res.writeHead(200, {
          'Content-Type': type,
          'Content-Length': bytes.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(req.method === 'HEAD' ? undefined : bytes);
      },
    }), 'ui-skin-raiden-shogun: packaged artwork');
  });
}
