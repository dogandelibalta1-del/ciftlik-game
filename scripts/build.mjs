import { build } from 'esbuild'
import { readFile, cp, mkdir, rm, access } from 'node:fs/promises'
await rm('dist', { recursive: true, force: true })
await mkdir('dist/server', { recursive: true })
await cp('public', 'dist/client', { recursive: true })
await cp('drizzle', 'dist/.openai/drizzle', { recursive: true })
try {
  await access('.openai/hosting.json')
  await cp('.openai', 'dist/.openai', { recursive: true })
} catch {}
for (const [from, to] of [
  ['web/main', 'client/app'],
  ['server/index', 'server/index'],
]) {
  await build({
    entryPoints: ['src/' + from + '.ts'],
    bundle: true,
    format: 'esm',
    outfile: 'dist/' + to + '.js',
    target: 'es2022',
    minify: true,
    define: {
      __INDEX__: JSON.stringify(await readFile('public/index.html', 'utf8')),
      __SITES__: JSON.stringify(process.env.SITE_BUILD === '1'),
    },
  })
}
for (const name of ['latin', 'latin-ext']) {
  const file = 'nunito-' + name + '-800-normal.woff2'
  await cp('node_modules/@fontsource/nunito/files/' + file, 'dist/client/' + file)
}
await cp('node_modules/@fontsource/nunito/LICENSE', 'dist/client/nunito-license.txt')
