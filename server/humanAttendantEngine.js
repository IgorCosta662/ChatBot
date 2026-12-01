import { generatePixCharge } from './pixGenerator.js';

function getGreetingByHour() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function interpolateCompanyVars(template = '', { db, customerName = 'cliente' }) {
  const hp = db.humanProfile || {};
  const company = db.settings?.companyName || 'Nossa Empresa';
  const attendant = hp.attendantName || 'Sofia';
  const role = hp.attendantRole || 'Consultora de Atendimento';
  const cleanFirst = (customerName || 'cliente').replace(/^@/, '').split(' ')[0];

  return String(template || '')
    .replace(/\{\{\s*cliente\s*\}\}/gi, cleanFirst)
    .replace(/\{\{\s*nome\s*\}\}/gi, cleanFirst)
    .replace(/\{\{\s*empresa\s*\}\}/gi, company)
    .replace(/\{\{\s*atendente\s*\}\}/gi, attendant)
    .replace(/\{\{\s*cargo\s*\}\}/gi, role)
    .replace(/\{\{\s*saudacao\s*\}\}/gi, getGreetingByHour())
    .replace(/\{\{\s*endereco\s*\}\}/gi, hp.address || 'atendimento online em todo o Brasil')
    .replace(/\{\{\s*horario\s*\}\}/gi, hp.businessHoursText || 'Segunda a Sexta das 08h às 18h')
    .replace(/\{\{\s*telefone\s*\}\}/gi, hp.contactPhone || '');
}

/**
 * Monta instruções completas da Empresa + Atendente Humano Virtual para qualquer LLM (Gemini/OpenAI/Groq/Ollama)
 */
export function buildHumanCompanyContext(db) {
  const hp = db.humanProfile || {};
  const company = db.settings?.companyName || 'Sua Empresa Tech';
  const lines = [];

  if (hp.replaceHumanMode !== false) {
    lines.push(
      `IDENTIDADE HUMANA OBRIGATÓRIA: Você atua como ${hp.attendantName || 'Sofia'} (${
        hp.attendantRole || 'Especialista de Atendimento e Vendas'
      }) da empresa "${company}" (${hp.businessNiche || 'Tecnologia & Serviços'}).`
    );
    lines.push(
      `TOM DE VOZ: ${
        hp.tone === 'closer'
          ? 'Consultivo, persuasivo, focado em contornar objeções e fechar a venda hoje.'
          : hp.tone === 'formal'
          ? 'Executivo, polido, claro e altamente profissional.'
          : 'Humano, caloroso, natural estilo WhatsApp real, prestativo e objetivo (evite textos gigantes ou robóticos; NUNCA diga que é apenas um robô de demonstração).'
      }`
    );
  }

  lines.push(`DADOS OFICIAIS DA EMPRESA "${company}":
- Endereço / Local: ${hp.address || 'Atendimento Digital Nacional'}
- Horário Comercial: ${hp.businessHoursText || 'Seg a Sex, 08h30 às 18h30 (Plantão Automático 24h)'}
- Formas de Pagamento: ${hp.paymentMethods || 'PIX com aprovação imediata, Cartão até 12x e Boleto'}
- Garantia / Prazo: ${hp.deliveryAndWarranty || 'Ativação imediata e 7 dias de garantia incondicional'}
- Desconto Máximo Autorizado p/ Fechamento: até ${hp.maxDiscountPercent ?? 10}% OFF à vista no PIX.`);

  if (Array.isArray(db.specificMessages) && db.specificMessages.length > 0) {
    const smText = db.specificMessages
      .filter(m => m.active !== false)
      .map(m => `- Quando perguntarem sobre [${m.triggers}]: "${interpolateCompanyVars(m.reply, { db })}"`)
      .join('\n');
    if (smText) {
      lines.push(`RESPOSTAS ESPECÍFICAS OFICIAIS DA EMPRESA:\n${smText}`);
    }
  }

  return lines.join('\n\n');
}

/**
 * Executa Funis Estilo ManyChat (Gatilho -> Mensagem -> Tags -> Captura -> Oferta)
 */
