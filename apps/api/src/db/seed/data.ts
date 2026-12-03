import { type Theme, PRESET_THEMES } from '@mostrua/contracts'
import type { ArtName } from './art.js'

export interface SeedProduct {
  name: string
  art: ArtName
  price: number
  promo?: number
  category: string
  tags: string[]
  colors?: [string, string][]
  sizes?: string[]
  soldOut?: string[]
  featured?: boolean
  status?: 'draft' | 'archived'
  color?: string
  text: string
}
export interface SeedStore {
  name: string
  slug: string
  segment: string
  description: string
  whatsapp: string
  instagram: string
  address: string
  backdrop: string
  heroArt: { art: ArtName; color: string; backdrop: string }
  theme: Theme
  installments: number
  details: { title: string; body: string }[]
  categories: { name: string; description: string; art: ArtName; color: string; parent?: string }[]
  products: SeedProduct[]
}

const show = (theme: Theme, ...ids: string[]) => theme.sections.map((s) => ({ ...s, visible: s.visible || ids.includes(s.id) }))
const preto: [string, string] = ['Preto', '#1B1B1B']
const pedra: [string, string] = ['Pedra', '#B9B2A3']
const tabaco: [string, string] = ['Tabaco', '#7A5238']
const marfim: [string, string] = ['Marfim', '#E5DDCB']
const PMG = ['PP', 'P', 'M', 'G', 'GG']
const { editorial, suave, classico } = PRESET_THEMES

