import { getDb, saveDb, getActiveCompanyId, listCompanies } from './db.js';
import { sendWhatsAppQrMessage, getWhatsAppQrState } from './whatsappQrService.js';

let schedulerInterval = null;

/**
 * Executa uma campanha de disparo (imediata ou agendada) da empresa especificada
 */
export async function executeCampaignById(campaignId, companyId = null) {
  const cid = companyId || getActiveCompanyId();
  const db = getDb(cid);
  const camp = (db.campaigns || []).find(c => c.id === campaignId);
  if (!camp || camp.status === 'running') return camp;

  camp.status = 'running';
  camp.startedAt = new Date().toISOString();
  camp.sentCount = 0;
  camp.failedCount = 0;
  saveDb(cid);

  let recipients = [];
  if (Array.isArray(camp.customNumbers) && camp.customNumbers.length > 0) {
    recipients = camp.customNumbers.map(n => ({ name: 'Cliente', contact: n }));
  } else {
    recipients = (db.leads || [])
      .filter(l => l.phone || l.email)
      .map(l => ({ name: l.name || 'Cliente', contact: l.phone || l.email }));
  }

  camp.totalTargets = recipients.length;
  saveDb(cid);

  const delayMs = Math.max(800, Number(camp.delaySeconds || 2) * 1000);
  const waConnected = getWhatsAppQrState(cid).status === 'connected';

  (async () => {
    for (const rec of recipients) {
      const personalized = String(camp.messageTemplate || '')
        .replace(/\{\{\s*nome\s*\}\}/gi, rec.name)
        .replace(/\{\{\s*empresa\s*\}\}/gi, db.settings?.companyName || 'Nossa Empresa');

      try {
        if (camp.channel === 'whatsapp' && waConnected && /\d{8,}/.test(rec.contact)) {
          await sendWhatsAppQrMessage(rec.contact, personalized, false, cid);
        } else if (camp.channel === 'discord' && db.channels?.discord?.webhookUrl) {
          await fetch(db.channels.discord.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: personalized })
          });
        }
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
      saveDb(cid);
      await new Promise(r => setTimeout(r, delayMs));
    }

    camp.status = 'completed';
    camp.completedAt = new Date().toISOString();
    saveDb(cid);
  })();

  return camp;
}

/**
 * Monitora campanhas agendadas de TODAS as empresas simultaneamente a cada 15 segundos
 */
export function startCampaignScheduler() {
  if (schedulerInterval) clearInterval(schedulerInterval);
  schedulerInterval = setInterval(() => {
    const now = Date.now();
    for (const comp of listCompanies()) {
      const db = getDb(comp.id);
      for (const camp of db.campaigns || []) {
        if (camp.status === 'scheduled' && camp.scheduledFor) {
          const targetTime = new Date(camp.scheduledFor).getTime();
          if (Number.isFinite(targetTime) && targetTime <= now) {
            executeCampaignById(camp.id, comp.id).catch(() => {});
          }
        }
      }
    }
  }, 15000);
}
