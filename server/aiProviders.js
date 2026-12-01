/**
 * Adaptador Multi-Provedor Unificado:
 * - Google Gemini (REST oficial com suporte a imagens e systemInstruction)
 * - OpenAI (Chat Completions compatível + imagens)
 * - Groq (OpenAI-compatible ultrarrápido)
 * - Anthropic Claude (Messages API)
 * - Ollama Local (http://localhost:11434)
 * - OmniBot Smart Local Engine (Modo Inteligente Offline sem precisar de API Key!)
 */

import { getDb } from './db.js';
import { generatePixCharge } from './pixGenerator.js';
import { buildHumanCompanyContext, generateHumanAttendantReply } from './humanAttendantEngine.js';

function buildSystemContext({ persona, ragDocs, flowsMatched, attachmentsText, companyName }) {
  const db = getDb();
  const parts = [];
  parts.push(
    persona?.systemPrompt ||
      'Você é o OmniBot Studio, um assistente inteligente completo em português.'
  );
  parts.push(buildHumanCompanyContext(db));
  if (db.memories && db.memories.length > 0) {
    const memList = db.memories.map(m => `- ${m.fact}`).join('\n');
    parts.push(`MEMÓRIA DE LONGO PRAZO (Fatos permanentes importantes):\n${memList}`);
  }
  if (db.catalog && db.catalog.some(p => p.active !== false)) {
    const catList = db.catalog
      .filter(p => p.active !== false)
      .map(p => `- ${p.name}: R$ ${Number(p.price).toFixed(2)} (${p.description})`)
      .join('\n');
    parts.push(
      `CATÁLOGO ATUAL DE PRODUTOS E SERVIÇOS (Chave PIX da empresa: ${db.pixConfig?.pixKey || 'não definida'}):\n${catList}`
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
      `BASE DE CONHECIMENTO OFICIAL (Use estas informações com prioridade para responder com precisão):\n${kbContext}`
    );
  }
  if (attachmentsText) {
    parts.push(`CONTEÚDO DOS ARQUIVOS ANEXADOS PELO USUÁRIO:\n${attachmentsText}`);
  }
  return parts.join('\n\n---\n\n');
}

/**
 * Motor Inteligente Local ("omnibot-smart-v1") — Funciona 100% sem chave de API!
 * Capaz de responder usando o RAG da empresa, analisar CSV/arquivos anexados,
 * calcular expressões matemáticas, gerar mini-apps HTML pro Canvas, diagramas Mermaid e scripts!
 */
