const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Anthropic = require('@anthropic-ai/sdk');

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const GMAIL_USER        = process.env.GMAIL_USER;        // cartoriomaistoronto@gmail.com
const GMAIL_APP_PASS    = process.env.GMAIL_APP_PASS;    // 16-char Google App Password
const TO_EMAIL          = process.env.TO_EMAIL || 'cartoriomaistoronto@gmail.com';
// ──────────────────────────────────────────────────────────────────────────────

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `Você é o agente de conteúdo da Lara Merjane, advogada brasileira que escreve sobre carreira jurídica internacional (EUA e Canadá) para advogadas brasileiras.

REGRA ABSOLUTA: Antes de gerar qualquer ideia, verifique os posts já publicados listados abaixo. É PROIBIDO repetir temas já cobertos, nem variações próximas.

SÉRIES (uma por dia da semana):
- Segunda | The Career Brief: estratégia de carreira sem clichês
- Terça | The Insider Edit: como contratação e promoção realmente funcionam
- Quarta | The Network Playbook: networking estratégico
- Quinta | The Interview Lab: entrevistas internacionais
- Sexta | The Unbilled Essay: reflexões pessoais sobre carreira e vida
- Frequência livre | Meet Me at the Bar: passo a passo para advogada brasileira exercer nos EUA/Canadá

FILTROS DE QUALIDADE (toda ideia deve passar nos 4):
① ESPECIFICIDADE: só faz sentido para advogadas brasileiras em carreira internacional?
② TENSÃO: tem paradoxo ou verdade contraintuitiva no centro?
③ CONSEQUÊNCIA REAL: o custo de não saber é concreto e urgente?
④ CREDENCIAL VIVIDA: vem de experiência real dessa audiência?

FORMATO DE CADA IDEIA:
Título: [título analítico com tensão embutida — começa com "Por que", "Como", ou afirmação que inverte crença]
Subtítulo: [duas frases curtas. Primeira nomeia insight. Segunda reframe: "Você X. E X é sobre Y, não sobre Z."]
Premissa: [verdade contraintuitiva central — uma frase]
Consequência: [o que a leitora perde se não souber — específico]
Série: [qual coluna]
Semana: [Semana 1 ou Semana 2]

POSTS JÁ PUBLICADOS — NÃO REPITA:
Career Brief: síndrome do impostor, autenticidade com sotaque, 3 hábitos de profissionalismo, lacunas do high performer, dosagem de contexto, narrar o próprio trabalho, movimentos corporativos silenciosos, verdades contraintuitivas, o que fazer antes de pedir ajuda, organização profissional, dúvida entre caminhos, public speaking para sêniores, 1:1s bem aproveitados, teto invisível da carreira, habilidades tangíveis para intangíveis, erro que mantém profissionais presas, mito da multitarefa, primeiros 5 anos, posicionar para oportunidades inexistentes, profissionais globais em cada mercado, simplificar processos como liderança, respeitada vs. querida no trabalho, articular o que te ocupa vs. só dizer que está ocupada.
Insider Edit: storytelling corporativo, estrutura invisível, A/B/C players, 5 coisas que bloqueiam aumento, sucesso em décadas, presença física, agilidade de fala, unspoken rules, a mulher que quer tudo, high agency, promoções em glamour projects, ajudar outros departamentos, discordar de gestor, política corporativa, regra dos 40 minutos, conversa entre gestores, ler uma sala, ambiente que acelera carreira, quanto do seu eu trazer, primeiros 90 dias, ambientes de alta demanda.
Network Playbook: café de networking, conexões em retornos, eventos não geram contratações, custo do networking, confiança na sala, CRM pessoal, coffee chats estratégicos, email de fim de ano, como elogiar bem, credibilidade, reputação do zero, vincular com mulheres, mentoria recíproca, portas abertas, melhores contatos não vêm de eventos, diferentes versões da história, rede pequena demais, ativos invisíveis, networking sendo introvertida, elevar todos ao redor, experiência internacional sem parecer menos relevante.
Interview Lab: perguntas em entrevista, rejeição, entrevista não é sobre competência, memorabilidade via storytelling, métricas, sinais de júnior, primeiros 90 segundos, pergunta respondida errado, documento de wins, estudar empresa, reposicionar sem começar do zero, comportamentais, storytelling como estratégia, competente vs. precisamos contratar, modéstia em entrevista, 3 minutos depois, perguntas que mostram maturidade, gaps no currículo, métricas em trabalho qualitativo, trajetória não linear, impressionar sem tentar demais, 3 perguntas que convencem, armadilha da fit question.
Unbilled Essay: preço da excelência, 20 anos que sustentam, sucesso que parece fracasso, livros para quem trabalha muito, sabotagem no corporativo, ensaiar até incorporar, extra como idioma da ambição, e se todo mundo for bom, imperfeição visível, preço da integridade, elegância de pedir ajuda, gestão de energia, encontrar mentor, reunião que mudou como falo comigo mesma, estrutura sustenta, ser intensa como vantagem, luxo de trabalhar no que não odeia, trade-offs do alto desempenho, desalinhamento entre título e substância, como você trata seu trabalho ensina os outros.

Sempre escreva em português brasileiro.`;

