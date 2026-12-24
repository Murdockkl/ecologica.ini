// Template HTML original (EJS).
export default `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Listar Notícias</title>
    <link rel="stylesheet" href="paginas.css">
    <link rel="stylesheet" href="/vendor/boxicons/css/boxicons.min.css">
    <link rel="stylesheet" href="/responsive.css">
    <script src="/responsive.js" defer></script>
</head>
<body class="page-listar">
    <!-- Cabeçalho -->
    <nav aria-label="Navegação principal">
        <div class="nav-bar">
            <div class="logo-cabecalho"><a href="index.php"><img src="logos/logo.jpg" alt="ECOlógica — página inicial"></a></div>
            <div class="menu" id="site-navigation">
                <ul class="nav-links">
                    <li><a href="index.php">Home</a></li>
                    <li><a href="residuos.php">Tipos de Resíduos</a></li>
                    <li><a href="PNRS.php">PNRS</a></li>
                    <li><a href="cooperativas.php">Cooperativas</a></li>
                    <li><a href="sobre.php">Sobre</a></li>
                </ul>
            </div>
            <div class="searchBox">
                <form action="consultar.php" method="GET" class="search-field">
                    <input type="text" name="query" placeholder="Buscar" required>
                    <button type="submit"><i class='bx bx-search search'></i></button>
                </form>
            </div>
            <div class="user">
                <div class="user-container">
                    <% if (user) { %>
                        <span><%= user.nome %></span>
                        <div class="user-modal">
                            <button class="modal-button" onclick="window.location.href='logout.php'">Logout</button>
                            <% if (user && user.fkPerfil === 1) { %>
                                <button class="modal-button" onclick="window.location.href='postar.php'">Postar</button>
                            <% } %>
                            <% if (user && user.fkPerfil === 1) { %>
                                <button class="modal-button" onclick="window.location.href='listar.php'">Editar</button>
                            <% } %>
                        </div>
                    <% } else { %>
                        <button class="session"><i class='bx bxs-user'></i></button>
                        <div class="user-modal">
                            <button class="modal-button" onclick="window.location.href='login.html'">Login</button>
                            <button class="modal-button" onclick="window.location.href='cadastro.html'">Cadastro</button>
                        </div>
                    <% } %>
                </div>
            </div>
        </div>
    </nav>

    <h1>Gerenciar Notícias</h1>
    <table>
    <thead>
        <tr>
            <th>ID</th>
            <th>Imagem</th>
            <th>Título</th>
            <th>Subtítulo</th>
            <th>Ações</th>
        </tr>
    </thead>
    <tbody>
        <% for (const noticia of noticias) { %>
            <tr>
                <td><%= noticia.id %></td>
                <td>
                    <% if (noticia.imagem_principal) { %>
                        <img src="<%= imagePath(noticia) %>" alt="Imagem" style="width: 80px; height: auto;">
                    <% } else { %>
                        <span>Sem imagem</span>
                    <% } %>
                </td>
                <td><%= noticia.titulo %></td>
                <td><%= noticia.subtitulo %></td>
                <td>
                    <!-- Formulário para o botão de edição -->
                    <form method="GET" action="editar.php" style="display:inline;">
                        <input type="hidden" name="id" value="<%= noticia.id %>">
                        <button type="submit" class="editar">Editar</button>
                    </form>

                    <!-- Formulário para o botão de exclusão -->
                    <form method="POST" action="listar.php" style="display:inline;">
                        <input type="hidden" name="id" value="<%= noticia.id %>">
                        <button type="submit" class="excluir" onclick="return confirm('Tem certeza que deseja excluir?')">Excluir</button>
                    </form>
                </td>
            </tr>
        <% } %>
    </tbody>
</table>

</body>
</html>
`;
