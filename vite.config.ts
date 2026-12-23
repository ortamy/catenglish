import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

function readSafeGit(cmd: string): string {
  try {
    return execSync(cmd, {cwd: rootDir, stdio: ['ignore', 'pipe', 'ignore']})
      .toString('utf8')
      .trim();
  } catch {
    return '';
  }
}

function resolveViteBuildMetadata() {
  let pkgVersion = '1.0.0';
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(rootDir, 'package.json'), 'utf8')
    ) as {version?: string};
    if (pkg.version && pkg.version.trim()) {
      pkgVersion = pkg.version.trim();
    }
  } catch {
    pkgVersion = '1.0.0';
  }

  const rawCommit =
    process.env.VITE_APP_COMMIT ||
    process.env.APP_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_SHA ||
    process.env.SOURCE_VERSION ||
    readSafeGit('git rev-parse --short HEAD') ||
    process.env.K_REVISION ||
    'workspace';

  const commit = /^[0-9a-f]{10,40}$/i.test(rawCommit.trim())
    ? rawCommit.trim().slice(0, 7)
    : rawCommit.trim();

  const branch =
    (
      process.env.VITE_APP_BRANCH ||
      process.env.APP_BRANCH ||
      process.env.GITHUB_REF_NAME ||
      readSafeGit('git rev-parse --abbrev-ref HEAD') ||
      (process.env.K_SERVICE ? 'ai-studio' : 'workspace')
    ).trim();

  const builtAt = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

  return {pkgVersion, commit, branch, builtAt};
}

export default defineConfig(() => {
  const buildMeta = resolveViteBuildMetadata();
  return {
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(buildMeta.pkgVersion),
      'import.meta.env.VITE_APP_COMMIT': JSON.stringify(buildMeta.commit),
      'import.meta.env.VITE_APP_BRANCH': JSON.stringify(buildMeta.branch),
      'import.meta.env.VITE_APP_BUILT_AT': JSON.stringify(buildMeta.builtAt),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    worker: {
      format: 'es' as const,
    },
    build: {
      chunkSizeWarningLimit: 850,
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            const norm = id.replace(/\\/g, '/');
            if (
              norm.includes('/src/data/dictionaryAtlas')
            ) {
              return 'data-dictionary-atlas';
            }
            if (norm.includes('/src/data/curriculumIndex')) {
              return 'data-curriculum-index';
            }
            if (!norm.includes('node_modules')) return undefined;
            if (norm.includes('/three/')) {
              return 'vendor-three';
            }
            if (
              norm.includes('/recharts/') ||
              norm.includes('/d3-') ||
              norm.includes('/d3/')
            ) {
              return 'vendor-charts';
            }
            if (norm.includes('/lucide-react/')) {
              return 'vendor-icons';
            }
            if (norm.includes('/motion/') || norm.includes('/framer-motion/')) {
              return 'vendor-motion';
            }
            if (
              norm.includes('/react/') ||
              norm.includes('/react-dom/')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
