// Camada de dados: mesmas tabelas, consultas e perfis do projeto PHP.
import mysql from 'mysql2/promise';
import seed from './seed.js';
import {createHash, randomBytes} from 'node:crypto';

export const hashToken = token => createHash('sha256').update(token).digest('hex');

export function createPool() {
  const url = new URL(process.env.MYSQL_URL);
  if (url.protocol !== 'mysql:' || !url.pathname.slice(1)) {
    throw new Error('MYSQL_URL deve ser mysql://usuario:senha@host:3306/banco');
  }
  const ssl = process.env.MYSQL_SSL === 'false' ? undefined : {
    rejectUnauthorized: true,
    ...(process.env.MYSQL_SSL_CA ? {ca: process.env.MYSQL_SSL_CA.replace(/\\n/g, '\n')} : {})
  };
  return mysql.createPool({
    host: url.hostname, port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    charset: 'utf8mb4', dateStrings: true, timezone: 'Z',
    connectionLimit: 3, connectTimeout: 10000, ssl
  });
}

const normalize = str => str.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const latest = [...seed].sort((a,b) => b.data_criacao.localeCompare(a.data_criacao) || b.id-a.id);
export const previewStore = {
  preview: true,
  async featured() { return latest.filter(n=>n.em_destaque).slice(0,5); },
  async recent() { return latest.slice(0,6); },
  async search(query) {
    // Emula a busca original (LIKE no título ou conteúdo) para a prévia.
    const escaped = normalize(query).replace(/[.*+?^$(){}|\[\]\\]/g, '\\$&').replace(/%/g,'.*').replace(/_/g,'.');
    const matcher = new RegExp(escaped,'s');
    return seed.filter(n=>matcher.test(normalize(n.titulo)) || matcher.test(normalize(n.conteudo)));
  },
  async getNews(id) { return seed.find(n=>n.id===id); },
  async getUser() { return null; },
  async logout() {},
  async getImage() { return null; }
};

export function mysqlStore(pool) {
  async function rows(sql, values = []) {
    const [result] = await pool.execute(sql,values);
    return result;
  }
  const cols = 'id, titulo, subtitulo, imagem_principal, imagem_mime';
  const newsCols = cols + ', conteudo, em_destaque, data_criacao';
  return {
    preview: false,
    featured: () => rows('SELECT '+cols+' FROM noticias WHERE em_destaque = 1 ORDER BY data_criacao DESC, id DESC LIMIT 5'),
    recent: () => rows('SELECT '+cols+' FROM noticias ORDER BY data_criacao DESC, id DESC LIMIT 6'),
    search: query => rows('SELECT '+cols+' FROM noticias WHERE titulo LIKE ? OR conteudo LIKE ?', ['%'+query+'%', '%'+query+'%']),
    async getNews(id) { return (await rows('SELECT '+newsCols+' FROM noticias WHERE id = ?', [id]))[0]; },
    list: () => rows('SELECT '+cols+' FROM noticias ORDER BY id DESC'),
    async getImage(id) {
      return (await rows('SELECT imagem_blob, imagem_mime FROM noticias WHERE id = ? AND imagem_blob IS NOT NULL',[id]))[0];
    },
    async addNews(news) {
      const result = await rows('INSERT INTO noticias (titulo, subtitulo, conteudo, imagem_principal, imagem_blob, imagem_mime, em_destaque, data_criacao) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
        [news.titulo,news.subtitulo,news.conteudo,news.imagem_principal,news.imagem_blob,news.imagem_mime,news.em_destaque]);
      return result.insertId;
    },
    async updateNews(id, news) {
      return rows('UPDATE noticias SET titulo = ?, subtitulo = ?, conteudo = ? WHERE id = ?', [news.titulo,news.subtitulo,news.conteudo,id]);
    },
    async deleteNews(id) { return rows('DELETE FROM noticias WHERE id = ?', [id]); },
    async findUser(email) {
      const users = await rows('SELECT id, nome, senha, fkPerfil FROM usuarios WHERE email = ? LIMIT 2',[email]);
      return users.length === 1 ? users[0] : null;
    },
    async register(nome,email,senha) {
      const found = await rows('SELECT id FROM usuarios WHERE email = ? LIMIT 1',[email]);
      if (found.length) return false;
      try {
        await rows('INSERT INTO usuarios (nome,email,senha,created,fkPerfil) VALUES (?,?,?,UTC_TIMESTAMP(),2)',[nome,email,senha]);
        return true;
      } catch(err) { if (err.code === 'ER_DUP_ENTRY') return false; throw err; }
    },
    async canPost(user) {
      if (!user) return false;
      const found = await rows('SELECT 1 FROM perfil_pagina WHERE fkPerfil = ? AND fkPagina = 6 LIMIT 1',[user.fkPerfil]);
      return found.length > 0;
    },
    async login(id) {
      const token = randomBytes(32).toString('hex');
      await rows('DELETE FROM sessoes WHERE expira_em <= UTC_TIMESTAMP()');
      await rows('INSERT INTO sessoes (token_hash,usuario_id,expira_em) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))',[hashToken(token),id]);
      return token;
    },
    async getUser(token) {
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
      const user = (await rows('SELECT u.id,u.nome,u.fkPerfil FROM sessoes s JOIN usuarios u ON u.id=s.usuario_id WHERE s.token_hash = ? AND s.expira_em > UTC_TIMESTAMP()', [hashToken(token)]))[0];
      return user ? {...user, fkPerfil:Number(user.fkPerfil)} : null;
    },
    async logout(token) {
      if (token && /^[a-f0-9]{64}$/.test(token)) await rows('DELETE FROM sessoes WHERE token_hash = ?',[hashToken(token)]);
    }
  };
}

export function defaultStore() {
  return process.env.MYSQL_URL ? mysqlStore(createPool()) : previewStore;
}
