import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import fs from 'node:fs'

// heatmap.js@2.0.5 ships a bug in Canvas2dRenderer._colorize: after mutating the
// pixel buffer in place it does `img.data = imgData`. In modern browsers
// ImageData.data is a read-only accessor, so that assignment throws
// `TypeError: Cannot assign to read only property 'data'`, which aborts
// _colorize and leaves the heatmap canvas completely blank. The reassignment is
// redundant (imgData already references the live buffer), so we strip it.
//
// Two code paths need patching, because heatmap.js is a UMD bundle:
//   - dev: Vite prebundles it with esbuild (optimizeDeps). It MUST stay
//     prebundled so esbuild's CJS->ESM interop yields the default export
//     (excluding it makes the UMD browser branch run `context.h337 = ...`
//     against an undefined `context`, crashing the import). So we patch via an
//     esbuild onLoad hook injected into optimizeDeps.
//   - build: Rollup bundles it; the prebundle hook does not run, so we also
//     patch in a `transform` hook (runs on the raw source, pre-minification).
// Either way the fix is durable across `npm install` without editing node_modules.
const HEATMAP_RE = /heatmap\.js[\\/]build[\\/]heatmap\.js$/
const stripBadAssignment = (code: string) => code.replace(/\n?\s*img\.data = imgData;?/g, '')

function patchHeatmapJs(): Plugin {
  return {
    name: 'patch-heatmapjs-readonly-imagedata',
    transform(code, id) {
      if (!HEATMAP_RE.test(id) || !code.includes('img.data = imgData')) return null
      return { code: stripBadAssignment(code), map: null }
    },
    config() {
      return {
        optimizeDeps: {
          esbuildOptions: {
            plugins: [
              {
                name: 'patch-heatmapjs-readonly-imagedata-esbuild',
                setup(build) {
                  build.onLoad({ filter: HEATMAP_RE }, (args) => ({
                    contents: stripBadAssignment(fs.readFileSync(args.path, 'utf8')),
                    loader: 'js',
                  }))
                },
              },
            ],
          },
        },
      }
    },
  }
}

export default defineConfig({
  plugins: [patchHeatmapJs(), vue()],
  server: {
    port: 5173,
  },
})
