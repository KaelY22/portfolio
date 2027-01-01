import type { Lang } from './types';

export const ui = {
  es: {
    langLabel: 'English',
    langCode: 'EN',
    nav: { about: 'La marca', projects: 'Proyectos', stack: 'Stack', contact: 'Contacto', menu: 'Abrir menú', close: 'Cerrar menú' },
    hero: { kicker: 'Marca personal', projects: 'Ver proyectos', contact: 'Hablemos', byline: 'por' },
    about: { title: 'La marca', kicker: 'Qué es KYVEM', now: 'Ahora', location: 'Ubicación' },
    projects: {
      title: 'Productos y proyectos',
      kicker: 'Lo que sale del sello',
      code: 'Código',
      demo: 'Demo',
      release: 'Release',
      empty: 'Todavía no hay proyectos publicados.',
    },
    stack: { title: 'Stack', kicker: 'Con lo que se construye' },
    contact: {
      title: 'Hablemos',
      kicker: 'Contacto',
      lead: '¿Tienes una idea, un proyecto o una duda? Escríbeme: del otro lado contesto yo, no un bot.',
      copy: 'Copiar',
      copied: 'Copiado',
      copyDiscord: 'Copiar usuario',
    },
    footer: { built: 'KYVEM, marca personal de Kael', source: 'Código de este sitio', top: 'Volver arriba' },
  },
  en: {
    langLabel: 'Español',
    langCode: 'ES',
    nav: { about: 'The brand', projects: 'Projects', stack: 'Stack', contact: 'Contact', menu: 'Open menu', close: 'Close menu' },
    hero: { kicker: 'Personal brand', projects: 'See projects', contact: "Let's talk", byline: 'by' },
    about: { title: 'The brand', kicker: 'What KYVEM is', now: 'Now', location: 'Location' },
    projects: {
      title: 'Products & projects',
      kicker: 'What comes out of the seal',
      code: 'Code',
      demo: 'Demo',
      release: 'Release',
      empty: 'No published projects yet.',
    },
    stack: { title: 'Stack', kicker: 'What it is built with' },
    contact: {
      title: "Let's talk",
      kicker: 'Contact',
      lead: 'Have an idea, a project or a question? Write to me: the person answering is Kael, not a bot.',
      copy: 'Copy',
      copied: 'Copied',
      copyDiscord: 'Copy handle',
    },
    footer: { built: "KYVEM, Kael's personal brand", source: 'Source of this site', top: 'Back to top' },
  },
} as const;

export type Ui = typeof ui;
export type UiLang = Lang;