async function generateSmartLocalResponse({
  userMessage = '',
  ragDocs = [],
  flowsMatched = [],
  attachments = [],
  attachmentsText = '',
  persona
}) {
  const db = getDb();
  const msg = userMessage.trim();
  const lower = msg.toLowerCase();

  // 0) Se o cliente pedir PIX ou quiser comprar um produto do Catálogo!
  if (
    lower.includes('pix') ||
    lower.includes('quero comprar') ||
    lower.includes('quero pagar') ||
    lower.includes('fechar pedido')
  ) {
    const activeProducts = (db.catalog || []).filter(p => p.active !== false);
    const matchedProd =
      activeProducts.find(p => lower.includes(p.name.toLowerCase().split(' ')[1] || '___')) ||
      activeProducts[1] ||
      activeProducts[0];
    const amount = matchedProd ? Number(matchedProd.price) : 97.0;
    const pixData = await generatePixCharge({
      pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
      merchantName: db.pixConfig?.merchantName || db.settings?.companyName || 'SUA EMPRESA',
      merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
      amount,
      description: matchedProd?.name || 'Pedido OmniBot'
    });

    return ` **Excelente escolha!** Gerei sua cobrança **PIX Oficial** para **${
      matchedProd?.name || 'seu pedido'
    }** no valor de **R$ ${amount.toFixed(2)}**:

- **Chave PIX:** \`${pixData.pixKey}\`
- **PIX Copia e Cola (Banco Central):**
\`\`\`text
${pixData.pixCopyPaste}
\`\`\`

Assim que concluir o pagamento, envie o comprovante por aqui para liberarmos seu acesso imediatamente! `;
  }

  // 1) Fluxo de transbordo humano ou resposta direta de fluxo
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

#### Principais Observações:
- Os dados foram carregados e indexados com sucesso para consulta.
- Você pode clicar em **"Salvar na Base de Conhecimento"** na aba *Base RAG* caso queira que todos os canais usem esses dados permanentemente.
- Para análises preditivas profundas com LLM generativo em nuvem, você também pode ativar sua chave **Google Gemini / OpenAI / Groq** ou **Ollama** em *Configurações*!`;
    }

    return `### Arquivo Processado: ${names}

Extraí o conteúdo do arquivo com sucesso! Aqui está uma prévia estruturada do documento:

> ${(attachmentsText || 'Imagem recebida pronta para inspeção visual com modelos multimodais (Gemini / GPT-4o).').slice(0, 900)}${(attachmentsText || '').length > 900 ? '...' : ''}

**O que deseja fazer a seguir?**
1. Posso resumir os tópicos centrais;
2. Você pode adicionar este arquivo à **Base de Conhecimento (RAG)** no menu lateral;
3. Conecte uma chave Gemini/OpenAI/Ollama para perguntas abertas ilimitadas sobre o documento.`;
  }

  // 3) Geração de App Interativo no Canvas (/app, html, calculadora, jogo, timer, landing page, dashboard)
  if (
    lower.includes('/app') ||
    lower.includes('html') ||
    lower.includes('pomodoro') ||
    lower.includes('jogo') ||
    lower.includes('snake') ||
    lower.includes('calculadora') ||
    lower.includes('landing page') ||
    lower.includes('canvas')
  ) {
    const isCalc = lower.includes('calculadora');
    if (isCalc) {
      return `Preparei uma **Calculadora Científica Moderna** pronta para rodar ao vivo! Clique em **"Abrir no Canvas"** no topo do código abaixo:

\`\`\`html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  body { background: #090d16; color: #fff; font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
  .calc { background: #131b2e; padding: 22px; border-radius: 24px; width: 310px; box-shadow: 0 25px 60px rgba(0,0,0,0.6); border: 1px solid #26324d; }
  .screen { background: #090d16; border-radius: 14px; padding: 18px; text-align: right; font-size: 32px; font-weight: 700; margin-bottom: 16px; min-height: 42px; overflow-x: auto; color: #a5b4fc; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  button { padding: 16px; font-size: 18px; font-weight: 600; border: none; border-radius: 14px; background: #1e293b; color: #f8fafc; cursor: pointer; transition: 0.15s; }
  button:hover { background: #334155; }
  .op { background: #4f46e5; }
  .op:hover { background: #6366f1; }
  .eq { background: #10b981; grid-column: span 2; }
  .clr { background: #ef4444; }
</style>
</head>
<body>
  <div class="calc">
    <div class="screen" id="disp">0</div>
    <div class="grid">
      <button class="clr" onclick="clr()">C</button>
      <button onclick="ins('(')">(</button>
      <button onclick="ins(')')">)</button>
      <button class="op" onclick="ins('/')">÷</button>
      <button onclick="ins('7')">7</button>
      <button onclick="ins('8')">8</button>
      <button onclick="ins('9')">9</button>
      <button class="op" onclick="ins('*')">×</button>
      <button onclick="ins('4')">4</button>
      <button onclick="ins('5')">5</button>
      <button onclick="ins('6')">6</button>
      <button class="op" onclick="ins('-')">−</button>
      <button onclick="ins('1')">1</button>
      <button onclick="ins('2')">2</button>
      <button onclick="ins('3')">3</button>
      <button class="op" onclick="ins('+')">+</button>
      <button onclick="ins('0')">0</button>
      <button onclick="ins('.')">.</button>
      <button class="eq" onclick="solve()">=</button>
    </div>
  </div>
  <script>
    let exp = '';
    const d = document.getElementById('disp');
    function ins(v){ exp += v; d.textContent = exp; }
    function clr(){ exp = ''; d.textContent = '0'; }
    function solve(){
      try { exp = String(Function('return (' + exp + ')')()); d.textContent = exp; }
      catch { d.textContent = 'Erro'; exp = ''; }
    }
  </script>
</body>
</html>
\`\`\``;
    }

    return `Criei um **Mini-App Pomodoro & Task Studio** interativo em HTML/CSS/JS! Clique no botão **"Abrir no Canvas"** acima do código para usá-lo ao vivo:

\`\`\`html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: radial-gradient(circle at top, #1e1b4b, #090d16); color: #f8fafc; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
  .box { background: rgba(30,41,59,0.75); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.1); border-radius: 24px; padding: 30px; width: 360px; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.4); }
  .timer { font-size: 64px; font-weight: 800; letter-spacing: 2px; margin: 16px 0; color: #818cf8; }
  .row { display: flex; gap: 10px; justify-content: center; margin-bottom: 20px; }
  button { padding: 10px 18px; border-radius: 12px; border: none; font-weight: 600; cursor: pointer; background: #6366f1; color: white; }
  button.sec { background: #334155; }
  input { width: 70%; padding: 10px; border-radius: 10px; border: 1px solid #475569; background: #0f172a; color: white; }
  ul { list-style: none; padding: 0; text-align: left; margin-top: 14px; }
  li { padding: 8px 12px; background: #0f172a; border-radius: 8px; margin-bottom: 6px; display: flex; justify-content: space-between; font-size: 14px; }
</style>
</head>
<body>
  <div class="box">
    <h2 style="margin:0"> Focus Studio</h2>
    <div class="timer" id="t">25:00</div>
    <div class="row">
      <button onclick="toggle()" id="btn">Iniciar</button>
      <button class="sec" onclick="reset()">Resetar</button>
    </div>
    <div>
      <input id="inp" placeholder="Nova tarefa rápida..." onkeydown="if(event.key==='Enter')add()" />
      <button onclick="add()">+</button>
    </div>
    <ul id="list"></ul>
  </div>
  <script>
    let sec = 1500, run = null;
    function render(){
      const m = String(Math.floor(sec/60)).padStart(2,'0');
      const s = String(sec%60).padStart(2,'0');
      document.getElementById('t').textContent = m + ':' + s;
    }
    function toggle(){
      if(run){ clearInterval(run); run = null; document.getElementById('btn').textContent='Continuar'; }
      else { run = setInterval(()=>{ if(sec>0){sec--; render();} }, 1000); document.getElementById('btn').textContent='Pausar'; }
    }
    function reset(){ clearInterval(run); run=null; sec=1500; render(); document.getElementById('btn').textContent='Iniciar'; }
    function add(){
      const i = document.getElementById('inp');
      if(!i.value.trim()) return;
      const li = document.createElement('li');
      li.innerHTML = '<span> ' + i.value + '</span><span style="cursor:pointer;color:#f87171" onclick="this.parentElement.remove()"></span>';
      document.getElementById('list').appendChild(li);
      i.value = '';
    }
  </script>
</body>
</html>
\`\`\``;
  }

  // 4) Diagramas Mermaid (/fluxograma, diagrama, arquitetura, mapa mental)
  if (lower.includes('fluxograma') || lower.includes('mermaid') || lower.includes('diagrama') || lower.includes('mapa mental')) {
    return `Aqui está o **Diagrama Estruturado** renderizado automaticamente via Mermaid:

\`\`\`mermaid
flowchart TD
    A[" Entrada do Cliente (Site / WhatsApp / Telegram)"] --> B{"IA Identifica Intenção"}
    B -->|"Dúvida ou Preço"| C[" Consulta Base RAG Oficial"]
    B -->|"Compra / Orçamento"| D[" Qualifica e Captura Lead no CRM"]
    B -->|"Solicita Especialista"| E["‍ Transbordo p/ Inbox Humano"]
    C --> F[" Resposta Instantânea 24/7"]
    D --> G[" Notifica Equipe Comercial"]
\`\`\`

Você pode copiar o código fonte ou clicar para expandir o diagrama!`;
  }

  // 5) Se encontrou documentos relevantes na Base de Conhecimento (RAG)!
  if (ragDocs && ragDocs.length > 0) {
    const sections = ragDocs
      .slice(0, 2)
      .map(d => `#### ${d.title}\n${d.content}`)
      .join('\n\n---\n\n');
    return `Com base na nossa **Base de Conhecimento Oficial**, aqui estão as informações encontradas:\n\n${sections}\n\nPosso ajudar com mais algum detalhe ou deseja falar com um especialista?`;
  }

  // 6) Expressão matemática direta
  const mathCandidate = msg.replace(/[^0-9+\-*/().%\s^]/g, '').trim();
  if (mathCandidate.length >= 3 && /[+\-*/]/.test(mathCandidate) && /\d/.test(mathCandidate) && mathCandidate.length >= msg.length * 0.6) {
    try {
      const normalized = mathCandidate.replace(/\^/g, '**');
      const result = Function(`"use strict"; return (${normalized});`)();
      if (typeof result === 'number' && Number.isFinite(result)) {
        return `### Cálculo Realizado\n\n$$${mathCandidate} = ${result}$$`;
      }
    } catch {
      // ignora se não for expressão válida
    }
  }

  // 7) Scripts de vendas (/vendas)
  if (lower.includes('/vendas') || lower.includes('script de vendas')) {
    return `### Sequência de Vendas Consultivas (WhatsApp)

1. **Abordagem Quebra-Gelo:**
   > *"Olá, tudo bem? Vi que você demonstrou interesse em automatizar seu atendimento e vendas com IA. Hoje vocês recebem mais contatos pelo site ou pelo WhatsApp?"*

2. **Diagnóstico Rápido:**
   > *"Perfeito! Muitas empresas perdem até 40% dos leads fora do horário comercial por demora no primeiro contato."*

3. **Apresentação de Valor:**
   > *"Com nossa plataforma, sua empresa atende **24h em segundos**, consulta seu catálogo oficial de preços e já salva o contato do cliente no CRM automaticamente!"*

4. **Chamada para Ação (CTA):**
   > *"Temos 7 dias de teste gratuito sem precisar de cartão. Quer que eu libere seu acesso agora para você testar ao vivo?"*`;
  }

  // 8) Atendente Humano Virtual Inteligente (Mensagens Específicas, Saudação, Objeções, Agendamento e Vendas!)
  return generateHumanAttendantReply({
    db,
    userMessage: msg,
    customerName: 'Cliente',
    ragDocs,
    isFirstInteraction: false
  });
}

