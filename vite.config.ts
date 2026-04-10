import { defineConfig } from 'vite'
import { resolve } from 'path'
import { copyFileSync, existsSync, mkdirSync } from 'fs'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rollupOptions: {
      external: ['node:fs', 'node:path', 'node:crypto'],
      output: {
        preserveModules: false,
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
  },
  plugins: [
    {
      name: 'copy-phone-dat',
      closeBundle() {
        const phoneDatPath = resolve(__dirname, 'phone.dat')
        const distDir = resolve(__dirname, 'dist')

        if (!existsSync(distDir)) {
          mkdirSync(distDir, { recursive: true })
        }

        if (existsSync(phoneDatPath)) {
          copyFileSync(phoneDatPath, resolve(distDir, 'phone.dat'))
          console.log('phone.dat copied to dist/')
        }
      },
    },
  ],
})
