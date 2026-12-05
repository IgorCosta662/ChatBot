import { generatePixCharge } from './pixGenerator.js';
import { tryHandleSmartBooking } from './bookingEngine.js';

function getGreetingByHour() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function normalizeSimple(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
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
 * Verifica se o cliente perguntou por uma CATEGORIA inteira do catálogo
 * (ex: "tem whey?", "quais creatinas?", "pecas de pc", "servicos tecnicos")
 */
export function matchCatalogCategory(activeProducts = [], rawText = '') {
  if (!activeProducts.length || !rawText) return null;
  const lower = normalizeSimple(rawText);

  const uniqueCategories = Array.from(
    new Set(activeProducts.map(p => String(p.category || 'Geral').trim()).filter(Boolean))
  );

  for (const cat of uniqueCategories) {
    const catNorm = normalizeSimple(cat);
    if (!catNorm) continue;
    if (lower.includes(catNorm)) return cat;

    const catWords = catNorm.split(/[\s/&,-]+/).filter(w => w.length >= 4);
    if (catWords.some(w => lower.includes(w))) {
      return cat;
    }
  }
  return null;
}

/**
 * Localiza um produto específico do catálogo mencionado pelo cliente (por nome, palavra-chave ou número 1, 2, 3...)
 */
export function matchCatalogProduct(activeProducts = [], rawText = '') {
  if (!activeProducts.length || !rawText) return null;
  const lower = normalizeSimple(rawText);

  // 1) Verifica se o cliente escolheu pelo número do item no catálogo ("quero o 1", "item 2", "opcao 3")
  const numMatch = lower.match(/(?:item|opcao|opção|produto|plano|combo|numero|nº|#|\bquero o|\bquero a)\s*(\d{1,2})\b/);
  if (numMatch) {
    const idx = Number(numMatch[1]) - 1;
    if (idx >= 0 && idx < activeProducts.length) {
      return activeProducts[idx];
    }
  }
  if (/^\d{1,2}$/.test(lower.trim())) {
    const idx = Number(lower.trim()) - 1;
    if (idx >= 0 && idx < activeProducts.length) {
      return activeProducts[idx];
    }
  }

  // 2) Match por palavras significativas do nome do produto
  let bestProd = null;
  let bestScore = 0;
  const stop = new Set(['plano', 'combo', 'kit', 'pacote', 'servico', 'produto', 'para', 'com', 'mais']);

  for (const prod of activeProducts) {
    const pNorm = normalizeSimple(prod.name);
    if (pNorm && lower.includes(pNorm)) {
      return prod;
    }
    const tokens = pNorm
      .split(/\s+/)
      .filter(w => w.length >= 3 && !stop.has(w));
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestProd = prod;
    }
  }

  return bestScore >= 4 ? bestProd : null;
}

/**
 * Retorna a imagem do produto relevante quando o cliente pede catálogo, categoria ou produto com foto
 */
export function findRelevantCatalogImage(db, rawText = '') {
  const activeProducts = (db?.catalog || []).filter(p => p.active !== false);
  if (!activeProducts.length) return '';

  const matchedProd = matchCatalogProduct(activeProducts, rawText);
  if (matchedProd?.imageUrl) return matchedProd.imageUrl;

  const matchedCat = matchCatalogCategory(activeProducts, rawText);
  if (matchedCat) {
    const catImg = activeProducts.find(p => p.category === matchedCat && p.imageUrl);
    if (catImg?.imageUrl) return catImg.imageUrl;
  }

  const lower = normalizeSimple(rawText);
  const asksCatalog =
    lower.includes('catalogo') ||
    lower.includes('cardapio') ||
    lower.includes('produto') ||
    lower.includes('foto') ||
    lower.includes('imagem') ||
    lower.includes('opcoes') ||
    lower.includes('vitrine');

  if (asksCatalog) {
    const firstWithImg = activeProducts.find(p => p.imageUrl);
    return firstWithImg?.imageUrl || '';
  }
  return '';
}

/**
 * Formata um item, uma categoria específica ou o catálogo inteiro agrupado por categorias!
 */
export function formatCatalogShowcase(
  db,
  { channel = 'whatsapp', highlightProduct = null, filterCategory = null } = {}
) {
  const company = db.settings?.companyName || 'Nossa Empresa';
  const attendant = db.humanProfile?.attendantName || 'Sofia';
  const activeProducts = (db.catalog || []).filter(p => p.active !== false);

  if (!activeProducts.length) {
    return `${getGreetingByHour()}! Aqui é ${attendant}, da **${company}**! Me conta o que você procura hoje para eu preparar a melhor condição especial para você!`;
  }

  const renderPriceLine = p => {
    const regular = Number(p.price || 0);
    const promo = Number(p.promoPrice || 0);
    if (promo > 0 && promo < regular) {
      return `De ~R$ ${regular.toFixed(2)}~ por **R$ ${promo.toFixed(2)} no PIX**`;
    }
    return `**R$ ${regular.toFixed(2)}**`;
  };

  const agendaEnabledForStore =
    db.storeConfig?.enabledMenus?.agenda !== false && db.bookingConfig?.enabled !== false;

  // 1) Ficha individual se o cliente pediu um produto/serviço exato
  if (highlightProduct) {
    const p = highlightProduct;
    const isService = p.itemType === 'service' && agendaEnabledForStore;
    const lines = [];
    if ((channel === 'studio' || channel === 'widget') && p.imageUrl?.startsWith('http')) {
      lines.push(`![${p.name}](${p.imageUrl})\n`);
    }
    lines.push(`**${p.name}** _(${p.category || 'Destaque'})_`);
    lines.push(`- **Valor:** ${renderPriceLine(p)}`);
    if (p.stock) {
      lines.push(`- **Disponibilidade:** **${p.stock}**`);
    }
    if (p.description) {
      lines.push(`- **Detalhes:** ${p.description}`);
    }
    if (Number(db.storeConfig?.operations?.freeShippingThreshold) > 0) {
      lines.push(
        `- **Frete Especial:** Frete Grátis acima de **R$ ${Number(
          db.storeConfig.operations.freeShippingThreshold
        ).toFixed(2)}**!`
      );
    }
    if (p.checkoutUrl) {
      lines.push(`- **Link Direto / Cartão:** ${p.checkoutUrl}`);
    }
    lines.push(
      isService
        ? `\nDeseja **agendar um horário** para este serviço ou já garantir o valor promocional no **PIX**?`
        : `\nQuer garantir agora? Responda **"Quero comprar ${p.name}"** que eu já gero seu **PIX Copia e Cola** na hora!`
    );
    return lines.join('\n');
  }

  // 2) Se o cliente perguntou por uma CATEGORIA específica (ex: "Whey Protein" ou "Serviços Técnicos")
  if (filterCategory) {
    const catItems = activeProducts.filter(p => p.category === filterCategory);
    if (catItems.length > 0) {
      const catFormatted = catItems
        .map(p => {
          const globalIdx = activeProducts.indexOf(p) + 1;
          const stockTag =
            p.stock && p.stock.toLowerCase() !== 'disponível' && p.stock.toLowerCase() !== 'disponivel'
              ? ` • _(${p.stock})_`
              : '';
          let block = `**[Opção ${globalIdx}] ${p.name}** — ${renderPriceLine(p)}${stockTag}`;
          if (p.description) block += `\n   _${p.description}_`;
          if (p.checkoutUrl) block += `\n   Cartão: ${p.checkoutUrl}`;
          return block;
        })
        .join('\n\n');

      const otherCats = Array.from(
        new Set(activeProducts.map(p => p.category || 'Geral').filter(c => c !== filterCategory))
      );
      const otherHint =
        otherCats.length > 0
          ? `\n_Outras categorias disponíveis: ${otherCats.join(', ')} (digite **"catálogo completo"** para ver tudo)._`
          : '';

      return `${getGreetingByHour()}! Aqui é ${attendant}, da **${company}**! Confira nossas opções na categoria **[${filterCategory.toUpperCase()}]**:\n\n${catFormatted}${otherHint}\n\nPara fechar agora, me diga o **número da opção** (ex: *"Quero o ${
        activeProducts.indexOf(catItems[0]) + 1
      }"*) ou responda **"PIX"**!`;
    }
  }

  // 3) Catálogo Completo agrupado por CATEGORIA!
  const grouped = new Map();
  activeProducts.forEach((p, idx) => {
    const cat = p.category || 'Geral';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat).push({ prod: p, num: idx + 1 });
  });

  const sections = [];
  for (const [catName, entries] of grouped.entries()) {
    const rows = entries
      .map(({ prod: p, num }) => {
        const typeBadge = p.itemType === 'service' ? ' _(Serviço)_' : '';
        const stockTag =
          p.stock && p.stock.toLowerCase() !== 'disponível' && p.stock.toLowerCase() !== 'disponivel'
            ? ` • _(${p.stock})_`
            : '';
        let line = `**[${num}] ${p.name}**${typeBadge} — ${renderPriceLine(p)}${stockTag}`;
        if (p.description) line += `\n   _${p.description}_`;
        if (p.checkoutUrl) line += `\n   Link: ${p.checkoutUrl}`;
        return line;
      })
      .join('\n\n');

    sections.push(`**[${catName.toUpperCase()}]**\n${rows}`);
  }

  const ctaVerb = agendaEnabledForStore ? 'pedir ou agendar' : 'fazer seu pedido';
  return `${getGreetingByHour()}! Aqui é ${attendant}, da **${company}**! Confira nosso **Catálogo Oficial dividido por Categorias**:\n\n${sections.join(
    '\n\n━━━━━━━━━━━━━━\n\n'
  )}\n\n**Para ${ctaVerb} agora**, basta responder com o **número do item** (ex: *"Quero o 1"*) ou o nome da categoria! Qual opção te interessou mais?`;
}

/**
 * Monta instruções completas da Empresa + Playbook de Conversão Closer para qualquer LLM (Gemini/OpenAI/Groq/Ollama)
 */
export function buildHumanCompanyContext(db) {
  const hp = db.humanProfile || {};
  const company = db.settings?.companyName || 'Sua Empresa Tech';
  const lines = [];

  if (hp.replaceHumanMode !== false) {
    lines.push(
      `IDENTIDADE HUMANA OBRIGATÓRIA: Você atua como ${hp.attendantName || 'Sofia'} (${
        hp.attendantRole || 'Especialista de Atendimento e Vendas'
      }) da empresa "${company}" (${hp.businessNiche || 'Comércio & Serviços'}).`
    );
    lines.push(
      `TOM DE VOZ E CONVERSÃO: ${
        hp.tone === 'closer'
          ? 'Vendedor Closer Consultivo de Alta Conversão: entenda a dor/desejo do cliente, recomende o melhor item do catálogo destacando benefícios e preço promocional no PIX, use escassez real (estoque) quando houver, contorne objeções com segurança e SEMPRE termine com uma pergunta clara de fechamento.'
          : hp.tone === 'formal'
          ? 'Executivo, polido, claro, consultivo e altamente profissional.'
          : 'Humano, caloroso, natural estilo WhatsApp real, prestativo e focado em ajudar o cliente a escolher a melhor opção (evite textos robóticos).'
      }`
    );
  }

  const storeCfg = db.storeConfig || {};
  const ops = storeCfg.operations || {};
  const agendaActive =
    storeCfg.enabledMenus?.agenda !== false && db.bookingConfig?.enabled !== false;

  lines.push(`DADOS OFICIAIS DA EMPRESA "${company}":
- Ramo / Nicho: ${hp.businessNiche || 'Produtos & Serviços'}
- Endereço / Área de Atendimento: ${hp.address || 'Atendimento Digital Nacional'}
- Horário Comercial: ${hp.businessHoursText || 'Seg a Sex, 08h30 às 18h30 (Plantão Automático 24h)'}
- Formas de Pagamento: ${hp.paymentMethods || 'PIX com aprovação imediata, Cartão até 12x e Boleto'}
- Entrega / Garantia: ${hp.deliveryAndWarranty || 'Ativação imediata e 7 dias de garantia incondicional'}${
    ops.hasDelivery && ops.deliveryRegionAndTime
      ? `\n- Logística / Região de Entrega: ${ops.deliveryRegionAndTime}`
      : ''
  }${
    Number(ops.freeShippingThreshold) > 0
      ? `\n- Regra de Frete Grátis: Frete GRÁTIS em pedidos acima de R$ ${Number(ops.freeShippingThreshold).toFixed(2)} (use isso p/ incentivar combos!)`
      : ''
  }${
    ops.allowStorePickup && ops.pickupInstructions
      ? `\n- Retirada na Loja: Disponível (${ops.pickupInstructions})`
      : ''
  }${
    ops.orderVariationQuestion
      ? `\n- Ao fechar pedido, lembre de perguntar: "${ops.orderVariationQuestion}"`
      : ''
  }
- Agendamento de Horários/Consultas: ${
    agendaActive
      ? 'ATIVO (pode oferecer marcação de horário)'
      : 'DESATIVADO nesta loja (foco 100% em venda direta de produtos/catálogo — NUNCA ofereça agendamento de consulta/horário)'
  }
- Desconto Máximo Autorizado p/ Fechamento: até ${hp.maxDiscountPercent ?? 10}% OFF à vista no PIX.`);

  lines.push(`DIRETRIZES DE VENDA DO CATÁLOGO:
1. Sempre que o cliente pedir catálogo, cardápio, preços, produtos ou serviços, apresente os itens ativos do CATÁLOGO OFICIAL com nome, benefícios, preço normal, preço promocional no PIX (se houver) e link de checkout (se houver).
2. Se o cliente demonstrar dúvida ou achar caro, reforce os benefícios, a garantia oficial da "${company}" e ofereça a condição no PIX (respeitando o desconto máximo autorizado).
3. Conduza ativamente para a conversão: pergunte qual item ele prefere e ofereça gerar o PIX Copia-e-Cola agora ou enviar o link do cartão.`);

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
              step.buttons.map((b, i) => `[${i + 1}] ${b}`).join('\n');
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
 * Motor Completo do Funcionário / Vendedor Closer Virtual (Funciona 100% sem precisar de API Key!)
 */
export async function generateHumanAttendantReply({
  db,
  userMessage = '',
  customerName = 'Cliente',
  customerContact = '',
  ragDocs = [],
  isFirstInteraction = false,
  channel = 'whatsapp',
  awaitingBookingSlot = false,
  onSetAwaitingSlot = null
}) {
  const hp = db.humanProfile || {};
  const msg = userMessage.trim();
  const lower = normalizeSimple(msg);

  const company = db.settings?.companyName || 'Sua Empresa Tech';
  const attendant = hp.attendantName || 'Sofia';
  const activeProducts = (db.catalog || []).filter(p => p.active !== false);
  const matchedProd = matchCatalogProduct(activeProducts, msg);

  // 1) Pedido de Compra / Escolha de Item ("quero o 1", "quero comprar", "manda o pix", "fechar pedido")
  const wantsToBuy =
    lower.includes('pix') ||
    lower.includes('quero comprar') ||
    lower.includes('quero contratar') ||
    lower.includes('quero pedir') ||
    lower.includes('fechar agora') ||
    lower.includes('fechar pedido') ||
    lower.includes('quero pagar') ||
    lower.includes('quero assinar') ||
    /^(?:quero o|quero a|opcao|opção|item)\s*\d{1,2}\b/.test(lower);

  if (wantsToBuy) {
    const chosenProd = matchedProd || activeProducts[0];
    const finalAmount = chosenProd
      ? Number(chosenProd.promoPrice > 0 ? chosenProd.promoPrice : chosenProd.price)
      : 97.0;

    const pixData = await generatePixCharge({
      pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
      merchantName: db.pixConfig?.merchantName || company,
      merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
      amount: finalAmount,
      description: chosenProd?.name || company
    });

    const checkoutBlock = chosenProd?.checkoutUrl
      ? `\n**Prefere pagar no Cartão de Crédito?** Acesse o link seguro:\n${chosenProd.checkoutUrl}\n`
      : '';

    const ops = db.storeConfig?.operations || {};
    const postBuyQuestions = [];
    if (ops.orderVariationQuestion) {
      postBuyQuestions.push(`- ${ops.orderVariationQuestion}`);
    }
    if (ops.askDeliveryAddressOnBuy) {
      postBuyQuestions.push(
        ops.allowStorePickup
          ? `- Me envie seu **endereço completo com CEP** para entrega (ou avise se prefere **retirar na loja**)!`
          : `- Me envie seu **endereço completo com CEP** para já separarmos o envio!`
      );
    }
    const logisticsNote =
      postBuyQuestions.length > 0 ? `\n**Para agilizar seu pedido:**\n${postBuyQuestions.join('\n')}\n` : '';

    return `Excelente escolha, ${customerName.replace(/^@/, '').split(' ')[0]}! Aqui é ${attendant} da **${company}** e já gerei seu pedido referente a **${
      chosenProd?.name || 'seu pedido'
    }** no valor de **R$ ${finalAmount.toFixed(2)}**:

- **Chave PIX:** \`${pixData.pixKey}\`

- **PIX Copia e Cola Oficial:**
\`\`\`text
${pixData.pixCopyPaste}
\`\`\`${checkoutBlock}${logisticsNote}
Assim que concluir o pagamento, me envie o comprovante por aqui que eu já confirmo e libero tudo para você imediatamente!`;
  }

  // 1B) Sistema Inteligente de Marcação de Consultas, Horários e Atendimentos (com verificação real de agenda!)
  const smartBookingReply = await tryHandleSmartBooking({
    db,
    userMessage: msg,
    customerName,
    customerContact,
    awaitingBookingSlot,
    onSetAwaitingSlot
  });
  if (smartBookingReply) {
    return smartBookingReply;
  }

  // 2) Consulta de Catálogo Completo, Categoria Específica (ex: Whey, Peças, Serviços) ou Produto Individual!
  const matchedCategory = matchCatalogCategory(activeProducts, msg);
  const asksFullCatalog =
    lower.includes('catalogo completo') ||
    lower.includes('ver tudo') ||
    lower.includes('todas as categorias') ||
    ((lower.includes('catalogo') ||
      lower.includes('cardapio') ||
      lower.includes('tabela') ||
      lower.includes('precos') ||
      lower.includes('valores') ||
      lower.includes('quanto custa') ||
      lower.includes('o que voces tem') ||
      lower.includes('o que voces vendem') ||
      lower.includes('menu')) &&
      !matchedCategory &&
      !matchedProd);

  if (asksFullCatalog || matchedCategory || matchedProd) {
    if (activeProducts.length > 0) {
      return formatCatalogShowcase(db, {
        channel,
        highlightProduct: matchedProd && !asksFullCatalog ? matchedProd : null,
        filterCategory: !matchedProd && matchedCategory && !asksFullCatalog ? matchedCategory : null
      });
    }
  }

  // 3) Verifica "Mensagens Específicas" configuradas para esta empresa
  for (const spec of db.specificMessages || []) {
    if (spec.active === false) continue;
    const triggers = String(spec.triggers || '')
      .split(',')
      .map(normalizeSimple)
      .filter(Boolean);

    if (triggers.some(t => lower.includes(t))) {
      return interpolateCompanyVars(spec.reply, { db, customerName });
    }
  }

  // 4) Saudações iniciais humanas
  const pureGreeting =
    /^(oi+|ola+|opa+|bom dia|boa tarde|boa noite|e ai|tudo bem|tem alguem|alguem ai)[?!.\s]*$/i.test(
      lower
    );
  if (pureGreeting || (isFirstInteraction && msg.length <= 12)) {
    const welcomeTpl =
      hp.welcomeMessage ||
      '{{saudacao}}, {{cliente}}! Seja muito bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}, quer ver nosso **catálogo atualizado** ou procura algo específico hoje?';
    return interpolateCompanyVars(welcomeTpl, { db, customerName });
  }

  // 5) Quebra de Objeções de Vendas como Vendedor Closer!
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
      `Entendo perfeitamente você, {{cliente}}! E para te ajudar a fechar hoje mesmo aqui na **{{empresa}}**, consigo liberar até **${
        hp.maxDiscountPercent ?? 10
      }% de desconto especial no PIX** ou parcelamento facilitado! Qual item do nosso catálogo você quer que eu gere com esse desconto agora?`;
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
      'Claro, {{cliente}}, avaliar com calma é ótimo! Só te aviso que nossa condição promocional no PIX está ativa para os pedidos de hoje. Ficou alguma dúvida específica sobre o produto ou garantia que eu possa esclarecer agora?';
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
        hp.deliveryAndWarranty || 'garantia oficial e atendimento dedicado'
      }**. Quer que eu te mande nosso catálogo ou gere seu pedido com segurança?`;
    return interpolateCompanyVars(tpl, { db, customerName });
  }

  // 6) Endereço e Formas de Pagamento
  if (lower.includes('endereco') || lower.includes('onde fica') || lower.includes('localizacao')) {
    return interpolateCompanyVars(
      `**Endereço / Atendimento da {{empresa}}:** **{{endereco}}**.\n**Horário:** **{{horario}}**. Será um prazer atender você!`,
      { db, customerName }
    );
  }

  if (lower.includes('forma de pagamento') || lower.includes('aceita cartao') || lower.includes('parcela')) {
    return interpolateCompanyVars(
      `Aqui na **{{empresa}}** aceitamos: **${
        hp.paymentMethods || 'PIX com desconto à vista, Cartão de Crédito em até 12x e Boleto'
      }**! Quer ver nosso catálogo para escolher seu item?`,
      { db, customerName }
    );
  }

  // 8) Base de Conhecimento (RAG)
  if (ragDocs && ragDocs.length > 0) {
    const info = ragDocs
      .slice(0, 2)
      .map(d => d.content)
      .join('\n\n');
    return `Claro! Confira os detalhes oficiais da **${company}**:\n\n${info}\n\nDeseja que eu te envie o catálogo completo de valores ou gere seu pedido agora?`;
  }

  // 9) Despedida
  if (lower.includes('obrigad') || lower.includes('valeu') || lower.includes('tchau')) {
    return interpolateCompanyVars(
      hp.farewellMessage ||
        'Por nada, {{cliente}}! Foi um prazer atender você! Qualquer coisa que precisar, {{atendente}} e toda a equipe da **{{empresa}}** estamos por aqui!',
      { db, customerName }
    );
  }

  // 10) Resposta Consultiva Humana Padrão (respeita se a loja usa Agenda ou não!)
  const storeHasAgenda =
    db.storeConfig?.enabledMenus?.agenda !== false && db.bookingConfig?.enabled !== false;
  const defaultFallback = storeHasAgenda
    ? '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, da **{{empresa}}**! Como posso te ajudar agora?\n\n[1] Receber nosso **Catálogo Completo de Produtos/Serviços**\n[2] Tirar uma **dúvida rápida**\n[3] **Fechar pedido no PIX c/ desconto** ou **Agendar horário**'
    : '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, da **{{empresa}}**! Como posso te ajudar agora?\n\n[1] Ver **Catálogo Completo & Promoções**\n[2] Consultar **Entrega / Frete / Sabores & Opções**\n[3] **Fechar pedido no PIX c/ desconto imediato**';

  const rawFallback = hp.fallbackHumanReply || defaultFallback;
  const cleanFallback = !storeHasAgenda
    ? rawFallback.replace(/\s*ou \*\*Agendar hor[aá]rio\*\*/gi, '').replace(/\*\*Agendar hor[aá]rio\*\*\s*ou\s*/gi, '')
    : rawFallback;

  return interpolateCompanyVars(cleanFallback, { db, customerName });
}