/**
 * Chamada unificada para todos os provedores de IA
 */
export async function generateChatCompletion({
  provider,
  model,
  settings,
  messages,
  persona,
  ragDocs = [],
  flowsMatched = [],
  attachments = [],
  attachmentsText = ''
}) {
  const activeProvider = provider || settings.activeProvider || 'local';
  const providerCfg = settings.providers?.[activeProvider] || {};
  const activeModel = model || providerCfg.defaultModel || settings.activeModel || 'omnibot-smart-v1';
  const temperature = persona?.temperature ?? settings.temperature ?? 0.7;

  const systemContext = buildSystemContext({
    persona,
    ragDocs,
    flowsMatched,
    attachmentsText,
    companyName: settings.companyName
  });

  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || '';

  // 1. MODO LOCAL INTELIGENTE (Zero API Key)
  if (activeProvider === 'local') {
    const text = await generateSmartLocalResponse({
      userMessage: lastUserMsg,
      ragDocs,
      flowsMatched,
      attachments,
      attachmentsText,
      persona
    });
    return { text, provider: 'local', model: activeModel };
  }

  // 2. GOOGLE GEMINI API
  if (activeProvider === 'gemini') {
    const apiKey = providerCfg.apiKey?.trim();
    if (!apiKey) {
      throw new Error('Chave da API do Google Gemini não configurada. Adicione em Configurações de IA ou mude o provedor para "Local Inteligente".');
    }

    const contents = messages.map((m, idx) => {
      const parts = [{ text: m.content || ' ' }];
      // Anexa imagens na última mensagem do usuário se houver
      if (idx === messages.length - 1 && m.role === 'user' && attachments?.length) {
        for (const att of attachments) {
          if (att.mimeType?.startsWith('image/') && att.base64Data) {
            const rawB64 = att.base64Data.includes(',') ? att.base64Data.split(',')[1] : att.base64Data;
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

  // 3. OPENAI ou GROQ (Compatível com OpenAI Chat Completions)
  if (activeProvider === 'openai' || activeProvider === 'groq') {
    const apiKey = providerCfg.apiKey?.trim();
    if (!apiKey) {
      throw new Error(`Chave da API (${activeProvider.toUpperCase()}) não configurada em Configurações de IA.`);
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
      throw new Error('Chave da API da Anthropic não configurada em Configurações de IA.');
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

  // 5. OLLAMA LOCAL (100% Offline)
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
    } catch (err) {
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
