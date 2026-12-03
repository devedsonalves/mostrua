import { Link } from 'react-router'
import { openCookiePreferences, useConsent } from '@/shared/lib/consent'
import { COMPANY, LegalLayout, type LegalSection, Strong } from './legal-layout'

interface Item { name: string; kind: string; purpose: string; duration: string }

const NECESSARY: Item[] = [
  { name: 'mostrua_sid', kind: 'Cookie', purpose: 'Mantém você conectado ao painel.', duration: 'Até sair ou a sessão expirar' },
  { name: 'mostrua_oauth', kind: 'Cookie', purpose: 'Protege o login com o Google contra falsificação.', duration: '10 minutos' },
  { name: 'Acesso à loja', kind: 'Cookie', purpose: 'Libera uma loja protegida por senha depois que você a digita.', duration: '7 dias' },
  { name: 'mostrua:cookies', kind: 'Armazenamento local', purpose: 'Guarda a sua escolha sobre cookies.', duration: 'Até você mudar ou limpar o navegador' },
  { name: 'Lista de pedido', kind: 'Armazenamento local', purpose: 'Guarda os produtos que você juntou numa loja para enviar pelo WhatsApp.', duration: 'Até enviar ou limpar o navegador' },
  { name: 'Preferências do painel', kind: 'Armazenamento local', purpose: 'Lembra a loja ativa, o modo de visualização e os avisos já lidos.', duration: 'Até limpar o navegador' },
  { name: 'mostrua:visita', kind: 'Armazenamento da sessão', purpose: 'Evita contar a mesma visita duas vezes.', duration: 'Até fechar a aba' },
]

const MEASUREMENT: Item[] = [
  { name: 'mostrua:visitante', kind: 'Armazenamento local', purpose: 'Identificador aleatório que reconhece quem volta a uma loja, para contar visitantes únicos.', duration: 'Até você recusar ou limpar o navegador' },
]

const Table = ({ items }: { items: Item[] }) => (
  <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
    <table className="w-full min-w-[560px] text-left text-sm">
      <thead className="bg-row text-ink">
        <tr>{['Nome', 'Tipo', 'Para que serve', 'Duração'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {items.map((i) => (
          <tr key={i.name} className="border-t border-line-2 align-top">
            <td className="px-4 py-3 font-mono text-[13px] text-ink">{i.name}</td>
            <td className="px-4 py-3">{i.kind}</td>
            <td className="px-4 py-3">{i.purpose}</td>
            <td className="px-4 py-3">{i.duration}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const sections: LegalSection[] = [
  {
    id: 'o-que-sao', title: 'O que são',
    body: <p>Cookies são pequenos arquivos que um site guarda no navegador. O armazenamento local e o da sessão funcionam de forma parecida. Aqui, tratamos todos como "cookies", porque a sua escolha vale para todos eles.</p>,
  },
  {
    id: 'necessarios', title: 'Necessários',
    body: <>
      <p>Sem estes, o login, as lojas com senha e a lista de pedido não funcionam. Por isso ficam sempre ativos e não dependem de consentimento.</p>
      <Table items={NECESSARY} />
    </>,
  },
  {
    id: 'medicao', title: 'Medição de audiência (opcional)',
    body: <>
      <p>Mostram ao lojista quantas pessoas diferentes visitaram a loja e clicaram no WhatsApp. Só são guardados se você permitir.</p>
      <Table items={MEASUREMENT} />
      <p>Se você recusar, a visita ainda é contada de forma agregada, mas com um identificador que existe apenas enquanto a aba estiver aberta e nunca é gravado no navegador.</p>
    </>,
  },
  {
    id: 'terceiros', title: 'Cookies de terceiros',
    body: <>
      <p>A {COMPANY.brand} não usa cookies de publicidade nem ferramentas de rastreamento de terceiros nas lojas ou no painel.</p>
      <p>Ao tocar em "Comprar pelo WhatsApp" ou em "Continuar com o Google", você sai do nosso site, e o WhatsApp ou o Google passam a aplicar as próprias políticas.</p>
    </>,
  },
  {
    id: 'escolha', title: 'Como mudar a sua escolha',
    body: <>
      <p>Use o botão no topo desta página ou o link <Strong>Preferências de cookies</Strong> no rodapé. Você também pode apagar cookies nas configurações do navegador. Nesse caso, a pergunta volta a aparecer.</p>
      <p>A escolha vale para o endereço em que foi feita: uma loja com domínio próprio pergunta de novo.</p>
      <p>Mais detalhes sobre o tratamento de dados estão na <Link to="/privacidade" className="font-semibold text-ink underline underline-offset-2">Política de privacidade</Link>.</p>
    </>,
  },
]

const CurrentChoice = () => {
  const current = useConsent()
  const label = !current ? 'Você ainda não escolheu.' : current.measurement ? 'Medição de audiência permitida.' : 'Apenas os necessários.'
  return (
    <div className="mt-8 flex flex-col gap-4 rounded-card bg-shell p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm text-ink-3">Sua escolha neste navegador</p>
        <p className="font-semibold">{label}</p>
      </div>
      <button type="button" onClick={openCookiePreferences} className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-[15px] font-semibold text-white hover:bg-[#33302c]">
        Gerenciar preferências
      </button>
    </div>
  )
}

export const CookiesPage = () => (
  <LegalLayout title="Política de cookies" sections={sections}
    intro={<p>O que fica guardado no seu navegador quando você usa o painel ou visita uma loja da {COMPANY.brand}, e como escolher.</p>}>
    <CurrentChoice />
  </LegalLayout>
)
