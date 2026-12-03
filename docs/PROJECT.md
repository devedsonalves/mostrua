# Mostrua — Plataforma white-label de vitrines digitais

> Documento de contexto do projeto: objetivo, público, escopo, decisões de design e próximos passos.
> Versão 1.0 · dezembro de 2026

---

## 1. Objetivo

A **Mostrua** é um SaaS multi-inquilino que permite a qualquer negócio (boutiques de moda, lojas de móveis, eletrônicos, cosméticos etc.) criar a **própria vitrine digital com a sua marca**, sem montar um e-commerce tradicional.

O foco é **descoberta e apresentação de produtos**, não checkout. O cliente navega pelo catálogo, vê detalhes e **finaliza a compra conversando com a loja pelo WhatsApp** (ou outro canal configurado), com a mensagem já preenchida com produto, cor, tamanho e link.

### Problema que resolve
- Pequenas e médias lojas vendem pelo WhatsApp e pelo Instagram, mas não têm um catálogo organizado e bonito para enviar.
- Plataformas de e-commerce completas são caras, complexas e exigem pagamento, estoque e logística integrados.
- Catálogos genéricos fazem todas as lojas parecerem iguais.

### Proposta de valor
- Loja no ar em minutos, sem conhecimento técnico.
- Visual com a cara da marca (logo, cores, tipografia, layout).
- Venda pelo canal que o cliente já usa (WhatsApp).
- Painel simples para gerir produtos, categorias e aparência.

---

## 2. Públicos

| Público | Quem é | O que precisa |
|---|---|---|
| **Lojista (cliente da Vitrine)** | Dono(a) ou equipe de uma loja física ou digital | Cadastrar produtos rápido, personalizar a loja, compartilhar o link, acompanhar visitas e cliques no WhatsApp |
| **Comprador (cliente da loja)** | Quem recebe o link pelo WhatsApp ou Instagram | Navegar fácil no celular, ver fotos e detalhes, escolher variação e chamar a loja |

**Prioridade de dispositivos:** a loja pública é *mobile-first*, porque a maior parte do tráfego vem de links no WhatsApp e no Instagram. O painel precisa funcionar bem em desktop, tablet e celular.

---

## 3. Conceito de produto

- **Multi-tenant e white-label:** o painel pertence à plataforma (visual neutro e consistente); cada loja pública parece um site independente da marca.
- **Nenhuma loja deve parecer igual à outra:** a mesma estrutura aceita identidades muito diferentes (ver exemplos na seção 7).
- **Compra via conversa:** cada produto tem um botão "Comprar pelo WhatsApp" que abre a conversa com uma mensagem modelo:
  `Olá! Tenho interesse em {produto} ({cor}, tamanho {tamanho}) — {link}`
- **Lista de pedido (opcional):** o comprador junta vários produtos e envia tudo numa mensagem só.

---

## 4. Escopo funcional

### 4.1 Painel administrativo
| Área | Funcionalidades |
|---|---|
| **Autenticação** | Login (e-mail/senha e Google), cadastro com onboarding em 4 etapas (conta → loja → estilo base → WhatsApp), recuperação de senha |
| **Visão geral** | Resumo da semana (visitas, cliques no WhatsApp, produtos ativos, categorias, rascunhos), gráfico mensal, checklist de configuração da loja, produtos mais vistos, atividade recente, ações rápidas |
| **Produtos** | Listagem com busca, filtros, ordenação, abas por status e alternância grade/lista; criação e edição; página de detalhes com desempenho |
| **Editor de produto** | Nome, descrição (texto rico), preço e preço promocional (com agendamento), várias imagens com capa e reordenação, categoria, tags, variantes (tamanho, cor, material) com disponibilidade por combinação, status (publicado/rascunho/arquivado), destaque, prévia do card e do resultado no Google |
| **Categorias** | Nome, descrição, capa, contagem de produtos, visibilidade e ordenação por arrastar e soltar |
| **Personalizar loja** | Editor visual leve com prévia ao vivo (desktop e celular): tema base, logo, nome, cores (com alerta de contraste), tipografia, cabeçalho, barra de anúncio, banner principal, grade de produtos, navegação de categorias, arredondamento, seções da home (ordenar, mostrar e ocultar), WhatsApp, redes sociais e rodapé |
| **Configurações** | Informações gerais, endereço e slug, domínio próprio (registros DNS e status), contato e WhatsApp (mensagem modelo), redes sociais, SEO e prévia de compartilhamento, visibilidade (pública, com senha ou em manutenção), conta e plano |

