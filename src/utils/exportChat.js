export function exportConversation(conversation, format = 'md', companyName = 'OmniBot Studio') {
  if (!conversation) return;
  const safeName = (conversation.title || 'conversa')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/gi, '-')
    .slice(0, 40);

  if (format === 'json') {
    const blob = new Blob([JSON.stringify(conversation, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    triggerDownload(blob, `${safeName}.json`);
    return;
  }

  if (format === 'txt') {
    const txt = conversation.messages
      .map(
        m =>
          `[${m.role === 'user' ? 'VOCÊ' : 'ASSISTENTE'} - ${new Date(
            m.createdAt
          ).toLocaleString('pt-BR')}]\n${m.content}\n`
      )
      .join('\n----------------------------------------\n\n');
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `${safeName}.txt`);
    return;
  }

  if (format === 'md') {
    const header = `# ${conversation.title}\n\n- **Exportado em:** ${new Date().toLocaleString(
      'pt-BR'
    )}\n- **Provedor/Modelo:** ${conversation.provider} / ${conversation.model}\n\n---\n\n`;
    const body = conversation.messages
      .map(
        m =>
          `### ${m.role === 'user' ? 'Você' : companyName}\n\n${m.content}\n`
      )
      .join('\n---\n\n');
    const blob = new Blob([header + body], { type: 'text/markdown;charset=utf-8' });
    triggerDownload(blob, `${safeName}.md`);
    return;
  }

  if (format === 'pdf') {
    const win = window.open('', '_blank');
    if (!win) return;
    const htmlRows = conversation.messages
      .map(
        m => `
        <div style="margin-bottom:20px;padding:16px;border-radius:12px;border:1px solid #e2e8f0;background:${
          m.role === 'user' ? '#eef2ff' : '#f8fafc'
        }">
          <div style="font-weight:700;margin-bottom:8px;color:#334155">
            ${m.role === 'user' ? 'Você' : escapeHtml(companyName)}
            <span style="font-weight:400;font-size:12px;color:#64748b;margin-left:8px">${new Date(
              m.createdAt
            ).toLocaleString('pt-BR')}</span>
          </div>
          <pre style="white-space:pre-wrap;font-family:system-ui,sans-serif;margin:0;line-height:1.5;color:#0f172a">${escapeHtml(
            m.content
          )}</pre>
        </div>`
      )
      .join('');
    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(conversation.title)}</title>
      </head>
      <body style="font-family:system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#0f172a">
        <h1 style="margin-bottom:4px">${escapeHtml(conversation.title)}</h1>
        <p style="color:#64748b;font-size:13px;margin-bottom:24px">Exportado por ${escapeHtml(
          companyName
        )} em ${new Date().toLocaleString(
          'pt-BR'
        )}</p>
        ${htmlRows}
        <script>window.onload = () => setTimeout(() => window.print(), 300);</script>
      </body>
      </html>
    `);
    win.document.close();
  }
}

function escapeHtml(str = '') {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
