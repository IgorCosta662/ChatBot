/**
 * Adaptador Multi-Provedor Unificado (com suporte Multi-Empresas e Catálogo Rico):
 * - Google Gemini
 * - OpenAI
 * - Groq
 * - Anthropic Claude
 * - Ollama Local
 * - OmniBot Smart Local Engine (Zero API Key)
 */

import { getDb, getActiveCompanyId } from './db.js';
import {
  buildHumanCompanyContext,
  generateHumanAttendantReply
} from './humanAttendantEngine.js';
import { buildBookingContextForLLM } from './bookingEngine.js';

function buildSystemContext({ companyId, persona, ragDocs, flowsMatched, attachmentsText }) {
  const db = getDb(companyId || getActiveCompanyId());
  const parts = [];

  parts.push(
    persona?.systemPrompt ||
      'Você é um consultor especialista em atendimento e vendas em português.'
  );

  parts.push(buildHumanCompanyContext(db));
  const bookingCtx = buildBookingContextForLLM(db);
  if (bookingCtx) parts.push(bookingCtx);

  if (db.memories && db.memories.length > 0) {
    const memList = db.memories.map(m => `- ${m.fact}`).join('\n');
    parts.push(`MEMÓRIA DE LONGO PRAZO DESTA EMPRESA:\n${memList}`);
  }

  if (db.catalog && db.catalog.some(p => p.active !== false)) {
    const catList = db.catalog
      .filter(p => p.active !== false)
      .map((p, idx) => {
        const regPrice = `R$ ${Number(p.price || 0).toFixed(2)}`;
        const promo =
          Number(p.promoPrice || 0) > 0 && Number(p.promoPrice) < Number(p.price)
            ? ` | Promoção no PIX: R$ ${Number(p.promoPrice).toFixed(2)}`
            : '';
        const stock = p.stock ? ` | Estoque: ${p.stock}` : '';
        const checkout = p.checkoutUrl ? ` | Link Cartão/Checkout: ${p.checkoutUrl}` : '';
        const img = p.imageUrl?.startsWith('http') ? ` | Foto: ${p.imageUrl}` : '';
        return `${idx + 1}. [${p.category || 'Geral'}] ${p.name} — Preço: ${regPrice}${promo}${stock} — Benefícios: ${p.description || 'Qualidade garantida'}${checkout}${img}`;
      })
      .join('\n');

    parts.push(
      `CATÁLOGO OFICIAL DE PRODUTOS E SERVIÇOS DA EMPRESA "${db.settings?.companyName}" (Chave PIX Oficial: ${
        db.pixConfig?.pixKey || 'não definida'
      }):\n${catList}`
    );
  }

  if (flowsMatched && flowsMatched.length > 0) {
    const hints = flowsMatched
      .map(f => f.response || f.responseHint)
      .filter(Boolean)
      .join('\n');
    if (hints) {
      parts.push(`Instrução de Fluxo Comercial Ativo:\n${hints}`);
    }
  }

  if (ragDocs && ragDocs.length > 0) {
    const kbContext = ragDocs
      .map((d, idx) => `[Fonte ${idx + 1}: ${d.title}]\n${d.content}`)
      .join('\n\n');
    parts.push(
      `BASE DE CONHECIMENTO OFICIAL DA EMPRESA (Use com prioridade):\n${kbContext}`
    );
  }

  if (attachmentsText) {
    parts.push(`CONTEÚDO DOS ARQUIVOS ANEXADOS PELO USUÁRIO:\n${attachmentsText}`);
  }

  return parts.join('\n\n---\n\n');
}

