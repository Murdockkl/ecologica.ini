-- Execute uma vez no banco original, após fazer backup.
ALTER TABLE noticias ADD COLUMN imagem_blob MEDIUMBLOB NULL, ADD COLUMN imagem_mime VARCHAR(50) NULL;
CREATE TABLE sessoes (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  usuario_id INT NOT NULL,
  expira_em DATETIME NOT NULL,
  INDEX sessoes_expira (expira_em),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