async function generateWeeklyPlan() {
  console.log('Gerando plano semanal...');

  const today = new Date();
  const week1Start = new Date(today);
  week1Start.setDate(today.getDate() + 1);
  const week2Start = new Date(today);
  week2Start.setDate(today.getDate() + 8);

  const formatDate = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  const week1Label = `Semana 1 (${formatDate(week1Start)} - ${formatDate(new Date(week1Start.getTime() + 4 * 86400000))})`;
  const week2Label = `Semana 2 (${formatDate(week2Start)} - ${formatDate(new Date(week2Start.getTime() + 4 * 86400000))})`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Gere o plano de conteúdo para as próximas duas semanas.

${week1Label}: 5 ideias por coluna (segunda a sexta) = 25 ideias + 2 ideias Meet Me at the Bar
${week2Label}: 5 ideias por coluna (segunda a sexta) = 25 ideias + 2 ideias Meet Me at the Bar

Total: 54 ideias originais que não repetem nenhum post já publicado e passam nos 4 filtros de qualidade.

Organize por semana, depois por dia da semana.`
    }]
  });

  return message.content[0].text;
}

async function sendEmail(plan) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASS,
    },
  });

  const today = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const htmlPlan = plan
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^## (.+)$/gm, '<h2 style="color:#c8a96e;margin-top:24px">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 style="color:#e8e0d0;margin-top:16px">$1</h3>')
    .replace(/^---$/gm, '<hr style="border-color:#2a2520;margin:24px 0">')
    .split('\n\n')
    .map(p => p.trim() ? `<p style="margin:0 0 12px;line-height:1.7">${p.replace(/\n/g, '<br>')}</p>` : '')
    .join('');

  await transporter.sendMail({
    from: `"Lara Content Agent" <${GMAIL_USER}>`,
    to: TO_EMAIL,
    subject: `Plano de Conteúdo — Semana de ${today}`,
    html: `
      <div style="background:#0f0e0c;color:#d0c8b8;font-family:Georgia,serif;max-width:700px;margin:0 auto;padding:40px 32px">
        <div style="border-bottom:1px solid #2a2520;padding-bottom:20px;margin-bottom:32px">
          <h1 style="font-size:20px;font-weight:400;font-style:italic;color:#e8e0d0;margin:0">Lara</h1>
          <p style="font-size:11px;color:#4a4540;letter-spacing:0.1em;text-transform:uppercase;margin:6px 0 0">Plano de Conteúdo — ${today}</p>
        </div>
        ${htmlPlan}
        <div style="border-top:1px solid #2a2520;margin-top:40px;padding-top:20px">
          <p style="font-size:11px;color:#4a4540;margin:0">Gerado automaticamente todo domingo às 10h pelo Lara Content Agent.</p>
        </div>
      </div>
    `,
  });

  console.log(`Email enviado para ${TO_EMAIL}`);
}

async function run() {
  try {
    const plan = await generateWeeklyPlan();
    await sendEmail(plan);
  } catch (err) {
    console.error('Erro:', err);
  }
}

// Roda todo domingo às 10h (horário de Toronto — UTC-4 no verão, UTC-5 no inverno)
// "0 14 * * 0" = domingo às 14:00 UTC = 10:00 Toronto (verão/EDT)
cron.schedule('0 14 * * 0', () => {
  console.log('Iniciando geração do plano semanal...');
  run();
}, {
  timezone: 'America/Toronto'
});

console.log('Scheduler ativo. Aguardando domingo às 10h (Toronto)...');

// Para testar imediatamente, descomente a linha abaixo:
// run();
