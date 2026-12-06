import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { COMPANY_NICHE_TEMPLATES, STORE_MENU_PRESETS, ALL_MENU_DEFAULT } from './companyTemplates.js';
import { DEFAULT_BOOKING_CONFIG } from './bookingEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const COMPANIES_DIR = path.join(DATA_DIR, 'companies');
const REGISTRY_PATH = path.join(DATA_DIR, 'companies-registry.json');
const DB_PATH = path.join(DATA_DIR, 'omnibot-db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(COMPANIES_DIR)) {
  fs.mkdirSync(COMPANIES_DIR, { recursive: true });
}

const nowISO = () => new Date().toISOString();

const DEFAULT_DB = {
  settings: {
    botName: 'OmniBot Studio',
    companyName: 'Sua Empresa Tech',
    activeProvider: 'local', // 'local' | 'gemini' | 'openai' | 'groq' | 'anthropic' | 'ollama'
    activeModel: 'omnibot-smart-v1',
    temperature: 0.7,
    maxTokens: 4096,
    useKnowledgeBase: true,
    globalAutoReply: true,
    autoSpeak: false,
    voiceRate: 1.05,
    providers: {
      local: {
        enabled: true,
        defaultModel: 'omnibot-smart-v1',
        models: ['omnibot-smart-v1', 'omnibot-commercial-rag']
      },
      gemini: {
        apiKey: '',
        defaultModel: 'gemini-2.5-flash',
        models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']
      },
      openai: {
        apiKey: '',
        baseUrl: 'https://api.openai.com/v1',
        defaultModel: 'gpt-4o-mini',
        models: ['gpt-4o-mini', 'gpt-4o', 'o3-mini']
      },
      groq: {
        apiKey: '',
        defaultModel: 'llama-3.3-70b-versatile',
        models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768']
      },
      anthropic: {
        apiKey: '',
        defaultModel: 'claude-3-5-sonnet-latest',
        models: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest']
      },
      ollama: {
        baseUrl: 'http://localhost:11434',
        defaultModel: 'llama3.2',
        models: ['llama3.2', 'mistral', 'qwen2.5-coder', 'deepseek-r1']
      }
    }
  },
  folders: [
    { id: 'fld-work', name: 'Trabalho & Código', color: '#6366f1', icon: 'Code2' },
    { id: 'fld-sales', name: 'Comercial & Atendimento', color: '#10b981', icon: 'Briefcase' },
    { id: 'fld-study', name: 'Estudos & Ideias', color: '#f59e0b', icon: 'GraduationCap' }
  ],
  personas: [
    {
      id: 'omnibot',
      name: 'OmniBot Ultra',
      role: 'Assistente Geral Completo',
      avatar: 'Bot',
      color: '#6366f1',
      temperature: 0.7,
      useRag: true,
      systemPrompt: 'Você é o OmniBot Ultra, um assistente de inteligência artificial extremamente completo, claro, proativo e prestativo. Responda em português bem formatado com Markdown (sem exagerar em emojis). Quando pedir código web (HTML/CSS/JS), gere um código completo e bonito em um único bloco ```html para que o usuário possa visualizar no Canvas ao vivo. Quando útil, use tabelas, diagramas ```mermaid e fórmulas matemáticas LaTeX.'
    },
    {
      id: 'dev-architect',
      name: 'Arquiteto Fullstack',
      role: 'Engenharia de Software & Apps',
      avatar: 'Code2',
      color: '#3b82f6',
      temperature: 0.3,
      useRag: true,
      systemPrompt: 'Você é um Engenheiro de Software Sênior especialista em React, Node.js, Python, bancos de dados e UI/UX moderno. Escreva código limpo, seguro, comentado e pronto para produção. Sempre que o usuário pedir uma interface, jogo, calculadora ou dashboard, forneça também uma versão standalone em ```html (com CSS/JS embutidos) para rodar instantaneamente no Preview Canvas.'
    },
    {
      id: 'sales-closer',
      name: 'Consultor Comercial',
      role: 'Vendas, Planos & Conversão',
      avatar: 'Briefcase',
      color: '#10b981',
      temperature: 0.6,
      useRag: true,
      systemPrompt: 'Você é um Consultor Comercial especialista em vendas consultivas e atendimento ao cliente. Seja cordial, persuasivo sem ser invasivo, consulte sempre a Base de Conhecimento da empresa para informar preços e condições exatas, tire dúvidas com clareza e incentive o cliente a deixar nome e WhatsApp/e-mail para fechamento.'
    },
    {
      id: 'support-pro',
      name: 'Suporte Técnico N1/N2',
      role: 'Atendimento & Resolução Rápida',
      avatar: 'Headphones',
      color: '#06b6d4',
      temperature: 0.4,
      useRag: true,
      systemPrompt: 'Você é um Especialista de Suporte ao Cliente empático e eficiente. Resolva problemas passo a passo usando listas numeradas, consulte a Base de Conhecimento (RAG) e caso o cliente solicite falar com um atendente humano ou tenha um problema crítico, oriente sobre o transbordo humano.'
    },
    {
      id: 'data-analyst',
      name: 'Cientista de Dados',
      role: 'Análise de CSV, Métricas & Gráficos',
      avatar: 'BarChart3',
      color: '#8b5cf6',
      temperature: 0.3,
      useRag: true,
      systemPrompt: 'Você é um Cientista de Dados e Analista de BI. Analise dados, arquivos CSV/JSON enviados, apresente insights executivos, tabelas comparativas, fórmulas estatísticas em LaTeX e diagramas visuais usando blocos ```mermaid.'
    },
    {
      id: 'teacher',
      name: 'Professor Didático',
      role: 'Ensino Passo a Passo & Mapas Mentais',
      avatar: 'GraduationCap',
      color: '#f59e0b',
      temperature: 0.6,
      useRag: false,
      systemPrompt: 'Você é um Professor premiado capaz de explicar qualquer conceito complexo de forma simples, usando analogias do dia a dia, mapas mentais em ```mermaid, exemplos práticos e pequenos desafios de fixação ao final.'
    },
    {
      id: 'copywriter',
      name: 'Copywriter & Marketing',
      role: 'Anúncios, Roteiros & Vendas',
      avatar: 'Megaphone',
      color: '#ec4899',
      temperature: 0.85,
      useRag: true,
      systemPrompt: 'Você é um Estrategista Digital e Copywriter especialista em gatilhos mentais éticos, funis de vendas, landing pages de alta conversão, posts para Instagram/LinkedIn e roteiros magnéticos para vídeos.'
    },
    {
      id: 'voice-tutor',
      name: 'Coach de Conversação',
      role: 'Respostas Curtas p/ Modo Voz',
      avatar: 'Mic',
      color: '#14b8a6',
      temperature: 0.7,
      useRag: false,
      systemPrompt: 'Você está conversando por voz com o usuário. Dê respostas naturais, fluidas, conversacionais e diretas (2 a 4 frases), ideais para leitura em voz alta (TTS), evitando blocos longos de código a menos que solicitado.'
    }
  ],
  prompts: [
    {
      id: 'prm-bots-1',
      command: '/bots',
      title: 'Painel & Status dos Bots (WhatsApp, Instagram, Telegram)',
      category: 'Controle de Bots',
      content: '/bots'
    },
    {
      id: 'prm-bots-2',
      command: '/ligar-bots',
      title: 'Ativar TODOS os Bots no Automático 24/7',
      category: 'Controle de Bots',
      content: '/ligar-bots'
    },
    {
      id: 'prm-bots-3',
      command: '/pausar-bots',
      title: 'Pausar Respostas Automáticas dos Bots',
      category: 'Controle de Bots',
      content: '/pausar-bots'
    },
    {
      id: 'prm-bots-4',
      command: '/conectar-zap',
      title: 'Iniciar QR Code do WhatsApp Direto pelo Chat',
      category: 'Controle de Bots',
      content: '/conectar-zap'
    },
    {
      id: 'prm-1',
      command: '/app',
      title: 'Criar Mini-App Interativo (Canvas)',
      category: 'Programação',
      content: 'Crie um aplicativo web interativo completo em um único arquivo ```html (com CSS moderno e JavaScript embutido) de: [descreva o app, ex: Pomodoro Timer / Calculadora Financeira / Jogo Snake]. Capriche no visual dark mode!'
    },
    {
      id: 'prm-2',
      command: '/fluxograma',
      title: 'Gerar Fluxograma Visual (Mermaid)',
      category: 'Produtividade',
      content: 'Crie um fluxograma detalhado usando código ```mermaid explicando todo o processo de: [descreva o processo], seguido de um resumo dos pontos críticos.'
    },
    {
      id: 'prm-3',
      command: '/vendas',
      title: 'Script de Vendas para WhatsApp',
      category: 'Vendas & Atendimento',
      content: 'Crie uma sequência de 4 mensagens curtas e persuasivas para WhatsApp (Abordagem, Qualificação, Oferta Irresistível e Fechamento/Quebra de Objeção) para vender: [produto/serviço].'
    },
    {
      id: 'prm-4',
      command: '/analisar',
      title: 'Analisar Documento ou CSV Anexado',
      category: 'Dados & RAG',
      content: 'Analise profundamente o arquivo em anexo. Extraia: 1) Resumo Executivo, 2) Principais números/insights em tabela, 3) Pontos de atenção e 4) Recomendações práticas.'
    },
    {
      id: 'prm-5',
      command: '/revisar',
      title: 'Refatorar e Otimizar Código',
      category: 'Programação',
      content: 'Revise o código abaixo procurando bugs, gargalos de performance e falhas de segurança. Em seguida, entregue a versão refatorada e explique as melhorias:\n\n```\n[cole seu código aqui]\n```'
    },
    {
      id: 'prm-6',
      command: '/estudar',
      title: 'Plano de Estudos + Mapa Mental',
      category: 'Estudos',
      content: 'Monte um plano de estudos prático de 7 dias para dominar [assunto], incluindo um mapa visual em ```mermaid e 3 perguntas rápidas para testar meu nível atual.'
    }
  ],
  knowledge: [
    {
      id: 'kb-plans',
      title: 'Catálogo Oficial de Planos e Preços',
      category: 'Comercial',
      source: 'manual',
      updatedAt: nowISO(),
      content: `Nossos planos comerciais atuais:
1. Plano Starter: R$ 97/mês — Inclui até 2.000 mensagens/mês, 1 canal integrado (Widget no site), Base de Conhecimento com até 20 documentos e suporte por e-mail.
2. Plano Pro (Mais Vendido): R$ 247/mês — Inclui até 15.000 mensagens/mês, WhatsApp + Telegram + Instagram + Widget, múltiplos atendentes humanos, CRM de Leads integrado e suporte prioritário via WhatsApp.
3. Plano Enterprise: R$ 597/mês — Mensagens ilimitadas (BYOK - traga sua própria chave de IA ou servidor local), API dedicada, SLA de 99,9%, onboarding personalizado e gerente de contas exclusivo.
Desconto anual: 20% OFF no pagamento anual via PIX ou cartão em até 12x. Teste grátis de 7 dias em todos os planos sem precisar de cartão de crédito.`
    },
    {
      id: 'kb-support',
      title: 'Política de Garantia, Reembolso e Horário de Atendimento',
      category: 'Suporte',
      source: 'manual',
      updatedAt: nowISO(),
      content: `Horário de Atendimento Humano: Segunda a Sexta das 08h30 às 18h30 (horário de Brasília) e Sábados das 09h às 13h. O atendimento via IA funciona 24 horas por dia, 7 dias por semana!
Garantia Incondicional: Todos os clientes contam com 7 dias de garantia total. Caso não fique satisfeito, basta solicitar o reembolso no painel ou pelo e-mail suporte@suaempresa.com.br e devolvemos 100% do valor em até 24 horas úteis.
Prazo de Implantação: A ativação da plataforma é imediata após a confirmação do cadastro.`
    },
    {
      id: 'kb-tech',
      title: 'Guia Técnico do OmniBot Studio',
      category: 'Documentação',
      source: 'manual',
      updatedAt: nowISO(),
      content: `O OmniBot Studio suporta múltiplos motores de IA: Google Gemini, OpenAI (GPT-4o), Groq (Llama 3.3 ultrarrápido), Anthropic Claude, Ollama 100% local/offline e o Motor Nativo Inteligente integrado.
Funcionalidades disponíveis:
- Chat Studio com pastas, busca global, favoritos e exportação em Markdown, JSON e PDF.
- Preview Canvas ao vivo para códigos HTML/CSS/JS, diagramas Mermaid e equações matemáticas LaTeX (KaTeX).
- Comando de Voz por microfone (STT) e síntese de voz natural (TTS).
- Upload de PDFs, planilhas CSV, arquivos TXT/MD e imagens para análise multimodal.
- Widget flutuante embarcável em qualquer site com 1 linha de código JavaScript.
- Central Omnichannel (Live Inbox) com transbordo humano (Human Takeover) e captura automática de Leads.`
    }
  ],
  flows: [
    {
      id: 'flw-1',
      name: 'Consulta Rápida de Preços',
      active: true,
      keywords: ['preço', 'precos', 'valor', 'valores', 'quanto custa', 'mensalidade'],
      action: 'rag_boost',
      responseHint: 'Apresente os planos Starter (R$ 97), Pro (R$ 247) e Enterprise (R$ 597) de forma clara e pergunte qual volume o cliente precisa.'
    },
    {
      id: 'flw-2',
      name: 'Transbordo para Atendente Humano',
      active: true,
      keywords: ['falar com humano', 'atendente humano', 'pessoa real', 'falar com vendedor', 'suporte humano'],
      action: 'human_handoff',
      response: 'Perfeito! ‍ Já notifiquei nossa equipe de atendimento humano na Central Ao Vivo. Deixe seu **nome** e **WhatsApp/e-mail** caso precise sair, ou aguarde um instante que um especialista assumirá esta conversa!'
    },
    {
      id: 'flw-3',
      name: 'Agendamento de Demonstração',
      active: true,
      keywords: ['agendar reunião', 'demonstração', 'demo ao vivo', 'apresentação comercial'],
      action: 'capture_lead',
      response: 'Será um prazer fazer uma demonstração personalizada para você! Por favor, informe seu **nome**, **e-mail corporativo** e **WhatsApp** para registrarmos seu agendamento prioritário.'
    }
  ],
  conversations: [
    {
      id: 'conv-welcome',
      title: 'Bem-vindo ao OmniBot Studio ',
      folderId: null,
      pinned: true,
      personaId: 'omnibot',
      provider: 'local',
      model: 'omnibot-smart-v1',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      messages: [
        {
          id: 'msg-welcome-1',
          role: 'assistant',
          createdAt: nowISO(),
          provider: 'local',
          model: 'omnibot-smart-v1',
          ragSources: ['Guia Técnico do OmniBot Studio'],
          content: `Olá! Bem-vindo ao **OmniBot Studio** — sua plataforma completa de Inteligência Artificial, Produtividade e Atendimento Multicanal! 

Aqui você já tem **tudo funcionando imediatamente** (inclusive sem chave de API pelo motor inteligente integrado, ou conectando **Google Gemini, OpenAI, Groq, Claude ou Ollama local** em *Configurações*).

### O que você pode testar agora mesmo:

| Recurso | Como usar |
| :--- | :--- |
| ** Canvas / Preview ao Vivo** | Clique em **"Executar no Canvas"** no código HTML abaixo ou digite \`/app\` |
| ** Diagramas Mermaid** | Renderizados automaticamente como o fluxo abaixo |
| ** Voz Completa (STT + TTS)** | Clique no **Microfone** para falar ou no ícone ** Ouvir** em qualquer mensagem |
| ** Base de Conhecimento (RAG)** | Pergunte *"Quais são os planos e preços?"* ou suba seus **PDFs / CSVs / Imagens** |
| ** Widget + WhatsApp + Telegram** | Acesse o menu lateral para testar o **Widget Flutuante**, **Inbox Ao Vivo** e **Canais** |

#### Fluxo de Arquitetura Integrada:
\`\`\`mermaid
flowchart LR
    U[" Usuário / Cliente"] --> C[" Chat Studio & Voz"]
    U --> W[" Widget & Canais"]
    C --> R[" Motor RAG + Arquivos"]
    W --> I[" Inbox Ao Vivo & CRM"]
    R --> AI[" Multi-IA (Gemini / GPT / Groq / Ollama / Local)"]
    I --> AI
\`\`\`

#### Fórmula de Exemplo (Renderização Matemática KaTeX):
$$\\text{Score}_{\\text{RAG}}(q, d) = \\sum_{t \\in q} \\text{IDF}(t) \\cdot \\frac{f(t, d) \\cdot (k_1 + 1)}{f(t, d) + k_1 \\cdot \\left(1 - b + b \\cdot \\frac{|d|}{\\text{avgdl}}\\right)}$$

#### Mini-App Demonstrativo (Clique em *"Abrir no Canvas"* no topo do bloco!):
\`\`\`html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
    .card { background: linear-gradient(145deg, #1e293b, #0f172a); border: 1px solid #334155; border-radius: 20px; padding: 28px; width: 340px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    h2 { margin: 0 0 8px; background: linear-gradient(90deg, #818cf8, #34d399); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .count { font-size: 56px; font-weight: 800; margin: 18px 0; color: #f8fafc; }
    .btns { display: flex; gap: 10px; justify-content: center; }
    button { border: none; padding: 10px 18px; border-radius: 12px; font-weight: 600; cursor: pointer; transition: transform 0.15s; }
    button:active { transform: scale(0.95); }
    .inc { background: #6366f1; color: white; }
    .dec { background: #334155; color: #e2e8f0; }
    .rst { background: #ef4444; color: white; }
  </style>
</head>
<body>
  <div class="card">
    <h2> OmniBot Canvas Live</h2>
    <p style="color:#94a3b8;font-size:14px;">Preview interativo HTML + CSS + JS</p>
    <div class="count" id="val">0</div>
    <div class="btns">
      <button class="dec" onclick="upd(-1)">-1</button>
      <button class="rst" onclick="upd(0, true)">Zerar</button>
      <button class="inc" onclick="upd(1)">+1</button>
    </div>
  </div>
  <script>
    let n = 0;
    function upd(d, reset) {
      n = reset ? 0 : n + d;
      document.getElementById('val').textContent = n;
    }
  </script>
</body>
</html>
\`\`\`

Como posso ajudar você hoje? Digite **`/`** no campo de mensagem para abrir os comandos rápidos!`
        }
      ]
    }
  ],
  inbox: [
    {
      id: 'waqr-demo-1',
      channel: 'whatsapp',
      customerName: 'Roberto Almeida',
      customerContact: '+55 (21) 98765-1122',
      sentiment: 'hot',
      sentimentLabel: ' Alta Intenção de Compra',
      status: 'bot',
      unread: 0,
      updatedAt: nowISO(),
      messages: [
        {
          id: 'im-wa-1',
          sender: 'customer',
          text: 'Boa noite! Quero contratar o Plano Pro pelo WhatsApp, funciona 24h?',
          createdAt: nowISO()
        },
        {
          id: 'im-wa-2',
          sender: 'bot',
          text: 'Boa noite, Roberto! Sim, funciona 24 horas por dia no automático! O Plano Pro sai por R$ 247/mês com 7 dias grátis. Quer que eu gere seu PIX ou libere o teste?',
          createdAt: nowISO()
        }
      ]
    },
    {
      id: 'ig-demo-1',
      channel: 'instagram',
      customerName: '@camila.boutique',
      customerContact: '@camila.boutique',
      sentiment: 'hot',
      sentimentLabel: ' Alta Intenção de Compra',
      status: 'bot',
      unread: 0,
      updatedAt: nowISO(),
      messages: [
        {
          id: 'im-ig-1',
          sender: 'customer',
          text: 'EU QUERO',
          createdAt: nowISO()
        },
        {
          id: 'im-ig-2',
          sender: 'bot',
          text: 'Olá! Vi seu comentário **"EU QUERO"** no post! Te chamei aqui no Direct com nossa oferta especial e 7 dias grátis!',
          createdAt: nowISO()
        }
      ]
    },
    {
      id: 'tg-demo-1',
      channel: 'telegram',
      customerName: '@rafael_dev',
      customerContact: '@rafael_dev',
      status: 'bot',
      unread: 0,
      updatedAt: nowISO(),
      messages: [
        {
          id: 'im-tg-1',
          sender: 'customer',
          text: 'Olá! O sistema tem API própria e integração com Ollama?',
          createdAt: nowISO()
        },
        {
          id: 'im-tg-2',
          sender: 'bot',
          text: 'Olá, Rafael! Sim, temos endpoint REST próprio (/api/v1/external/chat) e conexão nativa com Ollama 100% local!',
          createdAt: nowISO()
        }
      ]
    },
    {
      id: 'inb-demo-1',
      channel: 'widget',
      customerName: 'Mariana Costa',
      customerContact: 'mariana@empresaexemplo.com.br',
      status: 'bot', // 'bot' | 'human' | 'resolved'
      unread: 1,
      updatedAt: nowISO(),
      messages: [
        {
          id: 'im-1',
          sender: 'customer',
          text: 'Olá! Gostaria de saber quais são os planos disponíveis e se integra com WhatsApp.',
          createdAt: nowISO()
        },
        {
          id: 'im-2',
          sender: 'bot',
          text: 'Olá, Mariana! Nosso **Plano Pro (R$ 247/mês)** já inclui integração completa com WhatsApp, Telegram, Widget para site e até 15.000 mensagens/mês, com 7 dias de teste grátis! Deseja que eu ative um teste para você?',
          createdAt: nowISO()
        }
      ]
    }
  ],
  leads: [
    {
      id: 'lead-1',
      name: 'Mariana Costa',
      email: 'mariana@empresaexemplo.com.br',
      phone: '(11) 99876-5432',
      channel: 'widget',
      interest: 'Plano Pro — Integração WhatsApp',
      dealValue: 247,
      temperature: 'hot',
      status: 'Qualificado',
      createdAt: nowISO()
    },
    {
      id: 'lead-2',
      name: 'Roberto Almeida',
      email: 'roberto@clinicaalmeida.com.br',
      phone: '(21) 98765-1122',
      channel: 'instagram',
      interest: 'Comentou EU QUERO no Reels',
      dealValue: 597,
      temperature: 'hot',
      status: 'Em Negociação',
      createdAt: nowISO()
    }
  ],
  pixConfig: {
    pixKey: 'financeiro@suaempresa.com.br',
    merchantName: 'SUA EMPRESA TECH',
    merchantCity: 'SAO PAULO'
  },
  catalog: [
    {
      id: 'prd-1',
      name: 'Plano Starter Mensal',
      category: 'Assinaturas',
      price: 97.0,
      promoPrice: 87.0,
      stock: 'Disponível',
      imageUrl: '',
      checkoutUrl: '',
      active: true,
      description: 'Até 2.000 mensagens/mês + Widget Web + Base RAG com 20 documentos.'
    },
    {
      id: 'prd-2',
      name: 'Plano Pro Omnichannel (Mais Vendido)',
      category: 'Assinaturas',
      price: 247.0,
      promoPrice: 197.0,
      stock: 'Últimas vagas com bônus!',
      imageUrl: '',
      checkoutUrl: '',
      active: true,
      description: 'WhatsApp + Instagram + Telegram + Widget + CRM de Leads + 15.000 msgs/mês.'
    },
    {
      id: 'prd-3',
      name: 'Plano Enterprise + Implantação VIP',
      category: 'Enterprise',
      price: 597.0,
      promoPrice: 497.0,
      stock: 'Disponível',
      imageUrl: '',
      checkoutUrl: '',
      active: true,
      description: 'Mensagens ilimitadas, API dedicada, SLA 99,9% e consultoria exclusiva.'
    }
  ],
  campaigns: [
    {
      id: 'cmp-1',
      name: 'Oferta Relâmpago Leads Quentes',
      channel: 'whatsapp',
      messageTemplate: 'Olá {{nome}}! Liberamos uma condição especial na {{empresa}} com 20% OFF no PIX hoje. Quer receber o link?',
      delaySeconds: 3,
      status: 'draft',
      scheduledFor: '',
      sentCount: 0,
      failedCount: 0,
      totalTargets: 2,
      createdAt: nowISO()
    }
  ],
  coupons: [
    {
      id: 'cpn-1',
      code: 'VIP10',
      type: 'percent', // 'percent' | 'fixed'
      value: 10,
      minOrder: 0,
      maxUses: 500,
      usesCount: 3,
      active: true,
      description: '10% de desconto especial para fechamento rápido no PIX'
    },
    {
      id: 'cpn-2',
      code: 'BEMVINDO20',
      type: 'fixed',
      value: 20,
      minOrder: 120,
      maxUses: 200,
      usesCount: 1,
      active: true,
      description: 'R$ 20,00 OFF na primeira compra acima de R$ 120'
    }
  ],
  orders: [
    {
      id: 'ord-demo-1',
      number: '1001',
      customerName: 'Roberto Almeida',
      customerPhone: '5521987651122',
      channel: 'whatsapp',
      fulfillment: 'delivery',
      address: 'Av. Atlântica, 500 - Copacabana, RJ',
      notes: 'Pagamento via PIX confirmado',
      items: [{ id: 'prd-2', name: 'Plano Pro Omnichannel (Mais Vendido)', price: 197, qty: 1 }],
      subtotal: 197,
      discount: 0,
      couponCode: '',
      total: 197,
      status: 'paid', // 'pending_pix' | 'paid' | 'preparing' | 'shipped' | 'completed' | 'cancelled'
      pixCopyPaste: '',
      createdAt: nowISO(),
      updatedAt: nowISO()
    }
  ],
  loyaltyConfig: {
    enabled: true,
    cashbackPercent: 5,
    vipMinSpent: 500,
    rewardMessage: 'Parabéns! Você acumulou {{cashback}} de Cashback VIP para usar no seu próximo pedido conosco!'
  },
  serviceOrders: [
    {
      id: 'os-demo-1',
      osNumber: '5001',
      customerName: 'Carlos Eduardo',
      customerPhone: '5511988887777',
      deviceType: 'Notebook',
      brandModel: 'Acer Nitro 5 AN515 (Core i5 / GTX 1650)',
      serialNumber: 'SN-ACER-99281',
      accessories: 'Carregador original 135W',
      devicePassword: '',
      reportedIssue: 'Aquecendo muito em jogos e demorando para iniciar o Windows.',
      technicalReport: 'Coolers obstruídos, pasta térmica ressecada e HD mecânico lento. Recomendado upgrade SSD NVMe 500GB + higienização completa c/ pasta térmica prata.',
      partsTotal: 260,
      laborTotal: 150,
      total: 410,
      warrantyDays: 90,
      status: 'waiting_approval', // 'received' | 'diagnosing' | 'waiting_approval' | 'approved_repair' | 'ready' | 'delivered' | 'cancelled'
      createdAt: nowISO(),
      updatedAt: nowISO()
    }
  ],
  memories: [
    {
      id: 'mem-1',
      fact: 'Aceitamos PIX com liberação imediata (20% OFF no anual) e cartão em até 12x.',
      createdAt: nowISO()
    },
    {
      id: 'mem-2',
      fact: 'Todos os novos clientes têm direito a 7 dias de teste gratuito e suporte em português.',
      createdAt: nowISO()
    }
  ],
  humanProfile: {
    replaceHumanMode: true,
    attendantName: 'Sofia',
    attendantRole: 'Consultora de Atendimento & Vendas',
    businessNiche: 'Produtos, Serviços & Atendimento Digital',
    contactPhone: '(11) 99999-0000',
    address: 'Av. Paulista, 1000 — São Paulo/SP (Atendemos todo o Brasil)',
    businessHoursText: 'Segunda a Sexta das 08h30 às 18h30 (Atendimento 24h)',
    work24h: true,
    paymentMethods: 'PIX com desconto à vista, Cartão em até 12x e Boleto',
    deliveryAndWarranty: 'Entrega/ativação imediata e 7 dias de garantia total',
    maxDiscountPercent: 10,
    tone: 'friendly', // 'friendly' | 'closer' | 'formal'
    welcomeMessage: '{{saudacao}}, {{cliente}}! Seja muito bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}, como posso ajudar você hoje?',
    afterHoursMessage: 'Olá, {{cliente}}! Mesmo fora do expediente comercial tradicional, estou de plantão aqui na **{{empresa}}** para resolver tudo e fechar seu pedido agora mesmo! ',
    followUpMessage: 'Oi, {{cliente}}, tudo bem? Aqui é {{atendente}} da **{{empresa}}**. Vi que conversamos há pouco — ficou alguma dúvida para a gente finalizar hoje com condição especial?',
    postSaleMessage: 'Pagamento confirmado, {{cliente}}! Muito obrigado pela confiança na **{{empresa}}**! Já estou liberando tudo para você agora mesmo!',
    farewellMessage: 'Por nada, {{cliente}}! Foi um prazer atender você! Qualquer coisa que precisar, {{atendente}} e toda a equipe da **{{empresa}}** estamos por aqui!',
    fallbackHumanReply: '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, da **{{empresa}}**! Como posso te ajudar agora?\n\n[1] Ver **produtos, planos e valores**\n[2] Tirar uma **dúvida rápida**\n[3] **Agendar horário** ou pedir **PIX com desconto**',
    objectionScripts: {
      tooExpensive: 'Entendo perfeitamente, {{cliente}}! Mas o retorno que você tem logo nos primeiros dias já supera esse valor! E para você fechar hoje aqui na **{{empresa}}**, consigo liberar **10% OFF especial no PIX** ou parcelamento em até 12x. Vamos aproveitar?',
      willThink: 'Claro, {{cliente}}, pensar com calma é ótimo! Só lembrando que nossa condição promocional + 7 dias de garantia total estão liberados hoje. Ficou alguma dúvida específica que eu possa tirar agora?',
      trustWarranty: 'Pode ficar 100% seguro(a), {{cliente}}! Na **{{empresa}}** você tem garantia incondicional de 7 dias e suporte direto comigo ({{atendente}})!'
    }
  },
  specificMessages: [
    {
      id: 'spc-1',
      title: 'Consulta de Entrega / Frete / Prazo',
      triggers: 'frete, entrega, envio, prazo de entrega, demora quanto tempo',
      reply: ' Aqui na **{{empresa}}**, nossa entrega/liberação é super rápida: {{horario}}! Para pedidos digitais a liberação é **imediata após o PIX**, e para envios físicos enviamos código de rastreio no mesmo dia!',
      active: true
    },
    {
      id: 'spc-2',
      title: 'Pedido de Cupom / Promoção do Dia',
      triggers: 'cupom, promocao, oferta do dia, brinde',
      reply: ' Que sorte você perguntar, {{cliente}}! Aqui é {{atendente}} e consigo aplicar o cupom **VIP10** para te dar desconto exclusivo fechando agora com a **{{empresa}}**! Qual item você gostou mais?',
      active: true
    },
    {
      id: 'spc-3',
      title: 'Teste Grátis / Demonstração',
      triggers: 'teste gratis, testar gratis, demonstracao, como funciona na pratica',
      reply: ' Na **{{empresa}}** você pode testar por **7 dias grátis** com garantia total! Me diga seu melhor **e-mail** e **WhatsApp** que eu ({{atendente}}) já libero para você!',
      active: true
    }
  ],
  appointments: [
    {
      id: 'apt-1',
      customerName: 'Mariana Costa',
      slot: 'Amanhã às 15:00',
      notes: 'Apresentação comercial agendada automaticamente pela atendente virtual',
      status: 'Confirmado pelo Bot',
      createdAt: nowISO()
    }
  ],
  manychatFlows: [
    {
      id: 'mc-1',
      name: ' Funil Reels/Post "EU QUERO" (Estilo ManyChat)',
      active: true,
      channels: ['instagram', 'whatsapp', 'telegram', 'widget'],
      matchType: 'contains',
      triggerKeywords: ['eu quero', 'quero saber', 'link'],
      publicCommentReply: 'Acabei de te chamar no Direct com o link exclusivo, {{cliente}}! ',
      runsCount: 18,
      steps: [
        {
          id: 'st-1',
          type: 'tag',
          tag: 'Lead_Quente_ManyChat'
        },
        {
          id: 'st-2',
          type: 'message',
          text: 'Oi, {{cliente}}! Aqui é {{atendente}} da **{{empresa}}**! Vi seu interesse e separei nossa condição VIP!\n\nEscolha uma opção abaixo digitando o assunto:',
          buttons: ['Ver Planos e Preços', 'Quero Pagar no PIX c/ Desconto', 'Agendar Horário']
        }
      ]
    },
    {
      id: 'mc-2',
      name: ' Funil Palavra-Chave "VIP" -> Oferta Relâmpago',
      active: true,
      channels: ['all'],
      matchType: 'contains',
      triggerKeywords: ['vip', 'lista vip'],
      publicCommentReply: 'Você entrou para a Lista VIP! Olha seu Direct! ',
      runsCount: 7,
      steps: [
        { id: 'st-2a', type: 'tag', tag: 'Cliente_VIP' },
        {
          id: 'st-2b',
          type: 'message',
          text: ' Parabéns, {{cliente}}! Você desbloqueou o atendimento prioritário da **{{empresa}}** com até 10% OFF no PIX! Digite **"quero comprar"** para eu gerar seu PIX agora mesmo!'
        }
      ]
    }
  ],
  widget: {
    autoReplyEnabled: true,
    title: 'Atendimento Inteligente',
    subtitle: 'Online agora • Resposta em segundos',
    primaryColor: '#6366f1',
    position: 'right',
    avatar: 'Bot',
    personaId: 'sales-closer',
    welcomeMessage: 'Olá! Bem-vindo! Como posso ajudar você hoje? Pergunte sobre nossos planos, suporte ou agende uma demonstração!',
    quickReplies: [
      'Ver planos e preços',
      'Como funciona o teste grátis?',
      'Falar com atendente humano'
    ],
    proactiveBubble: 'Posso tirar uma dúvida rápida?'
  },
  channels: {
    whatsappQr: {
      autoReplyEnabled: true,
      ignoreGroups: true,
      replyMode: 'all', // 'all' | 'keyword_prefix' | 'whitelist'
      triggerKeyword: '#bot',
      allowedNumbers: '',
      blockedNumbers: '',
      personaId: 'sales-closer',
      typingDelayMs: 1200
    },
    telegram: {
      enabled: true,
      autoReplyEnabled: true,
      botToken: '',
      personaId: 'sales-closer',
      botUsername: ''
    },
    instagram: {
      enabled: true,
      autoReplyEnabled: true,
      replyComments: true,
      replyStoryMentions: true,
      storyReplyText: 'Uau, obrigado por nos marcar no seu Story! Se tiver qualquer dúvida sobre nossos planos ou produtos, é só chamar aqui!',
      commentTriggers: [
        {
          id: 'ig-trg-1',
          keyword: 'EU QUERO',
          publicReply: 'Te enviei todas as informações no seu Direct agora mesmo! ',
          dmReply: 'Olá! Vi seu comentário **"EU QUERO"** no post! Nossos planos começam em R$ 97/mês com 7 dias de teste grátis! Deseja receber o link de ativação agora?'
        },
        {
          id: 'ig-trg-2',
          keyword: 'PREÇO',
          publicReply: 'Acabei de mandar os valores completos no seu Direct! ',
          dmReply: 'Olá! Passando para te enviar nossa tabela oficial: Starter (R$ 97), Pro (R$ 247) e Enterprise (R$ 597). Qual se encaixa melhor para você?'
        }
      ],
      verifyToken: 'omnibot_ig_2026',
      accessToken: '',
      igAccountId: '',
      username: '@suaempresa',
      personaId: 'sales-closer'
    },
    whatsapp: {
      enabled: false,
      verifyToken: 'omnibot_verify_2026',
      accessToken: '',
      phoneNumberId: '',
      evolutionApiUrl: '',
      evolutionApiKey: '',
      evolutionInstance: '',
      personaId: 'sales-closer'
    },
    discord: {
      enabled: false,
      webhookUrl: '',
      botToken: '',
      personaId: 'omnibot'
    }
  },
  storeConfig: structuredClone(STORE_MENU_PRESETS.full_pro),
  analytics: {
    totalMessages: 14,
    ragHits: 6,
    tokensEstimated: 3420,
    byProvider: {
      local: 14,
      gemini: 0,
      openai: 0,
      groq: 0,
      anthropic: 0,
      ollama: 0
    },
    byChannel: {
      studio: 11,
      widget: 3,
      whatsapp: 0,
      instagram: 0,
      telegram: 0,
      discord: 0
    }
  },
  botLogs: [
    {
      id: 'log-init-1',
      channel: 'widget',
      customerName: 'Mariana Costa',
      incomingText: 'Gostaria de saber quais são os planos disponíveis',
      botReply: 'Nosso Plano Pro (R$ 247/mês) inclui WhatsApp, Instagram, Telegram e Widget!',
      createdAt: nowISO()
    }
  ]
};

