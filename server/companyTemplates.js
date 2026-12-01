/**
 * Templates Prontos por Nicho para Criação Rápida de Novas Empresas
 * Cada template já entrega categorias organizadas, catálogo de alta conversão,
 * scripts de objeção, mensagens específicas e perfil Closer configurado.
 */

export const COMPANY_NICHE_TEMPLATES = {
  suplementos: {
    id: 'suplementos',
    label: 'Loja de Suplementos & Fitness',
    description: 'Categorias prontas de Whey Protein, Creatina, Pré-Treino e Combos com foco em conversão.',
    color: '#ef4444',
    businessNiche: 'Suplementos Alimentares & Artigos Fitness',
    attendantName: 'Rafael',
    attendantRole: 'Consultor Esportivo & Vendas',
    tone: 'closer',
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

  blank: {
    id: 'blank',
    label: 'Empresa em Branco (Criar Suas Categorias)',
    description: 'Comece limpo e crie as categorias exatas do seu negócio.',
    color: '#06b6d4',
    businessNiche: 'Comércio & Serviços',
    attendantName: 'Atendente',
    attendantRole: 'Consultor(a) Comercial',
    tone: 'closer',
    paymentMethods: 'PIX, Cartão de Crédito e Boleto',
    deliveryAndWarranty: 'Entrega rápida e garantia oficial',
    maxDiscountPercent: 10,
    welcomeMessage:
      '{{saudacao}}, {{cliente}}! Bem-vindo(a) à **{{empresa}}**! Aqui é {{atendente}}, como posso te ajudar hoje?',
    categories: ['Produtos', 'Serviços', 'Promoções'],
    catalog: [],
    specificMessages: []
  }
};
