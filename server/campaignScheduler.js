import { getDb, saveDb } from './db.js';
import { sendWhatsAppQrMessage, getWhatsAppQrState } from './whatsappQrService.js';

let schedulerInterval = null;

/**
 * Executa uma campanha de disparo (imediata ou agendada) com interpolação {{nome}}
 * e intervalo anti-bloqueio inteligente!
 */
export async function executeCampaignById(campaignId) {
  const db = getDb();
  const camp = (db.campaigns || []).find(c => c.id === campaignId);
  if (!camp || camp.status === 'running') return camp;

  camp.status = 'running';
  camp.startedAt = new Date().toISOString();
  camp.sentCount = 0;
  camp.failedCount = 0;
  saveDb();

  // Seleciona destinatários (Leads do CRM filtrados ou números customizados)
  let recipients = [];
  if (Array.isArray(camp.customNumbers) && camp.customNumbers.length > 0) {
    recipients = camp.customNumbers.map(n => ({ name: 'Cliente', contact: n }));
  } else {
    recipients = (db.leads || [])
      .filter(l => l.phone || l.email)
      .map(l => ({ name: l.name || 'Cliente', contact: l.phone || l.email }));
  }

  camp.totalTargets = recipients.length;
  saveDb();

  const delayMs = Math.max(800, Number(camp.delaySeconds || 2) * 1000);
  const waConnected = getWhatsAppQrState().status === 'connected';

  // Executa em background assíncrono para não travar a requisição HTTP
  (async () => {
    for (const rec of recipients) {
      const personalized = String(camp.messageTemplate || '')
        .replace(/\{\{\s*nome\s*\}\}/gi, rec.name)
        .replace(/\{\{\s*empresa\s*\}\}/gi, db.settings?.companyName || 'Nossa Empresa');

      try {
        if (camp.channel === 'whatsapp' && waConnected && /\d{8,}/.test(rec.contact)) {
          await sendWhatsAppQrMessage(rec.contact, personalized);
        } else if (camp.channel === 'discord' && db.channels?.discord?.webhookUrl) {
          await fetch(db.channels.discord.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: personalized })
          });
        }
        // Registra também no log de automação
        if (!Array.isArray(db.botLogs)) db.botLogs = [];
        db.botLogs.unshift({
          id: `log-camp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          channel: camp.channel || 'whatsapp',
          customerName: `${rec.name} (Campanha: ${camp.name})`,
          incomingText: '[Disparo Ativo de Campanha]',
          botReply: personalized.slice(0, 200),
          createdAt: new Date().toISOString()
        });
        camp.sentCount += 1;
      } catch {
        camp.failedCount += 1;
      }
      saveDb();
      await new Promise(r => setTimeout(r, delayMs));
    }

    camp.status = 'completed';
    camp.completedAt = new Date().toISOString();
    saveDb();
  })();

  return camp;
}

/**
 * Monitora campanhas com data/hora agendada a cada 15 segundos
 */
export function startCampaignScheduler() {
  if (schedulerInterval) clearInterval(schedulerInterval);
  schedulerInterval = setInterval(() => {
    const db = getDb();
    const now = Date.now();
    for (const camp of db.campaigns || []) {
      if (camp.status === 'scheduled' && camp.scheduledFor) {
        const targetTime = new Date(camp.scheduledFor).getTime();
        if (Number.isFinite(targetTime) && targetTime <= now) {
          executeCampaignById(camp.id).catch(() => {});
        }
      }
    }
  }, 15000);
}
