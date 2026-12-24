// Ponto de entrada Express detectado automaticamente pela Vercel.
// Os endereços .php originais continuam funcionando (sem executar PHP).
import express from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import {fileURLToPath} from 'node:url';
import {defaultStore} from './src/storage.js';
import {render,renderFeatured,renderCards,renderNews,safeContent} from './src/render.js';

const sessionName = 'ecologica_session';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: 3.5*1024*1024, fields: 10, fieldSize: 1024*1024, files: 1}
});
const getString = (value) => typeof value==='string' ? value : '';
const validId = value => /^\d+$/.test(getString(value)) && Number.isSafeInteger(Number(value)) && Number(value)>0 ? Number(value) : null;
const cookie = req => (req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(sessionName+'='))?.slice(sessionName.length+1);
const htmlError = (message) => '<p class="error">'+message+'</p>';
const isEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <=250;
const cookieOpts = req => ({httpOnly:true, sameSite:'lax', secure:process.env.VERCEL==='1'||req.secure, path:'/'});
function readNews(body) {
  const titulo=getString(body?.titulo).trim(), subtitulo=getString(body?.subtitulo).trim(), conteudo=safeContent(getString(body?.conteudo));
  if(!titulo || !subtitulo || titulo.length>255 || subtitulo.length>255 || Buffer.byteLength(conteudo)>65000) return null;
  return {titulo,subtitulo,conteudo};
}
function imageMime(buf) {
  if(!buf) return null;
  if(buf.length>3 && buf[0]===255 && buf[1]===216 && buf[2]===255) return 'image/jpeg';
  if(buf.length>=8 && buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if(buf.length>=6 && ['GIF87a','GIF89a'].includes(buf.toString('ascii',0,6))) return 'image/gif';
  if(buf.length>=12 && buf.toString('ascii',0,4)==='RIFF' && buf.toString('ascii',8,12)==='WEBP') return 'image/webp';
  return null;
}

export function createApp(store=defaultStore()) {
  const app=express();
  app.disable('x-powered-by');
  app.set('trust proxy',1);
  app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff'); next();});
  // Vercel publica public/ diretamente; este middleware permite também executar localmente.
  app.use(express.static(fileURLToPath(new URL('./public/',import.meta.url)),{index:false}));
  app.use(express.urlencoded({extended:false,limit:'1mb'}));
  app.use(async (req,res,next)=>{
    res.set('Cache-Control','private, no-store');
    // Cookies SameSite e verificação da origem protegem as alterações de estado.
    if(req.method==='POST'){
      if(req.get('sec-fetch-site')==='cross-site') return res.status(403).send('Origem não autorizada.');
      const origin=req.get('origin');
      if(origin && new URL(origin).host!==req.get('host')) return res.status(403).send('Origem não autorizada.');
    }
    req.token=cookie(req);
    req.user=req.token?await store.getUser(req.token):null;
    next();
  });
  const show=(res,req,page,data={},status=200)=>res.status(status).type('html').send(render(page,{user:req.user,...data}));
  const requireAdmin=(req,res,next)=>{
    if(req.user?.fkPerfil!==1) return res.redirect(303,'/acesso_negado.php');
    next();
  };
  const requirePost=async(req,res,next)=>{
    if(!req.user || !(await store.canPost(req.user))) return res.redirect(303,'/acesso_negado.php');
    next();
  };
  const requiresDatabase=(req,res,next)=>{
    if(store.preview) return show(res,req,req.path==='/processa.php'?'processa':'login',{
      mensagem:htmlError('O banco de dados ainda não foi configurado. O site está em modo de prévia.')
    },503);
    next();
  };

  app.get(['/','/index.php'],async(req,res)=>show(res,req,'index',{
    destaqueHtml:renderFeatured(await store.featured()), recentesHtml:renderCards(await store.recent())
  }));
  for(const page of ['PNRS','residuos','cooperativas','sobre','acesso_negado']){
    app.get('/'+page+'.php',(req,res)=>show(res,req,page));
  }
  app.get('/consultar.php',async(req,res)=>{
    const query=getString(req.query.query);
    show(res,req,'consultar',{resultadosHtml:query?renderCards(await store.search(query.slice(0,500)),query):''});
  });
  app.get('/noticia.php',async(req,res)=>{
    const id=validId(req.query.id), noticia=id?await store.getNews(id):null;
    show(res,req,'noticia',{noticiaHtml:renderNews(noticia)},noticia?200:404);
  });
  app.get('/imagem/:id',async(req,res)=>{
    const id=validId(req.params.id), img=id?await store.getImage(id):null;
    if(!img || !['image/jpeg','image/png','image/gif','image/webp'].includes(img.imagem_mime)) return res.sendStatus(404);
    res.set('Cache-Control','public, max-age=3600').type(img.imagem_mime).send(img.imagem_blob);
  });

  app.get('/login.php',(req,res)=>res.redirect(302,'/login.html'));
  app.get('/processa.php',(req,res)=>res.redirect(302,'/cadastro.html'));
  app.post('/login.php',requiresDatabase,async(req,res)=>{
    const email=getString(req.body?.email).trim(), senha=getString(req.body?.senha);
    if(!isEmail(email)||!senha||Buffer.byteLength(senha)>72) return show(res,req,'login',{mensagem:htmlError('Email ou senha inválidos.')},400);
    const user=await store.findUser(email);
    const hash=user?.senha?.replace(/^\$2y\$/,'$2b$');
    if(!user||!hash||!(await bcrypt.compare(senha,hash))) return show(res,req,'login',{mensagem:htmlError('Email ou senha incorretos.')},401);
    await store.logout(req.token);
    const token=await store.login(user.id);
    res.cookie(sessionName,token,{...cookieOpts(req),maxAge:7*24*60*60*1000});
    req.user={id:user.id,nome:user.nome,fkPerfil:Number(user.fkPerfil)};
    show(res,req,'login',{mensagem:'<h1>Login realizado com sucesso. Bem-vindo!</h1><p>você será redirecionado em 3 segundos</p>'});
  });
  app.post('/processa.php',requiresDatabase,async(req,res)=>{
    const nome=getString(req.body?.nome).trim(),email=getString(req.body?.email).trim(),senha=getString(req.body?.senha);
    if(!nome||nome.length>250||!isEmail(email)||!senha||Buffer.byteLength(senha)>72) return show(res,req,'processa',{mensagem:htmlError('Preencha os dados corretamente (senha de até 72 bytes).')},400);
    const ok=await store.register(nome,email,await bcrypt.hash(senha,12));
    show(res,req,'processa',{mensagem:ok?'<h1>Usuário registrado com sucesso. </h1><p>Retornando em 3 segundos.</p>':htmlError('Email já cadastrado.')},ok?200:409);
  });
  app.get('/logout.php',async(req,res)=>{
    await store.logout(req.token);
    res.clearCookie(sessionName,cookieOpts(req)).redirect(302,'/index.php');
  });
  app.get('/postar.php',requirePost,(req,res)=>show(res,req,'postar'));
  app.post('/salvar_noticia.php',requirePost,upload.single('imagem_principal'),async(req,res)=>{
    const news=readNews(req.body), mime=imageMime(req.file?.buffer);
    if(!news||!mime) return show(res,req,'salvar_noticia',{mensagem:htmlError('Dados inválidos. Use uma imagem JPEG, PNG, GIF ou WebP (até 3,5 MB).')},400);
    await store.addNews({...news,imagem_principal:req.file.originalname.slice(0,255),imagem_blob:req.file.buffer,imagem_mime:mime,em_destaque:req.body.em_destaque?1:0});
    show(res,req,'salvar_noticia',{mensagem:'Notícia salva com sucesso!'});
  });
  app.get('/listar.php',requireAdmin,async(req,res)=>show(res,req,'listar',{noticias:await store.list()}));
  app.post('/listar.php',requireAdmin,async(req,res)=>{
    const id=validId(req.body?.id);
    if(!id) return res.status(400).send('ID inválido.');
    await store.deleteNews(id);
    res.redirect(303,'/listar.php');
  });
  app.get('/editar.php',requirePost,async(req,res)=>{
    const id=validId(req.query.id), noticia=id?await store.getNews(id):null;
    if(!noticia) return res.status(404).send('Notícia não encontrada.');
    show(res,req,'editar',{noticia});
  });
  app.post('/editar.php',requirePost,upload.none(),async(req,res)=>{
    const id=validId(req.query.id), noticia=id?await store.getNews(id):null;
    if(!noticia) return res.status(404).send('Notícia não encontrada.');
    const news=readNews(req.body);
    if(!news) return show(res,req,'editar',{noticia,mensagem:htmlError('Dados inválidos.')},400);
    await store.updateNews(id,news);
    show(res,req,'editar',{noticia:{...noticia,...news},mensagem:"<p class='success'>Notícia atualizada com sucesso!</p>"});
  });
  app.use((req,res)=>res.status(404).send('Página não encontrada.'));
  app.use((err,req,res,next)=>{
    if(res.headersSent) return next(err);
    if(err instanceof multer.MulterError) return res.status(400).send('Arquivo inválido ou acima do limite de 3,5 MB.');
    if(err.status===413) return res.status(413).send('Dados acima do limite.');
    // Não expõe credenciais nem detalhes da conexão ao visitante.
    console.error('Falha no servidor:',err.code || err.name);
    res.status(500).send('Não foi possível concluir a solicitação. Verifique a configuração do servidor.');
  });
  return app;
}
export default createApp();
