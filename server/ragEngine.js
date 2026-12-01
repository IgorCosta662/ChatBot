import { extractText } from 'unpdf';

function normalizeText(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'um', 'uma', 'uns', 'umas',
  'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'com', 'sem', 'que', 'qual', 'quais',
  'como', 'onde', 'quando', 'porque', 'e', 'ou', 'mas', 'se', 'eu', 'voce', 'ele',
  'ela', 'nos', 'eles', 'me', 'te', 'se', 'meu', 'sua', 'seu', 'ser', 'estar', 'ter',
  'tem', 'sao', 'foi', 'sobre', 'mais', 'muito', 'pode', 'poderia', 'quero', 'saber'
]);

function tokenize(text) {
  return normalizeText(text)
    .split(' ')
    .filter(tok => tok.length > 1 && !STOPWORDS.has(tok));
}

/**
 * Busca semântica-léxica estilo BM25 sobre os documentos da Base de Conhecimento (RAG)
 */
export function searchKnowledgeBase(query, knowledgeItems = [], topK = 3) {
  if (!query || !knowledgeItems.length) return [];

  const queryTokens = tokenize(query);
  if (!queryTokens.length) return [];

  const docs = knowledgeItems.map(item => {
    const fullText = `${item.title} ${item.category || ''} ${item.content}`;
    const tokens = tokenize(fullText);
    const freq = {};
    for (const t of tokens) {
      freq[t] = (freq[t] || 0) + 1;
    }
    return { item, tokens, freq, len: tokens.length || 1 };
  });

  const avgdl = docs.reduce((acc, d) => acc + d.len, 0) / docs.length;
  const N = docs.length;
  const k1 = 1.5;
  const b = 0.75;

  const scored = docs.map(doc => {
    let score = 0;
    for (const q of queryTokens) {
      // Suporte a match exato ou prefixo (ex: plano -> planos)
      let tf = doc.freq[q] || 0;
      if (tf === 0 && q.length >= 4) {
        for (const [term, count] of Object.entries(doc.freq)) {
          if (term.startsWith(q.slice(0, 4)) || q.startsWith(term.slice(0, 4))) {
            tf += count * 0.65;
          }
        }
      }
      if (tf > 0) {
        const df = docs.filter(d => {
          if (d.freq[q]) return true;
          if (q.length >= 4) {
            return Object.keys(d.freq).some(t => t.startsWith(q.slice(0, 4)));
          }
          return false;
        }).length;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const num = tf * (k1 + 1);
        const den = tf + k1 * (1 - b + b * (doc.len / avgdl));
        score += idf * (num / den);
      }
    }
    return { ...doc.item, score: Number(score.toFixed(3)) };
  });

  return scored
    .filter(d => d.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Extrai texto de arquivos enviados em Base64 (PDF, CSV, TXT, MD, JSON, Código)
 */
export async function extractFileContent({ name = '', mimeType = '', base64Data = '' }) {
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');
  const lower = name.toLowerCase();

  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
    try {
      const uint8 = new Uint8Array(buffer);
      const { text } = await extractText(uint8, { mergePages: true });
      return (text || '').trim() || '[PDF sem camada de texto selecionável]';
    } catch (err) {
      return `[Aviso ao extrair PDF: ${err.message}]`;
    }
  }

  if (mimeType.startsWith('image/')) {
    return `[Imagem anexada: ${name}]`;
  }

  // Texto plano: TXT, MD, CSV, JSON, JS, PY, HTML, etc.
  return buffer.toString('utf-8').slice(0, 80000);
}

/**
 * Detecta dados de Lead (e-mail ou telefone brasileiro) automaticamente em mensagens de clientes
 */
export function detectLeadData(text = '') {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}[-\s]?\d{4}/);
  if (!emailMatch && !phoneMatch) return null;
  return {
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0] : ''
  };
}

/**
 * Análise automática de sentimento e intenção comercial da mensagem do cliente
 */
export function analyzeCustomerSentiment(text = '') {
  const lower = text.toLowerCase();
  const urgentTerms = [
    'reclama', 'cancelar', 'reembolso', 'procon', 'absurdo', 'horrivel', 'péssimo',
    'pessimo', 'travou', 'urgente', 'erro grave', 'nao funciona', 'não funciona', 'enganado'
  ];
  if (urgentTerms.some(t => lower.includes(t))) {
    return { sentiment: 'urgent', label: 'Crítico / Urgente', temperature: 'warm' };
  }

  const hotTerms = [
    'comprar', 'contratar', 'quero fechar', 'manda o pix', 'chave pix', 'pagar',
    'assinar', 'boleto', 'cartao', 'cartão', 'eu quero', 'orcamento', 'orçamento'
  ];
  if (hotTerms.some(t => lower.includes(t))) {
    return { sentiment: 'hot', label: 'Alta Intenção de Compra', temperature: 'hot' };
  }

  return { sentiment: 'positive', label: 'Normal / Consultivo', temperature: 'warm' };
}