function evaluateSafeMathExpression(expr = '') {
  const tokens = expr.match(/(\d+(?:\.\d+)?|[+\-*/%^()])/g);
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub() {
    let left = parseMulDiv();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv() {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if ((op === '/' || op === '%') && right === 0) return NaN;
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  }

  function parsePower() {
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      if (Math.abs(exp) > 1000) return NaN;
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (tok === '(') {
      consume();
      const val = parseAddSub();
      if (consume() !== ')') return NaN;
      return val;
    }
    if (tok !== undefined && /^\d+(?:\.\d+)?$/.test(tok)) {
      consume();
      return Number(tok);
    }
    return NaN;
  }

  const result = parseAddSub();
  if (pos !== tokens.length || !Number.isFinite(result)) return null;
  return Number(result.toFixed(8));
}

async function generateSmartLocalResponse({
  companyId = null,
  userMessage = '',
  ragDocs = [],
  flowsMatched = [],
  attachments = [],
  attachmentsText = '',
  channel = 'studio'
}) {
  const db = getDb(companyId || getActiveCompanyId());
  const msg = userMessage.trim();
  const lower = msg.toLowerCase();

  // 1) Fluxo de resposta direta
  const directFlow = flowsMatched.find(f => f.response);
  if (directFlow) {
    return directFlow.response;
  }

  // 2) Se anexou arquivo (CSV, TXT, PDF, Imagem)
  if (attachments && attachments.length > 0) {
    const names = attachments.map(a => `\`${a.name}\``).join(', ');
    if (attachmentsText && attachmentsText.includes(',') && attachmentsText.includes('\n')) {
      const lines = attachmentsText.trim().split(/\r?\n/).filter(Boolean);
      const headers = lines[0]?.split(',').map(h => h.trim()) || [];
      const previewRows = lines.slice(1, 6).map(r => r.split(',').map(c => c.trim()));
      let mdTable = '';
      if (headers.length > 1 && previewRows.length > 0) {
        mdTable =
          `\n\n| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n` +
          previewRows.map(r => `| ${r.join(' | ')} |`).join('\n');
      }
      return `### Análise do Arquivo Anexado (${names})

Identifiquei **${Math.max(0, lines.length - 1)} registros** e **${headers.length} colunas** (${headers.map(h => `\`${h}\``).join(', ')}).${mdTable}

- Você pode salvar esta tabela na aba **Base RAG** desta empresa (${db.settings?.companyName}) para que o bot consulte os itens automaticamente nas vendas!`;
    }

    return `### Arquivo Processado: ${names}

Extraí o conteúdo do arquivo com sucesso:

> ${(attachmentsText || 'Imagem recebida pronta para inspeção visual com modelos multimodais (Gemini / GPT-4o).').slice(0, 900)}${(attachmentsText || '').length > 900 ? '...' : ''}`;
  }

  // 3) Geração de App Interativo no Canvas
  if (
    lower.includes('/app') ||
    lower.includes('html') ||
    lower.includes('pomodoro') ||
    lower.includes('calculadora') ||
    lower.includes('landing page') ||
    lower.includes('canvas')
  ) {
    return `Preparei uma **Vitrine / Landing Page de Alta Conversão** para **${db.settings?.companyName || 'Sua Empresa'}** pronta para testar ao vivo! Clique em **"Abrir no Canvas"** acima do código:

\`\`\`html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #090d16; color: #f8fafc; padding: 32px; }
  .hero { max-width: 760px; margin: 0 auto; text-align: center; }
  .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: rgba(16,185,129,0.15); color: #34d399; font-size: 12px; font-weight: 700; }
  h1 { font-size: 36px; margin: 14px 0 8px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: 28px; text-align: left; }
  .card { background: #131b2e; border: 1px solid #26324d; border-radius: 20px; padding: 20px; }
  .price { font-size: 26px; font-weight: 800; color: #34d399; margin: 8px 0; }
  button { width: 100%; padding: 12px; border: none; border-radius: 12px; background: #10b981; color: white; font-weight: 700; cursor: pointer; margin-top: 10px; }
</style>
</head>
<body>
  <div class="hero">
    <span class="badge">${db.settings?.companyName || 'Catálogo Oficial'}</span>
    <h1>Ofertas Especiais Hoje</h1>
    <p style="color:#94a3b8">${db.humanProfile?.deliveryAndWarranty || 'Atendimento imediato e garantia total'}</p>
    <div class="grid">
      ${(db.catalog || [])
        .slice(0, 3)
        .map(
          p => `<div class="card">
        <div style="font-size:11px;color:#818cf8;font-weight:700">${p.category || 'Destaque'}</div>
        <h3 style="margin:6px 0">${p.name}</h3>
        <div class="price">R$ ${Number(p.promoPrice > 0 ? p.promoPrice : p.price).toFixed(2)}</div>
        <p style="font-size:13px;color:#94a3b8">${p.description || ''}</p>
        <button onclick="alert('Pedido selecionado: ${p.name.replace(/'/g, '')}')">Quero Comprar no PIX</button>
      </div>`
        )
        .join('')}
    </div>
  </div>
</body>
</html>
\`\`\``;
  }

  // 4) Diagramas Mermaid
  if (lower.includes('fluxograma') || lower.includes('mermaid') || lower.includes('diagrama')) {
    return `Aqui está o **Funil de Conversão Comercial** da **${db.settings?.companyName}**:

\`\`\`mermaid
flowchart TD
    A["Cliente chama no WhatsApp / Instagram / Site"] --> B{"IA Closer Identifica Desejo"}
    B -->|"Pede Catálogo ou Preço"| C["Envia Catálogo Rico c/ Foto + Oferta PIX"]
    B -->|"Diz que está caro"| D["Contorna Objeção + Aplica Desconto Autorizado"]
    C --> E["Gera PIX Copia-e-Cola + Link Cartão"]
    D --> E
    E --> F["Salva Lead Quente no CRM da Empresa"]
\`\`\``;
  }

  // 5) Cálculo matemático direto (avaliador recursivo seguro, sem eval/Function)
  const mathCandidate = msg.replace(/[^0-9+\-*/().%\s^]/g, '').trim();
  if (
    mathCandidate.length >= 3 &&
    /[+\-*/%^]/.test(mathCandidate) &&
    /\d/.test(mathCandidate) &&
    mathCandidate.length >= msg.length * 0.6
  ) {
    const result = evaluateSafeMathExpression(mathCandidate);
    if (typeof result === 'number' && Number.isFinite(result)) {
      return `### Cálculo Realizado\n\n$$${mathCandidate} = ${result}$$`;
    }
  }

  // 6) Scripts de vendas (/vendas)
  if (lower.includes('/vendas') || lower.includes('script de vendas')) {
    return `### Script Closer de Alta Conversão — ${db.settings?.companyName}

1. **Abertura Consultiva:**
   > *"Olá! Aqui é ${db.humanProfile?.attendantName || 'Sofia'}, da **${db.settings?.companyName}**. Me conta rapidinho o que você está buscando hoje para eu te indicar a melhor opção do nosso catálogo!"*
2. **Ancoragem de Valor + Catálogo:**
   > *"Essa opção é uma das mais procuradas! Hoje ela sai com condição especial no PIX e ${db.humanProfile?.deliveryAndWarranty || 'garantia total'}."*
3. **Fechamento Direto (CTA):**
   > *"Prefere que eu já gere o PIX Copia-e-Cola com desconto agora ou te mando o link para parcelar no cartão?"*`;
  }

  // 7) Motor Closer Humanizado completo (Catálogo, PIX, Objeções, RAG, Agendamento)
  return generateHumanAttendantReply({
    db,
    userMessage: msg,
    customerName: 'Cliente',
    ragDocs,
    isFirstInteraction: false,
    channel
  });
}

