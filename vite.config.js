import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss()],
  // O 3D (Three.js, src/3d/) vem num pedaço separado de ~640 kB (165 kB comprimido), carregado só
  // na primeira interação. O aviso padrão de 500 kB não se aplica a ele.
  build: {
    chunkSizeWarningLimit: 800,
    // Duas páginas: o site e a política de privacidade (/privacidade/).
    rollupOptions: { input: { inicio: 'index.html', privacidade: 'privacidade/index.html' } }
  },
})
