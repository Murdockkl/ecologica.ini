import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createApp} from '../app.js';
import {previewStore,mysqlStore} from '../src/storage.js';
import seed from '../src/seed.js';

async function serve(store,fn){
  const server=createApp(store).listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  try { await fn((url,options)=>fetch(base+url,options),base); }
  finally {server.close();await once(server,'close');}
}

// Exercita as consultas e rotas com um banco em memória para os testes locais.
// Ajusta duas funções de data específicas do MySQL. Não substitui um teste
// de conexão e importação em um servidor MySQL real.
function testPool(){
  const db=new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE noticias(id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, subtitulo TEXT NOT NULL, conteudo TEXT NOT NULL, imagem_principal TEXT NOT NULL, imagem_blob BLOB, imagem_mime TEXT, em_destaque INTEGER DEFAULT 0, data_criacao TEXT);
    CREATE TABLE usuarios(id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, senha TEXT NOT NULL, fkPerfil INTEGER NOT NULL, created TEXT, modified TEXT);
    CREATE TABLE sessoes(token_hash TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL, expira_em TEXT NOT NULL);
    CREATE TABLE perfil_pagina(fkPerfil INT, fkPagina INT);
    INSERT INTO perfil_pagina VALUES (1,6);
  `);
  const insert=db.prepare('INSERT INTO noticias (id,titulo,subtitulo,conteudo,imagem_principal,em_destaque,data_criacao) VALUES (?,?,?,?,?,?,?)');
  for(const n of seed) insert.run(n.id,n.titulo,n.subtitulo,n.conteudo,n.imagem_principal,n.em_destaque,n.data_criacao);
  const pool={async execute(sql,args){
    const translated=sql.replaceAll('DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY)',"datetime('now','+7 days')").replaceAll('UTC_TIMESTAMP()', "datetime('now')");
    const stmt=db.prepare(translated);
    if(/^SELECT/i.test(sql)){
      const rows=stmt.all(...args).map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v instanceof Uint8Array?Buffer.from(v):v])));
      return [rows];
    }
    const r=stmt.run(...args);
    return [{insertId:Number(r.lastInsertRowid),affectedRows:Number(r.changes)}];
  }};
  return {db,pool};
}
const post=(body,cookie)=>({method:'POST',body,redirect:'manual',headers:cookie?{cookie}:{}});
const form=(data)=>new URLSearchParams(data);

test('prévia: páginas originais, notícias, busca, assets e áreas restritas',async()=>{
  await serve(previewStore,async get=>{
    const home=await get('/');
    assert.equal(home.status,200);
    const html=await home.text();
    assert.equal((html.match(/class="cards"/g)||[]).length,6);
    assert.equal((html.match(/class="noticia"/g)||[]).length,5);
    assert.match(html,/Descarte Eletrônico/);
    for(const path of ['/index.php','/PNRS.php','/residuos.php','/cooperativas.php','/sobre.php','/acesso_negado.php','/login.html','/cadastro.html','/home.css','/logos/logo.jpg','/scriptcadastro.js']){
      assert.equal((await get(path)).status,200,path);
    }
    for(const n of seed){
      assert.equal((await get('/noticia.php?id='+n.id)).status,200);
      assert.equal((await get('/uploads/'+encodeURIComponent(n.imagem_principal))).status,200);
    }
    assert.equal((await get('/noticia.php?id=0')).status,404);
    assert.match(await (await get('/consultar.php?query=corais')).text(),/Corais/);
    assert.match(await (await get('/consultar.php?query=abcxyz987')).text(),/Nenhum resultado/);
    assert.equal((await get('/postar.php',{redirect:'manual'})).headers.get('location'),'/acesso_negado.php');
    assert.equal((await get('/login.php',post(form({email:'teste@exemplo.com',senha:'teste'})))).status,503);
    for(const path of ['/src/seed.js','/database/ecologica.sql','/.env','/senhas.txt']) assert.equal((await get(path)).status,404);
  });
});

test('cadastro, login, privilégios, postagem, edição, exclusão e sessão',async()=>{
  const {db,pool}=testPool();
  try {
    await serve(mysqlStore(pool),async (get,base)=>{
      const creds={nome:'Teste Local',email:'teste@exemplo.com',senha:'teste-password'};
      assert.equal((await get('/processa.php',post(form(creds)))).status,200);
      assert.equal((await get('/processa.php',post(form(creds)))).status,409);
      assert.equal((await get('/login.php',post(form({...creds,senha:'errada'})))).status,401);
      const login=await get('/login.php',post(form(creds)));
      assert.equal(login.status,200);
      const cookie=login.headers.get('set-cookie').split(';')[0];
      assert.match(login.headers.get('set-cookie'),/HttpOnly/);
      assert.match(await(await get('/',{headers:{cookie}})).text(),/Teste Local/);
      assert.equal((await get('/postar.php',{headers:{cookie},redirect:'manual'})).status,303);
      assert.equal((await get('/salvar_noticia.php',post(form({titulo:'intruso'}),cookie))).status,303);
      db.prepare('UPDATE usuarios SET fkPerfil=1 WHERE email=?').run(creds.email);
      assert.equal((await get('/postar.php',{headers:{cookie}})).status,200);
      assert.equal((await get('/listar.php',{headers:{cookie}})).status,200);
      const body=new FormData();
      body.set('titulo','Notícia de teste');
      body.set('subtitulo','Subtítulo');
      body.set('conteudo','<p>Notícia <strong>formatada</strong></p><script>alert(1)</script>');
      body.set('em_destaque','1');
      body.set('imagem_principal',new Blob([readFileSync(new URL('../public/logos/logo.jpg',import.meta.url))],{type:'image/jpeg'}),'teste.jpg');
      assert.equal((await get('/salvar_noticia.php',post(body,cookie))).status,200);
      const id=db.prepare('SELECT MAX(id) id FROM noticias').get().id;
      const html=await(await get('/noticia.php?id='+id)).text();
      assert.match(html,/Notícia de teste/);
      assert.match(html,/<strong>formatada<\/strong>/);
      assert.doesNotMatch(html,/<script>alert\(1\)<\/script>/);
      assert.equal((await get('/imagem/'+id)).headers.get('content-type'),'image/jpeg');
      const edit=await get('/editar.php?id='+id,{headers:{cookie}});
      assert.match(await edit.text(),/Notícia de teste/);
      const editBody=new FormData();
      editBody.set('titulo','Notícia editada');editBody.set('subtitulo','Subtítulo');editBody.set('conteudo','<p>Texto editado.</p>');
      assert.equal((await get('/editar.php?id='+id,post(editBody,cookie))).status,200);
      assert.match(await(await get('/noticia.php?id='+id)).text(),/Notícia editada/);
      const denied=await get('/listar.php',{...post(form({id:String(id)}),cookie),headers:{cookie,origin:'https://outro-site.com'}});
      assert.equal(denied.status,403);
      const deleted=await get('/listar.php',post(form({id:String(id)}),cookie));
      assert.equal(deleted.status,303);
      assert.equal((await get('/noticia.php?id='+id)).status,404);
      assert.equal((await get('/imagem/'+id)).status,404);
      assert.equal((await get('/logout.php',{headers:{cookie},redirect:'manual'})).status,302);
      assert.equal((await get('/listar.php',{headers:{cookie},redirect:'manual'})).status,303);
    });
  } finally { db.close(); }
});
