import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // relative asset paths: works under https://<user>.github.io/<repo>/
  plugins: [react(), tailwindcss()],
  test: { globals: true },
})
