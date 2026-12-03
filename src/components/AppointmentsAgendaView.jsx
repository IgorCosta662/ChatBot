import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Check,
  X,
  Trash2,
  Send,
  UserCheck,
  Settings2,
  Building2,
  Phone,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Users,
  DollarSign,
  BellRing
} from 'lucide-react';

function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const WEEKDAYS = [
  { id: 0, label: 'Dom' },
  { id: 1, label: 'Seg' },
  { id: 2, label: 'Ter' },
  { id: 3, label: 'Qua' },
  { id: 4, label: 'Qui' },
  { id: 5, label: 'Sex' },
  { id: 6, label: 'Sáb' }
];

const BOOKING_LABEL_PRESETS = [
  'Consulta / Avaliação',
  'Horário / Procedimento',
  'Banho & Tosa / Vet',
  'Revisão / Box Automotivo',
  'Manutenção / Visita Técnica',
  'Visita ao Imóvel',
  'Reserva de Mesa'
];

export default function AppointmentsAgendaView({
  db,
  onSaveBookingConfig,
  onSaveAppointment,
  onUpdateAppointment,
  onRemindAppointment,
  onDeleteAppointment,
  onSimulateBooking
}) {
  const [tab, setTab] = useState('agenda'); // 'agenda' | 'config' | 'simulator'
  const [selectedDate, setSelectedDate] = useState(todayISO(1));
  const [selectedProf, setSelectedProf] = useState('');
  const [slotsData, setSlotsData] = useState({ allSlots: [], availableSlots: [], isWorkDay: true });
  const [statusFilter, setStatusFilter] = useState('all');

  const [cfg, setCfg] = useState(
    db.bookingConfig || {
      enabled: true,
      bookingLabel: 'Atendimento / Consulta',
      slotDurationMinutes: 60,
      workDays: [1, 2, 3, 4, 5, 6],
      startHour: '08:00',
      endHour: '18:00',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      requirePixDeposit: false,
      depositAmount: 50,
      professionals: [{ id: 'prof-1', name: 'Agenda Principal', specialty: 'Geral' }]
    }
  );

  const [newProfName, setNewProfName] = useState('');
  const [newProfSpec, setNewProfSpec] = useState('');
  const [editingApt, setEditingApt] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [simInput, setSimInput] = useState('Quais horários livres vocês têm amanhã para marcar consulta?');
  const [simReply, setSimReply] = useState('');

  useEffect(() => {
    if (db.bookingConfig) {
      setCfg(db.bookingConfig);
    }
  }, [db.bookingConfig, db.activeCompanyId]);

  const loadSlots = async (date = selectedDate, prof = selectedProf) => {
    try {
      const q = new URLSearchParams({ date, professional: prof || '' });
      const res = await fetch(`/api/appointments/slots?${q.toString()}`);
      const data = await res.json();
      setSlotsData(data);
    } catch {}
  };

  useEffect(() => {
    loadSlots(selectedDate, selectedProf);
  }, [selectedDate, selectedProf, db.appointments?.length, db.activeCompanyId]);

  const professionals = cfg.professionals?.length
    ? cfg.professionals
    : [{ id: 'prof-1', name: 'Agenda Principal', specialty: 'Geral' }];

  const serviceOptions = (db.catalog || []).filter(p => p.active !== false);
  const appointments = db.appointments || [];

  const filteredAppointments = appointments.filter(a => {
    if (statusFilter === 'active' && a.status === 'Cancelado') return false;
    if (statusFilter === 'completed' && a.status !== 'Concluído') return false;
    if (statusFilter === 'date' && a.date && a.date !== selectedDate) return false;
    if (selectedProf && a.professional && a.professional !== selectedProf) return false;
    return true;
  });

  const openQuickBookingAt = timeStr => {
    const defaultService =
      serviceOptions.find(s => s.itemType === 'service') || serviceOptions[0] || null;
    setErrorMsg('');
    setEditingApt({
      customerName: '',
      customerPhone: '',
      serviceName: defaultService?.name || cfg.bookingLabel || 'Consulta / Atendimento',
      professional: selectedProf || professionals[0]?.name || 'Agenda Principal',
      price: defaultService
        ? Number(defaultService.promoPrice > 0 ? defaultService.promoPrice : defaultService.price)
        : 0,
      date: selectedDate,
      time: timeStr || '14:00',
      notes: '',
      status: 'Confirmado'
    });
  };

  const handleCreateOrSaveApt = async e => {
    e.preventDefault();
    setErrorMsg('');
    const res = await onSaveAppointment(editingApt);
    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setEditingApt(null);
    setFeedback('Agendamento salvo na agenda com sucesso!');
    setTimeout(() => setFeedback(''), 3000);
    loadSlots(selectedDate, selectedProf);
  };

  const toggleWorkDay = dayNum => {
    const current = Array.isArray(cfg.workDays) ? cfg.workDays : [1, 2, 3, 4, 5, 6];
    const next = current.includes(dayNum)
      ? current.filter(d => d !== dayNum)
      : [...current, dayNum].sort((a, b) => a - b);
    setCfg({ ...cfg, workDays: next });
  };

  const addProfessional = () => {
    if (!newProfName.trim()) return;
    const nextProfs = [
      ...(cfg.professionals || []),
      {
        id: `prof-${Date.now()}`,
        name: newProfName.trim(),
        specialty: newProfSpec.trim() || 'Especialista'
      }
    ];
    setCfg({ ...cfg, professionals: nextProfs });
    setNewProfName('');
    setNewProfSpec('');
  };

  const removeProfessional = id => {
    if ((cfg.professionals || []).length <= 1) return;
    setCfg({
      ...cfg,
      professionals: cfg.professionals.filter(p => p.id !== id)
    });
  };

  const handleSaveConfig = async () => {
    await onSaveBookingConfig(cfg);
    setFeedback('Configurações de horário e agenda salvas para esta empresa!');
    setTimeout(() => setFeedback(''), 3000);
    loadSlots(selectedDate, selectedProf);
  };

  const handleSendReminder = async id => {
    const res = await onRemindAppointment(id);
    if (res?.error) {
      setErrorMsg(res.error);
      setTimeout(() => setErrorMsg(''), 4000);
    } else {
      setFeedback('Lembrete enviado no WhatsApp do cliente!');
      setTimeout(() => setFeedback(''), 3000);
    }
  };

  const handleRunSimulator = async e => {
    e.preventDefault();
    if (!simInput.trim()) return;
    const res = await onSimulateBooking({
      sessionId: 'sim-agenda-cliente',
      channel: 'whatsapp',
      customerName: 'Cliente Agenda Teste',
      customerContact: '5511999990000',
      text: simInput
    });
    setSimReply(res?.replyText || 'Sem resposta.');
    loadSlots(selectedDate, selectedProf);
  };

  const activeCount = appointments.filter(
    a => a.status !== 'Cancelado' && a.status !== 'Concluído'
  ).length;

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      {/* CABEÇALHO */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[11px] font-bold mb-1">
            <Building2 className="w-3 h-3" /> Empresa: {db.settings?.companyName || 'Sua Empresa'}
          </div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-emerald-400" /> Agenda Inteligente de Consultas & Atendimentos
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Funciona para clínicas, barbearias, pet shops, oficinas, visitas técnicas, imobiliárias e qualquer empresa: a IA verifica horários vagos e agenda sozinha!
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('agenda')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'agenda' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Agenda & Horários ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('config')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'config' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" /> Horários, Profissionais & Sinal PIX
          </button>
          <button
            type="button"
            onClick={() => setTab('simulator')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'simulator' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Testar Marcação na IA
          </button>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* =====================================================================
          ABA 1: GRADE DE HORÁRIOS DO DIA + LISTA DE AGENDAMENTOS
         ===================================================================== */}
      {tab === 'agenda' && (
        <div className="space-y-6">
          {/* SELETOR DE DATA + PROFISSIONAL + GRADE DE HORÁRIOS VAGOS */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayISO(0))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    selectedDate === todayISO(0)
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayISO(1))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    selectedDate === todayISO(1)
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Amanhã
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />

                <select
                  value={selectedProf}
                  onChange={e => setSelectedProf(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-semibold"
                >
                  <option value="">Todos Profissionais / Agendas</option>
                  {professionals.map(p => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({p.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => openQuickBookingAt(slotsData.availableSlots?.[0] || '14:00')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
              >
                <Plus className="w-4 h-4" /> Marcar Novo {cfg.bookingLabel?.split('/')[0] || 'Horário'}
              </button>
            </div>

            {/* GRADE VISUAL DE SLOTS DO DIA */}
            <div>
              <div className="text-xs text-slate-400 mb-2 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  Disponibilidade em <strong>{selectedDate.split('-').reverse().join('/')}</strong> — clique em um horário <strong>verde</strong> para agendar manualmente:
                </span>
              </div>

              {!slotsData.isWorkDay ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                  Este dia está configurado como folga/fechado na empresa (você pode alterar os dias de atendimento na aba <strong>Horários & Profissionais</strong>).
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {(slotsData.allSlots || []).map(slot => {
                    const bookedApt = appointments.find(
                      a =>
                        a.status !== 'Cancelado' &&
                        a.date === selectedDate &&
                        a.time === slot.time &&
                        (!selectedProf || a.professional === selectedProf)
                    );
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => openQuickBookingAt(slot.time)}
                        className={`p-2 rounded-xl border text-center transition ${
                          slot.available
                            ? 'bg-emerald-500/10 hover:bg-emerald-600 border-emerald-500/40 text-emerald-300 hover:text-white cursor-pointer'
                            : 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200 cursor-default'
                        }`}
                        title={
                          bookedApt
                            ? `Ocupado: ${bookedApt.customerName} (${bookedApt.serviceName || ''})`
                            : 'Clique para agendar neste horário'
                        }
                      >
                        <div className="font-mono font-extrabold text-xs">{slot.time}</div>
                        <div className="text-[10px] truncate mt-0.5">
                          {slot.available ? 'Livre' : bookedApt?.customerName || 'Ocupado'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* FORMULÁRIO DE AGENDAMENTO MANUAL */}
          {editingApt && (
            <form
              onSubmit={handleCreateOrSaveApt}
              className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border-2 border-emerald-500/40 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h3 className="font-bold text-sm text-emerald-400">
                  {editingApt.id ? 'Editar Agendamento' : `Novo Agendamento — ${cfg.bookingLabel}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingApt(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Nome do Cliente / Paciente *</label>
                  <input
                    required
                    value={editingApt.customerName}
                    onChange={e => setEditingApt({ ...editingApt, customerName: e.target.value })}
                    placeholder="Ex: João Henrique"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">WhatsApp (p/ enviar lembrete)</label>
                  <input
                    value={editingApt.customerPhone}
                    onChange={e => setEditingApt({ ...editingApt, customerPhone: e.target.value })}
                    placeholder="Ex: 5511999998888"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Data *</label>
                  <input
                    type="date"
                    required
                    value={editingApt.date}
                    onChange={e => setEditingApt({ ...editingApt, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Horário *</label>
                  <input
                    type="time"
                    required
                    value={editingApt.time}
                    onChange={e => setEditingApt({ ...editingApt, time: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-emerald-500/50 text-sm font-mono font-bold text-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Serviço / Consulta / Procedimento</label>
                  <input
                    list="agenda-services-list"
                    value={editingApt.serviceName}
                    onChange={e => setEditingApt({ ...editingApt, serviceName: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                  <datalist id="agenda-services-list">
                    {serviceOptions.map(s => (
                      <option key={s.id} value={s.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Profissional / Sala / Box</label>
                  <select
                    value={editingApt.professional}
                    onChange={e => setEditingApt({ ...editingApt, professional: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  >
                    {professionals.map(p => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.specialty})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Valor (R$ — opcional)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingApt.price}
                    onChange={e => setEditingApt({ ...editingApt, price: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">Observações do Atendimento</label>
                <input
                  value={editingApt.notes}
                  onChange={e => setEditingApt({ ...editingApt, notes: e.target.value })}
                  placeholder="Ex: Primeira consulta, trazer exames / modelo do veículo..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingApt(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Confirmar na Agenda
                </button>
              </div>
            </form>
          )}

          {/* FILTROS E LISTA DE AGENDAMENTOS */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base">Marcações Registradas ({filteredAppointments.length})</h2>
              <div className="flex gap-1.5 text-xs">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'date', label: 'Só da Data Selecionada' },
                  { id: 'active', label: 'Ativos / Confirmados' },
                  { id: 'completed', label: 'Concluídos' }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1 rounded-xl font-semibold ${
                      statusFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                Nenhum agendamento neste filtro. Quando um cliente pedir para marcar horário no WhatsApp/Instagram/Site, ele aparecerá automaticamente aqui!
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredAppointments.map(apt => {
                  const isCancelled = apt.status === 'Cancelado';
                  const isDone = apt.status === 'Concluído';
                  return (
                    <div
                      key={apt.id}
                      className={`p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isCancelled
                          ? 'opacity-50 border-slate-800'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm">{apt.customerName}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isCancelled
                                ? 'bg-rose-500/20 text-rose-300'
                                : isDone
                                ? 'bg-sky-500/20 text-sky-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {apt.status || 'Confirmado'}
                          </span>
                          {apt.professional && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-semibold">
                              {apt.professional}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-300 font-medium flex items-center gap-1.5 flex-wrap">
                          <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <strong>{apt.slot}</strong> • {apt.serviceName || cfg.bookingLabel}
                          {Number(apt.price) > 0 ? ` — R$ ${Number(apt.price).toFixed(2)}` : ''}
                        </div>

                        <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                          {apt.customerPhone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {apt.customerPhone}
                            </span>
                          )}
                          {apt.notes && <span>Obs: {apt.notes}</span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {!isCancelled && apt.customerPhone && (
                          <button
                            type="button"
                            onClick={() => handleSendReminder(apt.id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold flex items-center gap-1 transition"
                            title="Enviar mensagem de confirmação/lembrete no WhatsApp"
                          >
                            <BellRing className="w-3.5 h-3.5" /> Lembrete Zap
                          </button>
                        )}

                        {!isDone && !isCancelled && (
                          <button
                            type="button"
                            onClick={() => onUpdateAppointment(apt.id, { status: 'Concluído' })}
                            className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-600 text-sky-300 hover:text-white text-xs font-semibold"
                          >
                            Concluir
                          </button>
                        )}

                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => onUpdateAppointment(apt.id, { status: 'Cancelado' })}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-600 text-amber-300 hover:text-white text-xs font-semibold"
                            title="Cancelar e liberar horário novamente na agenda"
                          >
                            Liberar Vaga
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteAppointment(apt.id)}
                          className="p-1.5 rounded-xl hover:bg-rose-500/20 text-rose-400"
                          title="Excluir registro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 2: CONFIGURAÇÃO DE EXPEDIENTE, PROFISSIONAIS & SINAL PIX
         ===================================================================== */}
      {tab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-indigo-400" /> Regras de Horário desta Empresa
              </h2>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.enabled !== false}
                  onChange={e => setCfg({ ...cfg, enabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <span>IA pode agendar no automático</span>
              </label>
            </div>

            <div>
              <label className="text-xs text-slate-400">
                Como esta empresa chama o agendamento? (escolha um modelo ou digite)
              </label>
              <input
                value={cfg.bookingLabel || ''}
                onChange={e => setCfg({ ...cfg, bookingLabel: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm font-bold"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {BOOKING_LABEL_PRESETS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCfg({ ...cfg, bookingLabel: preset })}
                    className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-indigo-600 text-[11px] text-slate-300 hover:text-white transition"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Dias da Semana com Agenda Aberta</label>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {WEEKDAYS.map(w => {
                  const active = (cfg.workDays || []).includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleWorkDay(w.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                        active
                          ? 'bg-emerald-600 text-white shadow'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="text-xs text-slate-400">Início</label>
                <input
                  type="time"
                  value={cfg.startHour || '08:00'}
                  onChange={e => setCfg({ ...cfg, startHour: e.target.value })}
                  className="w-full mt-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Término</label>
                <input
                  type="time"
                  value={cfg.endHour || '18:00'}
                  onChange={e => setCfg({ ...cfg, endHour: e.target.value })}
                  className="w-full mt-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Almoço Início</label>
                <input
                  type="time"
                  value={cfg.lunchStart || '12:00'}
                  onChange={e => setCfg({ ...cfg, lunchStart: e.target.value })}
                  className="w-full mt-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Almoço Fim</label>
                <input
                  type="time"
                  value={cfg.lunchEnd || '13:00'}
                  onChange={e => setCfg({ ...cfg, lunchEnd: e.target.value })}
                  className="w-full mt-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Duração Vaga</label>
                <select
                  value={cfg.slotDurationMinutes || 60}
                  onChange={e => setCfg({ ...cfg, slotDurationMinutes: Number(e.target.value) })}
                  className="w-full mt-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-bold"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>1 hora</option>
                  <option value={90}>1h 30m</option>
                  <option value={120}>2 horas</option>
                </select>
              </div>
            </div>

            {/* SINAL PIX ANTI NO-SHOW */}
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.requirePixDeposit)}
                  onChange={e => setCfg({ ...cfg, requirePixDeposit: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5" /> Cobrar Sinal via PIX ao Agendar (Anti-Falta)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    A IA já envia o PIX Copia-e-Cola da reserva para evitar que o cliente falte!
                  </div>
                </div>
              </label>

              {cfg.requirePixDeposit && (
                <div className="w-36 shrink-0">
                  <label className="text-[10px] text-emerald-300 font-bold">Valor do Sinal (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={cfg.depositAmount ?? 50}
                    onChange={e => setCfg({ ...cfg, depositAmount: Number(e.target.value) })}
                    className="w-full mt-0.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/50 text-xs font-mono font-bold text-emerald-400"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveConfig}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20"
            >
              Salvar Configuração da Agenda
            </button>
          </div>

          {/* PROFISSIONAIS / DOUTORES / CADEIRAS / BOX */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h2 className="font-bold text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" /> Profissionais, Salas ou Cadeiras
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Cadastre médicos, barbeiros, técnicos, corretores ou boxes para cada um ter horários independentes:
              </p>
            </div>

            <div className="space-y-2">
              <input
                value={newProfName}
                onChange={e => setNewProfName(e.target.value)}
                placeholder="Nome (Ex: Dr. Carlos / Barbeiro Marcos / Box 01)"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
              <div className="flex gap-2">
                <input
                  value={newProfSpec}
                  onChange={e => setNewProfSpec(e.target.value)}
                  placeholder="Especialidade / Função"
                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <button
                  type="button"
                  onClick={addProfessional}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {professionals.map(p => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-xs">{p.name}</div>
                    <div className="text-[11px] text-slate-400">{p.specialty}</div>
                  </div>
                  {professionals.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProfessional(p.id)}
                      className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 3: SIMULADOR AO VIVO DE MARCAÇÃO PELA IA
         ===================================================================== */}
      {tab === 'simulator' && (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400" /> Testar Agendamento Inteligente no WhatsApp
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Experimente pedir horários vagos, marcar um horário e depois pedir o <strong>mesmo horário novamente</strong> para ver a IA bloquear conflito e sugerir os horários livres restantes!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'Oi! Quais horários livres vocês têm amanhã?',
              'Quero marcar consulta amanhã às 14:00',
              'Quero agendar amanhã às 15:00',
              'Preciso cancelar meu horário'
            ].map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSimInput(sample)}
                className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-indigo-600 text-xs text-indigo-200 hover:text-white transition"
              >
                {sample}
              </button>
            ))}
          </div>

          <form onSubmit={handleRunSimulator} className="flex gap-2">
            <input
              value={simInput}
              onChange={e => setSimInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
              placeholder="Simule o cliente pedindo horário no WhatsApp..."
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Enviar Teste
            </button>
          </form>

          {simReply && (
            <div className="p-4 rounded-2xl bg-[#005c4b] text-white text-xs sm:text-sm whitespace-pre-wrap leading-relaxed shadow-lg">
              {simReply}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
