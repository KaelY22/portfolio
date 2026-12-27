import type { Lang } from './types';

export const ui = {
  es: {
    langLabel: 'English',
    langCode: 'EN',
    nav: { about: 'Sobre mí', projects: 'Proyectos', stack: 'Stack', contact: 'Contacto', menu: 'Abrir menú', close: 'Cerrar menú' },
    hero: { kicker: 'Portafolio', projects: 'Ver proyectos', contact: 'Hablemos' },
    about: { title: 'Sobre mí', kicker: 'Quién está detrás', now: 'Ahora', location: 'Ubicación' },
    projects: {
      title: 'Proyectos',
      kicker: 'Cosas que he construido',
      code: 'Código',
      demo: 'Demo',
      release: 'Release',
      empty: 'Todavía no hay proyectos publicados.',
    },
    stack: { title: 'Stack', kicker: 'Con lo que trabajo' },
    contact: {
      title: 'Hablemos',
      kicker: 'Contacto',
      lead: '¿Tienes una idea, un proyecto o simplemente quieres decir hola? Escríbeme.',
      copy: 'Copiar',
      copied: 'Copiado',
      copyDiscord: 'Copiar usuario',
    },
    footer: { built: 'Hecho por Kael', source: 'Código de este sitio', top: 'Volver arriba' },
  },
  en: {
    langLabel: 'Español',
    langCode: 'ES',
    nav: { about: 'About', projects: 'Projects', stack: 'Stack', contact: 'Contact', menu: 'Open menu', close: 'Close menu' },
    hero: { kicker: 'Portfolio', projects: 'See projects', contact: "Let's talk" },
    about: { title: 'About', kicker: 'Who is behind this', now: 'Now', location: 'Location' },
    projects: {
      title: 'Projects',
      kicker: 'Things I have built',
      code: 'Code',
      demo: 'Demo',
      release: 'Release',
      empty: 'No published projects yet.',
    },
    stack: { title: 'Stack', kicker: 'What I work with' },
    contact: {
      title: "Let's talk",
      kicker: 'Contact',
      lead: 'Have an idea, a project, or just want to say hi? Drop me a message.',
      copy: 'Copy',
      copied: 'Copied',
      copyDiscord: 'Copy handle',
    },
    footer: { built: 'Built by Kael', source: 'Source of this site', top: 'Back to top' },
  },
} as const;

export type Ui = typeof ui;
export type UiLang = Lang;
