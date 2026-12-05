/**
 * Templates Prontos por Nicho para Criação Rápida de Novas Empresas
 * + Presets Pré-Definidos de Menus Laterais e Operação Comercial por Tipo de Loja!
 */

export const ALL_MENU_DEFAULT = {
  studio: true,
  multiscreen: true,
  whatsapp: true,
  bots: true,
  manychat: true,
  sales: true,
  agenda: true,
  inbox: true,
  personas: true,
  knowledge: true,
  channels: true,
  settings: true
};

export const STORE_MENU_PRESETS = {
  suplementos_loja: {
    id: 'suplementos_loja',
    label: 'Loja de Suplementos & Fitness (Sem Agenda)',
    badge: 'Sem Agenda • Foco Produtos & Combos',
    description:
      'Oculta a Agenda automaticamente e ativa Catálogo por Categoria, Frete Grátis acima de R$ X, Motoboy, escolha de Sabor e PIX.',
    businessMode: 'products_only',
    menuLabels: { sales: 'Produtos & PIX', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: false
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Motoboy expresso no mesmo dia e envio para todo o Brasil',
      freeShippingThreshold: 199,
      allowStorePickup: true,
      pickupInstructions: 'Retirada imediata no balcão após confirmação do PIX',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Qual sabor de sua preferência (ex: Chocolate, Morango ou Baunilha)?'
    }
  },
  varejo_ecommerce: {
    id: 'varejo_ecommerce',
    label: 'Loja de Roupas, Eletrônicos ou Varejo (Sem Agenda)',
    badge: 'Sem Agenda • E-commerce & Varejo',
    description:
      'Ideal para lojas físicas e online de moda, calçados, cosméticos, presentes, autopeças e variedades sem marcação de horário.',
    businessMode: 'products_only',
    menuLabels: { sales: 'Catálogo & PIX', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: false
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Envio rápido c/ código de rastreio para todo o Brasil e entrega local',
      freeShippingThreshold: 249,
      allowStorePickup: true,
      pickupInstructions: 'Retirada na loja física disponível no mesmo dia',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Qual tamanho, cor ou modelo você prefere separar?'
    }
  },
  delivery_cardapio: {
    id: 'delivery_cardapio',
    label: 'Delivery, Hamburgueria, Pizzaria ou Açaí (Sem Agenda)',
    badge: 'Sem Agenda • Cardápio & Pedidos',
    description:
      'Troca o menu para "Cardápio & PIX", desativa Agenda de consultas e foca em pedidos rápidos, endereço de entrega e observações.',
    businessMode: 'delivery',
    menuLabels: { sales: 'Cardápio & PIX', agenda: 'Reservas' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: false,
      personas: false
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Entrega quentinha em 30 a 45 minutos na região',
      freeShippingThreshold: 99,
      allowStorePickup: true,
      pickupInstructions: 'Retirada no balcão em 20 minutos',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Deseja adicionar bebida gelada ou alguma observação no pedido?'
    }
  },
  infoproduto_digital: {
    id: 'infoproduto_digital',
    label: 'Cursos, Mentorias, SaaS ou Infoprodutos (Sem Agenda)',
    badge: 'Sem Agenda • Funis & Checkout',
    description:
      'Focado em venda digital 24h com Funis ManyChat, Links de Checkout, PIX imediato e liberação automática sem frete físico.',
    businessMode: 'digital',
    menuLabels: { sales: 'Planos & PIX', agenda: 'Mentorias' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: false
    },
    operations: {
      hasDelivery: false,
      deliveryRegionAndTime: 'Liberação digital imediata no e-mail e WhatsApp',
      freeShippingThreshold: 0,
      allowStorePickup: false,
      pickupInstructions: '',
      askDeliveryAddressOnBuy: false,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Qual seu melhor e-mail para liberarmos seu acesso imediatamente?'
    }
  },
  clinica_consultorio: {
    id: 'clinica_consultorio',
    label: 'Clínica Médica, Odonto, Psicologia ou Estética (Com Agenda)',
    badge: 'Com Agenda de Consultas',
    description:
      'Ativa o menu "Consultas" e "Procedimentos", marcação automática de horários por doutor(a) e lembretes no WhatsApp.',
    businessMode: 'services_agenda',
    menuLabels: { sales: 'Procedimentos', agenda: 'Consultas' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: true
    },
    operations: {
      hasDelivery: false,
      deliveryRegionAndTime: 'Atendimento presencial com hora marcada',
      freeShippingThreshold: 0,
      allowStorePickup: false,
      pickupInstructions: '',
      askDeliveryAddressOnBuy: false,
      autoSuggestCombos: false,
      orderVariationQuestion: 'É sua primeira consulta conosco ou retorno?'
    }
  },
  barbearia_pet_servicos: {
    id: 'barbearia_pet_servicos',
    label: 'Barbearia, Salão, Pet Shop ou Serviços (Com Agenda)',
    badge: 'Com Agenda de Horários',
    description:
      'Ativa "Horários" na barra lateral para cortes, banho & tosa ou serviços + venda de produtos e planos mensais.',
    businessMode: 'services_agenda',
    menuLabels: { sales: 'Serviços & PIX', agenda: 'Horários' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: true
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Atendimento com hora marcada + entrega local de produtos',
      freeShippingThreshold: 0,
      allowStorePickup: true,
      pickupInstructions: 'Retirada direta na recepção',
      askDeliveryAddressOnBuy: false,
      autoSuggestCombos: true,
      orderVariationQuestion: ''
    }
  },
  hibrido_assistencia: {
    id: 'hibrido_assistencia',
    label: 'Loja + Assistência Técnica / Oficina / Imobiliária (Híbrido)',
    badge: 'Catálogo + Agenda Ativos',
    description:
      'Mantém tanto o Catálogo de Produtos/Peças/Imóveis quanto a Agenda de Visitas/Bancada/Revisão ativos juntos.',
    businessMode: 'hybrid',
    menuLabels: { sales: 'Vendas & PIX', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      agenda: true
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Envio de produtos e agendamento técnico presencial',
      freeShippingThreshold: 0,
      allowStorePickup: true,
      pickupInstructions: 'Retirada ou entrega técnica na loja',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: ''
    }
  },
  lojista_simplificado: {
    id: 'lojista_simplificado',
    label: 'Modo Lojista Enxuto (Painel Limpo p/ Cliente Leigo)',
    badge: 'Apenas Menus Essenciais • Sem Agenda',
    description:
      'Esconde abas técnicas avançadas (Chat Studio, Agentes, Base RAG, Multi-Telas e Agenda), deixando só WhatsApp, Vendas & PIX, Inbox, ManyChat e Bots!',
    businessMode: 'products_only',
    menuLabels: { sales: 'Produtos & PIX', agenda: 'Agenda' },
    enabledMenus: {
      studio: false,
      multiscreen: false,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: false,
      inbox: true,
      personas: false,
      knowledge: false,
      channels: false,
      settings: true
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Entrega rápida local e nacional',
      freeShippingThreshold: 0,
      allowStorePickup: true,
      pickupInstructions: 'Retirada na loja',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: ''
    }
  },
  full_pro: {
    id: 'full_pro',
    label: 'Modo Completo Agência PRO (Todos os 12 Menus)',
    badge: '100% dos Módulos Liberados',
    description:
      'Exibe absolutamente todos os 12 módulos da plataforma (Chat Studio, Canvas, RAG, Personas, Agenda, Vendas, ManyChat, Widget e Multi-Telas).',
    businessMode: 'hybrid',
    menuLabels: { sales: 'Vendas & PIX', agenda: 'Agenda' },
    enabledMenus: { ...ALL_MENU_DEFAULT },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Atendimento e entrega em todo o Brasil',
      freeShippingThreshold: 0,
      allowStorePickup: true,
      pickupInstructions: '',
      askDeliveryAddressOnBuy: false,
      autoSuggestCombos: true,
      orderVariationQuestion: ''
    }
  }
};

