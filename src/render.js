import ejs from 'ejs';
import sanitizeHtml from './generated/sanitize-html.cjs';
import templates from './templates.js';

const escape = ejs.escapeXML;
const compiled = Object.fromEntries(Object.entries(templates).map(([name,html])=>[name,ejs.compile(html,{filename:name+'.ejs'})]));
export function safeContent(html) {
  // Conserva a formatação do editor, mas impede código ativo nas notícias.
  return sanitizeHtml(html || '',{
    allowedTags: [...sanitizeHtml.defaults.allowedTags,'img','h1','h2','u','s','span','sup','sub'],
    allowedAttributes: {a:['href','title'],img:['src','alt','width','height'], '*':['style']},
    allowedStyles: {'*': {
      'text-align':[/^(left|right|center|justify)$/],
      'color':[/^#[0-9a-f]{3,8}$/i,/^[a-z]+$/i],
      'background-color':[/^#[0-9a-f]{3,8}$/i,/^[a-z]+$/i],
      'font-weight':[/^(bold|normal|[1-9]00)$/],
      'text-decoration':[/^(underline|line-through)$/]
    }}
  });
}
export function imagePath(n) {
  if(n.imagem_mime) return '/imagem/'+n.id;
  return '/uploads/'+encodeURIComponent(n.imagem_principal || '');
}
const newsLink = n=> 'noticia.php?id='+n.id;
const image = (n, alt='Imagem da Notícia', cls='')=>`<img src="${escape(imagePath(n))}" alt="${alt}"${cls?' class="'+cls+'"':''}>`;
export function renderFeatured(items) {
  return items.length ? items.map(n=>`<div class="noticia"><a href="${newsLink(n)}">${image(n,'','img-noticia')}</a><div class="info-noticia"><p><a href="${newsLink(n)}">${escape(n.titulo)}</a></p></div></div>`).join('') : '<p>Nenhuma notícia em destaque.</p>';
}
export function renderCards(items, searchQuery) {
  const search = typeof searchQuery === 'string';
  if(!items.length) return search ? `<p>Nenhum resultado encontrado para "<strong>${escape(searchQuery)}</strong>".</p>` : '<p>Nenhuma publicação recente.</p>';
  return items.map(n=>{
    const title = search?`<a href="${newsLink(n)}">${escape(n.titulo)}</a>`:escape(n.titulo);
    const card = `<div class="cards">${image(n)}<div class="texto"><h4>${title}</h4><p>${escape(n.subtitulo)}</p></div></div>`;
    return search?card:`<a href="${newsLink(n)}">${card}</a>`;
  }).join('');
}
export function renderNews(n) {
  if(!n) return '<p>Notícia não encontrada.</p>';
  return `<h1 class="titulo-conteudo">${escape(n.titulo)}</h1><h2 class="subtitulo-noticia">${escape(n.subtitulo)}</h2><hr class="divisao"><p class="info-noticia">Publicado em: ${escape(n.data_criacao)}</p><div class="imagens">${image(n)}</div><p class="texto-noticia">${safeContent(n.conteudo)}</p>`;
}
export function render(page, data = {}) {
  return compiled[page]({user:null, mensagem:'', imagePath, ...data});
}
