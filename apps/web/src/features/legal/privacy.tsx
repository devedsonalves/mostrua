import { Link } from 'react-router'
import { EVENT_RETENTION_MONTHS } from '@mostrua/contracts'
import { COMPANY, LegalLayout, type LegalSection, List, Strong } from './legal-layout'

const link = 'font-semibold text-ink underline underline-offset-2'

const sections: LegalSection[] = [
  {
    id: 'papeis', title: 'Quem é responsável pelos dados',
    body: <>
      <p>Há dois tipos de pessoas na {COMPANY.brand}, e o nosso papel muda para cada uma:</p>
      <List items={[
        <><Strong>Lojistas e equipes</Strong> (quem usa o painel): {COMPANY.legalName} é a <Strong>controladora</Strong> dos dados da conta.</>,
        <><Strong>Compradores</Strong> (quem visita uma loja): cada loja é a <Strong>controladora</Strong> dos dados dos próprios clientes, e a {COMPANY.brand} atua como <Strong>operadora</Strong>, tratando os dados em nome da loja e conforme as instruções dela. Conversas e pedidos pelo WhatsApp acontecem diretamente com a loja e não passam pelos nossos servidores.</>,
      ]} />
    </>,
  },
  {
    id: 'coleta', title: 'Dados que tratamos',
    body: <>
      <p><Strong>De lojistas</Strong></p>
      <List items={[
        'Cadastro: nome, e-mail e senha (guardada apenas como hash). No login com o Google, recebemos nome, e-mail e o identificador da conta Google.',
        'Loja: nome, endereço da vitrine, logotipo, número de WhatsApp, redes sociais, endereço físico e horários, se informados.',
        'Catálogo: produtos, fotos, preços, variações e categorias.',
        'Cobrança (só para quem assina um plano pago): nome ou razão social, CPF ou CNPJ e e-mail para as faturas. O documento completo vai direto para o Asaas; guardamos apenas os 4 últimos caracteres, para você reconhecer o cadastro.',
        'Uso e segurança: sessões ativas, data de acesso, endereço IP e registros técnicos de erro.',
      ]} />
      <p><Strong>De compradores</Strong></p>
      <List items={[
        'Eventos de navegação: visita, produto visto, busca feita na loja, clique no botão do WhatsApp e de onde veio o acesso (WhatsApp, Instagram, direto ou outro site).',
        'Um identificador aleatório do visitante. Ele só fica guardado no navegador se você permitir a medição de audiência; caso contrário, dura apenas a aba aberta. Não pedimos nome, e-mail ou telefone de compradores.',
        'Lista de pedido montada na loja, guardada só no seu navegador até ser enviada pelo WhatsApp.',
        'Endereço IP, usado de forma transitória para limitar abusos e manter a segurança.',
      ]} />
    </>,
  },
  {
    id: 'finalidades', title: 'Para que usamos e com qual base legal',
    body: <List items={[
      <><Strong>Prestar o serviço</Strong> (criar a conta, publicar a loja, enviar recuperação de senha): execução de contrato.</>,
      <><Strong>Métricas da loja</Strong> (visitas, cliques e produtos mais vistos, mostrados ao lojista): legítimo interesse do lojista. O reconhecimento de visitantes que voltam depende do seu consentimento.</>,
      <><Strong>Segurança e prevenção a fraudes</Strong> (limite de tentativas, registros de acesso): legítimo interesse e cumprimento de obrigação legal, como a guarda de registros de acesso prevista no Marco Civil da Internet.</>,
      <><Strong>Cobrança dos planos pagos</Strong> (cobrar, emitir comprovantes e cumprir obrigações fiscais): execução de contrato e cumprimento de obrigação legal.</>,
      <><Strong>Comunicações sobre a conta</Strong> (avisos de mudanças, cobrança e segurança): execução de contrato.</>,
    ]} />,
  },
  {
    id: 'compartilhamento', title: 'Com quem compartilhamos',
    body: <>
      <p>Não vendemos dados pessoais. Compartilhamos apenas o necessário com:</p>
      <List items={[
        'provedores de infraestrutura que hospedam o sistema, o banco de dados e as imagens;',
        'o serviço de envio de e-mails, para mensagens como a recuperação de senha;',
        'o Asaas, instituição de pagamento que processa as assinaturas, com os dados de cobrança de quem assina um plano pago. Os dados do cartão são digitados direto na página do Asaas e não passam pelos nossos servidores;',
        'o serviço de monitoramento de erros (Sentry), que recebe a descrição técnica de falhas do sistema, sem nome, e-mail, endereço IP, cookies nem o conteúdo de formulários;',
        'o Google, quando você escolhe entrar com a conta Google;',
        'autoridades públicas, quando houver ordem judicial ou obrigação legal.',
      ]} />
      <p>As métricas de uma loja são mostradas apenas a quem administra essa loja, de forma agregada.</p>
    </>,
  },
  {
    id: 'transferencia', title: 'Transferência internacional',
    body: <p>Alguns provedores podem armazenar dados fora do Brasil. Nesses casos, exigimos garantias compatíveis com a LGPD, como cláusulas contratuais de proteção de dados.</p>,
  },
  {
    id: 'retencao', title: 'Por quanto tempo guardamos',
    body: <List items={[
      'Dados da conta e da loja: enquanto a conta estiver ativa. Ao excluir a conta, são apagados na hora, com as fotos e as métricas das lojas, exceto o que a lei obrigar a manter. Cópias de segurança do banco são sobrescritas em até 30 dias.',
      `Eventos de navegação das lojas: até ${EVENT_RETENTION_MONTHS} meses, para os gráficos anuais do painel. Depois disso, são apagados automaticamente.`,
      'Dados de cobrança: o Asaas guarda os registros de pagamento pelo prazo exigido pela legislação fiscal (em geral, 5 anos), mesmo depois da exclusão da conta.',
      'Registros de acesso: 6 meses, como determina o Marco Civil da Internet.',
      'Sessões de login: até expirarem ou até você sair.',
    ]} />,
  },
  {
    id: 'direitos', title: 'Seus direitos',
    body: <>
      <p>Pela LGPD, você pode pedir a qualquer momento: confirmação de que tratamos seus dados, acesso, correção, anonimização ou exclusão, portabilidade, informação sobre compartilhamentos e revisão de consentimento.</p>
      <p>Lojistas corrigem os dados da loja e do catálogo e excluem a própria conta no painel, em Configurações → Conta e plano. Para os demais pedidos, como acesso ou portabilidade, escreva para o encarregado ({COMPANY.dpoEmail}). Se você é comprador de uma loja, fale primeiro com ela, que é a controladora; nós ajudamos a loja a atender o pedido.</p>
      <p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
    </>,
  },
  {
    id: 'seguranca', title: 'Segurança',
    body: <p>Usamos conexão criptografada (HTTPS), senhas com hash, cookies de sessão inacessíveis a scripts, isolamento de dados entre lojas e limite de tentativas de login. Nenhum sistema é totalmente imune a falhas; se ocorrer um incidente relevante, avisaremos os afetados e a ANPD conforme a lei.</p>,
  },
  {
    id: 'cookies', title: 'Cookies',
    body: <p>Explicamos quais cookies e armazenamentos do navegador usamos, e como mudar a sua escolha, na <Link to="/cookies" className={link}>Política de cookies</Link>.</p>,
  },
  {
    id: 'menores', title: 'Crianças e adolescentes',
    body: <p>O painel é destinado a maiores de 18 anos. As lojas podem ser visitadas por qualquer pessoa, mas não coletamos intencionalmente dados que identifiquem menores.</p>,
  },
  {
    id: 'encarregado', title: 'Encarregado e contato',
    body: <>
      <p>Encarregado pelo tratamento de dados (DPO): {COMPANY.dpoName}, {COMPANY.dpoEmail}.</p>
      <p>{COMPANY.legalName}, CNPJ {COMPANY.cnpj}, {COMPANY.address}.</p>
      <p>Esta política pode ser atualizada. Mudanças relevantes serão avisadas por e-mail ou no painel.</p>
    </>,
  },
]

export const PrivacyPage = () => (
  <LegalLayout title="Política de privacidade" sections={sections}
    intro={<p>Quais dados a {COMPANY.brand} trata, por que, por quanto tempo e como você exerce seus direitos pela Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>} />
)
