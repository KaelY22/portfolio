import { useEffect, useMemo, useRef, useState } from 'react';
import defaultContentRaw from '../content/defaultContent.json';
import type { Lang, SiteContent, SocialLink } from '../content/types';
import { ui } from '../content/ui';
import { fetchContent } from '../lib/api';
import { loadLang, saveLang } from '../lib/lang';
import {
  ArrowDown,
  ArrowUpRight,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  MenuIcon,
  SocialIconView,
} from '../components/Icons';
import { BrandIsotype, BrandMark, BrandWordmark } from '../components/Logo';
import '../styles/site.css';

const defaultContent = defaultContentRaw as SiteContent;
const SOURCE_URL = 'https://github.com/KaelY22/kyvem';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default function Home() {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [lang, setLang] = useState<Lang>(loadLang);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);

  const u = ui[lang];
  const { profile } = content;

  const navItems = [
    { href: '#about', label: u.nav.about },
    { href: '#projects', label: u.nav.projects },
    { href: '#stack', label: u.nav.stack },
    { href: '#contact', label: u.nav.contact },
  ];

  const projects = useMemo(
    () => content.projects.filter((project) => project.visible).sort((a, b) => a.order - b.order),
    [content.projects],
  );

  const socials = useMemo(() => content.socials.filter((social) => social.visible), [content.socials]);

  const tickerWords = useMemo(() => {
    const items = Array.from(new Set(content.skillGroups.flatMap((group) => group.items)));
    return items.length > 0 ? items.slice(0, 18) : ['React', 'TypeScript', 'Cloudflare', 'Kotlin'];
  }, [content.skillGroups]);

  const aboutParagraphs = useMemo(() => splitParagraphs(profile.about[lang]), [profile.about, lang]);

  const copiedSocial = copiedId ? socials.find((social) => social.id === copiedId) : undefined;

  useEffect(() => {
    let alive = true;
    fetchContent()
      .then((data) => {
        if (alive && data && Array.isArray(data.projects) && data.profile) setContent(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = content.seo.title[lang];
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', content.seo.description[lang]);
  }, [content, lang]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [menuOpen]);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]')).filter(
      (node) => !node.classList.contains('is-visible'),
    );
    if (nodes.length === 0) return;
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [content, lang]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  function switchLang(next: Lang) {
    setLang(next);
    saveLang(next);
  }

  async function copyHandle(social: SocialLink) {
    const text = social.handle;
    if (!text) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        ok = document.execCommand('copy');
        helper.remove();
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopiedId(social.id);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedId(null), 1800);
  }

  const year = new Date().getFullYear();

  return (
    <div className="site">
      <a className="skip-link" href="#main">
        {lang === 'es' ? 'Saltar al contenido' : 'Skip to content'}
      </a>

      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="wrap header-inner">
          <a className="brand" href="#top" aria-label={`${profile.nickname} — ${profile.name}`}>
            <BrandIsotype className="brand-badge" />
            <BrandWordmark className="brand-word" />
          </a>

          <nav className="nav-desktop" aria-label="Principal">
            {navItems.map((item, index) => (
              <a key={item.href} href={item.href}>
                <span className="nav-num">{pad(index + 1)}</span>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <div className="lang-switch" role="group" aria-label="Idioma / Language">
              {(['es', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`lang-btn${lang === code ? ' is-active' : ''}`}
                  onClick={() => switchLang(code)}
                  aria-pressed={lang === code}
                  aria-label={code === 'es' ? 'Español' : 'English'}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="menu-btn"
              aria-label={menuOpen ? u.nav.close : u.nav.menu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="mobile-menu" className="mobile-menu">
            <nav className="wrap mobile-nav" aria-label="Principal">
              {navItems.map((item, index) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                  <span className="mobile-num">{pad(index + 1)}</span>
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="wrap mobile-menu-foot">
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </div>
          </div>
        )}
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="eyebrow-line" aria-hidden="true"></span>
                {u.hero.kicker} — {year}
              </p>
              <h1 className="hero-title">
                <span className="sr-only">{profile.nickname},</span>
                <BrandWordmark className="hero-wordmark" />
                <span className="hero-name">
                  {u.hero.byline} {profile.name}
                </span>
              </h1>
              <p className="hero-role">{profile.role[lang]}</p>
              <p className="hero-tagline">{profile.tagline[lang]}</p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#projects">
                  {u.hero.projects}
                  <ArrowDown />
                </a>
                <a className="btn btn-ghost" href="#contact">
                  {u.hero.contact}
                  <ArrowUpRight />
                </a>
              </div>
              <p className="hero-meta">
                <span className="status-dot" aria-hidden="true"></span>
                {profile.status[lang]}
              </p>
            </div>

            <div className="hero-portrait">
              <div className="portrait-wrap">
                <span className="portrait-star" aria-hidden="true">
                  *
                </span>
                <div className="portrait-ring" aria-hidden="true"></div>
                <div className="portrait-frame">
                  <img src={profile.avatarUrl} alt={profile.name} width={288} height={288} />
                </div>
                <div className="portrait-chip">
                  <span className="chip-dot" aria-hidden="true"></span>
                  {profile.location[lang]}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((groupIndex) => (
              <div className="ticker-group" key={groupIndex}>
                {tickerWords.map((word) => (
                  <span className="ticker-item" key={`${groupIndex}-${word}`}>
                    {word}
                    <span className="ticker-sep">·</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="section" id="about">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">
                <span className="eyebrow-num">01</span>
                <span className="eyebrow-line" aria-hidden="true"></span>
                {u.about.kicker}
              </p>
              <h2 className="section-title">{u.about.title}</h2>
            </div>

            <div className="about-grid">
              <aside className="about-aside" data-reveal>
                <dl className="about-facts">
                  <div>
                    <dt>{u.about.now}</dt>
                    <dd>{profile.status[lang]}</dd>
                  </div>
                  <div>
                    <dt>{u.about.location}</dt>
                    <dd>{profile.location[lang]}</dd>
                  </div>
                </dl>
              </aside>
              <div className="about-body" data-reveal>
                {aboutParagraphs.map((paragraph, index) => (
                  <p key={index} className={index === 0 ? 'about-lead' : undefined}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="projects">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">
                <span className="eyebrow-num">02</span>
                <span className="eyebrow-line" aria-hidden="true"></span>
                {u.projects.kicker}
              </p>
              <h2 className="section-title">{u.projects.title}</h2>
            </div>

            {projects.length === 0 ? (
              <p className="projects-empty">{u.projects.empty}</p>
            ) : (
              <div className="projects-list">
                {projects.map((project, index) => {
                  const mediaHref = project.demoUrl || project.repoUrl || project.releaseUrl;
                  const links: Array<{ label: string; href: string; primary?: boolean }> = [];
                  if (project.demoUrl) links.push({ label: u.projects.demo, href: project.demoUrl, primary: true });
                  if (project.repoUrl) links.push({ label: u.projects.code, href: project.repoUrl });
                  if (project.releaseUrl) links.push({ label: u.projects.release, href: project.releaseUrl });

                  const metaParts: string[] = [];
                  if (/^https?:\/\/github\.com\//i.test(project.repoUrl)) {
                    metaParts.push(project.repoUrl.replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, ''));
                  }
                  if (project.year) metaParts.push(project.year);

                  const media = project.image ? (
                    <img src={project.image} alt={project.name} width={1200} height={750} loading="lazy" />
                  ) : (
                    <div className="project-media-fallback">
                      <BrandMark className="fallback-mark" />
                      <span className="fallback-name">
                        {project.name}
                        <span className="accent-dot">.</span>
                      </span>
                    </div>
                  );

                  return (
                    <article
                      key={project.id}
                      className={`project${index % 2 === 1 ? ' project-reverse' : ''}`}
                      data-reveal
                    >
                      <div className="project-media-wrap">
                        {mediaHref ? (
                          <a
                            className="project-media"
                            href={mediaHref}
                            target="_blank"
                            rel="noreferrer"
                            tabIndex={-1}
                            aria-hidden="true"
                          >
                            {media}
                          </a>
                        ) : (
                          <div className="project-media">{media}</div>
                        )}
                      </div>

                      <div className="project-info">
                        <div className="project-top">
                          <span className="project-num">
                            {pad(index + 1)} / {pad(projects.length)}
                          </span>
                          {metaParts.length > 0 && (
                            <span className="project-meta">
                              {metaParts.map((part) => (
                                <span key={part}>{part}</span>
                              ))}
                            </span>
                          )}
                        </div>
                        <h3 className="project-title">{project.name}</h3>
                        <p className="project-tagline">{project.tagline[lang]}</p>
                        <p className="project-desc">{project.description[lang]}</p>
                        {project.tags.length > 0 && (
                          <ul className="tag-list">
                            {project.tags.map((tag) => (
                              <li key={tag}>{tag}</li>
                            ))}
                          </ul>
                        )}
                        {links.length > 0 && (
                          <div className="project-links">
                            {links.map((link) => (
                              <a
                                key={link.href}
                                className={`project-link${link.primary ? ' is-primary' : ''}`}
                                href={link.href}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {link.label}
                                <ArrowUpRight />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="section" id="stack">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">
                <span className="eyebrow-num">03</span>
                <span className="eyebrow-line" aria-hidden="true"></span>
                {u.stack.kicker}
              </p>
              <h2 className="section-title">{u.stack.title}</h2>
            </div>

            <div className="stack-grid">
              {content.skillGroups.map((group, index) => (
                <div
                  className="stack-card"
                  key={group.id}
                  data-reveal
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <div className="stack-card-head">
                    <span className="stack-num">{pad(index + 1)}</span>
                    <h3>{group.title[lang]}</h3>
                  </div>
                  <ul className="stack-items">
                    {group.items.map((item) => (
                      <li key={item}>
                        <span className="stack-bullet" aria-hidden="true"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-contact" id="contact">
          <div className="wrap">
            <div className="contact-panel" data-reveal>
              <div className="contact-grid">
                <div className="contact-intro">
                  <p className="eyebrow">
                    <span className="eyebrow-num">04</span>
                    <span className="eyebrow-line" aria-hidden="true"></span>
                    {u.contact.kicker}
                  </p>
                  <h2 className="contact-title">
                    {u.contact.title}
                    <span className="accent-dot">.</span>
                  </h2>
                  <p className="contact-lead">{u.contact.lead}</p>
                  <a className="contact-email" href={`mailto:${profile.email}`}>
                    {profile.email}
                    <ArrowUpRight />
                  </a>
                </div>

                <ul className="social-list">
                  {socials.map((social) => {
                    const isExternal = /^https?:\/\//i.test(social.url);
                    const handleLabel = social.handle || social.url;
                    return (
                      <li className="social-row" key={social.id}>
                        {social.url ? (
                          <a
                            className="social-link"
                            href={social.url}
                            target={isExternal ? '_blank' : undefined}
                            rel={isExternal ? 'noreferrer' : undefined}
                          >
                            <span className="social-icon" aria-hidden="true">
                              <SocialIconView icon={social.icon} />
                            </span>
                            <span className="social-text">
                              <span className="social-label">{social.label}</span>
                              <span className="social-handle">{handleLabel}</span>
                            </span>
                            <span className="social-action" aria-hidden="true">
                              <ArrowUpRight />
                            </span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            className="social-link social-copy"
                            onClick={() => void copyHandle(social)}
                            aria-label={`${u.contact.copyDiscord}: ${handleLabel}`}
                          >
                            <span className="social-icon" aria-hidden="true">
                              <SocialIconView icon={social.icon} />
                            </span>
                            <span className="social-text">
                              <span className="social-label">{social.label}</span>
                              <span className="social-handle">{handleLabel}</span>
                            </span>
                            <span
                              className={`social-action copy-action${copiedId === social.id ? ' is-copied' : ''}`}
                            >
                              {copiedId === social.id ? <CheckIcon /> : <CopyIcon />}
                              <span>{copiedId === social.id ? u.contact.copied : u.contact.copy}</span>
                            </span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <span className="sr-only" role="status" aria-live="polite">
                {copiedSocial ? `${u.contact.copied}: ${copiedSocial.handle}` : ''}
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="footer-brand">
            <a className="brand brand-footer" href="#top" aria-label={profile.nickname}>
              <BrandIsotype className="brand-badge" />
              <BrandWordmark className="brand-word" />
            </a>
            <p>
              {u.footer.built} · © {year}
            </p>
          </div>
          <div className="footer-links">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              {u.footer.source}
              <ArrowUpRight />
            </a>
            <a href="#top">{u.footer.top}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