export function tryExecuteManyChatFlow({ db, channel, text = '', customerName = '', thread }) {
  const flows = (db.manychatFlows || []).filter(f => f.active !== false);
  if (!flows.length || !text.trim()) return null;

  const lower = text.trim().toLowerCase();

  for (const flow of flows) {
    const chOk =
      !flow.channels ||
      flow.channels.includes('all') ||
      flow.channels.includes(channel);
    if (!chOk) continue;

    const kws = (flow.triggerKeywords || [])
      .map(k => String(k).trim().toLowerCase())
      .filter(Boolean);
    const matched = kws.some(kw =>
      flow.matchType === 'exact' ? lower === kw : lower.includes(kw)
    );

    if (matched) {
      flow.runsCount = (flow.runsCount || 0) + 1;
      const appliedTags = [];
      const replyBubbles = [];

      for (const step of flow.steps || []) {
        if (step.type === 'tag' && step.tag) {
          appliedTags.push(step.tag);
        } else if (step.type === 'message' && step.text) {
          let msg = interpolateCompanyVars(step.text, { db, customerName });
          if (Array.isArray(step.buttons) && step.buttons.length > 0) {
            msg +=
              '\n\n' +
              step.buttons.map((b, i) => `${i + 1}️⃣ ${b}`).join('\n');
          }
          replyBubbles.push(msg);
        }
      }

      if (thread && appliedTags.length > 0) {
        thread.tags = Array.from(new Set([...(thread.tags || []), ...appliedTags]));
      }

      if (replyBubbles.length > 0) {
        return {
          flowName: flow.name,
          appliedTags,
          publicCommentReply: flow.publicCommentReply
            ? interpolateCompanyVars(flow.publicCommentReply, { db, customerName })
            : '',
          replyText: replyBubbles.join('\n\n')
        };
      }
    }
  }
  return null;
}

/**
 * Motor Completo do Funcionário / Atendente Humano Virtual (Funciona 100% sem precisar de API Key!)
 * Substitui um atendente humano real: cumprimenta, responde mensagens específicas, informa endereço/preços,
 * quebra objeções ("tá caro", "vou pensar"), agenda horários e envia o PIX!
 */
