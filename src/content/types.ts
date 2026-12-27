export type Lang = 'es' | 'en';

export type Localized = {
  es: string;
  en: string;
};

export type SocialIcon = 'github' | 'mail' | 'instagram' | 'telegram' | 'discord' | 'link';

export type SocialLink = {
  id: string;
  label: string;
  handle: string;
  url: string;
  icon: SocialIcon;
  visible: boolean;
};

export type SkillGroup = {
  id: string;
  title: Localized;
  items: string[];
};

export type Project = {
  id: string;
  name: string;
  year: string;
  tagline: Localized;
  description: Localized;
  tags: string[];
  repoUrl: string;
  demoUrl: string;
  releaseUrl: string;
  image: string;
  visible: boolean;
  order: number;
};

export type Profile = {
  nickname: string;
  name: string;
  role: Localized;
  tagline: Localized;
  status: Localized;
  location: Localized;
  about: Localized;
  avatarUrl: string;
  email: string;
};

export type SiteContent = {
  version: number;
  profile: Profile;
  socials: SocialLink[];
  skillGroups: SkillGroup[];
  projects: Project[];
  seo: {
    title: Localized;
    description: Localized;
  };
};
