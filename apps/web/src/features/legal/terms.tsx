import { Link } from 'react-router'
import { BILLING_GRACE_DAYS } from '@mostrua/contracts'
import { COMPANY, LegalLayout, type LegalSection, List, Strong } from './legal-layout'

const sections: LegalSection[] = [
  {
    id: 'aceite', title: 'Aceite',
    body: <>
      <p>Estes termos regulam o uso da {COMPANY.brand}, plataforma operada por {COMPANY.legalName}, CNPJ {COMPANY.cnpj}, com sede em {COMPANY.address}.</p>
      <p>Ao criar uma conta ou usar o painel, você declara que leu e concorda com estes termos e com a <Link to="/privacidade" className="font-semibold text-ink underline underline-offset-2">Política de privacidade</Link>. Se usa a plataforma em nome de uma empresa, declara ter poderes para aceitá-los em nome dela.</p>
    </>,
  },
  {
    id: 'servico', title: 'O que a Mostrua oferece',
    body: <>
      <p>A {COMPANY.brand} permite que um negócio monte uma vitrine digital com a própria marca: catálogo de produtos, categorias, personalização visual, endereço próprio e métricas de visitas e cliques.</p>
      <p>A plataforma <Strong>não processa pagamentos, não faz entregas e não intermedia vendas</Strong>. A compra é combinada diretamente entre o comprador e a loja, pelo WhatsApp ou por outro canal escolhido pelo lojista. A {COMPANY.brand} não é parte dessa negociação.</p>
    </>,
  },
  {
    id: 'conta', title: 'Conta e acesso',
    body: <List items={[
      'Para usar o painel é preciso ter 18 anos ou mais e informar dados verdadeiros.',
      'Você é responsável por manter sua senha em sigilo e por tudo o que for feito com o seu acesso. Avise-nos se suspeitar de uso indevido.',
      'Quem entra com o Google autoriza o recebimento do nome e do e-mail da conta Google, apenas para identificar você.',
      'Uma conta pode administrar mais de uma loja. Os membros da equipe que você convidar seguem estes mesmos termos.',
    ]} />,
  },
  {
    id: 'lojista', title: 'Responsabilidades do lojista',
    body: <>
      <p>O conteúdo da loja é seu: textos, fotos, preços, marcas e informações de contato. Você se compromete a:</p>
      <List items={[
        'anunciar apenas produtos que pode vender legalmente, com descrição e preço corretos;',
        'ter direito de uso sobre as imagens, logotipos e textos publicados;',
        'cumprir o Código de Defesa do Consumidor nas vendas, inclusive quanto a informação, troca, devolução e arrependimento;',
        'tratar os dados dos compradores que chegam pelo WhatsApp de acordo com a Lei Geral de Proteção de Dados (LGPD), já que, nessa relação, a loja é a controladora desses dados;',
        'manter o número de WhatsApp e as demais informações de contato atualizados.',
      ]} />
    </>,
  },
  {
    id: 'proibido', title: 'Usos proibidos',
    body: <>
      <p>Não é permitido usar a plataforma para:</p>
      <List items={[
        'vender produtos ilegais, falsificados, roubados ou que dependam de autorização que você não tem;',
        'publicar conteúdo enganoso, discriminatório, violento, sexual explícito ou que viole direitos de terceiros;',
        'aplicar golpes, coletar dados de pessoas sem base legal ou enviar mensagens em massa não solicitadas;',
        'tentar acessar contas ou lojas de outras pessoas, sobrecarregar o serviço ou contornar suas proteções;',
        'copiar, revender ou fazer engenharia reversa da plataforma.',
      ]} />
      <p>Podemos remover conteúdo, tirar uma loja do ar ou encerrar uma conta que descumpra estas regras, avisando o titular sempre que a lei e a segurança permitirem.</p>
    </>,
  },
  {
    id: 'planos', title: 'Planos e pagamento',
    body: <>
      <p>A {COMPANY.brand} tem um plano gratuito e planos pagos, cobrados por loja, todo mês ou uma vez por ano. Os recursos e os preços de cada um aparecem na página inicial e em Configurações → Conta e plano antes da contratação.</p>
      <p>A cobrança é feita pelo Asaas, que recebe o pagamento por Pix, boleto ou cartão e emite os comprovantes. A renovação é automática, no mesmo dia de cada ciclo. O plano pago é liberado quando o pagamento é confirmado; se uma fatura ficar em aberto por mais de {BILLING_GRACE_DAYS} dias depois do vencimento, a loja volta ao plano gratuito até a regularização.</p>
      <p>Ao mudar para um plano maior, os recursos novos valem na hora e o novo valor entra na próxima cobrança. Ao mudar para um plano menor, a mudança vale a partir do próximo período.</p>
      <p>Você pode cancelar quando quiser, em Configurações → Conta e plano, sem multa. O plano continua até o fim do período já pago e depois a loja volta ao gratuito, sem perder produtos nem dados. Valores de períodos iniciados não são devolvidos, salvo quando a lei exigir, como no direito de arrependimento de 7 dias da primeira contratação.</p>
      <p>Mudanças de preço são avisadas com pelo menos 30 dias de antecedência e valem a partir do ciclo seguinte.</p>
    </>,
  },
  {
    id: 'propriedade', title: 'Propriedade intelectual',
    body: <>
      <p>A marca {COMPANY.brand}, o software, os temas e o design da plataforma pertencem a {COMPANY.legalName}. Você recebe uma licença pessoal, não exclusiva e intransferível para usá-los enquanto a conta estiver ativa.</p>
      <p>O conteúdo que você publica continua sendo seu. Você nos autoriza a armazená-lo, reproduzi-lo e exibi-lo apenas para fazer a loja funcionar, gerar prévias de compartilhamento e prestar suporte.</p>
    </>,
  },
  {
    id: 'disponibilidade', title: 'Disponibilidade e limites de responsabilidade',
    body: <>
      <p>Trabalhamos para manter o serviço no ar, mas ele pode passar por manutenções e falhas fora do nosso controle. Não garantimos funcionamento ininterrupto.</p>
      <p>A {COMPANY.brand} não responde pelas vendas feitas pelos lojistas, pela qualidade ou entrega dos produtos, pelo conteúdo publicado nas lojas nem pelo funcionamento do WhatsApp ou de outros serviços de terceiros. Na medida permitida em lei, nossa responsabilidade total fica limitada ao valor pago pelo lojista nos 12 meses anteriores ao fato.</p>
    </>,
  },
  {
    id: 'encerramento', title: 'Encerramento da conta',
    body: <p>Você pode excluir a conta a qualquer momento em Configurações → Conta e plano. As lojas em que você é a única proprietária saem do ar na hora, e os dados são apagados conforme os prazos da <Link to="/privacidade" className="font-semibold text-ink underline underline-offset-2">Política de privacidade</Link>.</p>,
  },
  {
    id: 'mudancas', title: 'Mudanças nestes termos',
    body: <p>Podemos atualizar estes termos. Mudanças relevantes são avisadas por e-mail ou no painel com antecedência razoável. Continuar usando a plataforma depois da data de vigência significa concordar com a nova versão.</p>,
  },
  {
    id: 'lei', title: 'Lei aplicável e contato',
    body: <>
      <p>Estes termos seguem as leis brasileiras. Fica eleito o foro de {COMPANY.forum}, ressalvado o direito do consumidor de propor ação no foro do próprio domicílio.</p>
      <p>Dúvidas: {COMPANY.email}.</p>
    </>,
  },
]

export const TermsPage = () => (
  <LegalLayout title="Termos de uso" sections={sections}
    intro={<p>As regras para usar a {COMPANY.brand}: o que oferecemos, o que é responsabilidade de cada lado e o que não é permitido.</p>} />
)
