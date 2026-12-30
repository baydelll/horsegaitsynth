import { cpSync, rmSync, mkdirSync } from 'node:fs'

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
for (const path of ['index.html', 'css', 'js', 'assets', 'vendor']) {
  cpSync(path, 'dist/' + path, { recursive: true })
}
