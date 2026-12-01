import React from 'react';
import {
  Bot,
  Code2,
  Briefcase,
  Headphones,
  BarChart3,
  GraduationCap,
  Megaphone,
  Mic,
  Sparkles,
  Brain,
  ShieldCheck,
  UserCheck,
  Cpu,
  MessageSquare,
  Zap,
  Globe
} from 'lucide-react';

export const ICON_OPTIONS = [
  { id: 'Bot', label: 'Robô IA', Icon: Bot },
  { id: 'UserCheck', label: 'Atendente', Icon: UserCheck },
  { id: 'Briefcase', label: 'Comercial', Icon: Briefcase },
  { id: 'Headphones', label: 'Suporte', Icon: Headphones },
  { id: 'Code2', label: 'Código', Icon: Code2 },
  { id: 'BarChart3', label: 'Dados', Icon: BarChart3 },
  { id: 'GraduationCap', label: 'Ensino', Icon: GraduationCap },
  { id: 'Megaphone', label: 'Marketing', Icon: Megaphone },
  { id: 'Mic', label: 'Voz', Icon: Mic },
  { id: 'Brain', label: 'Especialista', Icon: Brain },
  { id: 'ShieldCheck', label: 'Segurança', Icon: ShieldCheck },
  { id: 'Sparkles', label: 'Criativo', Icon: Sparkles },
  { id: 'Cpu', label: 'Sistema', Icon: Cpu },
  { id: 'Zap', label: 'Automação', Icon: Zap },
  { id: 'Globe', label: 'Web', Icon: Globe },
  { id: 'MessageSquare', label: 'Chat', Icon: MessageSquare }
];

const BY_NAME = Object.fromEntries(ICON_OPTIONS.map(o => [o.id, o.Icon]));

export default function IconAvatar({ icon, className = 'w-5 h-5' }) {
  const Resolved = BY_NAME[icon] || Bot;
  return <Resolved className={className} />;
}
