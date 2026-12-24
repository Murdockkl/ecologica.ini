import app from '../app.js';
const port=Number(process.env.PORT || 3000);
app.listen(port,()=>console.log('ECOlógica: http://localhost:'+port+(process.env.MYSQL_URL?' (MySQL)':' (prévia somente leitura)')));
