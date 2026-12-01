# 🤖 OmniBot Studio — Plataforma Supercompleta de ChatBot & IA

Uma plataforma **all-in-one** desenvolvida em **Node.js + Express + React + Vite + Tailwind CSS**, reunindo em um só sistema:

1. **💬 Chat Studio (Estilo ChatGPT / Claude)**:
   - Múltiplas conversas, organização por **Pastas**, conversas fixadas (`📌`), renomeação e **busca global instantânea**.
   - Renderização rica em **Markdown**, tabelas, **Equações Matemáticas LaTeX (KaTeX)** e **Diagramas Visuais Mermaid** (com download em SVG).
   - **⚡ Canvas Live Preview**: Qualquer código `HTML/CSS/JS` gerado pode ser aberto, testado e editado ao vivo lado a lado em modo Desktop ou Mobile!
   - **🎙️ Comando de Voz Completo**: Microfone integrado (Speech-to-Text `pt-BR`) e leitura natural das respostas em voz alta (TTS).
   - **📎 Upload Multimodal**: Anexe arquivos **PDF, CSV, TXT, MD, JSON, Código** e **Imagens** (ou cole com `Ctrl+V`).
   - **📥 Exportação Completa**: Exporte qualquer conversa em **Markdown (`.md`)**, **PDF / Impressão**, **JSON** ou **TXT**.

2. **🧠 Multi-Provedor de IA Configurável na Tela**:
   - **⚡ Motor Inteligente Local (Padrão)**: Funciona **imediatamente sem precisar de chave de API**, integrado à Base de Conhecimento (RAG), cálculos, análises de CSV e geração de apps no Canvas!
   - **✨ Google Gemini** (`gemini-2.5-flash`, `gemini-2.5-pro`) com suporte a Visão Multimodal.
   - **🟢 OpenAI** (`gpt-4o`, `gpt-4o-mini`, `o3-mini`) com suporte a Visão.
   - **🚀 Groq** (`llama-3.3-70b-versatile`) para respostas ultrarrápidas.
   - **🟣 Anthropic Claude** (`claude-3-5-sonnet-latest`).
   - **🦙 Ollama Local (100% Offline)** com botão detector automático dos modelos instalados no seu PC!

3. **🤖 Agentes / Personas Customizáveis & Biblioteca de Prompts (`/`)**:
   - 8 especialistas pré-configurados + criador de novos Agentes com Avatar, Temperatura, System Prompt e acesso individual ao RAG.
   - Digite `/` no chat para acionar prompts rápidos prontos (`/app`, `/fluxograma`, `/vendas`, `/analisar`, etc.).

4. **📚 Base de Conhecimento (RAG BM25) & Regras de Automação Comercial**:
   - Importe PDFs, planilhas CSV e textos para treinar o ChatBot sobre sua empresa, produtos e preços.
   - Simulador de relevância BM25 em tempo real + gatilhos de transbordo humano.

5. **🛎️ Central Comercial Omnichannel (Live Inbox) + CRM de Leads**:
   - Acompanhe conversas vindas do **Widget do Site**, **WhatsApp**, **Telegram** e **Discord**.
   - **Human Takeover**: Assuma a conversa como atendente humano com 1 clique e devolva para a IA quando quiser.
   - **Captura Automática de Leads**: Detecta e-mails e telefones nas conversas e salva no CRM (exportável em `.csv`).

6. **🌐 Construtor de Widget Flutuante para Sites + Canais + Modo Desktop Windows**:
   - Personalize cores, avatar e mensagens e copie 1 linha `<script>` para qualquer site!
   - Conecte um Bot real do **Telegram** colando o Token do `@BotFather`, **WhatsApp Cloud API**, **Discord Webhook** ou **API REST** (`/api/v1/external/chat`).

---

## 🚀 Como Iniciar

### Opção 1 — Atalhos Rápidos no Windows (2 cliques)
- **`Iniciar-ChatBot-Desktop.bat`**: Abre o OmniBot Studio como um **Aplicativo Desktop nativo** no Windows!
- **`Iniciar-ChatBot-Web.bat`**: Inicia o servidor de desenvolvimento e abre no navegador (`http://localhost:5173`).

### Opção 2 — Via Terminal
```bash
# Modo Desenvolvimento (Backend na porta 3001 + Frontend Vite na porta 5173)
npm run dev

# Compilar para Produção e Rodar tudo na porta 3001
npm run build
npm start

# Abrir em Janela Aplicativo Desktop Windows
npm run desktop
```
