import type { Localized, Project, SiteContent, SkillGroup, SocialIcon, SocialLink } from '../src/content/types';

export class ContentError extends Error {
  constructor(field: string) {
    super(field);
    this.name = 'ContentError';
  }
}

const SOCIAL_ICONS: SocialIcon[] = ['github', 'mail', 'instagram', 'telegram', 'discord', 'link'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

function fail(field: string): never {
  throw new ContentError(field);
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(field);
  return value as Record<string, unknown>;
}

function asString(value: unknown, field: string, max: number, min = 1): string {
  if (typeof value !== 'string') fail(field);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) fail(field);
  return trimmed;
}

function asId(value: unknown, field: string): string {
  const id = asString(value, field, 40);
  if (!ID_RE.test(id)) fail(field);
  return id;
}

function asLocalized(value: unknown, field: string, max: number): Localized {
  const object = asObject(value, field);
  return {
    es: asString(object.es, `${field}.es`, max),
    en: asString(object.en, `${field}.en`, max),
  };
}

function asUrl(value: unknown, field: string, allowMail = false): string {
  const url = asString(value, field, 500, 0);
  if (url === '') return '';
  if (url.startsWith('/')) {
    if (url.startsWith('//') || url.includes('..')) fail(field);
    return url;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    fail(field);
  }
  const allowed =
    parsed.protocol === 'https:' || parsed.protocol === 'http:' || (allowMail && parsed.protocol === 'mailto:');
  if (!allowed) fail(field);
  return url;
}

function asBool(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') fail(field);
  return value;
}

function asArray(value: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail(field);
  return value;
}

export function sanitizeContent(input: unknown): SiteContent {
  const root = asObject(input, 'content');

  const p = asObject(root.profile, 'profile');
  const email = asString(p.email, 'profile.email', 160);
  if (!EMAIL_RE.test(email)) fail('profile.email');
  const avatarUrl = asUrl(p.avatarUrl, 'profile.avatarUrl');
  if (!avatarUrl) fail('profile.avatarUrl');
  const profile = {
    nickname: asString(p.nickname, 'profile.nickname', 60),
    name: asString(p.name, 'profile.name', 80),
    role: asLocalized(p.role, 'profile.role', 120),
    tagline: asLocalized(p.tagline, 'profile.tagline', 400),
    status: asLocalized(p.status, 'profile.status', 160),
    location: asLocalized(p.location, 'profile.location', 120),
    about: asLocalized(p.about, 'profile.about', 6000),
    avatarUrl,
    email,
  };

  const socialIds = new Set<string>();
  const socials: SocialLink[] = asArray(root.socials, 'socials', 12).map((raw, index) => {
    const field = `socials[${index}]`;
    const item = asObject(raw, field);
    const id = asId(item.id, `${field}.id`);
    if (socialIds.has(id)) fail(`${field}.id`);
    socialIds.add(id);
    const icon = asString(item.icon, `${field}.icon`, 20) as SocialIcon;
    if (!SOCIAL_ICONS.includes(icon)) fail(`${field}.icon`);
    return {
      id,
      label: asString(item.label, `${field}.label`, 40),
      handle: asString(item.handle, `${field}.handle`, 120, 0),
      url: asUrl(item.url, `${field}.url`, true),
      icon,
      visible: asBool(item.visible, `${field}.visible`),
    };
  });

  const groupIds = new Set<string>();
  const skillGroups: SkillGroup[] = asArray(root.skillGroups, 'skillGroups', 12).map((raw, index) => {
    const field = `skillGroups[${index}]`;
    const item = asObject(raw, field);
    const id = asId(item.id, `${field}.id`);
    if (groupIds.has(id)) fail(`${field}.id`);
    groupIds.add(id);
    return {
      id,
      title: asLocalized(item.title, `${field}.title`, 60),
      items: asArray(item.items, `${field}.items`, 30).map((entry, j) =>
        asString(entry, `${field}.items[${j}]`, 40),
      ),
    };
  });

  const projectIds = new Set<string>();
  const projects: Project[] = asArray(root.projects, 'projects', 30).map((raw, index) => {
    const field = `projects[${index}]`;
    const item = asObject(raw, field);
    const id = asId(item.id, `${field}.id`);
    if (projectIds.has(id)) fail(`${field}.id`);
    projectIds.add(id);
    const order = item.order;
    if (typeof order !== 'number' || !Number.isFinite(order) || order < 0 || order > 999) fail(`${field}.order`);
    return {
      id,
      name: asString(item.name, `${field}.name`, 100),
      year: asString(item.year, `${field}.year`, 10, 0),
      tagline: asLocalized(item.tagline, `${field}.tagline`, 300),
      description: asLocalized(item.description, `${field}.description`, 3000),
      tags: asArray(item.tags, `${field}.tags`, 20).map((entry, j) => asString(entry, `${field}.tags[${j}]`, 30)),
      repoUrl: asUrl(item.repoUrl, `${field}.repoUrl`),
      demoUrl: asUrl(item.demoUrl, `${field}.demoUrl`),
      releaseUrl: asUrl(item.releaseUrl, `${field}.releaseUrl`),
      image: asUrl(item.image, `${field}.image`),
      visible: asBool(item.visible, `${field}.visible`),
      order,
    };
  });

  const seo = asObject(root.seo, 'seo');
  return {
    version: 1,
    profile,
    socials,
    skillGroups,
    projects,
    seo: {
      title: asLocalized(seo.title, 'seo.title', 120),
      description: asLocalized(seo.description, 'seo.description', 300),
    },
  };
}
