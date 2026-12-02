/**
 * YVYTU Filtros
 * Efeitos baseados na landing da Electro Test (Lenis + GSAP), em script
 * clássico para o site abrir direto pelo arquivo, sem servidor nem build.
 */
(() => {
  "use strict";

  window.yvytuPronto = true;

  const html = document.documentElement;
  // caminho até a página inicial (vazio quando já estamos nela)
  const casa = document.body.dataset.home || "";
  const raiz = casa.replace(/index\.html$/, ""); // pasta da home vista das páginas internas (produtos/, industrias/)
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const animar = Boolean(gsap && ScrollTrigger) && !reduzido;

  if (animar) gsap.registerPlugin(ScrollTrigger);
  else html.classList.remove("anim");

  /* ---------------------------------------------------------------- scroll */
  const lenis =
    !reduzido && window.Lenis
      ? new window.Lenis({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          autoRaf: true,
          syncTouch: false,
        })
      : null;

  if (lenis && animar) lenis.on("scroll", ScrollTrigger.update);

  const header = $("[data-header]");
  // menu (já encolhido) mais a barra de categorias, que fica presa embaixo dele
  const alturaTopo = () => (window.innerWidth <= 640 ? 64 : 72) + ($(".trio")?.offsetHeight || 0);

  function rolarPara(alvo) {
    let destino = 0;
    if (alvo !== 0 && alvo.id !== "inicio") {
      // nas seções, o título fica logo abaixo do menu (sem o respiro inteiro)
      const respiro = alvo.classList.contains("section")
        ? parseFloat(getComputedStyle(alvo).paddingTop) - 32
        : -24;
      destino = Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - alturaTopo() + respiro);
    }
    if (lenis) lenis.scrollTo(destino, { duration: 1.2 });
    else window.scrollTo({ top: destino, behavior: reduzido ? "auto" : "smooth" });
  }

  const barra = $("[data-progress]");
  const botaoTopo = $("[data-to-top]");
  let marcado = false;

  function aoRolar() {
    const y = window.scrollY;
    const max = html.scrollHeight - window.innerHeight;
    header.dataset.scrolled = String(y > 40);
    barra.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    botaoTopo.dataset.visible = String(y > window.innerHeight * 0.75);
    marcado = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (marcado) return;
      marcado = true;
      requestAnimationFrame(aoRolar);
    },
    { passive: true },
  );
  aoRolar();

  /* ------------------------------------------------------------- mega menu */
  const gatilhos = $$("[data-mega]");
  const paineis = $$("[data-panel]");
  const veu = $("[data-scrim]");
  let aberto = null;
  let abertoPor = null;
  let espera = 0;

  function abrirMega(id, como) {
    clearTimeout(espera);
    aberto = id;
    abertoPor = como;
    gatilhos.forEach((g) => g.setAttribute("aria-expanded", String(g.dataset.mega === id)));
    paineis.forEach((p) => p.classList.toggle("is-open", p.dataset.panel === id));
    veu.classList.add("is-on");
  }

  function fecharMega() {
    clearTimeout(espera);
    aberto = null;
    abertoPor = null;
    gatilhos.forEach((g) => g.setAttribute("aria-expanded", "false"));
    paineis.forEach((p) => p.classList.remove("is-open"));
    veu.classList.remove("is-on");
  }

  const temMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  gatilhos.forEach((gatilho) => {
    const id = gatilho.dataset.mega;

    gatilho.addEventListener("click", () => {
      if (aberto === id && abertoPor === "clique") fecharMega();
      else abrirMega(id, "clique");
    });

    // seta para baixo entra no painel
    gatilho.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown") return;
      e.preventDefault();
      abrirMega(id, "clique");
      const painel = $(`[data-panel="${id}"]`);
      setTimeout(() => $("a", painel)?.focus(), 60);
    });

    if (temMouse) {
      gatilho.addEventListener("mouseenter", () => {
        clearTimeout(espera);
        espera = setTimeout(() => abrirMega(id, "mouse"), aberto ? 40 : 140);
      });
    }
  });

  if (temMouse) {
    header.addEventListener("mouseleave", () => {
      clearTimeout(espera);
      espera = setTimeout(fecharMega, 220);
    });
    paineis.forEach((p) => p.addEventListener("mouseenter", () => clearTimeout(espera)));
    $$(".tools, [data-nav], .logo").forEach((el) =>
      el.addEventListener("mouseenter", () => {
        clearTimeout(espera);
        espera = setTimeout(fecharMega, 120);
      }),
    );
  }

  veu.addEventListener("click", fecharMega);
  header.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) fecharMega();
  });

  /* ------------------------------------------------------------- acordeão */
  const imagemGaleria = $("[data-gallery-image]");
  const legendaGaleria = $("[data-gallery-caption]");
  let troca = 0;

  function trocarImagem(gatilho) {
    const { img, alt, caption, page } = gatilho.dataset;
    if (!img || !imagemGaleria) return;
    const linkGaleria = $("[data-gallery-link]");
    if (linkGaleria && page) linkGaleria.href = page;
    clearTimeout(troca);
    if (imagemGaleria.getAttribute("src") === img) {
      imagemGaleria.classList.remove("is-swapping");
      return;
    }
    imagemGaleria.classList.add("is-swapping");
    troca = setTimeout(() => {
      imagemGaleria.src = img;
      imagemGaleria.alt = alt;
      legendaGaleria.textContent = caption;
      imagemGaleria
        .decode()
        .catch(() => {})
        .finally(() => imagemGaleria.classList.remove("is-swapping"));
    }, 250);
  }

  function definirItem(gatilho, abrir) {
    gatilho.setAttribute("aria-expanded", String(abrir));
    if (abrir) trocarImagem(gatilho);
  }

  // ao fechar uma categoria de cima, o título tocado subiria para fora da tela:
  // enquanto os painéis animam, segura o título logo abaixo da barra
  function segurarTitulo(gatilho) {
    const fim = performance.now() + 700;
    const passo = () => {
      const limite = ($(".trio") || $(".header")).getBoundingClientRect().bottom + 12;
      const falta = gatilho.getBoundingClientRect().top - limite;
      if (falta < -1) {
        const y = window.scrollY + falta;
        if (lenis) lenis.scrollTo(y, { immediate: true });
        else window.scrollTo({ top: y, behavior: "instant" });
      }
      if (performance.now() < fim) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  $$("[data-accordion]").forEach((grupo) => {
    const itens = $$(".acc-trigger", grupo);

    itens.forEach((gatilho, i) => {
      gatilho.addEventListener("click", () => {
        const abrir = gatilho.getAttribute("aria-expanded") !== "true";
        itens.forEach((outro) => outro !== gatilho && definirItem(outro, false));
        definirItem(gatilho, abrir);
        if (abrir) segurarTitulo(gatilho);
        if (animar) setTimeout(() => ScrollTrigger.refresh(), 500);
      });

      gatilho.addEventListener("keydown", (e) => {
        const destino = {
          ArrowDown: (i + 1) % itens.length,
          ArrowUp: (i - 1 + itens.length) % itens.length,
          Home: 0,
          End: itens.length - 1,
        }[e.key];
        if (destino === undefined) return;
        e.preventDefault();
        itens[destino].focus();
      });
    });
  });

  function abrirLinha(chave) {
    const itens = $$("[data-catalog] .acc-trigger");
    itens.forEach((g) => definirItem(g, g.dataset.key === chave));
    if (animar) setTimeout(() => ScrollTrigger.refresh(), 500);
  }

  // pré-carrega as fotos da galeria para a troca ser instantânea
  window.addEventListener("load", () => {
    $$("[data-catalog] [data-img]").forEach((g) => {
      new Image().src = g.dataset.img;
    });
  });

  /* ------------------------------------------------- fotos dos produtos */
  // as páginas com galeria ganham um visor ampliado, criado aqui para não repetir o HTML em cada página
  const galerias = $$("[data-galeria]");
  if (galerias.length) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<dialog class="visor" id="dlg-galeria" aria-label="Fotos do produto" data-lenis-prevent>
        <button class="dlg-close" type="button" data-close><span>Fechar</span><svg aria-hidden="true"><use href="#i-close"/></svg></button>
        <div class="visor-palco">
          <button class="visor-nav visor-ant" type="button" aria-label="Foto anterior"><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
          <img alt="" decoding="async">
          <button class="visor-nav visor-prox" type="button" aria-label="Próxima foto"><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
        </div>
        <p class="visor-info" role="status"><strong data-visor-nome></strong> · <span data-visor-n></span></p>
      </dialog>`,
    );

    const visor = $("#dlg-galeria");
    const imagem = $("img", visor);
    const nome = $("[data-visor-nome]", visor);
    const numero = $("[data-visor-n]", visor);
    let fotos = [];
    let atual = 0;

    const mostrar = (i) => {
      atual = (i + fotos.length) % fotos.length;
      imagem.src = fotos[atual].href;
      imagem.alt = $("img", fotos[atual]).alt;
      numero.textContent = `${atual + 1} de ${fotos.length}`;
      // deixa a próxima já carregando
      new Image().src = fotos[(atual + 1) % fotos.length].href;
    };

    galerias.forEach((grade) => {
      grade.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;
        e.preventDefault();
        fotos = $$("a", grade);
        nome.textContent = grade.dataset.legenda;
        mostrar(fotos.indexOf(link));
        fecharMega();
        visor.showModal();
        lenis?.stop();
        html.style.overflow = "hidden";
      });
    });

    $(".visor-ant", visor).addEventListener("click", () => mostrar(atual - 1));
    $(".visor-prox", visor).addEventListener("click", () => mostrar(atual + 1));
    visor.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") mostrar(atual - 1);
      if (e.key === "ArrowRight") mostrar(atual + 1);
    });
    // clique fora da foto e dos botões fecha
    visor.addEventListener("click", (e) => {
      if (!e.target.closest("img, button")) visor.close();
    });
    // no celular, deslizar troca de foto
    let inicioX = 0;
    visor.addEventListener("touchstart", (e) => (inicioX = e.changedTouches[0].clientX), { passive: true });
    visor.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - inicioX;
      if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* -------------------------------------------------------------- janelas */
  const dialogos = $$("dialog");

  function fecharDialogos() {
    dialogos.forEach((d) => d.open && d.close());
  }

  function abrirDialogo(nome) {
    const dlg = $(`#dlg-${nome}`);
    if (!dlg) return;
    fecharMega();
    fecharDialogos();
    dlg.showModal();
    lenis?.stop();
    html.style.overflow = "hidden";
    if (nome === "busca") {
      campo.value = "";
      buscar("");
      // no celular não abre o teclado sozinho, para as sugestões ficarem à vista
      if (window.matchMedia("(pointer: fine)").matches) campo.focus();
    }
  }

  function liberarRolagem() {
    if (dialogos.some((d) => d.open)) return;
    lenis?.start();
    html.style.overflow = "";
  }

  dialogos.forEach((dlg) => {
    dlg.addEventListener("close", liberarRolagem);
    // clique no fundo escuro fecha
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  /* ---------------------------------------------------------------- busca */
  const campo = $("[data-search-input]");
  const resultados = $("[data-search-results]");
  const estado = $("[data-search-status]");
  const normalizar = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

  const indice = [];
  const extras = {
    mantas: "manta rolo",
    grossos: "grosso pre-filtro",
    finos: "fino",
    absolutos: "absoluto hepa",
    especiais: "especial",
    complementos: "complemento caixa acessorio",
  };

  // famílias: acordeão do catálogo na página inicial ou lista de linhas das páginas de categoria
  const familias = $$("[data-catalog] .acc-item, [data-familia]").map((item) => {
    const gatilho = $(".acc-trigger", item);
    return {
      item,
      chave: gatilho ? gatilho.dataset.key : item.dataset.key,
      nome: gatilho ? gatilho.firstChild.textContent.trim() : item.dataset.familia,
    };
  });

  // páginas internas: cada categoria tem a sua página (todas na mesma pasta)
  const CATEGORIAS = [
    ["Mantas", "mantas.html", "manta rolo kraft vidro sintetica mkt mv ms"],
    ["Filtros grossos", "filtros-grossos.html", "grosso pre-filtro plano plissado multibolsa gaiola lg lc zc bg jg"],
    ["Filtros finos", "filtros-finos.html", "fino multibolsa plissado miniplissado diedro bg pgf rgf yp"],
    ["Filtros absolutos", "filtros-absolutos.html", "absoluto hepa plissado miniplissado monobloco pgh rgh ygh ke"],
    ["Filtros especiais", "filtros-especiais.html", "especial cartucho coalescente projeto"],
    ["Complementos", "complementos.html", "complemento carvao ativado caixa duto terminal ventilacao caixilho cp"],
  ];

  familias.forEach(({ item, chave, nome }) => {
    $$(".lines li", item).forEach((li) => {
      indice.push({
        titulo: $("strong", li).textContent,
        texto: $("span", li).textContent,
        grupo: nome,
        extra: extras[chave],
        linha: chave,
        item: li,
      });
    });
  });

  /* sugestões: categorias (tiradas do catálogo) e filtros mais procurados */
  const sugestoes = $("[data-search-suggest]");
  let destaque = 0;

  function irParaCategoria(chave) {
    fecharDialogos();
    liberarRolagem();
    abrirLinha(chave);
    rolarPara($("#linhas"));
  }

  // abre a categoria, rola até a linha e pisca o item
  function irParaLinha(chave, li) {
    fecharDialogos();
    liberarRolagem();
    abrirLinha(chave);
    // espera o acordeão terminar de abrir para medir a posição certa
    setTimeout(() => {
      const caixa = li.getBoundingClientRect();
      const y = Math.max(0, caixa.top + window.scrollY - (window.innerHeight - caixa.height) / 2);
      if (lenis) lenis.scrollTo(y, { duration: 1.2 });
      else window.scrollTo({ top: y, behavior: reduzido ? "auto" : "smooth" });

      clearTimeout(destaque);
      $$(".lines li.is-found").forEach((outro) => outro.classList.remove("is-found"));
      li.classList.add("is-found");
      li.setAttribute("tabindex", "-1");
      li.focus({ preventScroll: true });
      destaque = setTimeout(() => li.classList.remove("is-found"), 3500);
    }, reduzido ? 0 : 520);
  }

  function sugerirCategoria(nome, total, aoClicar) {
    const li = document.createElement("li");
    li.style.setProperty("--i", $("[data-search-cats]").children.length);
    const botao = document.createElement("button");
    botao.type = "button";
    botao.append(nome);
    if (total) {
      const numero = document.createElement("span");
      numero.textContent = total;
      botao.append(numero);
    }
    botao.addEventListener("click", aoClicar);
    li.append(botao);
    $("[data-search-cats]").append(li);
  }

  if (casa) {
    CATEGORIAS.forEach(([nome, pagina]) => sugerirCategoria(nome, 0, () => (window.location.href = `${raiz}produtos/${pagina}`)));
  } else {
    familias.forEach(({ item, chave, nome }) =>
      sugerirCategoria(nome, $$(".lines li", item).length, () => irParaCategoria(chave)),
    );
  }

  $$("[data-ver-linha]").forEach((botao) => {
    const li = $(`.lines img[src$="img/linhas/${botao.dataset.verLinha}.jpg"]`)?.closest("li");
    if (!li) return;
    const { chave } = familias.find((f) => f.item.contains(li));
    botao.addEventListener("click", () => irParaLinha(chave, li));
  });

  $$(".ind-acc h3").forEach((h) => {
    indice.push({ titulo: h.textContent, texto: "Indústria atendida pela YVYTU", grupo: "Indústrias", destino: "#industrias" });
  });

  $$(".news article").forEach((card) => {
    indice.push({
      titulo: $("h3", card).textContent,
      texto: $("p", card).textContent,
      grupo: "Conheça melhor",
      janela: $("[data-open]", card).dataset.open,
    });
  });

  // uma ficha por filtro (título, página, categoria)
  const FICHAS = [
    ["Filtro plano descartável LC", "filtros-grossos-lc.html", "Filtros grossos"],
    ["Filtro plissado ZC", "filtros-grossos-zc.html", "Filtros grossos"],
    ["Filtro multibolsa BGS", "filtros-grossos-multibolsa.html", "Filtros grossos"],
    ["Filtro multibolsa BGS", "filtros-finos-multibolsa.html", "Filtros finos"],
    ["Filtro fino plano RG", "filtros-finos-rg.html", "Filtros finos"],
    ["Filtro fino em cunha Y", "filtros-finos-y.html", "Filtros finos"],
    ["Filtro fino com separadores de alumínio", "filtros-finos-separador-aluminio.html", "Filtros finos"],
    ["Filtro plano absoluto RG", "filtros-absolutos-rg.html", "Filtros absolutos"],
    ["Filtro absoluto em cunha Y", "filtros-absolutos-y.html", "Filtros absolutos"],
    ["Filtro absoluto com separadores de alumínio", "filtros-absolutos-separador-aluminio.html", "Filtros absolutos"],
  ];

  if (casa) {
    FICHAS.forEach(([titulo, url, grupo]) => {
      indice.push({ titulo, texto: "Ficha do produto", grupo, url: `${raiz}produtos/${url}` });
    });
    CATEGORIAS.forEach(([titulo, url, extra]) => {
      indice.push({ titulo, texto: "Ver a página da categoria", grupo: "Produtos", extra, url: `${raiz}produtos/${url}` });
    });
    // as indústrias têm página própria
    [["Farmacêutica", "farmaceutica"], ["Hospitalar", "hospitalar"], ["Alimentícia", "alimenticia"], ["Energética", "energetica"], ["Automotiva", "automotiva"]].forEach(([titulo, id]) => {
      indice.push({ titulo, texto: "Indústria atendida pela YVYTU", grupo: "Indústrias", url: `${raiz}industrias/index.html#${id}` });
    });
  }

  indice.push(
    { titulo: "Filtros multibolsas", texto: "Classes G3 a F9, de 3 a 8 ou mais sacolas", grupo: "Multibolsas", extra: "bolsa sacola g3 g4 f5 f6 f7 f8 f9", destino: "#destaque" },
    { titulo: "Sobre a YVYTU", texto: "ISO 9001:2015 e norma ABNT NBR 7256", grupo: "Empresa", extra: "qualidade certificacao norma", destino: "#sobre" },
    { titulo: "Fale conosco", texto: "Telefone e WhatsApp", grupo: "Contato", extra: "orcamento endereco", janela: "contato" },
  );

  indice.forEach((item) => {
    item.palheiro = normalizar(`${item.titulo} ${item.texto} ${item.grupo} ${item.extra || ""}`);
  });

  function buscar(consulta) {
    const termos = normalizar(consulta).split(/\s+/).filter(Boolean);
    resultados.replaceChildren();

    if (!termos.length) {
      estado.textContent = "";
      sugestoes.hidden = false;
      return;
    }

    const achados = indice.filter((item) => termos.every((t) => item.palheiro.includes(t)));
    // sem resultados, as sugestões voltam para ajudar
    sugestoes.hidden = achados.length > 0;

    estado.textContent = achados.length
      ? `${achados.length} ${achados.length === 1 ? "resultado" : "resultados"}`
      : `Nada encontrado para “${consulta.trim()}”. Tente “manta”, “HEPA” ou “carvão”.`;

    achados.forEach((item) => {
      const li = document.createElement("li");
      const botao = document.createElement("button");
      botao.type = "button";
      for (const [tag, texto] of [["strong", item.titulo], ["em", item.grupo], ["span", item.texto]]) {
        const el = document.createElement(tag);
        el.textContent = texto;
        botao.append(el);
      }
      botao.addEventListener("click", () => {
        if (item.url) return (window.location.href = item.url);
        if (item.linha) return irParaLinha(item.linha, item.item);
        fecharDialogos();
        liberarRolagem();
        if (item.janela) return abrirDialogo(item.janela);
        const alvo = $(item.destino);
        if (alvo) rolarPara(alvo);
        else window.location.href = casa + item.destino;
      });
      li.append(botao);
      resultados.append(li);
    });
  }

  campo.addEventListener("input", () => buscar(campo.value));
  campo.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    // sem isto, o Enter "clica" de novo no botão que recebe o foco ao fechar
    e.preventDefault();
    $("button", resultados)?.click();
  });

  // campo de busca da capa: abre a pesquisa com o que foi escrito
  const buscaCapa = $("[data-hero-search]");
  buscaCapa?.addEventListener("submit", (e) => {
    e.preventDefault();
    const consulta = $("input", buscaCapa).value;
    abrirDialogo("busca");
    campo.value = consulta;
    buscar(consulta);
    campo.focus();
  });

  /* ------------------------------------------------- formulário de contato */
  // site estático, sem servidor: monta a mensagem e abre o WhatsApp para a pessoa confirmar
  const formContato = $("[data-contact-form]");
  formContato?.addEventListener("submit", (e) => {
    e.preventDefault();
    $$("[required]", formContato).forEach((c) => (c.value = c.value.trim()));
    if (!formContato.reportValidity()) return;

    const dados = new FormData(formContato);
    const linhas = ["Olá! Entro em contato pelo site da YVYTU.", ""];
    [["nome", "Nome"], ["empresa", "Empresa"], ["email", "E-mail"], ["telefone", "Telefone"], ["interesse", "Linha de interesse"]]
      .forEach(([nome, rotulo]) => {
        const valor = String(dados.get(nome) || "").trim();
        if (valor) linhas.push(`${rotulo}: ${valor}`);
      });
    linhas.push("", String(dados.get("mensagem")));

    const url = `https://wa.me/5541991918176?text=${encodeURIComponent(linhas.join("\n"))}`;
    window.open(url, "_blank", "noopener");

    const aviso = $("[data-contact-status]", formContato);
    const link = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener", textContent: "abra por aqui" });
    aviso.replaceChildren("Falta só enviar a mensagem no WhatsApp. Se ele não abriu, ", link, ".");
  });

  /* -------------------------------------------------------------- cliques */
  document.addEventListener("click", (e) => {
    if (aberto && !header.contains(e.target) && e.target !== veu) fecharMega();

    if (e.target.closest("[data-close]")) {
      e.target.closest("dialog").close();
      liberarRolagem();
      return;
    }

    if (e.target.closest("[data-top]")) {
      rolarPara(0);
      return;
    }

    const abre = e.target.closest("[data-open]");
    if (abre) {
      e.preventDefault();
      abrirDialogo(abre.dataset.open);
      return;
    }

    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute("href");
    const alvo = href.length > 1 && $(href);
    if (!alvo) return;

    e.preventDefault();
    if (link.dataset.line) abrirLinha(link.dataset.line);
    fecharMega();
    fecharDialogos();
    liberarRolagem();
    if (link.classList.contains("skip")) {
      alvo.setAttribute("tabindex", "-1");
      alvo.focus({ preventScroll: true });
    }
    rolarPara(alvo);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !aberto) return;
    const gatilho = $(`[data-mega="${aberto}"]`);
    fecharMega();
    gatilho.focus();
  });

  /* ------------------------------------------------------------ scrollspy */
  const mapaNav = {
    produtos: $('[data-mega="produtos"]'),
    industrias: $('[data-mega="industrias"]'),
    sobre: $('[data-mega="sobre"]'),
  };

  const espiao = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        Object.values(mapaNav).forEach((n) => n.removeAttribute("aria-current"));
        mapaNav[entrada.target.dataset.spy]?.setAttribute("aria-current", "true");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  $$("[data-spy]").forEach((secao) => espiao.observe(secao));

  $("[data-year]").textContent = new Date().getFullYear();

  /* ------------------------------------------- passos do multibolsa */
  const bolsas = $$("[data-bags-art] span");
  const legendaBolsas = $("[data-bags-caption]");
  const opcoesBolsas = $$("[data-bags]");
  const acabamentos = $$("[data-finish]");
  let demoBolsas = 0;
  let demoAcabamento = 0;

  function mostrarBolsas(n) {
    bolsas.forEach((bolsa, i) => bolsa.classList.toggle("is-off", i >= n));
    opcoesBolsas.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.bags) === n)));
    legendaBolsas.textContent = n === 8 ? "8 sacolas ou mais" : `${n} sacolas`;
  }

  function escolherAcabamento(escolhido) {
    acabamentos.forEach((b, i) => b.setAttribute("aria-pressed", String(i === escolhido)));
  }

  // demonstração: roda uma única vez; para assim que a pessoa clica
  function demonstrar(passos, intervalo, aplicar) {
    let i = 0;
    aplicar(passos[0]);
    const relogio = setInterval(() => {
      i += 1;
      aplicar(passos[i]);
      if (i >= passos.length - 1) clearInterval(relogio);
    }, intervalo);
    return relogio;
  }

  // quem já escolheu não vê a demonstração passar por cima da escolha
  let escolheuBolsas = false;
  let escolheuAcabamento = false;

  opcoesBolsas.forEach((botao) =>
    botao.addEventListener("click", () => {
      escolheuBolsas = true;
      clearInterval(demoBolsas);
      legendaBolsas.setAttribute("aria-live", "polite");
      mostrarBolsas(Number(botao.dataset.bags));
    }),
  );

  acabamentos.forEach((botao, i) =>
    botao.addEventListener("click", () => {
      escolheuAcabamento = true;
      clearInterval(demoAcabamento);
      escolherAcabamento(i);
    }),
  );

  // telefone: os passos viram um carrossel (CSS); os pontos acompanham e levam a cada um
  const carrossel = $(".steps");
  const cartoes = carrossel ? $$(":scope > li", carrossel) : [];
  const pontos = $$("[data-steps-dots] button");

  // distância entre o centro de um cartão e o centro do carrossel
  function desvioDoCentro(li) {
    const c = li.getBoundingClientRect();
    const area = carrossel.getBoundingClientRect();
    return c.left + c.width / 2 - (area.left + area.width / 2);
  }

  function marcarPonto() {
    const { scrollLeft, scrollWidth, clientWidth } = carrossel;
    let atual = 0;
    cartoes.forEach((li, i) => {
      if (Math.abs(desvioDoCentro(li)) < Math.abs(desvioDoCentro(cartoes[atual]))) atual = i;
    });
    if (scrollLeft <= 4) atual = 0;
    else if (scrollLeft >= scrollWidth - clientWidth - 4) atual = cartoes.length - 1;
    pontos.forEach((p, i) => p.setAttribute("aria-current", i === atual ? "step" : "false"));
  }

  carrossel?.addEventListener("scroll", () => requestAnimationFrame(marcarPonto), { passive: true });
  pontos.forEach((ponto, i) =>
    ponto.addEventListener("click", () => {
      carrossel.scrollBy({ left: desvioDoCentro(cartoes[i]), behavior: reduzido ? "auto" : "smooth" });
    }),
  );

  if (!reduzido) {
    const verPassos = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          target.classList.add("is-visible");
          if (!escolheuBolsas && $("[data-bags-art]", target)) {
            demoBolsas = demonstrar([3, 4, 5, 6, 8], 850, mostrarBolsas);
          }
          if (!escolheuAcabamento && $("[data-finish]", target)) {
            demoAcabamento = demonstrar([0, 1, 2, 0], 900, escolherAcabamento);
          }
          obs.unobserve(target);
        });
      },
      { threshold: 0.55 },
    );
    $$(".step").forEach((cartao) => verPassos.observe(cartao));
  }

  /* ------------------------------------ abas dos tipos de filtro (produtos/filtros.html) */
  const abasTipo = $$("[data-tipo-aba]");
  if (abasTipo.length) {
    const chaves = abasTipo.map((aba) => aba.dataset.tipoAba);

    function escolherTipo(chave, { foco = false, historico = true } = {}) {
      abasTipo.forEach((aba) => {
        const ativa = aba.dataset.tipoAba === chave;
        aba.setAttribute("aria-selected", String(ativa));
        aba.tabIndex = ativa ? 0 : -1;
        if (ativa && foco) aba.focus();
      });
      $$("[data-tipo]").forEach((el) => {
        el.hidden = el.dataset.tipo !== chave;
      });
      // o menu lateral mostra o tipo escolhido: destaque e as linhas abertas embaixo dele
      chaves.forEach((c) => {
        const link = $(`.side > ul > li > ul > li > a[href="filtros-${c}.html"]`);
        if (!link) return;
        const ativo = c === chave;
        link.parentElement.classList.toggle("is-open", ativo);
        if (ativo) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
      if (historico) history.replaceState(null, "", `#${chave}`);
    }

    abasTipo.forEach((aba, i) => {
      aba.addEventListener("click", () => escolherTipo(aba.dataset.tipoAba));
      aba.addEventListener("keydown", (e) => {
        const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: chaves.length - 1 }[e.key];
        if (destino === undefined) return;
        e.preventDefault();
        escolherTipo(chaves[(destino + chaves.length) % chaves.length], { foco: true });
      });
    });

    const pedido = location.hash.slice(1);
    escolherTipo(chaves.includes(pedido) ? pedido : chaves[0], { historico: false });
  }

  /* ------------------------------------ menu lateral das páginas de produtos */
  const lateral = $(".side");
  if (lateral) {
    // o menu acompanha a rolagem da página; em tela baixa ele rola por dentro, e o Lenis precisa deixar a roda do mouse agir nele
    const verRolagemInterna = () => lateral.toggleAttribute("data-lenis-prevent", lateral.scrollHeight > lateral.clientHeight + 1);
    verRolagemInterna();
    window.addEventListener("resize", verRolagemInterna);
    lateral.addEventListener("transitionend", verRolagemInterna);
    new MutationObserver(verRolagemInterna).observe(lateral, { attributes: true, subtree: true, attributeFilter: ["class", "aria-current"] });

    let abrirDepois = 0;
    let fecharDepois = 0;
    let pendente = null;
    let ancora = null; // onde estava o cursor na última troca
    let cursor = { x: 0, y: 0 };

    function restaurar() {
      clearTimeout(abrirDepois);
      pendente = ancora = null;
      lateral.style.minHeight = "";
      lateral.classList.remove("is-peeking");
      $$("li.is-peek", lateral).forEach((li) => li.classList.remove("is-peek"));
    }

    // abre só um caminho: o item apontado, os seus pais e, dentro dele, a página atual
    function espiar(li) {
      // o menu não encolhe enquanto está em uso: o cursor não fica "do lado de fora"
      lateral.style.minHeight = `${Math.max(parseFloat(lateral.style.minHeight) || 0, lateral.offsetHeight)}px`;
      $$("li.is-peek", lateral).forEach((outro) => outro.classList.remove("is-peek"));
      for (let e = li; e !== lateral; e = e.parentElement) if (e.tagName === "LI") e.classList.add("is-peek");
      $$("li.is-open", li).forEach((dentro) => dentro.classList.add("is-peek"));
      lateral.classList.add("is-peeking");
    }

    const grupo = (alvo) => {
      const li = alvo.closest("li > a")?.parentElement;
      return li && $(":scope > ul", li) ? li : null;
    };

    // há uma lista aberta acima? então abrir este grupo vai fazê-lo subir
    const vaiSubir = (li) =>
      $$("li", lateral).some(
        (outro) =>
          !outro.contains(li) &&
          !li.contains(outro) &&
          outro.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING &&
          $(":scope > ul", outro)?.offsetHeight > 0,
      );

    if (temMouse) {
      lateral.addEventListener("mousemove", (e) => {
        cursor = { x: e.clientX, y: e.clientY };
        // depois de uma troca o menu encolhe sob o cursor: só voltamos a trocar quando
        // a pessoa entra no grupo aberto ou se afasta de verdade
        if (ancora) {
          const longe = Math.hypot(cursor.x - ancora.x, cursor.y - ancora.y) > 48;
          if (!longe && !ancora.li.contains(e.target)) return;
          ancora = null;
        }
        const li = grupo(e.target);
        if (li === pendente) return;
        clearTimeout(abrirDepois);
        pendente = li;
        if (!li) return;
        // pequena espera: passar de raspão não abre nada. Se o item vai subir, espera
        // um pouco mais, para dar tempo de clicar nele
        abrirDepois = setTimeout(() => {
          pendente = null;
          espiar(li);
          ancora = { li, ...cursor };
        }, vaiSubir(li) ? 350 : 150);
      });
      lateral.addEventListener("mouseenter", () => clearTimeout(fecharDepois));
      lateral.addEventListener("mouseleave", () => {
        clearTimeout(abrirDepois);
        pendente = null;
        fecharDepois = setTimeout(restaurar, 300);
      });
    }

    lateral.addEventListener("focusin", (e) => {
      const li = e.target.matches(":focus-visible") && grupo(e.target);
      if (li) espiar(li);
    });
    lateral.addEventListener("focusout", (e) => {
      if (!lateral.contains(e.relatedTarget)) restaurar();
    });
  }

  if (!animar) return;

  /* ---------------------------------------------- linha dos passos */
  if ($(".steps-wrap")) {
    gsap.fromTo(
      "[data-steps-fill]",
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: ".steps-wrap", start: "top 85%", end: "top 30%", scrub: 0.6 },
      },
    );
  }

  /* ---------------------------------------------------- entrada do hero */
  const imagemHero = $("[data-hero-image]");

  if (imagemHero) {
    gsap
      .timeline({ defaults: { ease: "power3.out" } })
      .fromTo(imagemHero, { scale: 1.16 }, { scale: 1.05, duration: 2.2 }, 0)
      .fromTo("[data-hero-card]", { y: 56, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0.15)
      .fromTo("[data-hero-item]", { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, 0.35);
  }

  /* --------------------------------------------------- revelar ao rolar */
  const DE = {
    up: { y: 48, opacity: 0 },
    left: { x: -56, opacity: 0 },
    right: { x: 56, opacity: 0 },
  };

  const soltos = $$("[data-reveal]").filter((el) => !el.closest("[data-reveal-group]"));
  const grupos = $$("[data-reveal-group]");
  const pequeno = window.innerWidth < 900;

  const filhosDe = (el) => (el.hasAttribute("data-reveal-group") ? $$("[data-reveal]", el) : [el]);

  soltos.forEach((el) => {
    // no celular os blocos laterais entram de baixo, para não alargar a página
    const direcao = pequeno ? "up" : el.dataset.reveal || "up";
    gsap.set(el, DE[direcao] || DE.up);
  });
  grupos.forEach((g) => gsap.set($$("[data-reveal]", g), DE.up));

  function revelar(el) {
    if (el.dataset.revelado) return;
    el.dataset.revelado = "1";
    gsap.to(filhosDe(el), {
      x: 0,
      y: 0,
      opacity: 1,
      duration: 0.9,
      stagger: 0.12,
      ease: "power3.out",
      clearProps: "transform",
    });
  }

  const observador = new IntersectionObserver(
    (entradas, obs) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        revelar(entrada.target);
        obs.unobserve(entrada.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
  );
  [...soltos, ...grupos].forEach((el) => observador.observe(el));

  // rede de segurança: só o que já está na tela (o resto anima ao chegar)
  window.addEventListener("load", () => {
    setTimeout(() => {
      [...soltos, ...grupos].forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) revelar(el);
      });
    }, 1500);
    ScrollTrigger.refresh();
  });

  /* ----------------------------------------------------------- contadores */
  $$("[data-counter]").forEach((el) => {
    const alvo = Number(el.dataset.counter);
    const valor = { n: 0 };
    el.textContent = "0";
    gsap.to(valor, {
      n: alvo,
      duration: 1.8,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top bottom", once: true },
      onUpdate: () => {
        el.textContent = Math.round(valor.n);
      },
    });
  });

  /* ------------------------------------------------------------- parallax */
  gsap.matchMedia().add("(min-width: 1024px)", () => {
    if (imagemHero) {
      gsap.fromTo(
        imagemHero,
        { yPercent: 0 },
        {
          yPercent: 9,
          ease: "none",
          scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: true },
        },
      );
    }

    $$("[data-parallax]").forEach((el) => {
      const força = Number(el.dataset.parallax);
      gsap.set(el, { scale: 1 + força * 1.6 });
      gsap.fromTo(
        el,
        { yPercent: -força * 60 },
        {
          yPercent: força * 60,
          ease: "none",
          scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    });
  });
})();