export async function generateChatCompletion({
  companyId = null,
  provider,
  model,
  settings,
  messages,
  persona,
  ragDocs = [],
  flowsMatched = [],
  attachments = [],
  attachmentsText = '',
  channel = 'studio'
}) {
  const cid = companyId || getActiveCompanyId();
  const activeProvider = provider || settings.activeProvider || 'local';
  const providerCfg = settings.providers?.[activeProvider] || {};
  const activeModel = model || providerCfg.defaultModel || settings.activeModel || 'omnibot-smart-v1';
  const temperature = persona?.temperature ?? settings.temperature ?? 0.7;

  const systemContext = buildSystemContext({
    companyId: cid,
    persona,
    ragDocs,
    flowsMatched,
    attachmentsText
  });

  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || '';

  // 1. MODO LOCAL INTELIGENTE
  if (activeProvider === 'local') {
    const text = await generateSmartLocalResponse({
      companyId: cid,
      userMessage: lastUserMsg,
      ragDocs,
      flowsMatched,
      attachments,
      attachmentsText,
      channel
    });
    return { text, provider: 'local', model: activeModel };
  }

  // 2. GOOGLE GEMINI API
  if (activeProvider === 'gemini') {
    const apiKey = providerCfg.apiKey?.trim();
    if (!apiKey) {
      throw new Error(
        'Chave da API do Google Gemini não configurada. Adicione em Empresa/IA > Chaves de IA ou use o modo "Local Inteligente".'
      );
    }

    const contents = messages.map((m, idx) => {
      const parts = [{ text: m.content || ' ' }];
      if (idx === messages.length - 1 && m.role === 'user' && attachments?.length) {
        for (const att of attachments) {
          if (att.mimeType?.startsWith('image/') && att.base64Data) {
            const rawB64 = att.base64Data.includes(',')
              ? att.base64Data.split(',')[1]
              : att.base64Data;
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: rawB64
              }
            });
          }
        }
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts
      };
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemContext }] },
        contents,
        generationConfig: {
          temperature,
          maxOutputTokens: settings.maxTokens || 4096
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Erro Gemini (${res.status})`);
    }
    const text =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') ||
      'Sem resposta retornada pelo Gemini.';
    return { text, provider: 'gemini', model: activeModel };
  }

  // 3. OPENAI ou GROQ
  if (activeProvider === 'openai' || activeProvider === 'groq') {
    const apiKey = providerCfg.apiKey?.trim();
    if (!apiKey) {
      throw new Error(`Chave da API (${activeProvider.toUpperCase()}) não configurada em Chaves de IA.`);
    }
    const baseUrl =
      activeProvider === 'groq'
        ? 'https://api.groq.com/openai/v1'
        : (providerCfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');

    const apiMessages = [{ role: 'system', content: systemContext }];
    messages.forEach((m, idx) => {
      if (
        activeProvider === 'openai' &&
        idx === messages.length - 1 &&
        m.role === 'user' &&
        attachments?.some(a => a.mimeType?.startsWith('image/'))
      ) {
        const contentArr = [{ type: 'text', text: m.content || 'Analise a imagem:' }];
        for (const att of attachments) {
          if (att.mimeType?.startsWith('image/') && att.base64Data) {
            const dataUrl = att.base64Data.startsWith('data:')
              ? att.base64Data
              : `data:${att.mimeType};base64,${att.base64Data}`;
            contentArr.push({ type: 'image_url', image_url: { url: dataUrl } });
          }
        }
        apiMessages.push({ role: 'user', content: contentArr });
      } else {
        apiMessages.push({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content || ''
        });
      }
    });

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: activeModel,
        messages: apiMessages,
        temperature
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Erro ${activeProvider.toUpperCase()} (${res.status})`);
    }
    const text = data?.choices?.[0]?.message?.content || 'Sem resposta.';
    return { text, provider: activeProvider, model: activeModel };
  }

  // 4. ANTHROPIC CLAUDE
  if (activeProvider === 'anthropic') {
    const apiKey = providerCfg.apiKey?.trim();
    if (!apiKey) {
      throw new Error('Chave da API da Anthropic não configurada em Chaves de IA.');
    }
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: activeModel,
        max_tokens: settings.maxTokens || 4096,
        system: systemContext,
        temperature,
        messages: messages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content || ' '
        }))
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Erro Anthropic (${res.status})`);
    }
    const text = data?.content?.map(c => c.text || '').join('') || 'Sem resposta.';
    return { text, provider: 'anthropic', model: activeModel };
  }

  // 5. OLLAMA LOCAL
  if (activeProvider === 'ollama') {
    const baseUrl = (providerCfg.baseUrl || 'http://localhost:11434').replace(/\/$/, '');
    const ollamaMsgs = [
      { role: 'system', content: systemContext },
      ...messages.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content || ''
      }))
    ];
    let res;
    try {
      res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeModel,
          messages: ollamaMsgs,
          stream: false,
          options: { temperature }
        })
      });
    } catch {
      throw new Error(
        `Não foi possível conectar ao Ollama em ${baseUrl}. Verifique se o aplicativo Ollama está aberto (ollama serve).`
      );
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || `Erro Ollama (${res.status})`);
    }
    return {
      text: data?.message?.content || 'Sem resposta do Ollama.',
      provider: 'ollama',
      model: activeModel
    };
  }

  throw new Error(`Provedor desconhecido: ${activeProvider}`);
}