### 4.2 Loja pública
| Página | Conteúdo |
|---|---|
| **Home** | Cabeçalho da marca, banner, categorias em destaque, produtos em destaque, novidades, faixa promocional, sobre a marca, rodapé, botão flutuante do WhatsApp |
| **Catálogo** | Grade responsiva, busca, filtros (categoria, tamanho, cor, preço, promoção), ordenação, visualização rápida |
| **Produto** | Galeria, título, preço e preço promocional, parcelamento, variantes (cor e tamanho, com indisponíveis), botão do WhatsApp com prévia da mensagem, informações em acordeão, produtos relacionados |
| **Categoria** | Banner, descrição, subcategorias e grade filtrada |
| **Busca** | Campo de busca, buscas populares, resultados e estado vazio com atalho para o WhatsApp |

---

## 5. Requisitos de UX

- Navegação simples e carga cognitiva baixa.
- Feedback claro (salvamento automático, toasts, estados de carregamento).
- Fluxos rápidos de gestão de produto (inclusive "adicionar rápido" no celular, com câmera).
- Onboarding guiado: criar a loja, adicionar produtos, personalizar e publicar sem conhecimento técnico.
- Contraste acessível (mínimo AA, 4,5:1 para texto), alvos de toque de 44 px ou mais, rótulos em todos os campos.
- Estados vazios úteis, sempre com uma próxima ação.
- Interações consistentes em todas as telas.

---

## 6. Direção de design — painel

Referências: Linear, Stripe, Shopify, Vercel e dashboards "soft" (cards brancos arredondados sobre cinza quente, sidebar em pílulas, gráficos de barras grossas, cartão escuro de destaque).

### Tokens principais
| Token | Valor |
|---|---|
| Fonte | **Figtree** (400–700); Geist Mono para URLs e códigos |
| Fundo externo | `#E4E3DF` |
| Fundo do app (shell) | `#F3F2EF` · raio 30 px |
| Superfície (cards) | `#FFFFFF` · raio 24 px, sem borda |
| Texto principal | `#161412` |
| Texto secundário | `#55514B` / `#6B675F` |
| Bordas e divisórias | `#E4E2DE` / `#ECEAE6` |
| Ação primária | `#161412` (pílula preta) |
| Acento (alertas, destaques) | `#D9622B` · texto `#B4501F` · fundo `#FBE9DF` |
| Cartão escuro | `#1C1917` |
| Status | Publicado `#3F9B5E` · Rascunho `#D9A21B` · Arquivado `#A8A49C` (ponto colorido em pílula cinza) |

### Componentes
- **Sidebar:** itens em pílula com ícone em círculo; item ativo em pílula preta; contadores em chips (laranja para pendências); card "Esta semana" com barra segmentada.
- **Botões:** pílulas de 44 px (primário preto, secundário branco com contorno).
- **Abas:** segmentadas em pílula; a ativa fica preta, com a contagem em chip laranja.
- **Tabelas:** linhas como faixas arredondadas (`#F7F6F3`); linha de atenção em pêssego.
- **Campos:** raio 14 px, fundo `#FAF9F7`, foco com contorno escuro.
- **Também previstos:** modais, drawers, toasts, skeletons e estados vazios (ver o artboard Design system).

**Espaçamento:** base de 4 px (4, 8, 12, 16, 20, 24, 32, 40, 56).
**Grid:** sidebar de 236 px mais conteúdo de até 1220 px, em 12 colunas.

