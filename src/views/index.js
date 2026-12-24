// Template HTML original (EJS).
export default `
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ECOlógica</title>

    <!-- CSS -->
    <link rel="stylesheet" href="home.css">

    <!-- Ícones -->
    <link href='/vendor/boxicons/css/boxicons.min.css' rel='stylesheet'>
    <link rel="stylesheet" href="/responsive.css">
    <script src="/responsive.js" defer></script>
</head>

<body class="page-index">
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
                            <% if (user && user.fkPerfil === 1) { %>
                                <!-- Se o usuário for admin, exibe o botão de controle de acesso -->
                                <button class="modal-button" onclick="window.location.href='listar.php'">Editar</button>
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

    <!-- Carrossel de Notícias -->
    <h1 class="titulo-carrossel">Em destaque</h1>

    <div class="carrossel">
        <button class="prev" type="button" aria-label="Notícia anterior"><i class='bx bxs-left-arrow' aria-hidden="true"></i></button>
        <button class="next" type="button" aria-label="Próxima notícia"><i class='bx bxs-right-arrow' aria-hidden="true"></i></button>

        <div class="conteudo">
            <%- destaqueHtml %>
        </div>
    </div>

    <!-- Publicações Recentes -->
    <h1 class="titulo-noticias">Publicações recentes</h1>

    <div class="main">
    <%- recentesHtml %>

</div>

    <!-- Botão para voltar ao topo-->
    <a class="topbtn" href="#" aria-label="Voltar ao topo"><i class="bx bxs-chevron-up"></i></a>

    <!-- Rodapé -->
    <footer class="footer">
        <div class="footer-left">
            <h3>ECOlógica</h3>
            <p class="footer-links">
                <a href="index.php" class="link-1">Home</a>
                <a href="sobre.php">Sobre</a>
            </p>
            <p class="footer-company-name">ECOlógica © 2023 - 2025</p>
        </div>
        <div class="footer-center">
            <div><i class="bx bxs-map"></i><p><span>Rodovia MA 201, Km 12</span> São José de Ribamar - MA</p></div>
            <div><i class="bx bxs-phone"></i><p>+99 99999-9999</p></div>
            <div><i class="bx bxl-gmail"></i><p><a href="mailto:ecologica.ini@gmail.com">ecologica.ini@gmail.com</a></p></div>
        </div>
        <div class="footer-right">
            <p class="footer-company-about">
                <span>Sobre nós</span>
                A ECOlógica é uma plataforma digital que promove a consciência ambiental e a sustentabilidade.
            </p>
            <div class="footer-icons">
                <a href="https://www.instagram.com/ecologica_ofc/"><i class="bx bxl-instagram-alt"></i></a>
            </div>
        </div>
    </footer>

    <!-- JQuery -->
    <script src="/vendor/jquery/jquery.min.js"></script>

    <!-- Script do carrossel Slick -->
    <script type="text/javascript" src="/vendor/slick/slick.min.js"></script>
    <script>
        if (window.jQuery && jQuery.fn.slick) $('.carrossel .conteudo').slick({
            slidesToShow: 3,
            slidesToScroll: 1,
            autoplay: true,
            autoplaySpeed: 4000,
            nextArrow: $('.next'),
            prevArrow: $('.prev'),
            responsive: [
                { breakpoint: 1024, settings: { slidesToShow: 2 } },
                { breakpoint: 680, settings: { slidesToShow: 1 } }
            ],
        });
</script>

</body>
</html>
`;
