// Template HTML original (EJS).
export default `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Acesso Negado</title>
   <!-- CSS -->
   <link rel="stylesheet" href="style_php.css">

<!-- Ícones -->
<link href='/vendor/boxicons/css/boxicons.min.css' rel='stylesheet'>
    <script>
        // Redireciona para a home após 5 segundos
        setTimeout(function() {
            window.location.href = 'index.php';
        }, 5000);
    </script>
    <link rel="stylesheet" href="/responsive.css">
    <script src="/responsive.js" defer></script>
</head>
<body class="page-acesso_negado">
      <!-- Cabeçalho -->
      <nav aria-label="Navegação principal">
        <!-- Logo -->
        <div class="nav-bar">
            <div class="logo-cabecalho"><a href="index.php"><img src="logos/logo.jpg" alt="ECOlógica — página inicial"></a></div>

            <!-- Páginas destacadas -->
            <div class="menu" id="site-navigation">
                <ul class="nav-links">
                    <li><a href="index.php">Home</a></li>
                    <li><a href="residuos.php">Tipos de Resíduos</a></li>
                    <li><a href="PNRS.php">PNRS</a></li>
                    <li><a href="cooperativas.php">Cooperativas</a></li>
                    <li><a href="sobre.php">Sobre</a></li>
                </ul>
            </div>

            <!-- Área de Pesquisa -->
            <div class="searchBox">
                <form action="consultar.php" method="GET" class="search-field">
                    <input type="text" name="query" placeholder="Buscar" required>
                 </form>
            </div>

            <!-- Área do Usuário -->
            <div class="user">
                <div class="user-container">
                    <% if (user) { %>
                        <!-- Se o usuário estiver logado, exibe o nome e o botão de logout -->
                        <span><%= user.nome %></span>
                        <div class="user-modal">
                            <button class="modal-button" onclick="window.location.href='logout.php'">Logout</button>
                            <% if (user && user.fkPerfil === 1) { %>
                                <!-- Se o usuário for admin, exibe o botão de controle de acesso -->
                                <button class="modal-button" onclick="window.location.href='postar.php'">Postar</button>
                            <% } %>
                        </div>
                    <% } else { %>
                        <!-- Se o usuário não estiver logado, exibe o ícone de login -->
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
    <h1>Acesso Negado</h1>
    <p>Você não tem permissão para acessar esta página.</p>
    <p>Você será redirecionado para a página inicial em alguns segundos...</p>
    
</body>
</html>
`;
