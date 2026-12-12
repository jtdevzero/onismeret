import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Emits sw.js with a precache list of every built asset and a content-hash version. */
function serviceWorker() {
  return {
    name: 'microvita-sw',
    apply: 'build' as const,
    generateBundle(_: unknown, bundle: Record<string, { type: string; fileName: string; code?: string; source?: string | Uint8Array }>) {
      const files = Object.values(bundle).map((f) => f.fileName).sort();
      const hash = createHash('sha256');
      for (const f of Object.values(bundle)) hash.update(f.fileName).update(f.type === 'chunk' ? (f.code ?? '') : (f.source ?? ''));
      const list = ['./', ...files, 'manifest.webmanifest', 'icon.svg'];
      const src = readFileSync('sw-template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__PRECACHE__', JSON.stringify(list));
      (this as unknown as { emitFile(f: object): void }).emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: {
    rollupOptions: {
      output: {
        // react rarely changes and the datasheets change often: separate files cache and update independently
        manualChunks(id: string) {
          if (id.includes('node_modules/react')) return 'vendor';
          if (id.includes('/content/entities/') || id.includes('/content/characters/')) return 'datasheets';
          return undefined;
        },
      },
    },
  },
  server: { fs: { allow: ['../..'] } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    coverage: { include: ['src/core/**'], reporter: ['text'] },
  },
});