export const SEED_STORES: SeedStore[] = [
  {
    name: 'VERSO', slug: 'verso', segment: 'Moda', whatsapp: '5511900000001', instagram: 'verso.demo', address: 'Rua Exemplo, 100, São Paulo',
    description: 'Alfaiataria e essenciais de corte preciso, feitos em pequenas tiragens.',
    backdrop: '#D8D4CB', heroArt: { art: 'coat', color: '#1B1B1B', backdrop: '#CFCAC0' }, installments: 6,
    theme: {
      ...editorial, sections: show(editorial, 'promo'),
      header: { ...editorial.header, announcement: { enabled: true, text: 'Provador em casa para clientes de São Paulo' } },
      hero: { ...editorial.hero, headline: 'VERSO', subtitle: 'Alfaiataria sem excesso, para repetir a semana inteira.', cta: 'Ver a coleção' },
      promo: { title: 'Últimas peças da estação', text: 'Grades incompletas com preço reduzido. Não haverá reposição.', cta: 'Ver promoções' },
      about: { title: 'Feito em tiragens pequenas', text: 'Cada modelo é cortado em até 60 unidades, em oficinas parceiras de São Paulo. Quando acaba, o molde volta para a mesa e muda.', image: null },
    },
    details: [
      { title: 'Medidas e caimento', body: 'Modelagem regular. Na dúvida entre dois tamanhos, escolha o menor.' },
      { title: 'Cuidados', body: 'Lave a seco ou à mão, com água fria. Seque à sombra e passe em temperatura média.' },
      { title: 'Troca', body: 'Trocas em até 15 dias, com a etiqueta.' },
    ],
    categories: [
      { name: 'Alfaiataria', description: 'Blazers, casacos e calças de corte preciso.', art: 'blazer', color: '#2A2A2A' },
      { name: 'Vestidos', description: 'Do trabalho ao jantar.', art: 'dress', color: '#7A5238' },
      { name: 'Camisas', description: 'Algodão e seda.', art: 'shirt', color: '#E5DDCB' },
      { name: 'Acessórios', description: 'Bolsas em couro.', art: 'bag', color: '#1B1B1B' },
      { name: 'Calças', description: 'Retas, pantalonas e cigarrete.', art: 'trousers', color: '#B9B2A3', parent: 'Alfaiataria' },
    ],
    products: [
      { name: 'Blazer Ônix', art: 'blazer', price: 689, category: 'Alfaiataria', tags: ['lã', 'trabalho'], colors: [preto, pedra], sizes: PMG, soldOut: ['GG'], featured: true, text: 'Blazer de lã fria com dois botões, ombro estruturado e forro em cupro.' },
      { name: 'Casaco Longo Cena', art: 'coat', price: 1290, promo: 990, category: 'Alfaiataria', tags: ['lã', 'inverno'], colors: [tabaco, preto], sizes: ['P', 'M', 'G'], soldOut: ['P'], featured: true, text: 'Casaco midi em lã batida, com cinto removível e bolsos embutidos.' },
      { name: 'Calça Pantalona Linha', art: 'trousers', price: 459, category: 'Calças', tags: ['linho'], colors: [pedra, preto], sizes: PMG, featured: true, text: 'Pantalona de cintura alta em linho misto, com pregas e barra para ajuste.' },
      { name: 'Vestido Coluna', art: 'dress', price: 579, category: 'Vestidos', tags: ['festa'], colors: [preto, tabaco], sizes: ['P', 'M', 'G'], featured: true, text: 'Vestido midi em crepe pesado, com decote arredondado e saia evasê.' },
      { name: 'Camisa Papel', art: 'shirt', price: 349, category: 'Camisas', tags: ['algodão', 'trabalho'], colors: [marfim, preto], sizes: PMG, text: 'Camisa de popeline de algodão com colarinho alto e punho duplo.' },
      { name: 'Bolsa Arco', art: 'bag', price: 890, category: 'Acessórios', tags: ['couro'], colors: [preto, tabaco], text: 'Bolsa de ombro em couro com aba curva e fecho em metal escovado.' },
      { name: 'Vestido Dobra', art: 'dress', price: 629, promo: 439, category: 'Vestidos', tags: ['verão'], colors: [marfim], sizes: ['P', 'M', 'G'], text: 'Vestido de algodão encorpado com cintura marcada por dobras.' },
      { name: 'Camisa Seda Noite', art: 'shirt', price: 498, category: 'Camisas', tags: ['seda', 'festa'], colors: [['Vinho', '#5B1F2B']], sizes: ['P', 'M', 'G'], text: 'Camisa fluida de seda lavada, com botões cobertos.' },
      { name: 'Calça Cigarrete Eixo', art: 'trousers', price: 419, category: 'Calças', tags: ['trabalho'], colors: [preto], sizes: PMG, text: 'Calça de comprimento no tornozelo, em sarja com toque de elastano.' },
      { name: 'Blazer Areia', art: 'blazer', price: 729, category: 'Alfaiataria', tags: ['linho', 'verão'], colors: [marfim], sizes: ['P', 'M', 'G'], text: 'Blazer sem forro em linho, leve para os dias quentes.' },
      { name: 'Casaco Cápsula', art: 'coat', price: 1190, category: 'Alfaiataria', tags: ['inverno'], colors: [pedra], sizes: ['M', 'G'], status: 'draft', text: 'Próxima tiragem.' },
      { name: 'Bolsa Trama', art: 'bag', price: 640, category: 'Acessórios', tags: ['couro'], colors: [pedra], status: 'archived', text: 'Fora de linha.' },
    ],
  },
  {
    name: 'Oca Casa', slug: 'oca-casa', segment: 'Móveis e decoração', whatsapp: '5541900000002', instagram: 'ocacasa.demo', address: 'Alameda Exemplo, 45, Curitiba',
    description: 'Móveis autorais em madeira de manejo, feitos sob encomenda.',
    backdrop: '#EDEEE4', heroArt: { art: 'chair', color: '#7A8660', backdrop: '#C6CBB4' }, installments: 10,
    theme: {
      ...suave,
      hero: { ...suave.hero, headline: 'Móveis para ficar na família', subtitle: 'Madeira de manejo, encaixes à mão e tecidos fáceis de lavar.', cta: 'Ver os móveis' },
      about: { title: 'Da marcenaria para a sua sala', text: 'Desenhamos e produzimos em Curitiba. Cada peça sai com nome do marceneiro, data e instruções de cuidado.', image: null },
    },
    details: [
      { title: 'Prazo e entrega', body: 'Produção sob encomenda em até 35 dias. Entrega e montagem combinadas pelo WhatsApp.' },
      { title: 'Garantia', body: '5 anos para estrutura e 1 ano para estofado.' },
    ],
    categories: [
      { name: 'Sala', description: 'Sofás, poltronas e mesas.', art: 'sofa', color: '#7A8660' },
      { name: 'Iluminação', description: 'Luz baixa e quente.', art: 'lamp', color: '#E4D7B5' },
      { name: 'Organização', description: 'Estantes e apoios.', art: 'shelf', color: '#A8784C' },
    ],
    products: [
      { name: 'Sofá Ninho', art: 'sofa', price: 5890, category: 'Sala', tags: ['sofá'], colors: [['Sálvia', '#7A8660'], ['Terra', '#A5623F'], ['Cru', '#D8CDB6']], featured: true, text: 'Sofá de dois lugares com capa removível em algodão reciclado.' },
      { name: 'Poltrona Folha', art: 'chair', price: 2490, promo: 2190, category: 'Sala', tags: ['poltrona'], colors: [['Oliva', '#4A5135'], ['Terra', '#A5623F']], featured: true, text: 'Poltrona com braços de madeira curvada a vapor.' },
      { name: 'Mesa Clareira', art: 'table', price: 3200, category: 'Sala', tags: ['mesa'], color: '#A8784C', featured: true, text: 'Mesa redonda para quatro pessoas, em tauari maciço.' },
      { name: 'Luminária Cabaça', art: 'lamp', price: 780, category: 'Iluminação', tags: ['luz'], color: '#E4D7B5', text: 'Luminária de piso com cúpula de linho e base torneada.' },
      { name: 'Estante Ripa', art: 'shelf', price: 2750, category: 'Organização', tags: ['estante'], color: '#A8784C', text: 'Estante aberta com quatro prateleiras reguláveis.' },
      { name: 'Cadeira Broto', art: 'chair', price: 1150, category: 'Sala', tags: ['cadeira'], colors: [['Cru', '#D8CDB6']], text: 'Cadeira de jantar estofada, com encosto baixo.' },
    ],
  },
  {
    name: 'Âmbar Botânica', slug: 'ambar-botanica', segment: 'Cosméticos', whatsapp: '5571900000003', instagram: 'ambar.demo', address: 'Ladeira Exemplo, 12, Salvador',
    description: 'Skincare natural com óleos brasileiros, em lotes pequenos.',
    backdrop: '#F1E2CF', heroArt: { art: 'dropper', color: '#B86A2B', backdrop: '#EBCFAF' }, installments: 3,
    theme: {
      ...classico, sections: show(classico, 'quiz'),
      hero: { ...classico.hero, headline: 'Cuidado de pele com óleos do Brasil', subtitle: 'Fórmulas curtas, feitas em lotes pequenos e sem perfume sintético.', cta: 'Conhecer os produtos' },
      about: { title: 'Lotes pequenos, data na tampa', text: 'Produzimos a cada quinze dias. Você recebe o produto com a data de fabricação e a lista completa de ingredientes.', image: null },
      quiz: {
        title: 'Monte a sua rotina', intro: 'Duas perguntas para chegar aos produtos que combinam com a sua pele.',
        questions: [
          { question: 'Como a sua pele fica no fim do dia?', options: [{ label: 'Oleosa', tag: 'oleosa' }, { label: 'Repuxando', tag: 'seca' }, { label: 'Oleosa só na testa e no nariz', tag: 'mista' }] },
          { question: 'O que você quer cuidar primeiro?', options: [{ label: 'Hidratação', tag: 'hidratação' }, { label: 'Viço', tag: 'viço' }, { label: 'Limpeza', tag: 'limpeza' }] },
        ],
      },
    },
    details: [
      { title: 'Como usar', body: 'Aplique na pele limpa e espalhe com movimentos leves. Faça um teste no antebraço antes do primeiro uso.' },
      { title: 'Conservação', body: 'Guarde longe do sol. Use em até 6 meses depois de aberto.' },
    ],
    categories: [
      { name: 'Rosto', description: 'Limpar, hidratar e proteger.', art: 'dropper', color: '#B86A2B' },
      { name: 'Corpo', description: 'Cremes e sabonetes.', art: 'jar', color: '#D9A46B' },
    ],
    products: [
      { name: 'Sérum de Buriti', art: 'dropper', price: 128, category: 'Rosto', tags: ['viço', 'seca', 'mista'], color: '#B86A2B', sizes: ['15 ml', '30 ml'], featured: true, text: 'Sérum oleoso leve com buriti e vitamina E.' },
      { name: 'Creme de Cupuaçu', art: 'jar', price: 96, category: 'Rosto', tags: ['hidratação', 'seca'], color: '#E7B98C', featured: true, text: 'Creme denso para a noite, com manteiga de cupuaçu.' },
      { name: 'Gel de Limpeza Aroeira', art: 'tube', price: 64, promo: 54, category: 'Rosto', tags: ['limpeza', 'oleosa', 'mista'], color: '#9DAA78', featured: true, text: 'Gel de limpeza suave com extrato de aroeira.' },
      { name: 'Sabonete de Argila', art: 'soap', price: 32, category: 'Corpo', tags: ['limpeza', 'oleosa'], color: '#C99B86', featured: true, text: 'Sabonete em barra com argila rosa e óleo de babaçu.' },
      { name: 'Hidratante de Licuri', art: 'tube', price: 72, category: 'Corpo', tags: ['hidratação', 'oleosa', 'mista'], color: '#E3CDA4', text: 'Loção corporal de absorção rápida.' },
      { name: 'Óleo de Pracaxi', art: 'dropper', price: 88, category: 'Corpo', tags: ['viço', 'oleosa'], color: '#8C5A2E', text: 'Óleo multiuso para corpo e pontas do cabelo.' },
    ],
  },
]
