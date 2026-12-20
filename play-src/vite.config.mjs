// ABOUTME: Configures the Portfolio Drive Vite build served from /play/.
// ABOUTME: Keeps the shared root site config available during Vite development.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const sharedSiteConfigPath = fileURLToPath(new URL('../assets/js/site-config.js', import.meta.url));
// The game reads the stops' text from these two pages one folder above /play/. The dev server serves play-src/ as
// its root, where ../cv.html is /cv.html, so it hands both over from the repository root.
const livePages = ['cv.html', 'projects.html'];
const playAssetCacheKey = process.env.PLAY_ASSET_CACHE_KEY || 'launch-marker-cleanup-20260607';

function serveSharedSiteConfig() {
  return {
    name: 'serve-shared-site-config',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { src: '/assets/js/site-config.js' },
          injectTo: 'body'
        }
      ];
    },
    configureServer(server) {
      for (const page of livePages) {
        server.middlewares.use(`/${page}`, async (request, response, next) => {
          try {
            response.setHeader('content-type', 'text/html; charset=utf-8');
            response.end(await readFile(fileURLToPath(new URL(`../${page}`, import.meta.url)), 'utf8'));
          } catch (error) {
            next(error);
          }
        });
      }
      server.middlewares.use('/assets/js/site-config.js', async (request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          next();
          return;
        }

        try {
          const config = await readFile(sharedSiteConfigPath, 'utf8');
          response.setHeader('content-type', 'text/javascript; charset=utf-8');
          response.end(request.method === 'HEAD' ? '' : config);
        } catch (error) {
          next(error);
        }
      });
    }
  };
}

function appendPlayAssetCacheKey() {
  return {
    name: 'append-play-asset-cache-key',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const key = encodeURIComponent(playAssetCacheKey);
        return html
          .replace(/(src="\.\/game-assets\/index\.js)(?=")/g, `$1?v=${key}`)
          .replace(/(href="\.\/game-assets\/index\.css)(?=")/g, `$1?v=${key}`);
      }
    }
  };
}

export default defineConfig({
  root: 'play-src',
  base: './',
  publicDir: false,
  plugins: [serveSharedSiteConfig(), appendPlayAssetCacheKey()],
  build: {
    outDir: '../play',
    emptyOutDir: false,
    assetsDir: 'game-assets',
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      input: 'play-src/index.html',
      output: {
        entryFileNames: 'game-assets/[name].js',
        chunkFileNames: 'game-assets/[name].js',
        assetFileNames: 'game-assets/[name][extname]'
      }
    }
  },
  server: {
    fs: {
      allow: ['..']
    }
  }
});
