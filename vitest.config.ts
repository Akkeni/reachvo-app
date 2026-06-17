import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react() as never],
  test: {
    environment: 'node', // Since we're testing API routes and workers
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
