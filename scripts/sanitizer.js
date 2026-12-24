// Converte o sanitizador e suas dependências ES Modules em um único CommonJS
// compatível com o loader de produção do Vercel, sem desativar a sanitização.
import {buildSync} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
buildSync({
  entryPoints:[join(root,'node_modules/sanitize-html/index.js')],
  outfile:join(root,'src/generated/sanitize-html.cjs'),
  bundle:true,
  platform:'node',
  format:'cjs',
  target:'node22',
  legalComments:'inline',
  logLevel:'warning'
});
console.log('Sanitizador compatível com CommonJS preparado.');
