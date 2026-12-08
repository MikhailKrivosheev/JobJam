import type { ContentLang, VacancyFamily } from './vacancy-rows';

interface FamilyTexts {
  intro: string;
  requirements: readonly string[];
  responsibilities: readonly string[];
}

const FAMILY_TEXTS: Record<ContentLang, Record<VacancyFamily, FamilyTexts>> = {
  ru: {
    frontend: {
      intro:
        'Мы развиваем продукт, которым каждый день пользуются миллионы людей, и ищем разработчика, который любит интерфейсы и заботится о деталях.',
      requirements: [
        'Опыт коммерческой frontend-разработки от 3 лет',
        'Уверенное знание React и TypeScript',
        'Понимание принципов доступности и адаптивной вёрстки',
        'Опыт написания unit- и e2e-тестов',
      ],
      responsibilities: [
        'Разрабатывать новые разделы продукта вместе с дизайнерами и бэкендом',
        'Развивать дизайн-систему и общие компоненты',
        'Следить за производительностью и качеством кода',
        'Участвовать в код-ревью и планировании',
      ],
    },
    fullstack: {
      intro:
        'Небольшая продуктовая команда, где каждый отвечает за фичу целиком — от схемы БД до интерфейса.',
      requirements: [
        'Опыт разработки на Node.js и React от 3 лет',
        'Уверенный TypeScript',
        'Опыт работы с PostgreSQL и проектирования API',
        'Готовность разбираться в инфраструктуре',
      ],
      responsibilities: [
        'Проектировать и реализовывать фичи на всём стеке',
        'Писать тесты и поддерживать CI',
        'Общаться с пользователями и продактом',
      ],
    },
    backend: {
      intro: 'Мы строим высоконагруженные сервисы и ищем инженера в команду платформы.',
      requirements: [
        'Опыт backend-разработки от 3 лет',
        'Знание реляционных баз данных и очередей',
        'Понимание принципов построения распределённых систем',
      ],
      responsibilities: [
        'Разрабатывать и поддерживать сервисы',
        'Улучшать надёжность и наблюдаемость',
        'Участвовать в дежурствах',
      ],
    },
    mobile: {
      intro: 'Мобильное приложение — наш главный продукт, и мы усиливаем команду разработки.',
      requirements: [
        'Опыт мобильной разработки от 3 лет',
        'Публикация приложений в сторах',
        'Понимание архитектурных паттернов',
      ],
      responsibilities: [
        'Разрабатывать новые экраны и сценарии',
        'Поддерживать качество и стабильность приложения',
        'Работать в паре с дизайнерами',
      ],
    },
    devops: {
      intro:
        'Ищем инженера, который поможет развивать облачную платформу и инструменты разработки.',
      requirements: [
        'Опыт работы с Kubernetes в продакшене',
        'Инфраструктура как код (Terraform, Ansible)',
        'Опыт настройки мониторинга и алертинга',
      ],
      responsibilities: [
        'Поддерживать и развивать кластеры',
        'Автоматизировать процессы доставки',
        'Помогать командам с инфраструктурой',
      ],
    },
    data: {
      intro: 'Команда данных строит хранилище и пайплайны для аналитики и ML.',
      requirements: [
        'Опыт работы с Python и SQL от 3 лет',
        'Опыт со Spark или аналогами',
        'Понимание оркестрации пайплайнов',
      ],
      responsibilities: [
        'Разрабатывать ETL-пайплайны',
        'Поддерживать качество данных',
        'Работать с аналитиками и ML-инженерами',
      ],
    },
  },
  en: {
    frontend: {
      intro:
        'We are building a product used by millions of people every day and are looking for an engineer who cares about interfaces and details.',
      requirements: [
        '3+ years of professional frontend development',
        'Strong React and TypeScript skills',
        'Solid understanding of accessibility and responsive layouts',
        'Experience with unit and end-to-end testing',
      ],
      responsibilities: [
        'Ship new product areas together with design and backend',
        'Evolve the design system and shared components',
        'Own performance and code quality',
        'Take part in code review and planning',
      ],
    },
    fullstack: {
      intro:
        'A small product team where every engineer owns features end to end — from the database schema to the UI.',
      requirements: [
        '3+ years with Node.js and React',
        'Strong TypeScript',
        'Experience with PostgreSQL and API design',
        'Willingness to dig into infrastructure',
      ],
      responsibilities: [
        'Design and build features across the stack',
        'Write tests and keep CI green',
        'Talk to users and the product manager',
      ],
    },
    backend: {
      intro: 'We run high-load services and are hiring an engineer for the platform team.',
      requirements: [
        '3+ years of backend development',
        'Experience with relational databases and queues',
        'Understanding of distributed systems',
      ],
      responsibilities: [
        'Build and maintain services',
        'Improve reliability and observability',
        'Join the on-call rotation',
      ],
    },
    mobile: {
      intro: 'Our mobile app is our main product, and we are growing the team.',
      requirements: [
        '3+ years of mobile development',
        'Apps published to the stores',
        'Good grasp of architecture patterns',
      ],
      responsibilities: [
        'Build new screens and flows',
        'Keep the app stable and fast',
        'Pair with designers',
      ],
    },
    devops: {
      intro: 'We are looking for an engineer to grow our cloud platform and developer tooling.',
      requirements: [
        'Kubernetes in production',
        'Infrastructure as code (Terraform)',
        'Monitoring and alerting experience',
      ],
      responsibilities: [
        'Run and evolve the clusters',
        'Automate delivery',
        'Help product teams with infrastructure',
      ],
    },
    data: {
      intro: 'The data team builds the warehouse and pipelines for analytics and ML.',
      requirements: ['3+ years with Python and SQL', 'Spark or similar', 'Pipeline orchestration'],
      responsibilities: [
        'Build ETL pipelines',
        'Keep data quality high',
        'Work with analysts and ML engineers',
      ],
    },
  },
};

