// Prepara apenas os recursos públicos das bibliotecas instaladas pelo npm.
// A pasta public/vendor é gerada durante npm ci/install e não vai ao GitHub.
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = join(root, 'node_modules');
const vendor = join(root, 'public', 'vendor');

function copy(pkg, from, to) {
  const src = join(modules, pkg, from);
  const dest = join(vendor, to);
  mkdirSync(dirname(dest), {recursive:true});
  cpSync(src, dest, {recursive:true, filter: path => !/\.(php|asp|aspx|cgi)$/i.test(path)});
}
rmSync(vendor, {recursive:true, force:true});

copy('jquery','dist/jquery.min.js','jquery/jquery.min.js');
copy('jquery','LICENSE.txt','jquery/LICENSE.txt');
copy('slick-carousel','slick/slick.min.js','slick/slick.min.js');
copy('slick-carousel','LICENSE','slick/LICENSE');
copy('boxicons','css/boxicons.min.css','boxicons/css/boxicons.min.css');
copy('boxicons','fonts','boxicons/fonts');
copy('boxicons','LICENSE','boxicons/LICENSE');

// Somente pesos normais 300–700, os mesmos usados nas folhas de estilo.
const weights = [300,400,500,600,700];
const fontDir = join(modules,'@fontsource/poppins');
const fontCSS = weights.map(w=>readFileSync(join(fontDir,w+'.css'),'utf8')).join('\n')+'\n';
mkdirSync(join(vendor,'poppins'), {recursive:true});
writeFileSync(join(vendor,'poppins','poppins.css'),fontCSS);
for(const name of readdirSync(join(fontDir,'files'))) {
  if(weights.some(w=>name.endsWith('-'+w+'-normal.woff2')||name.endsWith('-'+w+'-normal.woff'))) {
    copy('@fontsource/poppins','files/'+name,'poppins/files/'+name);
  }
}
copy('@fontsource/poppins','LICENSE','poppins/LICENSE');

// O CKEditor usa recursos carregados dinamicamente: preserve os idiomas e
// arquivos dos plugins presentes na configuração padrão, mas não os de
// plugins extras, exemplos, outros temas ou adaptadores não utilizados.
const editor = join(modules,'ckeditor4');
for(const name of ['ckeditor.js','config.js','contents.css','styles.js','LICENSE.md','lang','assets','vendor','skins/moono-lisa']) {
  copy('ckeditor4',name,'ckeditor/'+name);
}
const source = readFileSync(join(editor,'ckeditor.js'),'utf8');
for(const sprite of ['icons.png','icons_hidpi.png']) copy('ckeditor4','plugins/'+sprite,'ckeditor/plugins/'+sprite);
const standardPlugins = source.match(/config\.plugins="([^"]+)"/)?.[1]?.split(',');
if(!standardPlugins?.length) throw new Error('Não foi possível identificar os plugins padrão do CKEditor.');
for(const plugin of standardPlugins) {
  if(existsSync(join(editor,'plugins',plugin))) copy('ckeditor4','plugins/'+plugin,'ckeditor/plugins/'+plugin);
}
console.log('Bibliotecas públicas preparadas em public/vendor.');