export const COMPANY_NICHE_TEMPLATES = {
  suplementos: {
    id: 'suplementos',
    label: 'Loja de Suplementos & Fitness',
    description: 'Sem Agenda! Categorias prontas de Whey, Creatina, Pré-Treino e Combos + Frete Grátis e Sabores.',
    color: '#ef4444',
    businessNiche: 'Suplementos Alimentares & Artigos Fitness',
    attendantName: 'Rafael',
    attendantRole: 'Consultor Esportivo & Vendas',
    tone: 'closer',
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'suplementos_loja',
      ...structuredClone(STORE_MENU_PRESETS.suplementos_loja)
    },
    paymentMethods: 'PIX com desconto imediato, Cartão em até 6x sem juros e Entrega Motoboy no mesmo dia',
    deliveryAndWarranty: 'Produtos 100% originais lacrados c/ nota fiscal e entrega expressa no mesmo dia!',
    maxDiscountPercent: 10,
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Qual seu objetivo hoje (ganho de massa, definição ou energia)? Posso te mandar nossas opções de **Whey, Creatina, Pré-Treino ou Combos**!',
    categories: ['Whey Protein', 'Creatina', 'Pré-Treino', 'Vitaminas & Combos'],
    catalog: [
      {
        id: 'prd-sup-1',
        name: '100% Whey Concentrado 900g (Chocolate / Morango / Baunilha)',
        category: 'Whey Protein',
        itemType: 'product',
        price: 139.9,
        promoPrice: 119.9,
        stock: 'Disponível',
        imageUrl: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: '24g de proteína pura por dose, 5.4g de BCAA, excelente dissolução e sabor incrível.'
      },
      {
        id: 'prd-sup-2',
        name: 'Whey Isolado ISO Pro 900g (Zero Lactose)',
        category: 'Whey Protein',
        itemType: 'product',
        price: 219.9,
        promoPrice: 189.9,
        stock: 'Últimas unidades!',
        imageUrl: 'https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: '27g de proteína isolada de rápida absorção, zero açúcar e zero lactose.'
      },
      {
        id: 'prd-sup-3',
        name: 'Creatina Monohidratada 100% Pura 300g',
        category: 'Creatina',
        itemType: 'product',
        price: 99.9,
        promoPrice: 79.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Aumento real de força, explosão muscular e rendimento para até 100 doses.'
      },
      {
        id: 'prd-sup-4',
        name: 'Pré-Treino Insane Energy 300g (Beta-Alanina + Cafeína)',
        category: 'Pré-Treino',
        itemType: 'product',
        price: 119.9,
        promoPrice: 99.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Foco extremo, vasodilatação e energia intensa do início ao fim do treino.'
      },
      {
        id: 'prd-sup-5',
        name: 'Combo Hipertrofia (Whey 900g + Creatina 300g + Coqueteleira Grátis)',
        category: 'Vitaminas & Combos',
        itemType: 'product',
        price: 239.8,
        promoPrice: 189.9,
        stock: 'Promoção somente hoje!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Nosso combo mais vendido! Economize levando Whey + Creatina pura e ganhe coqueteleira.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-sup-1',
        title: 'Originalidade e Procedência',
        triggers: 'original, laudo, verdadeiro, lacrado, procedencia',
        reply:
          '100% originais de fábrica, lacrados, com lote de validade longo e nota fiscal aqui na **{{empresa}}**! Trabalhamos direto com os distribuidores oficiais.',
        active: true
      },
      {
        id: 'spc-sup-2',
        title: 'Sabores e Entrega Expressa',
        triggers: 'sabor, sabores, motoboy, entrega hoje, frete',
        reply:
          'Temos entrega expressa via motoboy no mesmo dia e envio para todo o Brasil! Me diz seu bairro/CEP e qual suplemento você quer separar!',
        active: true
      }
    ]
  },

  informatica: {
    id: 'informatica',
    label: 'Loja de Computadores, Hardware & Assistência',
    description: 'Perfeito para vender PCs, Notebooks, Peças, Periféricos e também Serviços de Manutenção!',
    color: '#3b82f6',
    businessNiche: 'Informática, PC Gamer & Assistência Técnica',
    attendantName: 'Diego',
    attendantRole: 'Especialista Técnico & Comercial',
    tone: 'closer',
    paymentMethods: 'PIX com 10% OFF à vista ou Cartão em até 12x',
    deliveryAndWarranty: 'Garantia de 1 ano em computadores/peças e 90 dias em serviços técnicos!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: true, bookingLabel: 'Bancada / Assistência Técnica' },
    storeConfig: {
      presetId: 'hibrido_assistencia',
      ...structuredClone(STORE_MENU_PRESETS.hibrido_assistencia),
      menuLabels: { sales: 'Peças & PCs', agenda: 'Assistência' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Você procura **PC Gamer/Notebook**, **Peças & Periféricos** ou precisa de **Manutenção / Assistência Técnica**?',
    categories: ['PC Gamer & Notebooks', 'Peças & Upgrade', 'Periféricos', 'Serviços Técnicos'],
    catalog: [
      {
        id: 'prd-pc-1',
        name: 'PC Gamer Completo Ryzen 5 + RTX 4060 + 16GB RAM + SSD 1TB NVMe',
        category: 'PC Gamer & Notebooks',
        itemType: 'product',
        price: 4699.0,
        promoPrice: 4199.0,
        stock: 'Últimas unidades!',
        imageUrl: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Montado, testado, Windows ativado e pronto para rodar todos os jogos atuais no Ultra!'
      },
      {
        id: 'prd-pc-2',
        name: 'Kit Upgrade SSD NVMe 1TB + Memória 16GB DDR4 (Instalação Inclusa)',
        category: 'Peças & Upgrade',
        itemType: 'product',
        price: 690.0,
        promoPrice: 599.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Deixe seu notebook ou PC até 10x mais rápido! Já inclui clonagem do sistema.'
      },
      {
        id: 'prd-pc-3',
        name: 'Kit Teclado Mecânico RGB + Mouse Gamer 12.000 DPI + Headset',
        category: 'Periféricos',
        itemType: 'product',
        price: 349.9,
        promoPrice: 289.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Combo gamer completo de alta durabilidade com switches mecânicos e iluminação RGB.'
      },
      {
        id: 'prd-pc-4',
        name: 'Formatação Profissional + Backup + Limpeza Interna c/ Pasta Térmica',
        category: 'Serviços Técnicos',
        itemType: 'service',
        price: 180.0,
        promoPrice: 150.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Serviço completo de bancada: formatação com backup seguro, drivers, higienização e troca de pasta térmica.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-pc-1',
        title: 'Orçamento de Manutenção / Conserto',
        triggers: 'conserto, nao liga, lento, travando, tela azul, formatar',
        reply:
          'Fazemos o diagnóstico técnico na bancada da **{{empresa}}**! Você pode trazer hoje ou agendar horário aqui comigo ({{atendente}}). É notebook ou PC de mesa?',
        active: true
      }
    ]
  },

  clinica: {
    id: 'clinica',
    label: 'Clínica Médica, Odonto ou Psicologia',
    description: 'Marcação automática de consultas, retornos e exames com agenda por doutor(a) e lembretes.',
    color: '#0ea5e9',
    businessNiche: 'Saúde, Clínica Médica & Odontológica',
    attendantName: 'Helena',
    attendantRole: 'Recepcionista & Agendamento Clínico',
    tone: 'friendly',
    paymentMethods: 'PIX, Cartão de Crédito/Débito e Reembolso de Convênios',
    deliveryAndWarranty: 'Consultório climatizado, atendimento pontual com hora marcada e retorno incluso!',
    maxDiscountPercent: 10,
    storeConfig: {
      presetId: 'clinica_consultorio',
      ...structuredClone(STORE_MENU_PRESETS.clinica_consultorio)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Você gostaria de **marcar uma consulta / avaliação** ou ver nossos **procedimentos e valores**?',
    bookingConfig: {
      enabled: true,
      bookingLabel: 'Consulta / Avaliação',
      slotDurationMinutes: 45,
      workDays: [1, 2, 3, 4, 5, 6],
      startHour: '08:00',
      endHour: '18:30',
      lunchStart: '12:00',
      lunchEnd: '13:30',
      requirePixDeposit: false,
      depositAmount: 50,
      professionals: [
        { id: 'prof-c1', name: 'Dr. Carlos Mendes', specialty: 'Clínico / Especialista' },
        { id: 'prof-c2', name: 'Dra. Juliana Alves', specialty: 'Avaliação & Estética' }
      ]
    },
    categories: ['Consultas & Avaliações', 'Exames & Procedimentos', 'Pacotes de Tratamento'],
    catalog: [
      {
        id: 'prd-cli-1',
        name: 'Consulta Completa + Avaliação Detalhada (Retorno em 15 dias incluso)',
        category: 'Consultas & Avaliações',
        itemType: 'service',
        price: 250.0,
        promoPrice: 220.0,
        stock: 'Agenda aberta',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Atendimento humanizado com tempo dedicado, diagnóstico completo e retorno gratuito.'
      },
      {
        id: 'prd-cli-2',
        name: 'Limpeza / Profilaxia Completa + Check-up Preventivo',
        category: 'Exames & Procedimentos',
        itemType: 'service',
        price: 220.0,
        promoPrice: 189.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Procedimento completo realizado com equipamentos modernos e máximo conforto.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-cli-1',
        title: 'Convênios e Nota para Reembolso',
        triggers: 'convenio, plano de saude, unimed, bradesco, reembolso, particular',
        reply:
          'Atendemos particular com valor acessível e emitimos **Nota Fiscal Oficial para Reembolso** integral ou parcial no seu plano de saúde! Quer que eu veja os horários livres desta semana?',
        active: true
      }
    ]
  },

  barbearia_estetica: {
    id: 'barbearia_estetica',
    label: 'Barbearia, Salão de Beleza ou Estética',
    description: 'Marcação de horário por barbeiro/profissional, cortes, estética e assinatura mensal.',
    color: '#d97706',
    businessNiche: 'Barbearia, Beleza & Estética Avançada',
    attendantName: 'Bianca',
    attendantRole: 'Recepção & Agendamento VIP',
    tone: 'closer',
    paymentMethods: 'PIX, Cartão de Crédito/Débito e Assinatura VIP',
    deliveryAndWarranty: 'Ambiente climatizado, bebida cortesia e profissionais especialistas!',
    maxDiscountPercent: 10,
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Quer **agendar seu horário hoje/amanhã** ou ver nossa **tabela de serviços e combos**?',
    bookingConfig: {
      enabled: true,
      bookingLabel: 'Horário na Agenda',
      slotDurationMinutes: 45,
      workDays: [2, 3, 4, 5, 6],
      startHour: '09:00',
      endHour: '20:00',
      lunchStart: '12:30',
      lunchEnd: '13:30',
      requirePixDeposit: false,
      depositAmount: 30,
      professionals: [
        { id: 'prof-b1', name: 'Marcos (Master)', specialty: 'Corte, Barba & Visagismo' },
        { id: 'prof-b2', name: 'Amanda (Especialista)', specialty: 'Estética, Coloração & Tratamentos' }
      ]
    },
    categories: ['Cortes & Cabelo', 'Combo & Estética', 'Clube Assinatura Mensal', 'Produtos Home Care'],
    catalog: [
      {
        id: 'prd-bar-1',
        name: 'Corte Degradê / Social + Finalização Premium',
        category: 'Cortes & Cabelo',
        itemType: 'service',
        price: 55.0,
        promoPrice: 49.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Lavagem especial, corte personalizado ao seu estilo e pomada finalizadora.'
      },
      {
        id: 'prd-bar-2',
        name: 'Combo Completo (Cabelo + Barboterapia c/ Toalha Quente / Hidratação)',
        category: 'Combo & Estética',
        itemType: 'service',
        price: 95.0,
        promoPrice: 84.9,
        stock: 'Mais pedido!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Experiência relaxante completa + bebida gelada cortesia!'
      },
      {
        id: 'prd-bar-3',
        name: 'Plano Clube VIP Ilimitado (Cortes livres o mês todo)',
        category: 'Clube Assinatura Mensal',
        itemType: 'service',
        price: 149.9,
        promoPrice: 129.9,
        stock: 'Últimas vagas!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Venha quantas vezes quiser no mês com prioridade na agenda!'
      }
    ],
    specificMessages: []
  },

  petshop: {
    id: 'petshop',
    label: 'Pet Shop & Clínica Veterinária',
    description: 'Agendamento de Banho & Tosa, Consulta Veterinária + venda de Rações e Medicamentos!',
    color: '#ec4899',
    businessNiche: 'Pet Shop, Banho & Tosa e Veterinária',
    attendantName: 'Carol',
    attendantRole: 'Atendimento Pet & Agendamento',
    tone: 'friendly',
    paymentMethods: 'PIX, Cartão em até 6x e Táxi Dog disponível',
    deliveryAndWarranty: 'Carinho total com seu pet, produtos hipoalergênicos e entrega expressa de rações!',
    maxDiscountPercent: 10,
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos),
      menuLabels: { sales: 'Pet & Rações', agenda: 'Banho & Vet' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, do **{{empresa}}**! Você quer **agendar Banho & Tosa / Consulta Veterinária** ou pedir **Ração / Produtos no Delivery**?',
    bookingConfig: {
      enabled: true,
      bookingLabel: 'Banho & Tosa / Consulta Pet',
      slotDurationMinutes: 60,
      workDays: [1, 2, 3, 4, 5, 6],
      startHour: '08:30',
      endHour: '18:00',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      requirePixDeposit: false,
      depositAmount: 30,
      professionals: [
        { id: 'prof-p1', name: 'Estética Pet (Banho & Tosa)', specialty: 'Cães e Gatos' },
        { id: 'prof-p2', name: 'Dra. Fernanda (Veterinária)', specialty: 'Consultas & Vacinas' }
      ]
    },
    categories: ['Banho & Tosa', 'Veterinária & Vacinas', 'Rações & Petiscos'],
    catalog: [
      {
        id: 'prd-pet-1',
        name: 'Banho Completo + Hidratação + Corte de Unhas',
        category: 'Banho & Tosa',
        itemType: 'service',
        price: 65.0,
        promoPrice: 58.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Shampoo neutro hipoalergênico, limpeza de ouvidos, perfume suave e lacinho/gravatinha.'
      },
      {
        id: 'prd-pet-2',
        name: 'Consulta Veterinária Completa + Check-up Geral',
        category: 'Veterinária & Vacinas',
        itemType: 'service',
        price: 150.0,
        promoPrice: 130.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Avaliação clínica completa do seu pet com orientação nutricional e preventiva.'
      },
      {
        id: 'prd-pet-3',
        name: 'Ração Super Premium 15kg (Entrega Rápida)',
        category: 'Rações & Petiscos',
        itemType: 'product',
        price: 249.9,
        promoPrice: 224.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Alta digestibilidade, pelagem brilhante e entrega grátis na região!'
      }
    ],
    specificMessages: []
  },

  oficina: {
    id: 'oficina',
    label: 'Oficina Mecânica & Estética Automotiva',
    description: 'Agendamento de Revisão, Troca de Óleo, Alinhamento, Lavagem Detalhada e Venda de Peças.',
    color: '#ef4444',
    businessNiche: 'Centro Automotivo, Oficina & Estética',
    attendantName: 'Rodrigo',
    attendantRole: 'Consultor Técnico Automotivo',
    tone: 'closer',
    paymentMethods: 'PIX com desconto à vista ou Cartão em até 10x',
    deliveryAndWarranty: 'Peças originais com garantia, check-list em vídeo no WhatsApp e entrega no mesmo dia!',
    maxDiscountPercent: 10,
    storeConfig: {
      presetId: 'hibrido_assistencia',
      ...structuredClone(STORE_MENU_PRESETS.hibrido_assistencia),
      menuLabels: { sales: 'Serviços & Peças', agenda: 'Box / Revisão' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) ao **{{empresa}}**! Quer **agendar revisão / lavagem / serviço** para seu veículo ou consultar **peças e valores**?',
    bookingConfig: {
      enabled: true,
      bookingLabel: 'Box / Atendimento Automotivo',
      slotDurationMinutes: 60,
      workDays: [1, 2, 3, 4, 5, 6],
      startHour: '08:00',
      endHour: '18:00',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      requirePixDeposit: false,
      depositAmount: 50,
      professionals: [
        { id: 'prof-o1', name: 'Box Mecânica & Revisão', specialty: 'Motor, Freios & Suspensão' },
        { id: 'prof-o2', name: 'Box Estética Automotiva', specialty: 'Higienização, Polimento & Vitrificação' }
      ]
    },
    categories: ['Revisão & Mecânica', 'Estética Automotiva', 'Peças, Óleos & Baterias'],
    catalog: [
      {
        id: 'prd-ofi-1',
        name: 'Revisão Preventiva 30 Itens + Troca de Óleo Sintético + Filtro',
        category: 'Revisão & Mecânica',
        itemType: 'service',
        price: 320.0,
        promoPrice: 279.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Óleo 100% sintético + filtro novo + inspeção completa de freios, suspensão e scanner.'
      },
      {
        id: 'prd-ofi-2',
        name: 'Polimento Técnico + Higienização Interna Completa',
        category: 'Estética Automotiva',
        itemType: 'service',
        price: 450.0,
        promoPrice: 389.0,
        stock: 'Últimas vagas da semana!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Seu carro com brilho de zero km e interior higienizado contra ácaros e odores.'
      }
    ],
    specificMessages: []
  },

  imobiliaria: {
    id: 'imobiliaria',
    label: 'Imobiliária, Corretores & Lançamentos',
    description: 'Qualificação de clientes, envio de imóveis por categoria e agendamento automático de visitas!',
    color: '#14b8a6',
    businessNiche: 'Imobiliária, Venda & Locação de Imóveis',
    attendantName: 'Patrícia',
    attendantRole: 'Consultora Imobiliária',
    tone: 'closer',
    paymentMethods: 'Financiamento Bancário, FGTS, Consórcio e Entrada Facilitada',
    deliveryAndWarranty: 'Assessoria jurídica completa da visita até a entrega das chaves!',
    maxDiscountPercent: 5,
    storeConfig: {
      presetId: 'hibrido_assistencia',
      ...structuredClone(STORE_MENU_PRESETS.hibrido_assistencia),
      menuLabels: { sales: 'Imóveis', agenda: 'Visitas' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Você busca imóvel para **Comprar ou Alugar**? Posso te enviar nossas oportunidades ou **agendar uma visita presencial**!',
    bookingConfig: {
      enabled: true,
      bookingLabel: 'Visita ao Imóvel / Reunião',
      slotDurationMinutes: 60,
      workDays: [1, 2, 3, 4, 5, 6],
      startHour: '09:00',
      endHour: '18:00',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      requirePixDeposit: false,
      depositAmount: 0,
      professionals: [
        { id: 'prof-i1', name: 'Corretor Plantão Vendas', specialty: 'Casas, Apartamentos & Lançamentos' },
        { id: 'prof-i2', name: 'Equipe Locação', specialty: 'Aluguel Residencial & Comercial' }
      ]
    },
    categories: ['Apartamentos à Venda', 'Casas em Condomínio', 'Locação Mensal'],
    catalog: [
      {
        id: 'prd-imo-1',
        name: 'Apartamento 2 Quartos (1 Suíte) c/ Varanda Gourmet e Lazer Completo',
        category: 'Apartamentos à Venda',
        itemType: 'product',
        price: 380000.0,
        promoPrice: 365000.0,
        stock: 'Últimas unidades!',
        imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Aceita FGTS e financiamento! Piscina, academia, portaria 24h e vaga coberta.'
      }
    ],
    specificMessages: []
  },

  servicos: {
    id: 'servicos',
    label: 'Serviços Prestados, Clínica ou Assistência',
    description: 'Ideal para prestadores de serviço, clínicas, barbearias, estética, reformas e consultorias.',
    color: '#6366f1',
    businessNiche: 'Prestação de Serviços & Atendimento Especializado',
    attendantName: 'Mariana',
    attendantRole: 'Especialista de Atendimento & Orçamentos',
    tone: 'closer',
    paymentMethods: 'PIX, Cartão de Crédito/Débito ou Parcelamento',
    deliveryAndWarranty: 'Atendimento com hora marcada, equipe qualificada e garantia total no serviço prestado',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: true },
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Quer ver nossa **tabela de serviços por categoria** ou já deseja **solicitar orçamento / agendar horário**?',
    categories: ['Serviços Avulsos', 'Manutenção & Suporte', 'Pacotes & Planos Mensais'],
    catalog: [
      {
        id: 'prd-srv-1',
        name: 'Visita Técnica / Avaliação Especializada',
        category: 'Serviços Avulsos',
        itemType: 'service',
        price: 120.0,
        promoPrice: 99.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Diagnóstico completo com especialista + valor abatido caso feche o serviço principal!'
      },
      {
        id: 'prd-srv-2',
        name: 'Execução Completa de Serviço Padrão c/ Garantia',
        category: 'Manutenção & Suporte',
        itemType: 'service',
        price: 280.0,
        promoPrice: 249.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Mão de obra completa inclusa, materiais de primeira linha e garantia de 90 dias.'
      },
      {
        id: 'prd-srv-3',
        name: 'Plano de Acompanhamento / Manutenção Mensal VIP',
        category: 'Pacotes & Planos Mensais',
        itemType: 'service',
        price: 390.0,
        promoPrice: 330.0,
        stock: 'Últimas vagas da semana!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Atendimento prioritário todo mês com economia garantida e suporte direto no WhatsApp.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-srv-1',
        title: 'Solicitação de Orçamento Personalizado',
        triggers: 'orcamento, quanto fica, visita, avaliacao, servico',
        reply:
          'Claro, {{cliente}}! Aqui na **{{empresa}}** montamos o orçamento certinho para sua necessidade. Me explica rapidinho o que você precisa ou diga o melhor **dia e horário** para agendarmos!',
        active: true
      }
    ]
  },

  loja: {
    id: 'loja',
    label: 'Loja Geral / Roupas / E-commerce',
    description: 'Ideal para moda, calçados, cosméticos, celulares, presentes e variedades.',
    color: '#10b981',
    businessNiche: 'Loja & Comércio Varejista',
    attendantName: 'Camila',
    attendantRole: 'Consultora de Vendas',
    tone: 'closer',
    paymentMethods: 'PIX com desconto à vista, Cartão de Crédito em até 12x e Link de Pagamento',
    deliveryAndWarranty: 'Envio rápido no mesmo dia c/ código de rastreio e garantia de troca grátis em 7 dias',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'varejo_ecommerce',
      ...structuredClone(STORE_MENU_PRESETS.varejo_ecommerce)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Seja bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Quer ver nosso **catálogo dividido por categorias** ou procura algum item específico hoje?',
    categories: ['Lançamentos', 'Mais Vendidos', 'Combos Promocionais'],
    catalog: [
      {
        id: 'prd-loja-1',
        name: 'Produto Destaque Coleção Nova',
        category: 'Lançamentos',
        itemType: 'product',
        price: 199.9,
        promoPrice: 179.9,
        stock: 'Últimas unidades!',
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Qualidade premium, acabamento impecável, garantia oficial e envio imediato.'
      },
      {
        id: 'prd-loja-2',
        name: 'Combo 2 Unidades + Frete Grátis',
        category: 'Combos Promocionais',
        itemType: 'product',
        price: 349.9,
        promoPrice: 299.9,
        stock: 'Disponível',
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Leve 2 unidades com super desconto no PIX ou até 12x no cartão e ganhe frete grátis!'
      }
    ],
    specificMessages: [
      {
        id: 'spc-loja-1',
        title: 'Frete, Entrega e Rastreio',
        triggers: 'frete, entrega, correios, motoboy, prazo, rastreio',
        reply:
          'Enviamos para todo o Brasil (e entrega expressa local via motoboy)! Confirmando o pedido hoje na **{{empresa}}**, já te envio o código de rastreio aqui no WhatsApp!',
        active: true
      }
    ]
  },

  delivery: {
    id: 'delivery',
    label: 'Delivery, Restaurante, Pizzaria ou Açaí',
    description: 'Cardápio organizado por categorias (Lanches, Combos, Bebidas, Sobremesas).',
    color: '#f59e0b',
    businessNiche: 'Gastronomia & Delivery Rápido',
    attendantName: 'Lucas',
    attendantRole: 'Atendente de Pedidos',
    tone: 'closer',
    paymentMethods: 'PIX Copia-e-Cola (preparo imediato), Cartão na entrega ou Dinheiro',
    deliveryAndWarranty: 'Tempo médio de entrega de 30 a 45 minutos, quentinho e lacrado!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'delivery_cardapio',
      ...structuredClone(STORE_MENU_PRESETS.delivery_cardapio)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) ao **{{empresa}}**! Quer ver nosso **cardápio completo por categoria** para já fazermos seu pedido?',
    categories: ['Combos do Dia', 'Lanches & Pizzas', 'Bebidas & Sobremesas'],
    catalog: [
      {
        id: 'prd-del-1',
        name: 'Combo Casal Especial + Refrigerante 2L',
        category: 'Combos do Dia',
        itemType: 'product',
        price: 79.9,
        promoPrice: 69.9,
        stock: 'Disponível',
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: '2 lanches artesanais duplos + batata grande crocante + Refrigerante 2L gelado!'
      },
      {
        id: 'prd-del-2',
        name: 'Combo Família Completo',
        category: 'Lanches & Pizzas',
        itemType: 'product',
        price: 119.9,
        promoPrice: 99.9,
        stock: 'Disponível',
        imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Serve 4 pessoas com folga! Acompanha bebida + sobremesa cortesia pagando no PIX!'
      }
    ],
    specificMessages: []
  },

  infoproduto: {
    id: 'infoproduto',
    label: 'Cursos, Mentorias, SaaS ou Infoprodutos',
    description: 'Planos digitais, cursos, mentorias e assinaturas.',
    color: '#8b5cf6',
    businessNiche: 'Educação Digital, Mentorias & Software',
    attendantName: 'Sofia',
    attendantRole: 'Closer Comercial',
    tone: 'closer',
    paymentMethods: 'PIX com desconto imediato ou Cartão em até 12x pelo Link Oficial',
    deliveryAndWarranty: 'Acesso liberado na hora no e-mail/WhatsApp + 7 dias de garantia incondicional',
    maxDiscountPercent: 15,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'infoproduto_digital',
      ...structuredClone(STORE_MENU_PRESETS.infoproduto_digital)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, especialista da **{{empresa}}**! Quer conhecer nossos **cursos e mentorias** disponíveis hoje?',
    categories: ['Cursos & Treinamentos', 'Mentorias VIP'],
    catalog: [
      {
        id: 'prd-info-1',
        name: 'Acesso Completo Anual + Bônus Exclusivos',
        category: 'Cursos & Treinamentos',
        itemType: 'product',
        price: 297.0,
        promoPrice: 247.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Acesso imediato à plataforma completa, materiais práticos e suporte VIP por 1 ano.'
      }
    ],
    specificMessages: []
  },

  farmacia: {
    id: 'farmacia',
    label: 'Farmácia, Manipulação & Perfumaria',
    description: 'Sem Agenda! Venda rápida de medicamentos, manipulados, vitaminas e dermocosméticos c/ entrega motoboy.',
    color: '#10b981',
    businessNiche: 'Farmácia, Manipulação & Dermocosméticos',
    attendantName: 'Fernanda',
    attendantRole: 'Atendente Farmacêutica & Pedidos',
    tone: 'friendly',
    paymentMethods: 'PIX Copia-e-Cola, Cartão na entrega ou Link Online',
    deliveryAndWarranty: 'Entrega expressa via motoboy em até 40 min na cidade e produtos lacrados!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'varejo_ecommerce',
      ...structuredClone(STORE_MENU_PRESETS.varejo_ecommerce),
      menuLabels: { sales: 'Produtos & PIX', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Motoboy rápido em até 40 minutos',
        freeShippingThreshold: 120,
        allowStorePickup: true,
        pickupInstructions: 'Retirada rápida no balcão sem fila',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Se precisar de receita ou dosagem específica, pode enviar foto por aqui!'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Procura algum **medicamento, vitamina, manipulado ou dermocosmético** para entrega rápida hoje?',
    categories: ['Vitaminas & Imunidade', 'Dermocosméticos', 'Fórmulas & Manipulados'],
    catalog: [
      {
        id: 'prd-far-1',
        name: 'Kit Imunidade Diária (Vitamina C + D3 + Zinco Quelato)',
        category: 'Vitaminas & Imunidade',
        itemType: 'product',
        price: 89.9,
        promoPrice: 74.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: '60 cápsulas de alta absorção para reforço diário da imunidade e disposição.'
      },
      {
        id: 'prd-far-2',
        name: 'Protetor Solar Facial Toque Seco FPS 70',
        category: 'Dermocosméticos',
        itemType: 'product',
        price: 79.9,
        promoPrice: 69.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Controle de oleosidade por 12h, rápida absorção e proteção UVA/UVB.'
      }
    ],
    specificMessages: []
  },

  blank: {
    id: 'blank',
    label: 'Empresa em Branco (Criar Suas Categorias)',
    description: 'Comece limpo e escolha nos ajustes exatamente quais menus deseja exibir.',
    color: '#06b6d4',
    businessNiche: 'Comércio & Serviços',
    attendantName: 'Atendente',
    attendantRole: 'Consultor(a) Comercial',
    tone: 'closer',
    paymentMethods: 'PIX, Cartão de Crédito e Boleto',
    deliveryAndWarranty: 'Entrega rápida e garantia oficial',
    maxDiscountPercent: 10,
    storeConfig: {
      presetId: 'full_pro',
      ...structuredClone(STORE_MENU_PRESETS.full_pro)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}, como posso te ajudar hoje?',
    categories: ['Produtos', 'Serviços', 'Promoções'],
    catalog: [],
    specificMessages: []
  }
};
