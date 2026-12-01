(function () {
  if (window.__OMNIBOT_WIDGET_LOADED__) return;
  window.__OMNIBOT_WIDGET_LOADED__ = true;

  const currentScript = document.currentScript;
  const serverUrl = (
    currentScript?.getAttribute('data-server') ||
    window.OMNIBOT_SERVER_URL ||
    'http://localhost:3001'
  ).replace(/\/$/, '');

  const sessionKey = 'omnibot_widget_session_id';
  let sessionId = localStorage.getItem(sessionKey);
  if (!sessionId) {
    sessionId = 'wid-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now();
    localStorage.setItem(sessionKey, sessionId);
  }

  const SVG_BOT = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>';
  const SVG_CLOSE = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  let cfg = {
    title: 'Atendimento Inteligente',
    subtitle: 'Online agora',
    primaryColor: '#6366f1',
    avatar: 'Bot',
    welcomeMessage: 'Olá! Como posso ajudar você hoje?',
    quickReplies: ['Ver planos e preços', 'Falar com atendente humano']
  };

  let isOpen = false;
  let renderedCount = 0;

  const host = document.createElement('div');
  host.id = 'omnibot-widget-root';
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  function renderWidget() {
    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
        .wrap { position: fixed; bottom: 22px; right: 22px; z-index: 2147483000; display: flex; flex-direction: column; align-items: flex-end; }
        .fab { width: 60px; height: 60px; border-radius: 999px; border: none; background: ${cfg.primaryColor}; color: #fff; font-size: 26px; cursor: pointer; box-shadow: 0 14px 34px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; transition: transform 0.2s; }
        .fab:hover { transform: scale(1.07); }
        .panel { width: 360px; max-width: calc(100vw - 32px); height: 490px; background: #0f172a; color: #f8fafc; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 60px rgba(0,0,0,0.5); border: 1px solid #1e293b; display: none; flex-direction: column; margin-bottom: 14px; }
        .panel.open { display: flex; }
        .hdr { background: ${cfg.primaryColor}; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; color: #fff; }
        .hdr-left { display: flex; align-items: center; gap: 10px; }
        .hdr-title { font-weight: 700; font-size: 14px; }
        .hdr-sub { font-size: 11px; opacity: 0.88; }
        .close { background: transparent; border: none; color: #fff; font-size: 18px; cursor: pointer; }
        .msgs { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; background: #090d16; }
        .msg { max-width: 82%; padding: 10px 13px; border-radius: 16px; font-size: 13px; line-height: 1.45; white-space: pre-wrap; word-wrap: break-word; }
        .msg.bot, .msg.operator { align-self: flex-start; background: #1e293b; color: #f1f5f9; border-bottom-left-radius: 4px; }
        .msg.operator { border: 1px solid #f59e0b; }
        .msg.customer { align-self: flex-end; background: ${cfg.primaryColor}; color: #fff; border-bottom-right-radius: 4px; }
        .chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 14px 10px; background: #090d16; }
        .chip { background: #1e293b; color: #a5b4fc; border: 1px solid #334155; border-radius: 999px; padding: 5px 10px; font-size: 11px; cursor: pointer; }
        .chip:hover { background: #334155; }
        .form { display: flex; gap: 8px; padding: 10px; background: #0f172a; border-top: 1px solid #1e293b; }
        .inp { flex: 1; padding: 10px 12px; border-radius: 12px; border: 1px solid #334155; background: #090d16; color: #fff; font-size: 13px; outline: none; }
        .send { background: ${cfg.primaryColor}; color: #fff; border: none; border-radius: 12px; padding: 0 14px; font-weight: 600; cursor: pointer; }
      </style>
      <div class="wrap">
        <div class="panel" id="panel">
          <div class="hdr">
            <div class="hdr-left">
              <span style="display:flex;align-items:center">${SVG_BOT}</span>
              <div>
                <div class="hdr-title">${cfg.title}</div>
                <div class="hdr-sub">${cfg.subtitle}</div>
              </div>
            </div>
            <button class="close" id="closeBtn">${SVG_CLOSE}</button>
          </div>
          <div class="msgs" id="msgs">
            <div class="msg bot">${cfg.welcomeMessage}</div>
          </div>
          <div class="chips" id="chips"></div>
          <form class="form" id="form">
            <input class="inp" id="inp" placeholder="Digite sua mensagem..." autocomplete="off" />
            <button class="send" type="submit">Enviar</button>
          </form>
        </div>
        <button class="fab" id="fab" title="Abrir Chat">${SVG_BOT}</button>
      </div>
    `;

    const panel = shadow.getElementById('panel');
    const fab = shadow.getElementById('fab');
    const closeBtn = shadow.getElementById('closeBtn');
    const chipsBox = shadow.getElementById('chips');
    const form = shadow.getElementById('form');
    const inp = shadow.getElementById('inp');

    (cfg.quickReplies || []).forEach(qr => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = qr;
      b.onclick = () => sendMessage(qr);
      chipsBox.appendChild(b);
    });

    const toggle = () => {
      isOpen = !isOpen;
      panel.classList.toggle('open', isOpen);
      if (isOpen) inp.focus();
    };
    fab.onclick = toggle;
    closeBtn.onclick = toggle;

    form.onsubmit = e => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      const t = inp.value.trim();
      inp.value = '';
      sendMessage(t);
    };
  }

  function syncMessages(messages = []) {
    const msgsEl = shadow.getElementById('msgs');
    if (!msgsEl) return;
    if (messages.length === renderedCount) return;
    renderedCount = messages.length;
    msgsEl.innerHTML = `<div class="msg bot">${cfg.welcomeMessage}</div>`;
    messages.forEach(m => {
      const div = document.createElement('div');
      div.className = 'msg ' + (m.sender || 'bot');
      div.textContent = (m.sender === 'operator' ? 'Atendente: ' : '') + m.text;
      msgsEl.appendChild(div);
    });
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  async function sendMessage(text) {
    const msgsEl = shadow.getElementById('msgs');
    const temp = document.createElement('div');
    temp.className = 'msg customer';
    temp.textContent = text;
    msgsEl.appendChild(temp);
    msgsEl.scrollTop = msgsEl.scrollHeight;

    try {
      const r = await fetch(serverUrl + '/api/widget/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, channel: 'widget', text })
      });
      const data = await r.json();
      if (data.thread?.messages) {
        syncMessages(data.thread.messages);
      }
    } catch (e) {
      const err = document.createElement('div');
      err.className = 'msg bot';
      err.textContent = 'Servidor temporariamente indisponível.';
      msgsEl.appendChild(err);
    }
  }

  async function init() {
    try {
      const r = await fetch(serverUrl + '/api/widget/config');
      const data = await r.json();
      cfg = { ...cfg, ...data };
    } catch {}
    renderWidget();

    setInterval(async () => {
      if (!isOpen) return;
      try {
        const r = await fetch(serverUrl + '/api/widget/poll/' + encodeURIComponent(sessionId));
        const data = await r.json();
        if (data.thread?.messages) syncMessages(data.thread.messages);
      } catch {}
    }, 3500);
  }

  init();
})();
