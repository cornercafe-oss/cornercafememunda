import { build } from 'vite';
import { copyFile, cp, readFile, writeFile } from 'node:fs/promises';
import react from '@vitejs/plugin-react';

await build({
  configFile: false,
  plugins: [react()],
  build: {
    outDir: 'dist/file-preview',
    lib: {
      entry: 'src/main.tsx',
      name: 'CornerCafe',
      formats: ['iife'],
      fileName: 'file-app',
      cssFileName: 'file-app',
    },
  },
});

const [html, css, js] = await Promise.all([
  readFile('dev.html', 'utf8'),
  readFile('dist/file-preview/file-app.css', 'utf8'),
  readFile('dist/file-preview/file-app.iife.js', 'utf8'),
]);
const embeddedApp = `    <style>\n${css}\n</style>\n    <script>\n${js.replaceAll('</script', '<\\/script')}\n</script>`;
const standalone = html.replace(
  '    <script type="module" src="/src/main.tsx"></script>',
  () => embeddedApp,
);
await Promise.all([
  writeFile('index.html', standalone),
  copyFile('dist/dev.html', 'dist/index.html'),
  copyFile('dist/file-preview/file-app.css', 'file-app.css'),
  copyFile('dist/file-preview/file-app.iife.js', 'file-app.iife.js'),
  cp('public/menu-items', 'menu-items', { recursive: true, force: true }),
  cp('public/images', 'images', { recursive: true, force: true }),
]);
