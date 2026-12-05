import { generatePixCharge } from './pixGenerator.js';
import { saveDb } from './db.js';

export const DEFAULT_BOOKING_CONFIG = {
  enabled: true,
  bookingLabel: 'Atendimento / Consulta', // Ex: 'Consulta', 'Horário', 'Banho & Tosa', 'Visita Técnica', 'Reserva de Mesa'
  slotDurationMinutes: 60,
  workDays: [1, 2, 3, 4, 5, 6], // 0=Dom, 1=Seg ... 6=Sáb
  startHour: '08:00',
  endHour: '18:00',
  lunchStart: '12:00',
  lunchEnd: '13:00',
  requirePixDeposit: false,
  depositAmount: 50.0,
  professionals: [
    { id: 'prof-1', name: 'Agenda Principal', specialty: 'Atendimento Geral' }
  ]
};

function normalizeSimple(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function toMinutes(hhmm = '08:00') {
  const [h, m] = String(hhmm || '08:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

function fromMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatLocalDateISO(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDatePtBr(isoDate = '') {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const wd = weekdays[dt.getDay()] || '';
  return `${d}/${m}/${y} (${wd})`;
}

/**
 * Extrai data real (YYYY-MM-DD) e horário (HH:MM) a partir de linguagem natural em português
 * Ex: "amanhã às 14h30", "sexta as 9h", "15/12 às 16:00", "hoje 10h"
 */
export function parseRequestedDateAndTime(rawText = '') {
  const lower = normalizeSimple(rawText);
  const now = new Date();
  let dateISO = null;

  // 1) Data explícita YYYY-MM-DD
  const isoMatch = lower.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    dateISO = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // 2) Data explícita DD/MM ou DD/MM/YYYY
  if (!dateISO) {
    const brMatch = lower.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (brMatch) {
      const day = Number(brMatch[1]);
      const month = Number(brMatch[2]);
      let year = brMatch[3] ? Number(brMatch[3]) : now.getFullYear();
      if (year < 100) year += 2000;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        dateISO = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
  }

  // 3) Hoje / Depois de amanhã / Amanhã
  if (!dateISO) {
    if (lower.includes('depois de amanha')) {
      const d = new Date(now);
      d.setDate(d.getDate() + 2);
      dateISO = formatLocalDateISO(d);
    } else if (lower.includes('amanha')) {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      dateISO = formatLocalDateISO(d);
    } else if (lower.includes('hoje')) {
      dateISO = formatLocalDateISO(now);
    }
  }

  // 4) Dias da semana ("segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo")
  if (!dateISO) {
    const weekdayMap = [
      { key: 'domingo', day: 0 },
      { key: 'segunda', day: 1 },
      { key: 'terca', day: 2 },
      { key: 'quarta', day: 3 },
      { key: 'quinta', day: 4 },
      { key: 'sexta', day: 5 },
      { key: 'sabado', day: 6 }
    ];
    for (const w of weekdayMap) {
      if (lower.includes(w.key)) {
        const d = new Date(now);
        let diff = (w.day - d.getDay() + 7) % 7;
        if (diff === 0) diff = 7;
        d.setDate(d.getDate() + diff);
        dateISO = formatLocalDateISO(d);
        break;
      }
    }
  }

  // Extrai horário: "14:30", "14h30", "14h", "as 9", "às 15"
  let timeHHMM = null;
  const colonOrH = lower.match(/\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\b/);
  if (colonOrH) {
    const hh = Number(colonOrH[1]);
    const mm = colonOrH[2] ? Number(colonOrH[2]) : 0;
    if (hh >= 6 && hh <= 23 && mm >= 0 && mm < 60) {
      timeHHMM = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
  } else {
    const asHour = lower.match(/\b(?:as|para as|horario)\s+(\d{1,2})\b/);
    if (asHour) {
      const hh = Number(asHour[1]);
      if (hh >= 6 && hh <= 23) {
        timeHHMM = `${String(hh).padStart(2, '0')}:00`;
      }
    }
  }

  return { dateISO, timeHHMM };
}

/**
 * Calcula todos os horários do dia e separa livres x ocupados para um profissional/empresa
 */
export function getDayScheduleSlots(db, dateISO = formatLocalDateISO(), professionalName = '') {
  const cfg = { ...DEFAULT_BOOKING_CONFIG, ...(db.bookingConfig || {}) };
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = dt.getDay();

  const workDays = Array.isArray(cfg.workDays) ? cfg.workDays : [1, 2, 3, 4, 5, 6];
  const isWorkDay = workDays.includes(dayOfWeek);

  const startMin = toMinutes(cfg.startHour || '08:00');
  const endMin = toMinutes(cfg.endHour || '18:00');
  const step = Math.max(15, Number(cfg.slotDurationMinutes || 60));
  const lunchStart = cfg.lunchStart ? toMinutes(cfg.lunchStart) : -1;
  const lunchEnd = cfg.lunchEnd ? toMinutes(cfg.lunchEnd) : -1;

  const targetProf = professionalName || cfg.professionals?.[0]?.name || 'Agenda Principal';

  const bookedSet = new Set(
    (db.appointments || [])
      .filter(a => {
        if (a.status === 'Cancelado') return false;
        if (a.date !== dateISO) return false;
        if (professionalName && a.professional && a.professional !== professionalName) return false;
        return true;
      })
      .map(a => a.time)
  );

  const allSlots = [];
  if (isWorkDay) {
    for (let cur = startMin; cur + step <= endMin; cur += step) {
      if (lunchStart >= 0 && lunchEnd > lunchStart && cur >= lunchStart && cur < lunchEnd) {
        continue;
      }
      const hhmm = fromMinutes(cur);
      allSlots.push({
        time: hhmm,
        available: !bookedSet.has(hhmm),
        professional: targetProf
      });
    }
  }

  return {
    dateISO,
    isWorkDay,
    professional: targetProf,
    allSlots,
    availableSlots: allSlots.filter(s => s.available).map(s => s.time),
    bookedSlots: allSlots.filter(s => !s.available).map(s => s.time)
  };
}

/**
 * Busca a próxima data útil que tenha horários disponíveis (hoje ou próximos 7 dias)
 */
export function findNextAvailableDaySlots(db, startFromTomorrow = false) {
  const base = new Date();
  if (startFromTomorrow) base.setDate(base.getDate() + 1);

  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = formatLocalDateISO(d);
    const info = getDayScheduleSlots(db, iso);
    if (info.availableSlots.length > 0) {
      return info;
    }
  }
  return getDayScheduleSlots(db, formatLocalDateISO(base));
}

/**
 * Identifica profissional ou serviço citado pelo cliente na mensagem
 */
function matchProfessionalAndService(db, rawText = '') {
  const lower = normalizeSimple(rawText);
  const cfg = { ...DEFAULT_BOOKING_CONFIG, ...(db.bookingConfig || {}) };
  const profs = cfg.professionals || [];

  let matchedProf = profs.find(p => {
    const pNorm = normalizeSimple(p.name);
    const words = pNorm.split(/\s+/).filter(w => w.length >= 3 && w !== 'dra' && w !== 'prof');
    return words.some(w => lower.includes(w));
  });
  if (!matchedProf) matchedProf = profs[0] || { name: 'Agenda Principal', specialty: '' };

  const activeItems = (db.catalog || []).filter(p => p.active !== false);
  const servicesFirst = [
    ...activeItems.filter(p => p.itemType === 'service'),
    ...activeItems.filter(p => p.itemType !== 'service')
  ];

  let matchedService = servicesFirst.find(s => {
    const sNorm = normalizeSimple(s.name);
    const words = sNorm.split(/\s+/).filter(w => w.length >= 4);
    return words.some(w => lower.includes(w));
  });

  return {
    professional: matchedProf.name,
    service: matchedService || servicesFirst.find(p => p.itemType === 'service') || null
  };
}

/**
 * Intercepta pedidos de Marcação de Consulta / Agendamento / Reserva / Cancelamento em qualquer empresa!
 * Verifica conflito real na agenda, sugere horários livres e gera sinal PIX se configurado.
 */
export async function tryHandleSmartBooking({
  db,
  userMessage = '',
  customerName = 'Cliente',
  customerContact = '',
  awaitingBookingSlot = false,
  onSetAwaitingSlot = null
}) {
  const cfg = { ...DEFAULT_BOOKING_CONFIG, ...(db.bookingConfig || {}) };
  if (cfg.enabled === false) return null;

  const lower = normalizeSimple(userMessage);
  const company = db.settings?.companyName || 'Nossa Empresa';
  const attendant = db.humanProfile?.attendantName || 'Sofia';
  const cleanFirst = (customerName || 'Cliente').replace(/^@/, '').split(' ')[0];
  const label = cfg.bookingLabel || 'Atendimento / Consulta';

  // 1) Cancelamento de agendamento pelo cliente
  if (
    lower.includes('cancelar agendamento') ||
    lower.includes('cancelar consulta') ||
    lower.includes('cancelar meu horario') ||
    lower.includes('desmarcar')
  ) {
    const existing = (db.appointments || []).find(
      a =>
        a.status !== 'Cancelado' &&
        (normalizeSimple(a.customerName) === normalizeSimple(customerName) ||
          (customerContact && a.customerPhone && a.customerPhone === customerContact))
    );
    if (existing) {
      existing.status = 'Cancelado';
      onSetAwaitingSlot?.(false);
      saveDb(db.companyId || null);
      return `Combinado, ${cleanFirst}! Cancelei seu agendamento de **${
        existing.serviceName || label
      }** que estava marcado para **${existing.slot}**. Quando quiser remarcar um novo horário aqui na **${company}**, é só me chamar!`;
    }
    return `Olá, ${cleanFirst}! Não localizei um horário ativo vinculado ao seu contato aqui na **${company}**. Me informe o **dia e horário** que estava marcado para eu verificar!`;
  }

  // 2) Detecta intenção de agendar / marcar consulta / reservar horário / ver agenda
  const bookingKeywords = [
    'agendar',
    'marcar consulta',
    'marcar horario',
    'marcar atendimento',
    'marcar exame',
    'marcar avaliacao',
    'marcar corte',
    'marcar banho',
    'marcar revisao',
    'marcar visita',
    'reservar mesa',
    'reservar horario',
    'horarios disponiveis',
    'horarios livres',
    'tem vaga',
    'tem horario',
    'agenda livre',
    'quero marcar'
  ];

  const nonBookingContextWords = [
    'paguei',
    'fiz o pix',
    'comprovante',
    'transferi',
    'chegou',
    'recebi',
    'ontem',
    'semana passada'
  ];
  const isNonBookingReport = nonBookingContextWords.some(w => lower.includes(w));

  const hasBookingIntent = bookingKeywords.some(k => lower.includes(k));
  const { dateISO, timeHHMM } = parseRequestedDateAndTime(userMessage);

  // Só interpreta resposta direta de data+hora (sem verbo de agendamento) quando a conversa estava aguardando escolha de horário!
  const directSlotReply = Boolean(awaitingBookingSlot && dateISO && timeHHMM && !isNonBookingReport);

  if (!hasBookingIntent && !directSlotReply) {
    return null;
  }

  const { professional, service } = matchProfessionalAndService(db, userMessage);

  // Caso A: Cliente pediu para agendar/ver horários, mas ainda NÃO informou o dia ou a hora!
  if (!dateISO || !timeHHMM) {
    onSetAwaitingSlot?.(true);
    const targetDay = dateISO
      ? getDayScheduleSlots(db, dateISO, professional)
      : findNextAvailableDaySlots(db, true);

    const previewSlots = targetDay.availableSlots.slice(0, 6);
    const profList =
      (cfg.professionals || []).length > 1
        ? `\n- **Profissionais / Áreas:** ${cfg.professionals.map(p => `${p.name} (${p.specialty})`).join(' • ')}`
        : '';

    const slotsText =
      previewSlots.length > 0
        ? `**Horários livres em ${formatDatePtBr(targetDay.dateISO)}:**\n${previewSlots
            .map(s => `• **${s}**`)
            .join('  ')}`
        : `Neste dia nossa agenda já está completa, mas temos horários livres nos próximos dias úteis!`;

    return `Com certeza, ${cleanFirst}! Aqui é ${attendant}, da **${company}**, e já consultei nossa agenda de **${label}** em tempo real!${profList}

${slotsText}

Para eu já confirmar sua reserva agora mesmo, me responda com o **dia e horário** de sua preferência (ex: *"Amanhã às ${
      previewSlots[0] || '14:00'
    }"* ou *"${formatDatePtBr(targetDay.dateISO).split(' ')[0]} às ${previewSlots[1] || '15:00'}"*)!`;
  }

  // Caso B: Cliente informou Data E Hora -> Verifica disponibilidade real para evitar conflito!
  const daySchedule = getDayScheduleSlots(db, dateISO, professional);

  if (!daySchedule.isWorkDay) {
    onSetAwaitingSlot?.(true);
    const nextFree = findNextAvailableDaySlots(db, true);
    return `Oi, ${cleanFirst}! Na data **${formatDatePtBr(
      dateISO
    )}** não temos expediente de agendamento aqui na **${company}**.

Mas temos horários livres já em **${formatDatePtBr(nextFree.dateISO)}**: ${nextFree.availableSlots
      .slice(0, 5)
      .map(s => `**${s}**`)
      .join(', ')}. Qual desses fica melhor para você?`;
  }

  // Verifica se já existe agendamento confirmado no mesmo dia + hora + profissional
  const conflict = (db.appointments || []).find(
    a =>
      a.status !== 'Cancelado' &&
      a.date === dateISO &&
      a.time === timeHHMM &&
      (!a.professional || a.professional === professional)
  );

  if (conflict) {
    onSetAwaitingSlot?.(true);
    const suggestions = daySchedule.availableSlots.slice(0, 5);
    const sugText =
      suggestions.length > 0
        ? `Nesse mesmo dia (**${formatDatePtBr(dateISO)}**) ainda tenho livres: ${suggestions
            .map(s => `**${s}**`)
            .join(', ')}.`
        : `Para esse dia a agenda lotou, mas tenho vagas no próximo dia útil!`;

    return `Puxa, ${cleanFirst}, o horário das **${timeHHMM}** em **${formatDatePtBr(
      dateISO
    )}** acabou de ser preenchido na agenda!

${sugText}
Qual desses horários posso reservar para você?`;
  }

  // Horário VAGO! Registra o agendamento completo!
  db.appointments = db.appointments || [];
  const serviceTitle = service?.name || label;
  const servicePrice = service
    ? Number(service.promoPrice > 0 ? service.promoPrice : service.price || 0)
    : 0;
  const formattedSlot = `${formatDatePtBr(dateISO)} às ${timeHHMM}`;

  const newApt = {
    id: `apt-${Date.now()}`,
    customerName,
    customerPhone: customerContact || '',
    serviceName: serviceTitle,
    professional,
    price: servicePrice,
    date: dateISO,
    time: timeHHMM,
    slot: formattedSlot,
    notes: userMessage.slice(0, 140),
    status: cfg.requirePixDeposit ? 'Aguardando Sinal PIX' : 'Confirmado pelo Bot',
    createdAt: new Date().toISOString()
  };

  db.appointments.unshift(newApt);
  onSetAwaitingSlot?.(false);
  saveDb(db.companyId || null);

  // Se a empresa exigir sinal PIX para reservar horário, gera o PIX na hora!
  let depositBlock = '';
  if (cfg.requirePixDeposit && Number(cfg.depositAmount) > 0) {
    const depVal = Number(cfg.depositAmount);
    const pix = await generatePixCharge({
      pixKey: db.pixConfig?.pixKey || 'financeiro@suaempresa.com.br',
      merchantName: db.pixConfig?.merchantName || company,
      merchantCity: db.pixConfig?.merchantCity || 'SAO PAULO',
      amount: depVal,
      description: `Reserva ${serviceTitle}`
    });
    depositBlock = `\n\n**Confirmação de Reserva (Sinal de R$ ${depVal.toFixed(
      2
    )} abatido no atendimento):**\n\`\`\`text\n${
      pix.pixCopyPaste
    }\n\`\`\`\nEnvie o comprovante por aqui para garantirmos sua vaga 100%!`;
  }

  return `**Agendamento Realizado com Sucesso na ${company}!**

- **Cliente:** ${customerName}
- **Serviço / Tipo:** ${serviceTitle}${servicePrice > 0 ? ` (R$ ${servicePrice.toFixed(2)})` : ''}
- **Profissional / Local:** ${professional}
- **Data e Horário:** **${formattedSlot}**${depositBlock}

Qualquer imprevisto ou se precisar remarcar, é só me avisar por aqui! Estamos esperando por você, ${cleanFirst}!`;
}

/**
 * Gera resumo da Agenda para injetar em LLMs de nuvem (Gemini / OpenAI / Groq / Ollama)
 */
export function buildBookingContextForLLM(db) {
  const cfg = { ...DEFAULT_BOOKING_CONFIG, ...(db.bookingConfig || {}) };
  if (cfg.enabled === false) return '';

  const nextDay = findNextAvailableDaySlots(db, false);
  const tomorrow = findNextAvailableDaySlots(db, true);
  const profs = (cfg.professionals || []).map(p => `${p.name} (${p.specialty})`).join(', ');

  return `SISTEMA DE AGENDAMENTO DE CONSULTAS E ATENDIMENTOS (${cfg.bookingLabel}):
- Expediente de Agendamento: ${cfg.startHour} às ${cfg.endHour} (duração média: ${cfg.slotDurationMinutes} min)
- Profissionais / Agendas disponíveis: ${profs || 'Agenda Principal'}
- Próximos horários livres em ${formatDatePtBr(nextDay.dateISO)}: ${nextDay.availableSlots.slice(0, 6).join(', ') || 'Lotado'}
- Próximos horários livres em ${formatDatePtBr(tomorrow.dateISO)}: ${tomorrow.availableSlots.slice(0, 6).join(', ') || 'Consulte'}
- Instrução: Quando o cliente quiser marcar consulta/horário/visita, informe os horários livres acima e peça para confirmar o dia e a hora exata (ex: "Amanhã às 14:00").`;
}