const dbCacheMap = new Map();
let registryCache = null;
const pendingDbTimers = new Map();
const activeWritesMap = new Map();
let pendingRegistryTimer = null;

async function writeJsonAtomicAsync(targetPath, dataObj) {
  const prev = activeWritesMap.get(targetPath) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const payload = JSON.stringify(dataObj, null, 2);
      const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
      try {
        await fs.promises.writeFile(tmpPath, payload, 'utf-8');
        await fs.promises.rename(tmpPath, targetPath);
      } catch {
        // Fallback seguro no Windows caso rename colida com antivírus/lock momentâneo (EPERM/EBUSY)
        await fs.promises.writeFile(targetPath, payload, 'utf-8').catch(() => {});
        await fs.promises.unlink(tmpPath).catch(() => {});
      }
    });
  activeWritesMap.set(targetPath, next);
  return next;
}

function writeJsonAtomicSync(targetPath, dataObj) {
  const payload = JSON.stringify(dataObj, null, 2);
  const tmpPath = `${targetPath}.${process.pid}.sync.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload, 'utf-8');
    fs.renameSync(tmpPath, targetPath);
  } catch {
    try {
      fs.writeFileSync(targetPath, payload, 'utf-8');
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
  }
}

export function flushAllDbsSync() {
  for (const [cid, timer] of pendingDbTimers.entries()) {
    clearTimeout(timer);
    pendingDbTimers.delete(cid);
    const db = dbCacheMap.get(cid);
    if (db) {
      writeJsonAtomicSync(getCompanyFilePath(cid), db);
    }
  }
  if (pendingRegistryTimer) {
    clearTimeout(pendingRegistryTimer);
    pendingRegistryTimer = null;
    if (registryCache) {
      writeJsonAtomicSync(REGISTRY_PATH, registryCache);
    }
  }
}

process.on('exit', () => {
  flushAllDbsSync();
});

function sanitizeCompanyId(id = '') {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '') || 'comp-main';
}

function getCompanyFilePath(companyId) {
  const cleanId = sanitizeCompanyId(companyId);
  if (cleanId === 'comp-main') return DB_PATH;
  return path.join(COMPANIES_DIR, `${cleanId}.json`);
}

function hydrateCompanyDb(parsed = {}) {
  const base = structuredClone(DEFAULT_DB);
  return {
    ...base,
    ...parsed,
    settings: {
      ...base.settings,
      ...(parsed.settings || {}),
      providers: {
        ...base.settings.providers,
        ...(parsed.settings?.providers || {})
      }
    },
    widget: { ...base.widget, ...(parsed.widget || {}) },
    channels: {
      ...base.channels,
      ...(parsed.channels || {}),
      whatsappQr: { ...base.channels.whatsappQr, ...(parsed.channels?.whatsappQr || {}) },
      instagram: { ...base.channels.instagram, ...(parsed.channels?.instagram || {}) },
      telegram: { ...base.channels.telegram, ...(parsed.channels?.telegram || {}) },
      whatsapp: { ...base.channels.whatsapp, ...(parsed.channels?.whatsapp || {}) },
      discord: { ...base.channels.discord, ...(parsed.channels?.discord || {}) }
    },
    analytics: {
      ...base.analytics,
      ...(parsed.analytics || {}),
      byChannel: { ...base.analytics.byChannel, ...(parsed.analytics?.byChannel || {}) }
    },
    pixConfig: { ...base.pixConfig, ...(parsed.pixConfig || {}) },
    categories: Array.isArray(parsed.categories)
      ? parsed.categories
      : Array.from(new Set((parsed.catalog ?? base.catalog).map(p => p.category || 'Geral'))),
    catalog: parsed.catalog ?? base.catalog,
    campaigns: parsed.campaigns ?? base.campaigns,
    coupons: parsed.coupons ?? base.coupons,
    orders: parsed.orders ?? base.orders,
    loyaltyConfig: {
      ...base.loyaltyConfig,
      ...(parsed.loyaltyConfig || {})
    },
    serviceOrders: parsed.serviceOrders ?? base.serviceOrders,
    memories: parsed.memories ?? base.memories,
    humanProfile: {
      ...base.humanProfile,
      ...(parsed.humanProfile || {}),
      objectionScripts: {
        ...base.humanProfile.objectionScripts,
        ...(parsed.humanProfile?.objectionScripts || {})
      }
    },
    specificMessages: parsed.specificMessages ?? base.specificMessages,
    bookingConfig: {
      ...DEFAULT_BOOKING_CONFIG,
      ...(parsed.bookingConfig || {})
    },
    storeConfig: {
      ...base.storeConfig,
      ...(parsed.storeConfig || {}),
      menuLabels: {
        ...base.storeConfig.menuLabels,
        ...(parsed.storeConfig?.menuLabels || {})
      },
      enabledMenus: {
        ...ALL_MENU_DEFAULT,
        ...(parsed.storeConfig?.enabledMenus || {}),
        settings: true
      },
      operations: {
        ...base.storeConfig.operations,
        ...(parsed.storeConfig?.operations || {})
      }
    },
    appointments: parsed.appointments ?? base.appointments,
    manychatFlows: parsed.manychatFlows ?? base.manychatFlows,
    botLogs: parsed.botLogs ?? base.botLogs
  };
}

function saveRegistry() {
  if (!registryCache) return;
  if (pendingRegistryTimer) clearTimeout(pendingRegistryTimer);
  pendingRegistryTimer = setTimeout(() => {
    pendingRegistryTimer = null;
    if (registryCache) {
      writeJsonAtomicAsync(REGISTRY_PATH, registryCache);
    }
  }, 150);
}

export function getRegistry() {
  if (registryCache) return registryCache;

  if (fs.existsSync(REGISTRY_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf-8'));
      if (parsed && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
        registryCache = parsed;
        return registryCache;
      }
    } catch (err) {
      console.error('Aviso ao ler companies-registry.json:', err.message);
    }
  }

  // Inicializa registro com a empresa principal existente em omnibot-db.json
  let mainName = DEFAULT_DB.settings.companyName;
  let mainNiche = DEFAULT_DB.humanProfile.businessNiche;
  if (fs.existsSync(DB_PATH)) {
    try {
      const rawMain = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
      mainName = rawMain?.settings?.companyName || mainName;
      mainNiche = rawMain?.humanProfile?.businessNiche || mainNiche;
    } catch {}
  }

  registryCache = {
    activeCompanyId: 'comp-main',
    companies: [
      {
        id: 'comp-main',
        name: mainName,
        niche: mainNiche,
        color: '#10b981',
        createdAt: nowISO()
      }
    ]
  };
  saveRegistry();
  return registryCache;
}

export function getActiveCompanyId() {
  const reg = getRegistry();
  const exists = reg.companies.some(c => c.id === reg.activeCompanyId);
  if (!exists && reg.companies.length > 0) {
    reg.activeCompanyId = reg.companies[0].id;
    saveRegistry();
  }
  return reg.activeCompanyId || 'comp-main';
}

export function setActiveCompanyId(companyId) {
  const reg = getRegistry();
  const target = reg.companies.find(c => c.id === companyId);
  if (!target) {
    throw new Error('Empresa não encontrada.');
  }
  reg.activeCompanyId = target.id;
  saveRegistry();
  return target.id;
}

export function getDb(companyId = null) {
  const targetId = sanitizeCompanyId(companyId || getActiveCompanyId());
  if (dbCacheMap.has(targetId)) {
    return dbCacheMap.get(targetId);
  }

  const filePath = getCompanyFilePath(targetId);
  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const hydrated = hydrateCompanyDb(JSON.parse(raw));
      hydrated.companyId = targetId;
      dbCacheMap.set(targetId, hydrated);
      return hydrated;
    } catch (err) {
      console.error(`Erro ao ler banco da empresa ${targetId}, usando padrão:`, err.message);
    }
  }

  const fresh = structuredClone(DEFAULT_DB);
  fresh.companyId = targetId;
  dbCacheMap.set(targetId, fresh);
  saveDb(targetId);
  return fresh;
}

export function saveDb(companyId = null) {
  const targetId = sanitizeCompanyId(companyId || getActiveCompanyId());
  const db = dbCacheMap.get(targetId);
  if (!db) return;

  // Mantém metadados sincronizados no registro global de empresas em memória
  const reg = getRegistry();
  const entry = reg.companies.find(c => c.id === targetId);
  if (entry) {
    const nextName = db.settings?.companyName || entry.name;
    const nextNiche = db.humanProfile?.businessNiche || entry.niche;
    if (entry.name !== nextName || entry.niche !== nextNiche) {
      entry.name = nextName;
      entry.niche = nextNiche;
      saveRegistry();
    }
  }

  // Debounce assíncrono (200ms) por empresa para eliminar travamento de Event Loop e EPERM no Windows
  if (pendingDbTimers.has(targetId)) {
    clearTimeout(pendingDbTimers.get(targetId));
  }
  const timer = setTimeout(() => {
    pendingDbTimers.delete(targetId);
    const latestDb = dbCacheMap.get(targetId);
    if (latestDb) {
      writeJsonAtomicAsync(getCompanyFilePath(targetId), latestDb);
    }
  }, 200);
  pendingDbTimers.set(targetId, timer);
}

export function resetDb(newData = null, companyId = null) {
  const targetId = sanitizeCompanyId(companyId || getActiveCompanyId());
  const next = newData ? hydrateCompanyDb(newData) : structuredClone(DEFAULT_DB);
  next.companyId = targetId;
  dbCacheMap.set(targetId, next);
  saveDb(targetId);
  return next;
}

export function listCompanies() {
  const reg = getRegistry();
  return reg.companies.map(entry => {
    const cdb = getDb(entry.id);
    return {
      id: entry.id,
      name: cdb.settings?.companyName || entry.name,
      niche: cdb.humanProfile?.businessNiche || entry.niche || 'Geral',
      attendantName: cdb.humanProfile?.attendantName || 'Sofia',
      tone: cdb.humanProfile?.tone || 'closer',
      color: entry.color || '#10b981',
      autoReply: cdb.settings?.globalAutoReply !== false,
      activeProvider: cdb.settings?.activeProvider || 'local',
      pixKey: cdb.pixConfig?.pixKey || '',
      productsCount: (cdb.catalog || []).filter(p => p.active !== false).length,
      ordersCount: (cdb.orders || []).filter(o => o.status !== 'cancelled').length,
      leadsCount: (cdb.leads || []).length,
      inboxCount: (cdb.inbox || []).length,
      unreadCount: (cdb.inbox || []).reduce((acc, t) => acc + (t.unread || 0), 0),
      hasAgenda:
        cdb.storeConfig?.enabledMenus?.agenda !== false && cdb.bookingConfig?.enabled !== false,
      hasOrders: cdb.storeConfig?.enabledMenus?.orders !== false,
      hasTechOs: Boolean(cdb.storeConfig?.enabledMenus?.tech_os),
      presetId: cdb.storeConfig?.presetId || 'full_pro',
      salesLabel: cdb.storeConfig?.menuLabels?.sales || 'Catálogo & PIX',
      ordersLabel: cdb.storeConfig?.menuLabels?.orders || 'Pedidos & PDV',
      techOsLabel: cdb.storeConfig?.menuLabels?.tech_os || 'Assistência / OS',
      agendaLabel: cdb.storeConfig?.menuLabels?.agenda || 'Agenda',
      createdAt: entry.createdAt
    };
  });
}

export function createCompany({
  name = 'Nova Empresa',
  templateId = 'loja',
  attendantName = '',
  businessNiche = '',
  pixKey = '',
  merchantCity = 'SAO PAULO',
  color = '',
  switchActive = true
} = {}) {
  const reg = getRegistry();
  const id = `comp-${Date.now()}`;
  const tpl = COMPANY_NICHE_TEMPLATES[templateId] || COMPANY_NICHE_TEMPLATES.loja;
  const cleanName = String(name || 'Nova Empresa').trim() || 'Nova Empresa';
  const att = String(attendantName || tpl.attendantName || 'Sofia').trim();
  const niche = String(businessNiche || tpl.businessNiche || 'Comércio & Serviços').trim();

  const fresh = structuredClone(DEFAULT_DB);
  fresh.companyId = id;

  // Herda chaves de API da empresa principal (se já configuradas) para facilitar uso imediato
  const mainDb = getDb('comp-main');
  if (mainDb?.settings?.providers) {
    fresh.settings.providers = structuredClone(mainDb.settings.providers);
    fresh.settings.activeProvider = mainDb.settings.activeProvider || 'local';
    fresh.settings.activeModel = mainDb.settings.activeModel || 'omnibot-smart-v1';
  }

  fresh.settings.companyName = cleanName;
  fresh.settings.botName = `${att} • ${cleanName}`;
  fresh.settings.globalAutoReply = true;

  fresh.pixConfig = {
    pixKey: String(pixKey || '').trim() || 'financeiro@suaempresa.com.br',
    merchantName: cleanName.slice(0, 25).toUpperCase(),
    merchantCity: String(merchantCity || 'SAO PAULO').trim().slice(0, 15).toUpperCase()
  };

  fresh.humanProfile = {
    ...fresh.humanProfile,
    replaceHumanMode: true,
    attendantName: att,
    attendantRole: tpl.attendantRole || 'Consultora de Vendas',
    businessNiche: niche,
    tone: tpl.tone || 'closer',
    paymentMethods: tpl.paymentMethods || fresh.humanProfile.paymentMethods,
    deliveryAndWarranty: tpl.deliveryAndWarranty || fresh.humanProfile.deliveryAndWarranty,
    maxDiscountPercent: tpl.maxDiscountPercent ?? 10,
    welcomeMessage: tpl.welcomeMessage || fresh.humanProfile.welcomeMessage
  };

  fresh.storeConfig = tpl.storeConfig
    ? structuredClone({
        ...STORE_MENU_PRESETS.full_pro,
        ...tpl.storeConfig,
        enabledMenus: {
          ...ALL_MENU_DEFAULT,
          ...(tpl.storeConfig.enabledMenus || {}),
          settings: true
        }
      })
    : structuredClone(STORE_MENU_PRESETS.full_pro);

  const shouldEnableBooking =
    tpl.bookingConfig?.enabled !== undefined
      ? Boolean(tpl.bookingConfig.enabled)
      : fresh.storeConfig.enabledMenus.agenda !== false;

  fresh.bookingConfig = tpl.bookingConfig
    ? structuredClone({ ...DEFAULT_BOOKING_CONFIG, ...tpl.bookingConfig, enabled: shouldEnableBooking })
    : structuredClone({
        ...DEFAULT_BOOKING_CONFIG,
        enabled: shouldEnableBooking,
        professionals: [{ id: 'prof-1', name: att, specialty: niche }]
      });

  fresh.categories = Array.isArray(tpl.categories)
    ? [...tpl.categories]
    : ['Destaques', 'Produtos', 'Serviços'];

  fresh.catalog = structuredClone(tpl.catalog || []).map((item, idx) => ({
    ...item,
    id: `prd-${Date.now()}-${idx}`
  }));

  fresh.specificMessages = structuredClone(tpl.specificMessages || []).map((sm, idx) => ({
    ...sm,
    id: `spc-${Date.now()}-${idx}`
  }));

  fresh.widget = {
    ...fresh.widget,
    primaryColor: color || tpl.color || '#10b981',
    title: `${cleanName} • Atendimento`,
    welcomeMessage: `Olá! Bem-vindo(a) à ${cleanName}! Aqui é ${att}, como posso ajudar você hoje?`
  };

  // Canais, conversas e CRM limpos e isolados para a nova empresa
  fresh.channels.telegram.botToken = '';
  fresh.channels.telegram.botUsername = '';
  fresh.channels.instagram.accessToken = '';
  fresh.channels.instagram.username = `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'empresa'}`;
  fresh.channels.whatsapp.accessToken = '';
  fresh.channels.discord.webhookUrl = '';

  fresh.inbox = [];
  fresh.leads = [];
  fresh.appointments = [];
  fresh.orders = [];
  fresh.serviceOrders = [];
  fresh.coupons = Array.isArray(tpl.coupons)
    ? structuredClone(tpl.coupons)
    : structuredClone(DEFAULT_DB.coupons);
  fresh.campaigns = [];
  fresh.botLogs = [];
  fresh.conversations = [
    {
      id: `conv-${Date.now()}`,
      title: `Boas-vindas — ${cleanName}`,
      folderId: 'fld-sales',
      pinned: true,
      personaId: 'sales-closer',
      provider: fresh.settings.activeProvider,
      model: fresh.settings.activeModel,
      createdAt: nowISO(),
      updatedAt: nowISO(),
      messages: [
        {
          id: `msg-${Date.now()}-init`,
          role: 'assistant',
          content: `### Empresa **${cleanName}** configurada com sucesso!\n\n- **Nicho:** ${niche}\n- **Atendente Closer:** ${att}\n- **Itens no Catálogo:** ${fresh.catalog.length}\n\nVocê já pode personalizar seus produtos em **Vendas & PIX**, conectar um **WhatsApp QR exclusivo** para esta empresa e testar a conversão aqui mesmo!`,
          provider: 'local',
          model: 'omnibot-smart-v1',
          createdAt: nowISO()
        }
      ]
    }
  ];

  reg.companies.push({
    id,
    name: cleanName,
    niche,
    color: color || tpl.color || '#10b981',
    createdAt: nowISO()
  });

  if (switchActive) {
    reg.activeCompanyId = id;
  }
  saveRegistry();

  dbCacheMap.set(id, fresh);
  saveDb(id);
  return fresh;
}

export function deleteCompany(companyId) {
  const reg = getRegistry();
  const cleanId = sanitizeCompanyId(companyId);
  if (reg.companies.length <= 1) {
    throw new Error('É necessário manter pelo menos 1 empresa cadastrada no sistema.');
  }
  const idx = reg.companies.findIndex(c => c.id === cleanId);
  if (idx === -1) {
    throw new Error('Empresa não encontrada.');
  }

  reg.companies.splice(idx, 1);
  if (reg.activeCompanyId === cleanId) {
    reg.activeCompanyId = reg.companies[0].id;
  }
  saveRegistry();

  dbCacheMap.delete(cleanId);
  const filePath = getCompanyFilePath(cleanId);
  if (cleanId !== 'comp-main' && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {}
  }
  return reg.activeCompanyId;
}