export async function generateHumanAttendantReply({
  db,
  userMessage = '',
  customerName = 'Cliente',
  ragDocs = [],
  isFirstInteraction = false
}) {
  const hp = db.humanProfile || {};
  const msg = userMessage.trim();
  const lower = msg
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const company = db.settings?.companyName || 'Sua Empresa Tech';
  const attendant = hp.attendantName || 'Sofia';

  // 1) Verifica primeiro TODAS as "Mensagens Específicas" configuradas pelo dono!
  for (const spec of db.specificMessages || []) {
    if (spec.active === false) continue;
    const triggers = String(spec.triggers || '')
      .split(',')
      .map(s =>
        s
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
      )
      .filter(Boolean);

    if (triggers.some(t => lower.includes(t))) {
      return interpolateCompanyVars(spec.reply, { db, customerName });
    }
  }

  // 2) Saudações iniciais humanas ("oi", "ola", "bom dia", "boa tarde", "boa noite", "opa", "tem alguem")
  const pureGreeting =
    /^(oi+|ola+|opa+|bom dia|boa tarde|boa noite|e ai|tudo bem|tem alguem|alguem ai)[?!.\s]*$/i.test(
      lower
    );
  if (pureGreeting || (isFirstInteraction && msg.length <= 12)) {
    const welcomeTpl =
      hp.welcomeMessage ||
      '{{saudacao}}, {{cliente}}! Seja muito bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}, como posso te ajudar hoje?';
    return interpolateCompanyVars(welcomeTpl, { db, customerName });
  }

  // 3) Quebra de Objeções de Vendas como um Vendedor Humano Closer!
  const objections = hp.objectionScripts || {};
  if (
    lower.includes('ta caro') ||
    lower.includes('muito caro') ||
    lower.includes('achei caro') ||
    lower.includes('sem dinheiro') ||
    lower.includes('desconto') ||
    lower.includes('menor valor')
  ) {
    const tpl =
      objections.tooExpensive ||
      `Entendo perfeitamente você, {{cliente}}! Mas pensa comigo: um único cliente novo que você fecha já paga todo o investimento com folga! E para te ajudar a começar hoje mesmo aqui na **{{empresa}}**, consigo liberar **${
        hp.maxDiscountPercent ?? 10
      }% de desconto especial no PIX** ou parcelamento facilitado! Quer que eu gere com esse desconto pra você aproveitar?`;
    return interpolateCompanyVars(tpl, { db, customerName });
  }

  if (
    lower.includes('vou pensar') ||
    lower.includes('falar com meu socio') ||
    lower.includes('falar com minha esposa') ||
    lower.includes('depois eu vejo') ||
    lower.includes('semana que vem')
  ) {
    const tpl =
      objections.willThink ||
      'Claro, {{cliente}}, é ótimo avaliar com calma! Só te aviso que nossa condição especial com bônus e teste grátis de 7 dias está aberta para os cadastros de hoje. Ficou alguma dúvida específica que eu possa esclarecer agora para te deixar 100% seguro(a)?';
    return interpolateCompanyVars(tpl, { db, customerName });
  }

  if (
    lower.includes('confiavel') ||
    lower.includes('e seguro') ||
    lower.includes('tem garantia') ||
    lower.includes('funciona mesmo')
  ) {
    const tpl =
      objections.trustWarranty ||
      `Pode ficar 100% tranquilo(a), {{cliente}}! Aqui na **{{empresa}}** você conta com **${
        hp.deliveryAndWarranty || '7 dias de garantia incondicional'
      }**. Se por qualquer motivo não gostar, devolvemos 100% do seu investimento sem burocracia! Vamos fazer um teste?`;
    return interpolateCompanyVars(tpl, { db, customerName });
  }

  // 4) Agendamento Automático de Horário / Reunião / Visita / Consulta!
  if (
    lower.includes('agendar') ||
    lower.includes('marcar horario') ||
    lower.includes('marcar uma reuniao') ||
    lower.includes('marcar consulta') ||
    lower.includes('visita')
  ) {
    const timeMatch = msg.match(/\b(\d{1,2}[:h]\d{0,2})\b/i);
    const dayMatch = msg.match(
      /\b(hoje|amanha|amanhã|segunda|terca|terça|quarta|quinta|sexta|sabado|sábado|\d{1,2}\/\d{1,2})\b/i
    );

    if (timeMatch || dayMatch) {
      db.appointments = db.appointments || [];
      const slot = `${dayMatch ? dayMatch[0] : 'Próximo dia útil'} às ${
        timeMatch ? timeMatch[0] : '14:00'
      }`;
      db.appointments.unshift({
        id: `apt-${Date.now()}`,
        customerName,
        slot,
        notes: msg.slice(0, 100),
        status: 'Confirmado pelo Bot',
        createdAt: new Date().toISOString()
      });
      return interpolateCompanyVars(
        `Perfeito, {{cliente}}! Já deixei **pré-agendado para ${slot}** aqui na agenda da **{{empresa}}** com {{atendente}}! Se precisar alterar o horário é só me avisar por aqui. Posso te ajudar em mais alguma coisa?`,
        { db, customerName }
      );
    }

    return interpolateCompanyVars(
      'Com certeza, {{cliente}}! Eu mesmo(a) já marco seu horário aqui na agenda da **{{empresa}}**! Qual **dia** e **horário** ficam melhores para você? (Ex: *"Amanhã às 15h"*)',
      { db, customerName }
    );
  }

  // 5) Perguntas de Endereço / Localização / Horário / Formas de Pagamento
  if (lower.includes('endereco') || lower.includes('onde fica') || lower.includes('localizacao')) {
    return interpolateCompanyVars(
      ` Nosso endereço / atendimento da **{{empresa}}**: **{{endereco}}**.\nNosso horário é **{{horario}}**. Será um prazer receber você!`,
      { db, customerName }
    );
  }

  if (lower.includes('forma de pagamento') || lower.includes('aceita cartao') || lower.includes('parcela')) {
    return interpolateCompanyVars(
      ` Aqui na **{{empresa}}** trabalhamos com: **${
        hp.paymentMethods || 'PIX com desconto à vista, Cartão de Crédito em até 12x e Boleto'
      }**! Qual forma fica mais confortável para você?`,
      { db, customerName }
    );
  }

  // 6) Pedido de PIX ou Fechamento de Compra
  if (
    lower.includes('pix') ||
    lower.includes('quero comprar') ||
    lower.includes('quero contratar') ||
    lower.includes('fechar agora') ||
    lower.includes('quero assinar')
  ) {
    const activeProducts = (db.catalog || []).filter(p => p.active !== false);
    const matchedProd =
      activeProducts.find(p =>
        lower.includes(
          p.name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .split(' ')[1] || '___'
        )
      ) ||
      activeProducts[1] ||
      activeProducts[0];

    const amount = matchedProd ? Number(matchedProd.price) : 97.0;
    const pixData = await generatePixCharge({
      pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
      merchantName: db.pixConfig?.merchantName || company,
      merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
      amount,
      description: matchedProd?.name || company
    });

    return `Maravilha, ${customerName.replace(/^@/, '').split(' ')[0]}! Aqui é ${attendant} da **${company}** e já gerei seu **PIX Oficial** referente a **${
      matchedProd?.name || 'seu pedido'
    }** (**R$ ${amount.toFixed(2)}**):

 **Chave PIX:** \`${pixData.pixKey}\`

 **PIX Copia e Cola:**
\`\`\`text
${pixData.pixCopyPaste}
\`\`\`

Assim que finalizar o pagamento, me manda o comprovante aqui mesmo que eu já libero tudo pra você na hora! `;
  }

  // 7) Consulta ao Catálogo de Produtos / Preços ou Base RAG de forma Humana!
  if (
    lower.includes('preco') ||
    lower.includes('valor') ||
    lower.includes('plano') ||
    lower.includes('catalogo') ||
    lower.includes('produto') ||
    lower.includes('quanto custa')
  ) {
    const activeProducts = (db.catalog || []).filter(p => p.active !== false);
    if (activeProducts.length > 0) {
      const list = activeProducts
        .map(
          p =>
            ` **${p.name}** — **R$ ${Number(p.price).toFixed(2)}**\n _${p.description}_`
        )
        .join('\n\n');
      return `${getGreetingByHour()}! Aqui é ${attendant}, da **${company}**! Confira nossas opções atualizadas:\n\n${list}\n\nQual dessas opções faz mais sentido para o que você busca hoje? Se quiser, já posso liberar seu acesso ou gerar o PIX com condição especial!`;
    }
  }

  if (ragDocs && ragDocs.length > 0) {
    const info = ragDocs
      .slice(0, 2)
      .map(d => d.content)
      .join('\n\n');
    return `Claro! Aqui estão os detalhes oficiais da **${company}**:\n\n${info}\n\nFicou alguma dúvida? Estou aqui à disposição para te ajudar!`;
  }

  // 8) Despedida / Agradecimento
  if (lower.includes('obrigad') || lower.includes('valeu') || lower.includes('tchau')) {
    return interpolateCompanyVars(
      hp.farewellMessage ||
        'Por nada, {{cliente}}! Foi um prazer falar com você! Qualquer coisa que precisar, {{atendente}} e toda a equipe da **{{empresa}}** estamos por aqui 24h!',
      { db, customerName }
    );
  }

  // 9) Resposta Consultiva Humana Padrão (NUNCA robótica!)
  return interpolateCompanyVars(
    hp.fallbackHumanReply ||
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, da **{{empresa}}**! Recebi sua mensagem! Para eu te atender da melhor forma agora mesmo, você gostaria de:\n\n1️⃣ Conhecer nossos **planos, produtos e valores**\n2️⃣ Tirar uma **dúvida específica ou suporte**\n3️⃣ **Agendar um horário** ou fechar pedido com condição especial',
    { db, customerName }
  );
}