---

## 7. Lojas de demonstração

| Loja | Segmento | Identidade |
|---|---|---|
| **VERSO** (demo principal) | Boutique de moda premium | Editorial preto e pedra (`#EDEBE6` / `#0E0E0E`), Archivo expandida em caixa alta, logotipo gigante no banner, cantos retos, cards de categoria em cápsula |
| **Oca Casa** | Móveis autorais | Sálvia e oliva (`#DDE0D2` / `#4A5135`), Manrope, cantos de 24 px, cards suaves, chips com ícones |
| **Âmbar Botânica** | Skincare natural | Creme, âmbar e cacau (`#FBF6EF` / `#E7B98C` / `#2E1F17`), Fraunces mais DM Sans, teste de pele que monta a rotina, lista de pedido enviada pelo WhatsApp |

Os temas base do Personalizador (**Editorial, Suave, Clássico e Noir**) mapeiam esses estilos e podem ser ajustados por cada lojista.

---

## 8. Arquitetura sugerida (alto nível)

- **Tenant = Loja:** cada loja tem slug (`{slug}.mostrua.app`), domínio próprio opcional e um objeto de tema.
- **Tema (JSON):** `{ preset, colors: {bg, ink, accent}, fonts: {heading, body}, radius, header: {logoPos, announcement}, hero: {layout, headline, image}, grid: {cols, ratio}, nav: {style}, sections: [{id, visible, order}], whatsapp: {floating, number, template} }`
- **Entidades:** `Store`, `User` (papéis: proprietário, equipe), `Product`, `ProductImage`, `Variant` (combinação de opções e disponibilidade), `Category`, `Tag`, `Section`, `Domain`, `Event` (visita, clique no WhatsApp, busca).
- **Métricas:** visitas por produto e origem (WhatsApp, Instagram, direto) e cliques no botão do WhatsApp (proxy de intenção de compra).
- **SEO:** título e descrição por loja e por produto; Open Graph para prévia ao compartilhar no WhatsApp.

---

## 9. Arquivos de design (canvas)

| Página do canvas | Artboards |
|---|---|
| Painel administrativo | Login, Cadastro + onboarding, Recuperar senha, Visão geral, Produtos (lista, editor, detalhes), Categorias, Personalizar, Configurações, Admin mobile |
| Loja VERSO (moda) | Home, Catálogo + visualização rápida, Produto, Categoria, Busca + estado vazio, Tablet + mobile |
| Loja Oca (móveis) | Home, Mobile |
| Loja Âmbar (cosméticos) | Home (visão do cliente) |
| Design system | Tokens, tipografia, componentes e estados |

---

## 10. Pendências e próximos passos

- [ ] Estado vazio do primeiro acesso (dashboard de loja nova).
- [ ] Criação de produto do zero (formulário em branco com envio de fotos).
- [ ] Painel de notificações.
- [ ] Layouts de tablet (768 px) do painel.
- [ ] Mais telas mobile do admin: editor, categorias, personalizador e configurações.
- [ ] VERSO mobile: catálogo com filtros na parte de baixo da tela, categoria e busca.
- [ ] Oca Casa: catálogo e página de produto no desktop.
- [ ] Âmbar: versão mobile da home.
- [ ] Atualizar o design system para o visual novo do painel e documentar os componentes da loja.
- [ ] Mapa dos fluxos (lojista: cadastro → publicar; comprador: link → WhatsApp).
- [ ] Estados de interação aplicados nas telas (confirmar exclusão, erro de upload, alterações não salvas).

---

## 11. Critério de sucesso

Um lojista sem conhecimento técnico consegue, em uma sessão:
**criar a conta → cadastrar a loja → adicionar produtos → personalizar o visual → publicar → compartilhar o link no WhatsApp**,
e o comprador consegue, pelo celular:
**abrir o link → encontrar o produto → escolher a variação → chamar a loja com a mensagem pronta.**