const CONDITIONS: Record<ContentLang, readonly string[]> = {
  ru: [
    'Официальное оформление и белая зарплата',
    'ДМС со стоматологией',
    'Гибкое начало рабочего дня',
    'Бюджет на обучение и конференции',
  ],
  en: [
    'Equity and a competitive salary',
    'Health insurance',
    'Flexible working hours',
    'Learning and conference budget',
  ],
};

const COMPANY_ABOUT: Record<ContentLang, (company: string) => string> = {
  ru: (company) =>
    `${company} — технологическая компания с сильной инженерной культурой и собственными продуктами.`,
  en: (company) =>
    `${company} is a technology company with a strong engineering culture and its own products.`,
};

export function familyTexts(lang: ContentLang, family: VacancyFamily): FamilyTexts {
  return FAMILY_TEXTS[lang][family];
}

export function conditionsFor(lang: ContentLang): readonly string[] {
  return CONDITIONS[lang];
}

export function companyAbout(lang: ContentLang, company: string): string {
  return COMPANY_ABOUT[lang](company);
}

export function descriptionFor(lang: ContentLang, family: VacancyFamily, title: string): string {
  const { intro } = familyTexts(lang, family);
  return lang === 'ru'
    ? `${intro}\n\nВ роли «${title}» вы будете работать в кросс-функциональной команде из 6–8 человек. У нас короткий цикл релизов, внимание к качеству и открытые обсуждения решений.\n\nМы ценим самостоятельность, умение договариваться и желание делать продукт лучше.`
    : `${intro}\n\nAs a ${title} you will work in a cross-functional team of 6–8 people. We ship often, care about quality and discuss decisions openly.\n\nWe value ownership, clear communication and a drive to make the product better.`;
}

interface AnalysisInput {
  lang: ContentLang;
  matched: readonly string[];
  missing: readonly string[];
  total: number;
  hasSalary: boolean;
  remote: boolean;
  englishLevel: string | undefined;
}

export function analysisTexts(input: AnalysisInput): {
  strengths: string[];
  concerns: string[];
  explanation: string;
} {
  const { lang, matched, missing, total } = input;
  const ru = lang === 'ru';
  const strengths: string[] = [];
  const concerns: string[] = [];
  if (matched.length > 0) {
    strengths.push(
      ru
        ? `Совпадает ${String(matched.length)} из ${String(total)} ключевых навыков: ${matched.join(', ')}`
        : `${String(matched.length)} of ${String(total)} key skills match: ${matched.join(', ')}`,
    );
  }
  if (input.remote) {
    strengths.push(ru ? 'Удалённый формат, как в вашем профиле' : 'Remote, as in your profile');
  }
  if (input.hasSalary) {
    strengths.push(ru ? 'Вилка не ниже вашего минимума' : 'The salary range meets your minimum');
  } else {
    concerns.push(ru ? 'Зарплата не указана' : 'Salary is not specified');
  }
  if (missing.length > 0) {
    concerns.push(
      ru ? `Нет опыта с: ${missing.join(', ')}` : `No experience with: ${missing.join(', ')}`,
    );
  }
  if (input.englishLevel) {
    concerns.push(
      ru
        ? `Нужен английский уровня ${input.englishLevel}`
        : `English at ${input.englishLevel} level is required`,
    );
  }
  const explanation = ru
    ? `Вакансия хорошо совпадает по стеку (${String(matched.length)} из ${String(total)} навыков). ${missing.length > 0 ? 'Перед откликом стоит подтянуть недостающие навыки или упомянуть смежный опыт в письме.' : 'Все ключевые навыки есть в вашем профиле.'}`
    : `The stack overlaps well (${String(matched.length)} of ${String(total)} skills). ${missing.length > 0 ? 'Mention related experience in the letter to cover the missing skills.' : 'Every key skill is in your profile.'}`;
  return { strengths, concerns, explanation };
}
