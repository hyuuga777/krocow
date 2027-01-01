import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      'three/addons/environments/RoomEnvironment.js': path.resolve(
        __dirname,
        'src/vendor/three/RoomEnvironment.js',
      ),
      three: path.resolve(__dirname, 'src/vendor/three/three.module.min.js'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
