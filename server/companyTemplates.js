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
  orders: true,
  tech_os: false,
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
    badge: 'Sem Agenda • Produtos, Cupons & PDV',
    description:
      'Oculta Agenda e ativa Produtos & PIX, Pedidos & PDV, Cupons, Frete Grátis acima de R$ X, Motoboy e escolha de Sabor.',
    businessMode: 'products_only',
    menuLabels: { sales: 'Produtos & PIX', orders: 'Pedidos & PDV', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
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
    label: 'Moda, Roupas, Eletrônicos, Farmácia ou Varejo (Sem Agenda)',
    badge: 'Sem Agenda • Vitrine Online, Cupons & PDV',
    description:
      'Ideal para lojas de roupas, calçados, cosméticos, autopeças, móveis, presentes e variedades c/ vitrine /loja e PDV.',
    businessMode: 'products_only',
    menuLabels: { sales: 'Catálogo & PIX', orders: 'Pedidos & PDV', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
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
    label: 'Delivery, Pizzaria, Hamburgueria, Confeitaria ou Mercado (Sem Agenda)',
    badge: 'Sem Agenda • Cardápio Digital & Comandas 80mm',
    description:
      'Ativa "Cardápio & PIX" + "Comandas" (com impressão 80mm p/ cozinha/balcão), desativa Agenda e foca em entrega rápida.',
    businessMode: 'delivery',
    menuLabels: { sales: 'Cardápio & PIX', orders: 'Comandas', agenda: 'Reservas' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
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
  atacado_distribuidora: {
    id: 'atacado_distribuidora',
    label: 'Atacado, Distribuidora, Autopeças ou Construção (Sem Agenda)',
    badge: 'Sem Agenda • Orçamentos, Tabela & Pedidos B2B',
    description:
      'Voltado para atacadistas, materiais de construção, autopeças e distribuidoras com foco em cotação rápida, frete e pedidos.',
    businessMode: 'products_only',
    menuLabels: { sales: 'Tabela & PIX', orders: 'Pedidos & Orç.', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
      agenda: false
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Entrega própria por rota/transportadora e retirada imediata no depósito',
      freeShippingThreshold: 500,
      allowStorePickup: true,
      pickupInstructions: 'Retirada na expedição com número do pedido',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Informe CNPJ/CPF para nota e endereço de entrega da mercadoria:'
    }
  },
  infoproduto_digital: {
    id: 'infoproduto_digital',
    label: 'Cursos, Escolas, Mentorias, SaaS ou Infoprodutos (Sem Agenda)',
    badge: 'Sem Agenda • Funis ManyChat & Vendas 24h',
    description:
      'Focado em venda digital 24h com Funis ManyChat, Cupons, Links de Checkout, PIX imediato e liberação automática.',
    businessMode: 'digital',
    menuLabels: { sales: 'Planos & PIX', orders: 'Matrículas', agenda: 'Mentorias' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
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
    badge: 'Com Consultas • Sem Comandas de Balcão',
    description:
      'Ativa "Consultas" e "Procedimentos", oculta comandas de varejo e foca em agendamento por doutor(a) + lembretes WhatsApp.',
    businessMode: 'services_agenda',
    menuLabels: { sales: 'Procedimentos', orders: 'Recibos', agenda: 'Consultas' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: false,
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
  escritorio_consultoria: {
    id: 'escritorio_consultoria',
    label: 'Imobiliária, Advocacia, Contabilidade ou Consultoria (Com Agenda)',
    badge: 'Com Agenda de Visitas/Reuniões • Sem PDV',
    description:
      'Ideal para corretores, advogados, contadores e agências: qualifica leads no CRM, apresenta portfólio e agenda reuniões/visitas.',
    businessMode: 'services_agenda',
    menuLabels: { sales: 'Portfólio', orders: 'Contratos', agenda: 'Reuniões' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: false,
      agenda: true
    },
    operations: {
      hasDelivery: false,
      deliveryRegionAndTime: 'Atendimento presencial ou videoconferência agendada',
      freeShippingThreshold: 0,
      allowStorePickup: false,
      pickupInstructions: '',
      askDeliveryAddressOnBuy: false,
      autoSuggestCombos: false,
      orderVariationQuestion: ''
    }
  },
  barbearia_pet_servicos: {
    id: 'barbearia_pet_servicos',
    label: 'Barbearia, Salão, Academia, Ótica ou Pet Shop (Agenda + Caixa)',
    badge: 'Com Horários + Caixa PDV & Produtos',
    description:
      'Une os dois mundos: "Horários" na barra lateral para agendamentos + "Caixa / PDV" para venda de produtos, rações e pacotes!',
    businessMode: 'hybrid',
    menuLabels: { sales: 'Serviços & PIX', orders: 'Caixa / PDV', agenda: 'Horários' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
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
  informatica_assistencia: {
    id: 'informatica_assistencia',
    label: 'Loja de Informática, PC Gamer & Assistência Técnica (Com OS + Monte seu PC)',
    badge: 'Bancada OS + Monte seu PC + Hardware & PIX',
    description:
      'Ativa o módulo exclusivo "Bancada / OS" (Ordens de Serviço 2 vias, laudo, aprovação no WhatsApp e Montador de PC Gamer) + Catálogo e PDV!',
    businessMode: 'hybrid',
    menuLabels: {
      sales: 'Hardware & PCs',
      orders: 'Pedidos & PDV',
      tech_os: 'Bancada / OS',
      agenda: 'Agendamentos'
    },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
      tech_os: true,
      agenda: true
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Motoboy expresso local e envio com seguro para todo o Brasil',
      freeShippingThreshold: 499,
      allowStorePickup: true,
      pickupInstructions: 'Retirada e testes na bancada da loja',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Deseja o PC já montado c/ Windows instalado ou as peças lacradas na caixa?'
    }
  },
  informatica_gamer_vendas: {
    id: 'informatica_gamer_vendas',
    label: 'Loja de Informática, Hardware & Periféricos (Só Vendas — Sem Assistência)',
    badge: 'Sem Agenda • Foco Hardware, Monte seu PC & PIX',
    description:
      'Para lojas de informática/e-commerce focadas 100% em vender PCs, notebooks, placas de vídeo, monitores e periféricos (ativa Montador de PC, sem Agenda!).',
    businessMode: 'products_only',
    menuLabels: {
      sales: 'Hardware & PIX',
      orders: 'Pedidos & PDV',
      tech_os: 'Monte seu PC',
      agenda: 'Agenda'
    },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
      tech_os: true,
      agenda: false
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Envio imediato c/ nota fiscal e seguro + Motoboy no mesmo dia',
      freeShippingThreshold: 399,
      allowStorePickup: true,
      pickupInstructions: 'Retirada imediata no balcão',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: 'Informe seu CEP para envio ou confirme se prefere retirar no balcão:'
    }
  },
  hibrido_assistencia: {
    id: 'hibrido_assistencia',
    label: 'Celulares, Oficina ou Assistência Geral (Catálogo + Bancada OS + Agenda)',
    badge: 'Vendas + Ordens de Serviço + Agenda',
    description:
      'Mantém Catálogo de Produtos, Fila de Pedidos, Ordens de Serviço (OS) e Agenda de Revisão/Bancada todos ativos.',
    businessMode: 'hybrid',
    menuLabels: { sales: 'Vendas & PIX', orders: 'Pedidos & PDV', tech_os: 'Ordens (OS)', agenda: 'Agenda' },
    enabledMenus: {
      ...ALL_MENU_DEFAULT,
      orders: true,
      tech_os: true,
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
    label: 'Modo Lojista Super Simples (Painel Enxuto p/ Comerciante)',
    badge: 'Só o Essencial p/ Vender • Sem Agenda',
    description:
      'Esconde abas técnicas (Studio, Agentes, RAG, Multi-Telas e Agenda) e entrega só WhatsApp, Produtos & PIX, Pedidos & PDV, Inbox e Bots!',
    businessMode: 'products_only',
    menuLabels: { sales: 'Produtos & PIX', orders: 'Pedidos & PDV', agenda: 'Agenda' },
    enabledMenus: {
      studio: false,
      multiscreen: false,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      orders: true,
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
    label: 'Modo Completo Agência PRO (Todos os 14 Menus)',
    badge: '100% dos Módulos Liberados',
    description:
      'Exibe todos os 14 módulos da plataforma (Studio, Multi-Telas, WhatsApp, Bots, ManyChat, Vendas, Pedidos/PDV, Bancada OS/PC Builder, Agenda, Inbox, Agentes, RAG e Widget).',
    businessMode: 'hybrid',
    menuLabels: { sales: 'Vendas & PIX', orders: 'Pedidos & PDV', tech_os: 'Bancada / OS', agenda: 'Agenda' },
    enabledMenus: { ...ALL_MENU_DEFAULT, tech_os: true },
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
    group: 'comercio',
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
    group: 'comercio',
    label: 'Loja de Informática, PC Gamer & Assistência Técnica (Completa c/ OS)',
    description: 'Vendas de PCs, Notebooks, Hardware e Redes + Módulo de Ordem de Serviço (OS 2 vias), aprovação no WhatsApp e Montador de PC!',
    color: '#3b82f6',
    businessNiche: 'Informática, PC Gamer, Redes & Assistência Técnica',
    attendantName: 'Diego',
    attendantRole: 'Especialista em Hardware & Suporte Técnico',
    tone: 'closer',
    paymentMethods: 'PIX com 10% OFF à vista (desconto gamer) ou Cartão em até 12x',
    deliveryAndWarranty: '1 ano de garantia em computadores/peças novas e 90 dias de garantia técnica em serviços de bancada!',
    maxDiscountPercent: 12,
    bookingConfig: { enabled: true, bookingLabel: 'Bancada / Assistência Técnica' },
    storeConfig: {
      presetId: 'informatica_assistencia',
      ...structuredClone(STORE_MENU_PRESETS.informatica_assistencia)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Como posso te ajudar hoje?\n\n• Montar **PC Gamer / Comprar Notebook ou Peças**\n• Abrir ou consultar **Ordem de Serviço (OS) / Manutenção**\n• Ver promoções de **SSD, Memória, Monitores e Periféricos**',
    categories: [
      'PC Gamer & Estações',
      'Notebooks & Monitores',
      'Hardware & Upgrade (SSD/RAM/GPU)',
      'Periféricos & Redes',
      'Assistência Técnica & Formatação'
    ],
    catalog: [
      {
        id: 'prd-pc-1',
        name: 'PC Gamer Completo Ryzen 5 5600 + RTX 4060 8GB + 16GB RAM + SSD 1TB NVMe + Fonte 650W 80 Plus',
        category: 'PC Gamer & Estações',
        itemType: 'product',
        price: 4699.0,
        promoPrice: 4199.0,
        stock: 'Pronta entrega!',
        imageUrl: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&q=80',
        checkoutUrl: '',
        active: true,
        description: 'Montado com cable management profissional, BIOS atualizada, Windows 11 Pro ativado e testado em estresse!'
      },
      {
        id: 'prd-pc-1b',
        name: 'Notebook Corporativo / Estudos Core i5 + 16GB RAM + SSD 512GB Tela 15.6" Full HD',
        category: 'Notebooks & Monitores',
        itemType: 'product',
        price: 3199.0,
        promoPrice: 2849.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Rápido, leve e pronto para trabalho, faculdade, programação e multitarefa.'
      },
      {
        id: 'prd-pc-2',
        name: 'Kit Upgrade Turbo: SSD NVMe M.2 1TB Leitura 3500MB/s + Memória 16GB DDR4 3200MHz',
        category: 'Hardware & Upgrade (SSD/RAM/GPU)',
        itemType: 'product',
        price: 690.0,
        promoPrice: 599.0,
        stock: 'Mais vendido!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Deixe seu notebook ou PC até 10x mais rápido! Opção com clonagem e instalação na hora.'
      },
      {
        id: 'prd-pc-2b',
        name: 'Monitor Gamer 24" IPS 165Hz 1ms Full HD (HDMI + DisplayPort)',
        category: 'Notebooks & Monitores',
        itemType: 'product',
        price: 999.0,
        promoPrice: 879.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Cores vivas IPS, taxa de 165Hz ultra fluida e bordas finas.'
      },
      {
        id: 'prd-pc-3',
        name: 'Combo Gamer Teclado Mecânico Switch Blue/Red RGB + Mouse 12.000 DPI + Headset 7.1',
        category: 'Periféricos & Redes',
        itemType: 'product',
        price: 349.9,
        promoPrice: 289.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Kit completo de alta durabilidade para setup gamer ou home office.'
      },
      {
        id: 'prd-pc-4',
        name: 'Revisão Completa: Formatação c/ Backup + Limpeza Interna + Troca de Pasta Térmica Prata',
        category: 'Assistência Técnica & Formatação',
        itemType: 'service',
        price: 180.0,
        promoPrice: 150.0,
        stock: 'Bancada aberta hoje!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Backup seguro dos seus arquivos, instalação limpa de sistema/pacote office, drivers e redução de temperatura.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-pc-1',
        title: 'Defeito / Manutenção / Notebook Lento ou Não Liga',
        triggers: 'conserto, nao liga, lento, travando, tela azul, formatar, esquentando, sem video, teclado falhando',
        reply:
          'Fazemos o diagnóstico completo na bancada da **{{empresa}}**! Emitimos sua **Ordem de Serviço (OS)** na hora e você acompanha e aprova tudo pelo WhatsApp. É **Notebook, PC de Mesa ou Console**? Pode trazer hoje ou agendar horário aqui comigo ({{atendente}})!',
        active: true
      },
      {
        id: 'spc-pc-2',
        title: 'Orçamento Monte seu PC / Compatibilidade de Peças',
        triggers: 'montar pc, monte seu pc, configuracao, placa mae, fonte, compativel, ddr4, ddr5, ryzen',
        reply:
          'Show, {{cliente}}! Aqui na **{{empresa}}** montamos sua máquina sob medida verificando 100% de compatibilidade (Processador + Placa-Mãe + RAM + Fonte 80 Plus)! Quais jogos ou programas você pretende rodar e qual sua faixa de orçamento?',
        active: true
      },
      {
        id: 'spc-pc-3',
        title: 'Redes, Roteadores Wi-Fi e Impressoras',
        triggers: 'roteador, wifi, cabo de rede, impressora, toner, cartucho, nobreak',
        reply:
          'Trabalhamos também com linha completa de **Roteadores Wi-Fi 6 Gigabit, Cabos de Rede, Nobreaks, Toners e Manutenção de Impressoras** aqui na **{{empresa}}**! Qual modelo você procura?',
        active: true
      }
    ]
  },

  informatica_gamer: {
    id: 'informatica_gamer',
    group: 'comercio',
    label: 'Loja PC Gamer, Hardware & Periféricos (Só Vendas — Sem Agenda)',
    description: 'Sem Agenda! Foco 100% em venda de PCs montados, placas de vídeo, processadores, monitores e Montador de PC.',
    color: '#2563eb',
    businessNiche: 'Hardware, PC Gamer & E-commerce Tech',
    attendantName: 'Lucas Tech',
    attendantRole: 'Consultor Gamer & Hardware',
    tone: 'closer',
    paymentMethods: 'PIX com 12% OFF à vista ou até 12x sem juros no Cartão',
    deliveryAndWarranty: 'Peças 100% originais lacradas com Nota Fiscal, Garantia de 1 a 3 anos e envio expresso!',
    maxDiscountPercent: 12,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'informatica_gamer_vendas',
      ...structuredClone(STORE_MENU_PRESETS.informatica_gamer_vendas)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Procura **PC Gamer pronto**, **Placa de Vídeo / Processador / SSD** ou quer que eu monte uma cotação sob medida com **12% OFF no PIX**?',
    categories: ['PCs Gamer Prontos', 'Placas de Vídeo & CPUs', 'SSD, RAM & Fontes', 'Monitores & Periféricos'],
    catalog: [
      {
        id: 'prd-gam-1',
        name: 'Placa de Vídeo GeForce RTX 4060 8GB GDDR6 Dual Fan DLSS 3',
        category: 'Placas de Vídeo & CPUs',
        itemType: 'product',
        price: 2399.0,
        promoPrice: 2099.0,
        stock: 'Oferta PIX!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Ray Tracing e DLSS 3 de última geração com 3 anos de garantia.'
      },
      {
        id: 'prd-gam-2',
        name: 'Kit Upgrade Ryzen 5 5600 + Placa-Mãe B550M + 16GB DDR4 (2x8GB 3200MHz)',
        category: 'Placas de Vídeo & CPUs',
        itemType: 'product',
        price: 1899.0,
        promoPrice: 1649.0,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'BIOS já atualizada pronta para instalar e rodar!'
      }
    ],
    specificMessages: []
  },

  clinica: {
    id: 'clinica',
    group: 'saude_beleza',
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
    group: 'saude_beleza',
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
    group: 'saude_beleza',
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
    group: 'servicos_auto',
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
    group: 'servicos_auto',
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
      presetId: 'escritorio_consultoria',
      ...structuredClone(STORE_MENU_PRESETS.escritorio_consultoria),
      menuLabels: { sales: 'Imóveis', orders: 'Propostas', agenda: 'Visitas' }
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
    group: 'servicos_auto',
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
    group: 'comercio',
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
    group: 'alimentacao',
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
    group: 'educacao_b2b',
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

  moda_roupas: {
    id: 'moda_roupas',
    group: 'comercio',
    label: 'Loja de Roupas, Boutique, Calçados & Acessórios',
    description: 'Sem Agenda! Grade de tamanhos (P/M/G/GG), cores, frete grátis, política de troca e vitrine online!',
    color: '#ec4899',
    businessNiche: 'Moda Feminina, Masculina & Calçados',
    attendantName: 'Larissa',
    attendantRole: 'Personal Stylist & Consultora',
    tone: 'closer',
    paymentMethods: 'PIX com 10% OFF à vista ou Cartão em até 6x sem juros',
    deliveryAndWarranty: '1ª Troca Grátis garantida em até 7 dias, envio Correios e Motoboy no mesmo dia!',
    maxDiscountPercent: 12,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'varejo_ecommerce',
      ...structuredClone(STORE_MENU_PRESETS.varejo_ecommerce),
      menuLabels: { sales: 'Coleção & PIX', orders: 'Pedidos & PDV', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Motoboy local no mesmo dia e envio Correios/Jadlog nacional',
        freeShippingThreshold: 250,
        allowStorePickup: true,
        pickupInstructions: 'Retirada na loja física com provador disponível',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Qual tamanho (P, M, G, GG ou numeração) e cor você prefere?'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Quer conferir os **lançamentos da coleção nova**, **promoções** ou procura algum look/numeração específica?',
    categories: ['Nova Coleção', 'Conjuntos & Vestidos', 'Calçados & Bolsas', 'Outlet / Promoção'],
    catalog: [
      {
        id: 'prd-mod-1',
        name: 'Conjunto Alfaiataria Premium (P, M, G — Preto / Off-White / Verde)',
        category: 'Nova Coleção',
        itemType: 'product',
        price: 229.9,
        promoPrice: 199.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Tecido encorpado que não amassa, caimento impecável e 1ª troca grátis!'
      },
      {
        id: 'prd-mod-2',
        name: 'Tênis Casual Couro Legítimo Confort (34 ao 43)',
        category: 'Calçados & Bolsas',
        itemType: 'product',
        price: 269.9,
        promoPrice: 229.9,
        stock: 'Últimos pares!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Palmilha anatômica ultra macia, costura reforçada e envio imediato.'
      }
    ],
    specificMessages: [
      {
        id: 'spc-mod-1',
        title: 'Tabela de Medidas e Troca Garantida',
        triggers: 'tamanho, medida, serve, troca, ficou pequeno, provar',
        reply:
          'Pode comprar sem medo na **{{empresa}}**! Temos tabela de medidas exata e a **1ª troca é 100% grátis** em até 7 dias! Qual tamanho você costuma vestir?',
        active: true
      }
    ]
  },

  mercado_bebidas: {
    id: 'mercado_bebidas',
    group: 'alimentacao',
    label: 'Supermercado, Hortifruti, Açougue ou Adega de Bebidas',
    description: 'Sem Agenda! Pedidos rápidos de mercado, carnes p/ churrasco, bebidas geladas e entrega expressa!',
    color: '#16a34a',
    businessNiche: 'Mercado, Açougue & Adega Express',
    attendantName: 'Bruno',
    attendantRole: 'Atendente de Pedidos & Entregas',
    tone: 'closer',
    paymentMethods: 'PIX Copia-e-Cola, Cartão/Vale-Alimentação na maquininha na entrega ou Dinheiro',
    deliveryAndWarranty: 'Bebidas trincando de geladas, carnes frescas selecionadas e entrega rápida!',
    maxDiscountPercent: 5,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'delivery_cardapio',
      ...structuredClone(STORE_MENU_PRESETS.delivery_cardapio),
      menuLabels: { sales: 'Ofertas & PIX', orders: 'Entregas / PDV', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Entrega rápida em até 35 minutos no bairro e região',
        freeShippingThreshold: 150,
        allowStorePickup: true,
        pickupInstructions: 'Retirada expressa no caixa rápido',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Alguma preferência de corte/ponto ou precisa de gelo/carvão?'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, do **{{empresa}}**! Quer receber nossas **ofertas do dia**, **kits churrasco** ou **bebidas geladas** aí na sua casa?',
    categories: ['Ofertas do Dia', 'Kits Churrasco & Carnes', 'Cervejas & Adega', 'Cesta & Mercearia'],
    catalog: [
      {
        id: 'prd-mer-1',
        name: 'Kit Churrasco Completo (Picanha 1kg + Linguiça Toscana + Pão de Alho + Carvão)',
        category: 'Kits Churrasco & Carnes',
        itemType: 'product',
        price: 149.9,
        promoPrice: 129.9,
        stock: 'Disponível',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Carnes selecionadas embaladas a vácuo prontas para a grelha!'
      },
      {
        id: 'prd-mer-2',
        name: 'Fardo Cerveja Puro Malte Lata 350ml c/ 12 Unidades (Gelada!)',
        category: 'Cervejas & Adega',
        itemType: 'product',
        price: 59.9,
        promoPrice: 52.9,
        stock: 'Trincando!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Já vai gelada pronta para consumo! Entrega expressa.'
      }
    ],
    specificMessages: []
  },

  confeitaria: {
    id: 'confeitaria',
    group: 'alimentacao',
    label: 'Confeitaria, Doceria, Bolos de Festa & Salgados',
    description: 'Sem Agenda clínica! Encomendas de bolos, doces finos, kits festa, pronta-entrega e sinal PIX.',
    color: '#db2777',
    businessNiche: 'Confeitaria Artesanal, Bolos & Kits Festa',
    attendantName: 'Júlia',
    attendantRole: 'Atendente de Encomendas & Pronta-Entrega',
    tone: 'friendly',
    paymentMethods: 'PIX (50% na encomenda ou 100% c/ desconto) e Cartão de Crédito',
    deliveryAndWarranty: 'Ingredientes nobres (chocolate belga), feito no dia da sua festa!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'delivery_cardapio',
      ...structuredClone(STORE_MENU_PRESETS.delivery_cardapio),
      menuLabels: { sales: 'Cardápio Doces', orders: 'Encomendas', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Entrega cuidadosa e retirada agendada no ateliê',
        freeShippingThreshold: 180,
        allowStorePickup: true,
        pickupInstructions: 'Retirada no balcão na data combinada',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Qual sabor de massa/recheio e para qual data/horário você precisa?'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Você busca **doces a pronta-entrega hoje** ou quer ver nossos **Kits Festa e Bolos sob encomenda**?',
    categories: ['Kits Festa Completos', 'Bolos Decorados', 'Doces Pronta-Entrega'],
    catalog: [
      {
        id: 'prd-cnf-1',
        name: 'Kit Festa 20 Pessoas (Bolo 2kg + 100 Salgados + 50 Brigadeiros Gourmet)',
        category: 'Kits Festa Completos',
        itemType: 'product',
        price: 269.9,
        promoPrice: 239.9,
        stock: 'Sob encomenda / Hoje',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Escolha o recheio (Ninho c/ Morango, Brigadeiro Belga ou Doce de Leite c/ Nozes).'
      }
    ],
    specificMessages: []
  },

  autopecas: {
    id: 'autopecas',
    group: 'comercio',
    label: 'Autopeças, Pneus, Baterias & Moto Peças',
    description: 'Sem Agenda! Consulta rápida por placa/modelo/ano do veículo, baterias com entrega socorro e peças!',
    color: '#eab308',
    businessNiche: 'Autopeças, Baterias & Pneus',
    attendantName: 'Leandro',
    attendantRole: 'Balconista Técnico de Peças',
    tone: 'closer',
    paymentMethods: 'PIX com desconto de balcão ou Cartão em até 10x sem juros',
    deliveryAndWarranty: 'Peças novas com garantia de fábrica e entrega expressa via motoboy p/ você ou sua oficina!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'atacado_distribuidora',
      ...structuredClone(STORE_MENU_PRESETS.atacado_distribuidora),
      menuLabels: { sales: 'Peças & PIX', orders: 'Pedidos Balcão', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Motoboy expresso direto para o cliente ou oficina mecânica',
        freeShippingThreshold: 300,
        allowStorePickup: true,
        pickupInstructions: 'Retirada imediata no balcão de peças',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Informe o modelo, ano e motorização do veículo para conferirmos aplicação exata:'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, do balcão da **{{empresa}}**! Qual peça, pneu ou bateria você procura (e qual o **modelo/ano** do carro ou moto)?',
    categories: ['Baterias (Entrega Socorro)', 'Kits Revisão & Filtros', 'Freios & Suspensão', 'Pneus'],
    catalog: [
      {
        id: 'prd-aut-1',
        name: 'Bateria Automotiva 60Ah Selada Livre de Manutenção (18 Meses Garantia)',
        category: 'Baterias (Entrega Socorro)',
        itemType: 'product',
        price: 449.0,
        promoPrice: 389.0,
        stock: 'Entrega em 30min!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Preço à base de troca com instalação grátis no local!'
      }
    ],
    specificMessages: []
  },

  construcao: {
    id: 'construcao',
    group: 'comercio',
    label: 'Materiais de Construção, Elétrica, Hidráulica & Tintas',
    description: 'Sem Agenda! Orçamento rápido de lista de obra, pisos, tintas, ferramentas e entrega no caminhão.',
    color: '#ea580c',
    businessNiche: 'Materiais de Construção, Reforma & Ferramentas',
    attendantName: 'Roberto',
    attendantRole: 'Vendedor Técnico de Obras',
    tone: 'closer',
    paymentMethods: 'PIX à vista c/ desconto de construtor, Boleto faturado CNPJ ou Cartão em até 12x',
    deliveryAndWarranty: 'Frota própria com entrega rápida direto na obra!',
    maxDiscountPercent: 12,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'atacado_distribuidora',
      ...structuredClone(STORE_MENU_PRESETS.atacado_distribuidora),
      menuLabels: { sales: 'Materiais & PIX', orders: 'Entregas Obra', agenda: 'Agenda' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) ao **{{empresa}}**! Aqui é {{atendente}}. Quer cotar sua **lista de materiais de obra**, **tintas**, **elétrica/hidráulica** ou **ferramentas**?',
    categories: ['Tintas & Acabamento', 'Elétrica & Iluminação', 'Ferramentas', 'Básico & Cimento'],
    catalog: [
      {
        id: 'prd-con-1',
        name: 'Tinta Acrílica Fosca Premium Lavável 18 Litros (Branco Neve / Cores)',
        category: 'Tintas & Acabamento',
        itemType: 'product',
        price: 389.9,
        promoPrice: 339.9,
        stock: 'Alto estoque',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Altíssimo rendimento, sem cheiro e cobertura perfeita para áreas internas e externas.'
      }
    ],
    specificMessages: []
  },

  celulares_tech: {
    id: 'celulares_tech',
    group: 'comercio',
    label: 'Loja de Celulares, iPhone, Eletrônicos & Assistência',
    description: 'Venda de iPhones/Xiaomi lacrados e seminovos, avaliação de usado na troca + conserto de tela/bateria!',
    color: '#0284c7',
    businessNiche: 'Smartphones, Apple/Xiaomi & Assistência Express',
    attendantName: 'Matheus',
    attendantRole: 'Especialista Apple & Smartphones',
    tone: 'closer',
    paymentMethods: 'PIX à vista c/ super desconto, Seu Usado na Troca + Cartão em até 18x!',
    deliveryAndWarranty: 'Aparelhos revisados com garantia na nota, brinde película 3D + capinha!',
    maxDiscountPercent: 8,
    bookingConfig: { enabled: true, bookingLabel: 'Reparo Express / Avaliação' },
    storeConfig: {
      presetId: 'hibrido_assistencia',
      ...structuredClone(STORE_MENU_PRESETS.hibrido_assistencia),
      menuLabels: { sales: 'Aparelhos & PIX', orders: 'Vendas / OS', agenda: 'Assistência' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Aqui é {{atendente}}, da **{{empresa}}**! Você procura **iPhone / Smartphone novo ou seminovo**, **acessórios** ou precisa de **troca de tela / bateria na hora**?',
    categories: ['iPhones & Smartphones', 'Acessórios & Áudio', 'Manutenção Express (1 Hora)'],
    catalog: [
      {
        id: 'prd-cel-1',
        name: 'iPhone 15 128GB (Acompanha Capinha MagSafe + Película 3D + Fonte 20W)',
        category: 'iPhones & Smartphones',
        itemType: 'product',
        price: 4899.0,
        promoPrice: 4499.0,
        stock: 'Pronta entrega!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Aparelho impecável com garantia oficial de 1 ano. Aceitamos seu usado como entrada!'
      }
    ],
    specificMessages: []
  },

  moveis_decor: {
    id: 'moveis_decor',
    group: 'comercio',
    label: 'Loja de Móveis, Colchões, Sofás & Decoração',
    description: 'Sem Agenda! Catálogo de sofás retráteis, camas box, guarda-roupas c/ entrega e montagem grátis!',
    color: '#b45309',
    businessNiche: 'Móveis, Colchões & Estofados',
    attendantName: 'Vanessa',
    attendantRole: 'Consultora de Ambientes & Vendas',
    tone: 'closer',
    paymentMethods: 'PIX com 15% OFF de fábrica ou Cartão em até 12x sem juros',
    deliveryAndWarranty: 'Entrega e Montagem Grátis na região com garantia de fábrica!',
    maxDiscountPercent: 15,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'varejo_ecommerce',
      ...structuredClone(STORE_MENU_PRESETS.varejo_ecommerce),
      menuLabels: { sales: 'Móveis & PIX', orders: 'Pedidos Entrega', agenda: 'Agenda' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Você está mobiliando **Sala, Quarto ou Cozinha** hoje? Temos promoções com montagem inclusa!',
    categories: ['Sofás & Sala', 'Colchões & Camas Box', 'Guarda-Roupas & Cozinhas'],
    catalog: [
      {
        id: 'prd-mov-1',
        name: 'Sofá Retrátil e Reclinável 2,30m Veludo Molas Ensacadas',
        category: 'Sofás & Sala',
        itemType: 'product',
        price: 2490.0,
        promoPrice: 1990.0,
        stock: 'Pronta entrega!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Conforto extremo com pillow top, madeira tratada e entrega rápida.'
      }
    ],
    specificMessages: []
  },

  floricultura: {
    id: 'floricultura',
    group: 'comercio',
    label: 'Floricultura, Cestas de Café da Manhã & Presentes',
    description: 'Sem Agenda! Buquês, cestas românticas, orquídeas, mensagem no cartão dedicatória e entrega surpresa!',
    color: '#e11d48',
    businessNiche: 'Floricultura, Cestas & Presentes Especiais',
    attendantName: 'Clara',
    attendantRole: 'Consultora de Presentes & Homenagens',
    tone: 'friendly',
    paymentMethods: 'PIX Copia-e-Cola (libera entrega imediata) ou Link de Cartão à distância',
    deliveryAndWarranty: 'Flores frescas do dia, embalagem de luxo e cartão dedicatória impresso grátis!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'varejo_ecommerce',
      ...structuredClone(STORE_MENU_PRESETS.varejo_ecommerce),
      menuLabels: { sales: 'Buquês & Cestas', orders: 'Entregas Hoje', agenda: 'Agenda' },
      operations: {
        hasDelivery: true,
        deliveryRegionAndTime: 'Entrega surpresa com horário programado hoje mesmo',
        freeShippingThreshold: 220,
        allowStorePickup: true,
        pickupInstructions: 'Retirada rápida na loja',
        askDeliveryAddressOnBuy: true,
        autoSuggestCombos: true,
        orderVariationQuestion: 'Qual frase/dedicatória deseja escrever no cartão e o nome de quem vai receber?'
      }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Vamos surpreender alguém especial hoje com **Buquê de Rosas, Cesta de Café da Manhã ou Presente**?',
    categories: ['Buquês de Rosas', 'Cestas de Café & Chocolates', 'Orquídeas & Arranjos'],
    catalog: [
      {
        id: 'prd-flo-1',
        name: 'Buquê Luxo 12 Rosas Vermelhas Colombianas + Ferrero Rocher + Cartão',
        category: 'Buquês de Rosas',
        itemType: 'product',
        price: 219.9,
        promoPrice: 189.9,
        stock: 'Flores frescas hoje!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Acompanha embalagem especial, laço de cetim e cartão personalizado.'
      }
    ],
    specificMessages: []
  },

  otica: {
    id: 'otica',
    group: 'saude_beleza',
    label: 'Ótica, Óculos de Grau, Solar & Lentes',
    description: 'Armações, lentes antirreflexo/multifocais, orçamento de receita médica por foto + Exame de Vista!',
    color: '#0891b2',
    businessNiche: 'Ótica Especializada & Lentes de Precisão',
    attendantName: 'Renata',
    attendantRole: 'Consultora Óptica',
    tone: 'closer',
    paymentMethods: 'PIX com 15% OFF ou até 10x sem juros no Cartão',
    deliveryAndWarranty: '1 ano de garantia nas lentes e adaptação garantida!',
    maxDiscountPercent: 15,
    bookingConfig: { enabled: true, bookingLabel: 'Exame de Vista / Consultoria' },
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos),
      menuLabels: { sales: 'Óculos & Lentes', orders: 'Pedidos Ótica', agenda: 'Exame de Vista' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}. Você já tem a **receita do seu óculos para orçamento** ou deseja **agendar um Exame de Vista**?',
    categories: ['Combo Armação + Lentes', 'Lentes Multifocais & Filtro Azul', 'Óculos de Sol UV400'],
    catalog: [
      {
        id: 'prd-oti-1',
        name: 'Combo Completo: Armação Acetato/Metal + Lentes Antirreflexo c/ Filtro Luz Azul',
        category: 'Combo Armação + Lentes',
        itemType: 'product',
        price: 399.0,
        promoPrice: 299.0,
        stock: 'Promoção da semana!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Ideal para uso no computador/celular e direção noturna. Acompanha estojo e flanela!'
      }
    ],
    specificMessages: []
  },

  academia: {
    id: 'academia',
    group: 'saude_beleza',
    label: 'Academia, Crossfit, Studio Pilates ou Artes Marciais',
    description: 'Planos mensais/anuais no PIX/recorrência + Agendamento de Aula Experimental Grátis!',
    color: '#f97316',
    businessNiche: 'Academia, Treinamento & Bem-Estar',
    attendantName: 'Letícia',
    attendantRole: 'Consultora de Matrículas',
    tone: 'closer',
    paymentMethods: 'PIX com isenção de matrícula ou Cartão Recorrente (sem ocupar limite!)',
    deliveryAndWarranty: 'Equipamentos novos, ambiente climatizado e professores em sala todos os horários!',
    maxDiscountPercent: 15,
    bookingConfig: { enabled: true, bookingLabel: 'Aula Experimental / Avaliação Física' },
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos),
      menuLabels: { sales: 'Planos & PIX', orders: 'Matrículas', agenda: 'Experimental' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Quer conhecer nossos **planos promocionais sem taxa de matrícula** ou **agendar uma Aula Experimental Grátis** hoje?',
    categories: ['Planos Musculação & Livre', 'Pilates / Funcional / Lutas', 'Avaliação & Personal'],
    catalog: [
      {
        id: 'prd-aca-1',
        name: 'Plano VIP Livre (Musculação + Aulas Coletivas + Sem Taxa de Matrícula)',
        category: 'Planos Musculação & Livre',
        itemType: 'service',
        price: 129.9,
        promoPrice: 99.9,
        stock: 'Vagas promocionais!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Treine todos os dias em qualquer horário com ficha personalizada no app!'
      }
    ],
    specificMessages: []
  },

  advocacia_contabil: {
    id: 'advocacia_contabil',
    group: 'servicos_auto',
    label: 'Escritório de Advocacia, Contabilidade ou Consultoria',
    description: 'Triagem humanizada de clientes, agendamento de reunião presencial/online e honorários/abertura CNPJ.',
    color: '#475569',
    businessNiche: 'Assessoria Jurídica, Contábil & Empresarial',
    attendantName: 'Beatriz',
    attendantRole: 'Secretária Executiva & Triagem',
    tone: 'formal',
    paymentMethods: 'PIX, Transferência Bancária, Boleto e Parcelamento Contratual',
    deliveryAndWarranty: 'Sigilo absoluto, atendimento personalizado por especialistas e acompanhamento digital.',
    maxDiscountPercent: 5,
    bookingConfig: { enabled: true, bookingLabel: 'Reunião c/ Especialista' },
    storeConfig: {
      presetId: 'escritorio_consultoria',
      ...structuredClone(STORE_MENU_PRESETS.escritorio_consultoria)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}. Seja bem-vindo(a) ao escritório **{{empresa}}**. Sou {{atendente}}. Como podemos auxiliá-lo(a) hoje? Posso direcionar sua demanda ou **agendar uma reunião com especialista**.',
    categories: ['Consultas & Pareceres', 'Planos Empresariais / Contábil', 'Regularização & Contratos'],
    catalog: [
      {
        id: 'prd-adv-1',
        name: 'Consulta / Reunião Estratégica Especializada (Presencial ou Videoconferência)',
        category: 'Consultas & Pareceres',
        itemType: 'service',
        price: 350.0,
        promoPrice: 300.0,
        stock: 'Horários disponíveis',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Análise completa do caso/empresa com plano de ação detalhado.'
      }
    ],
    specificMessages: []
  },

  turismo_hotelaria: {
    id: 'turismo_hotelaria',
    group: 'servicos_auto',
    label: 'Pousada, Hotel, Chalés ou Agência de Turismo',
    description: 'Reservas de diárias/quartos, pacotes de viagem, passeios e sinal PIX de reserva!',
    color: '#0d9488',
    businessNiche: 'Hotelaria, Pousada & Pacotes Turísticos',
    attendantName: 'Gabriela',
    attendantRole: 'Central de Reservas',
    tone: 'friendly',
    paymentMethods: 'Sinal PIX p/ garantir reserva + restante no Check-in ou até 10x no Cartão',
    deliveryAndWarranty: 'Café da manhã colonial incluso, Wi-Fi fibra, estacionamento e lazer completo!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: true, bookingLabel: 'Check-in / Reserva', requirePixDeposit: true, depositAmount: 150 },
    storeConfig: {
      presetId: 'barbearia_pet_servicos',
      ...structuredClone(STORE_MENU_PRESETS.barbearia_pet_servicos),
      menuLabels: { sales: 'Suítes & Pacotes', orders: 'Vouchers', agenda: 'Reservas' }
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à Central de Reservas da **{{empresa}}**! Para quais datas e quantas pessoas você deseja cotar sua hospedagem/passeio?',
    categories: ['Suítes & Chalés (Diárias)', 'Pacotes Fim de Semana', 'Passeios & Experiências'],
    catalog: [
      {
        id: 'prd-tur-1',
        name: 'Suíte Master Casal c/ Hidromassagem + Café da Manhã Incluso (Diária)',
        category: 'Suítes & Chalés (Diárias)',
        itemType: 'service',
        price: 420.0,
        promoPrice: 369.0,
        stock: 'Últimas suítes!',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Vista privilegiada, ar-condicionado, frigobar e café da manhã completo.'
      }
    ],
    specificMessages: []
  },

  atacado_b2b: {
    id: 'atacado_b2b',
    group: 'educacao_b2b',
    label: 'Distribuidora, Atacado & Fornecedor p/ Revendedores',
    description: 'Sem Agenda! Foco em lojistas/revendedores, tabela de atacado por caixa/fardo, pedido mínimo e CNPJ!',
    color: '#4f46e5',
    businessNiche: 'Atacado, Distribuição & B2B',
    attendantName: 'Eduardo',
    attendantRole: 'Representante Comercial Atacado',
    tone: 'closer',
    paymentMethods: 'PIX Atacado c/ desconto máximo, Boleto CNPJ (após análise) e Cartão',
    deliveryAndWarranty: 'Nota Fiscal p/ revenda, despacho em 24h por transportadora para todo o país!',
    maxDiscountPercent: 10,
    bookingConfig: { enabled: false },
    storeConfig: {
      presetId: 'atacado_distribuidora',
      ...structuredClone(STORE_MENU_PRESETS.atacado_distribuidora)
    },
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) ao Atacado **{{empresa}}**! Aqui é {{atendente}}. Quer receber nossa **Tabela Oficial de Revenda (Alta Margem)** para abastecer sua loja?',
    categories: ['Caixas Fechadas (Maior Margem)', 'Kits Inicial Revendedor', 'Mais Giro no Varejo'],
    catalog: [
      {
        id: 'prd-b2b-1',
        name: 'Kit Inicial Revendedor Lucro 100% (30 Peças Sortidas Mais Vendidas)',
        category: 'Kits Inicial Revendedor',
        itemType: 'product',
        price: 890.0,
        promoPrice: 749.0,
        stock: 'Pronta expedição',
        imageUrl: '',
        checkoutUrl: '',
        active: true,
        description: 'Preço unitário de atacado imbatível para revender com até 120% de margem!'
      }
    ],
    specificMessages: []
  },

  farmacia: {
    id: 'farmacia',
    group: 'comercio',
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
    group: 'educacao_b2b',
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
