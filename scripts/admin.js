// Promove uma conta já cadastrada. Executar localmente, nunca pelo navegador.
import {createPool} from '../src/storage.js';
const email=process.argv[2];
if(!process.env.MYSQL_URL || !email) {
  console.error('Configure MYSQL_URL e execute npm run admin -- seu@email.com');
  process.exit(1);
}
const pool=createPool();
try {
  const [users]=await pool.execute('SELECT id FROM usuarios WHERE email = ? LIMIT 2',[email]);
  if(users.length!==1) throw new Error('É necessário encontrar exatamente uma conta para este e-mail.');
  await pool.execute('UPDATE usuarios SET fkPerfil=1 WHERE id=?',[users[0].id]);
  console.log('Conta promovida para administrador.');
} catch(err) { console.error(err.code || err.message); process.exitCode=1; }
finally { await pool.end(); }
