import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  Lang,
  Localized,
  Profile,
  Project,
  SiteContent,
  SkillGroup,
  SocialIcon,
  SocialLink,
} from '../content/types';
import { ApiError, adminLogin, adminLogout, adminSaveContent, adminSession, fetchContent } from '../lib/api';
import '../styles/admin.css';

type Tab = 'profile' | 'socials' | 'stack' | 'projects' | 'seo';
type Phase = 'checking' | 'login' | 'ready';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: 'Perfil' },
  { id: 'socials', label: 'Redes' },
  { id: 'stack', label: 'Stack' },
  { id: 'projects', label: 'Proyectos' },
  { id: 'seo', label: 'SEO' },
];

const SECTION_INFO: Record<Tab, { title: string; description: string }> = {
  profile: {
    title: 'Perfil',
    description: 'Tu identidad, biografía, avatar y datos principales.',
  },
  socials: {
    title: 'Redes y contacto',
    description: 'Aparecen en el orden de esta lista. Si una red no tiene URL, su botón copiará el usuario.',
  },
  stack: {
    title: 'Stack',
    description: 'Grupos de tecnologías que se muestran en la sección Stack.',
  },
  projects: {
    title: 'Proyectos',
    description: 'Se ordenan en la web por el campo Orden (menor número primero).',
  },
  seo: {
    title: 'SEO y metadatos',
    description: 'Título y descripción de la pestaña del navegador y al compartir el enlace.',
  },
};

const ICON_OPTIONS: Array<{ value: SocialIcon; label: string }> = [
  { value: 'github', label: 'GitHub' },
  { value: 'mail', label: 'Correo' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'discord', label: 'Discord' },
  { value: 'link', label: 'Enlace genérico' },
];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function uniqueId(base: string, existing: string[]): string {
  const taken = new Set(existing);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

function loginMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'invalid_credentials') return 'Contraseña incorrecta.';
    if (error.code === 'too_many_attempts') return 'Demasiados intentos. Espera unos minutos.';
    if (error.code === 'server_not_configured') return 'El panel no está configurado en el servidor.';
    if (error.code === 'invalid_request') return 'Solicitud inválida.';
  }
  return 'No se pudo iniciar sesión. Intenta de nuevo.';
}

function saveMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'invalid_content') {
      return error.field ? `Revisa el campo: ${error.field}` : 'Hay un error de validación en el contenido.';
    }
    if (error.code === 'payload_too_large') return 'El contenido es demasiado grande.';
    if (error.code === 'forbidden') return 'Solicitud bloqueada por origen.';
    if (error.code === 'invalid_json') return 'El contenido no es válido.';
  }
  return 'No se pudo guardar. Intenta de nuevo.';
}

function loadMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === 'request_failed') return 'No hay conexión con el servidor.';
  return 'No se pudo cargar el contenido. Intenta de nuevo.';
}

function InputField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  type = 'text',
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  type?: 'text' | 'number' | 'email' | 'url';
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function LocalizedField({
  label,
  value,
  onChange,
  hint,
  multiline = false,
  rows = 3,
}: {
  label: string;
  value: Localized;
  onChange: (lang: Lang, value: string) => void;
  hint?: string;
  multiline?: boolean;
  rows?: number;
}) {
  return (
    <div className="field-group">
      <div className="field-head">
        <span className="field-label">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      <div className="loc-grid">
        {(['es', 'en'] as const).map((code) => (
          <label className="loc-item" key={code}>
            <span className="loc-tag">{code.toUpperCase()}</span>
            {multiline ? (
              <textarea rows={rows} value={value[code]} onChange={(event) => onChange(code, event.target.value)} />
            ) : (
              <input type="text" value={value[code]} onChange={(event) => onChange(code, event.target.value)} />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

function ListField({
  label,
  hint,
  value,
  onChange,
  multiline = false,
  placeholder,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (items: string[]) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  const join = (items: string[]) => (multiline ? items.join('\n') : items.join(', '));
  const [text, setText] = useState(join(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(join(value));
  }, [value, multiline]);

  const parse = (raw: string) =>
    raw
      .split(multiline ? /\n/ : ',')
      .map((part) => part.trim())
      .filter(Boolean);

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {multiline ? (
        <textarea
          rows={4}
          value={text}
          placeholder={placeholder}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
          }}
          onChange={(event) => {
            setText(event.target.value);
            onChange(parse(event.target.value));
          }}
        />
      ) : (
        <input
          type="text"
          value={text}
          placeholder={placeholder}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
          }}
          onChange={(event) => {
            setText(event.target.value);
            onChange(parse(event.target.value));
          }}
        />
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function CheckboxField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="check-field">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="check-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

type LocalizedProfileKey = 'role' | 'tagline' | 'status' | 'location' | 'about';

export default function Admin() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [content, setContent] = useState<SiteContent | null>(null);
  const [baseline, setBaseline] = useState('');
  const [loadingContent, setLoadingContent] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [tab, setTab] = useState<Tab>('profile');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const dirty = content !== null && JSON.stringify(content) !== baseline;

  useEffect(() => {
    let alive = true;
    adminSession()
      .then((result) => {
        if (alive) setPhase(result.authenticated ? 'ready' : 'login');
      })
      .catch(() => {
        if (alive) setPhase('login');
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'ready') return;
    let alive = true;
    setLoadingContent(true);
    setLoadError('');
    fetchContent()
      .then((data) => {
        if (!alive) return;
        setContent(data);
        setBaseline(JSON.stringify(data));
        setLoadingContent(false);
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setLoadError(loadMessage(error));
        setLoadingContent(false);
      });
    return () => {
      alive = false;
    };
  }, [phase, reloadTick]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => {
    document.title = 'Panel · Kael';
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!password) {
      setLoginError('Escribe la contraseña.');
      return;
    }
    setBusy(true);
    setLoginError('');
    try {
      await adminLogin(password);
      setPassword('');
      setPhase('ready');
    } catch (error) {
      setLoginError(loginMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (dirty && !window.confirm('Hay cambios sin guardar. ¿Cerrar sesión de todos modos?')) return;
    try {
      await adminLogout();
    } catch {}
    setPhase('login');
    setContent(null);
    setBaseline('');
    setPassword('');
    setLoginError('');
    setSaveError('');
    setSavedNotice('');
    setTab('profile');
  }

  async function handleSave() {
    if (!content || saving) return;
    setSaving(true);
    setSaveError('');
    setSavedNotice('');
    try {
      await adminSaveContent(content);
      const fresh = await fetchContent();
      setContent(fresh);
      setBaseline(JSON.stringify(fresh));
      const time = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
      setSavedNotice(`Guardado a las ${time}`);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthorized') {
        setLoginError('Tu sesión expiró. Inicia sesión de nuevo.');
        setPhase('login');
        setContent(null);
        setBaseline('');
      } else {
        setSaveError(saveMessage(error));
      }
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    if (!content || !dirty) return;
    if (!window.confirm('¿Descartar los cambios sin guardar?')) return;
    setContent(JSON.parse(baseline) as SiteContent);
    setSaveError('');
    setSavedNotice('');
  }

  function handleReload() {
    if (dirty && !window.confirm('¿Recargar el contenido guardado y descartar los cambios?')) return;
    setSavedNotice('');
    setSaveError('');
    setReloadTick((value) => value + 1);
  }

  function updateContent(updater: (previous: SiteContent) => SiteContent) {
    setContent((previous) => (previous ? updater(previous) : previous));
  }

  function updateProfile<K extends keyof Profile>(key: K, value: Profile[K]) {
    updateContent((previous) => ({ ...previous, profile: { ...previous.profile, [key]: value } }));
  }

  function updateProfileLocalized(key: LocalizedProfileKey, lang: Lang, value: string) {
    updateContent((previous) => ({
      ...previous,
      profile: {
        ...previous.profile,
        [key]: { ...previous.profile[key], [lang]: value },
      },
    }));
  }

  function updateSocial(index: number, patch: Partial<SocialLink>) {
    updateContent((previous) => ({
      ...previous,
      socials: previous.socials.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function addSocial() {
    updateContent((previous) => {
      const id = uniqueId('red', previous.socials.map((item) => item.id));
      const fresh: SocialLink = { id, label: 'Nueva red', handle: '', url: '', icon: 'link', visible: true };
      return { ...previous, socials: [...previous.socials, fresh] };
    });
  }

  function removeSocial(index: number) {
    if (!window.confirm('¿Eliminar esta red?')) return;
    updateContent((previous) => ({
      ...previous,
      socials: previous.socials.filter((_, i) => i !== index),
    }));
  }

  function updateGroup(index: number, patch: Partial<SkillGroup>) {
    updateContent((previous) => ({
      ...previous,
      skillGroups: previous.skillGroups.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function updateGroupTitle(index: number, lang: Lang, value: string) {
    updateContent((previous) => ({
      ...previous,
      skillGroups: previous.skillGroups.map((item, i) =>
        i === index ? { ...item, title: { ...item.title, [lang]: value } } : item,
      ),
    }));
  }

  function addGroup() {
    updateContent((previous) => {
      const id = uniqueId('grupo', previous.skillGroups.map((item) => item.id));
      const fresh: SkillGroup = {
        id,
        title: { es: 'Nuevo grupo', en: 'New group' },
        items: [],
      };
      return { ...previous, skillGroups: [...previous.skillGroups, fresh] };
    });
  }

  function removeGroup(index: number) {
    if (!window.confirm('¿Eliminar este grupo?')) return;
    updateContent((previous) => ({
      ...previous,
      skillGroups: previous.skillGroups.filter((_, i) => i !== index),
    }));
  }

  function updateProject(index: number, patch: Partial<Project>) {
    updateContent((previous) => ({
      ...previous,
      projects: previous.projects.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function updateProjectLocalized(index: number, key: 'tagline' | 'description', lang: Lang, value: string) {
    updateContent((previous) => ({
      ...previous,
      projects: previous.projects.map((item, i) =>
        i === index ? { ...item, [key]: { ...item[key], [lang]: value } } : item,
      ),
    }));
  }

  function updateProjectOrder(index: number, raw: string) {
    const parsed = Number(raw);
    const order = Number.isFinite(parsed) ? Math.min(999, Math.max(0, Math.round(parsed))) : 0;
    updateProject(index, { order });
  }

  function addProject() {
    updateContent((previous) => {
      const id = uniqueId('proyecto', previous.projects.map((item) => item.id));
      const maxOrder = previous.projects.reduce((max, item) => Math.max(max, item.order), 0);
      const fresh: Project = {
        id,
        name: 'Nuevo proyecto',
        year: String(new Date().getFullYear()),
        tagline: { es: 'Nuevo proyecto', en: 'New project' },
        description: { es: 'Descripción pendiente.', en: 'Description pending.' },
        tags: [],
        repoUrl: '',
        demoUrl: '',
        releaseUrl: '',
        image: '',
        visible: false,
        order: Math.min(999, maxOrder + 1),
      };
      return { ...previous, projects: [...previous.projects, fresh] };
    });
  }

  function removeProject(index: number) {
    const project = content?.projects[index];
    if (!window.confirm(`¿Eliminar el proyecto "${project?.name ?? ''}"?`)) return;
    updateContent((previous) => ({
      ...previous,
      projects: previous.projects.filter((_, i) => i !== index),
    }));
  }

  function renderProfile() {
    if (!content) return null;
    const { profile } = content;
    return (
      <div className="admin-stack">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Identidad</h2>
            <div className="admin-avatar-preview">
              {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" /> : null}
              <div>
                <strong>{profile.nickname || '—'}</strong>
                <span>{profile.name}</span>
              </div>
            </div>
          </div>
          <div className="admin-form">
            <div className="form-grid">
              <InputField label="Nickname" value={profile.nickname} onChange={(value) => updateProfile('nickname', value)} />
              <InputField label="Nombre real" value={profile.name} onChange={(value) => updateProfile('name', value)} />
              <InputField
                label="Email"
                value={profile.email}
                onChange={(value) => updateProfile('email', value)}
                hint="Se usa en el botón de correo."
              />
              <InputField
                label="Avatar"
                value={profile.avatarUrl}
                onChange={(value) => updateProfile('avatarUrl', value)}
                hint="Ruta local (/avatar.png) o URL https."
              />
            </div>
            <LocalizedField
              label="Rol"
              value={profile.role}
              onChange={(lang, value) => updateProfileLocalized('role', lang, value)}
            />
            <LocalizedField
              label="Tagline del hero"
              value={profile.tagline}
              onChange={(lang, value) => updateProfileLocalized('tagline', lang, value)}
              multiline
              rows={3}
            />
            <div className="form-grid">
              <LocalizedField
                label="Estado"
                value={profile.status}
                onChange={(lang, value) => updateProfileLocalized('status', lang, value)}
              />
              <LocalizedField
                label="Ubicación"
                value={profile.location}
                onChange={(lang, value) => updateProfileLocalized('location', lang, value)}
              />
            </div>
            <LocalizedField
              label="Sobre mí"
              value={profile.about}
              onChange={(lang, value) => updateProfileLocalized('about', lang, value)}
              multiline
              rows={9}
              hint="Separa los párrafos con una línea en blanco."
            />
          </div>
        </section>
      </div>
    );
  }

  function renderSocials() {
    if (!content) return null;
    return (
      <div className="admin-stack">
        {content.socials.length === 0 && <p className="admin-empty">No hay redes todavía.</p>}
        {content.socials.map((social, index) => (
          <section className="admin-card" key={index}>
            <div className="admin-card-head">
              <div className="admin-item-title">
                <span className="admin-item-num">{pad(index + 1)}</span>
                <h2>{social.label || 'Red'}</h2>
                <span className={`admin-badge${social.visible ? ' is-on' : ''}`}>
                  {social.visible ? 'Visible' : 'Oculta'}
                </span>
              </div>
              <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeSocial(index)}>
                Eliminar
              </button>
            </div>
            <div className="admin-form">
              <div className="form-grid">
                <InputField
                  label="ID"
                  value={social.id}
                  onChange={(value) => updateSocial(index, { id: value })}
                  hint="Minúsculas, números y guiones."
                />
                <InputField
                  label="Etiqueta"
                  value={social.label}
                  onChange={(value) => updateSocial(index, { label: value })}
                  placeholder="GitHub"
                />
                <label className="field">
                  <span className="field-label">Icono</span>
                  <select
                    value={social.icon}
                    onChange={(event) => updateSocial(index, { icon: event.target.value as SocialIcon })}
                  >
                    {ICON_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <InputField
                  label="Usuario"
                  value={social.handle}
                  onChange={(value) => updateSocial(index, { handle: value })}
                  placeholder="@usuario"
                />
              </div>
              <InputField
                label="URL"
                value={social.url}
                onChange={(value) => updateSocial(index, { url: value })}
                hint="Déjala vacía para mostrar solo el usuario y copiarlo al hacer clic."
                placeholder="https://..."
              />
              <CheckboxField
                label="Mostrar en el sitio"
                checked={social.visible}
                onChange={(value) => updateSocial(index, { visible: value })}
              />
            </div>
          </section>
        ))}
        <button
          type="button"
          className="admin-add"
          onClick={addSocial}
          disabled={content.socials.length >= 12}
        >
          + Añadir red
        </button>
      </div>
    );
  }

  function renderStack() {
    if (!content) return null;
    return (
      <div className="admin-stack">
        {content.skillGroups.length === 0 && <p className="admin-empty">No hay grupos todavía.</p>}
        {content.skillGroups.map((group, index) => (
          <section className="admin-card" key={index}>
            <div className="admin-card-head">
              <div className="admin-item-title">
                <span className="admin-item-num">{pad(index + 1)}</span>
                <h2>{group.title.es || 'Grupo'}</h2>
              </div>
              <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeGroup(index)}>
                Eliminar
              </button>
            </div>
            <div className="admin-form">
              <InputField
                label="ID"
                value={group.id}
                onChange={(value) => updateGroup(index, { id: value })}
                hint="Minúsculas, números y guiones."
              />
              <LocalizedField
                label="Título del grupo"
                value={group.title}
                onChange={(lang, value) => updateGroupTitle(index, lang, value)}
              />
              <ListField
                label="Tecnologías"
                hint="Separa cada elemento con una coma."
                value={group.items}
                onChange={(items) => updateGroup(index, { items })}
                placeholder="React, TypeScript, Vite"
              />
            </div>
          </section>
        ))}
        <button
          type="button"
          className="admin-add"
          onClick={addGroup}
          disabled={content.skillGroups.length >= 12}
        >
          + Añadir grupo
        </button>
      </div>
    );
  }

  function renderProjects() {
    if (!content) return null;
    return (
      <div className="admin-stack">
        {content.projects.length === 0 && <p className="admin-empty">No hay proyectos todavía.</p>}
        {content.projects.map((project, index) => (
          <section className="admin-card" key={index}>
            <div className="admin-card-head">
              <div className="admin-item-title">
                <span className="admin-item-num">{pad(index + 1)}</span>
                {project.image ? <img className="admin-thumb" src={project.image} alt="" /> : null}
                <h2>{project.name || 'Proyecto'}</h2>
                <span className={`admin-badge${project.visible ? ' is-on' : ''}`}>
                  {project.visible ? 'Visible' : 'Oculto'}
                </span>
              </div>
              <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeProject(index)}>
                Eliminar
              </button>
            </div>
            <div className="admin-form">
              <div className="form-grid">
                <InputField
                  label="ID"
                  value={project.id}
                  onChange={(value) => updateProject(index, { id: value })}
                  hint="Minúsculas, números y guiones."
                />
                <InputField
                  label="Nombre"
                  value={project.name}
                  onChange={(value) => updateProject(index, { name: value })}
                />
                <InputField
                  label="Año"
                  value={project.year}
                  onChange={(value) => updateProject(index, { year: value })}
                />
                <InputField
                  label="Orden"
                  type="number"
                  min={0}
                  max={999}
                  value={String(project.order)}
                  onChange={(value) => updateProjectOrder(index, value)}
                  hint="Menor número = aparece primero."
                />
              </div>
              <LocalizedField
                label="Tagline"
                value={project.tagline}
                onChange={(lang, value) => updateProjectLocalized(index, 'tagline', lang, value)}
                multiline
                rows={2}
              />
              <LocalizedField
                label="Descripción"
                value={project.description}
                onChange={(lang, value) => updateProjectLocalized(index, 'description', lang, value)}
                multiline
                rows={4}
              />
              <ListField
                label="Tags"
                hint="Separa cada tag con una coma."
                value={project.tags}
                onChange={(tags) => updateProject(index, { tags })}
                placeholder="React, TypeScript, Vite"
              />
              <div className="form-grid">
                <InputField
                  label="Repositorio"
                  value={project.repoUrl}
                  onChange={(value) => updateProject(index, { repoUrl: value })}
                  placeholder="https://github.com/..."
                />
                <InputField
                  label="Demo"
                  value={project.demoUrl}
                  onChange={(value) => updateProject(index, { demoUrl: value })}
                  placeholder="https://..."
                />
                <InputField
                  label="Release"
                  value={project.releaseUrl}
                  onChange={(value) => updateProject(index, { releaseUrl: value })}
                  placeholder="https://github.com/.../releases/..."
                />
                <InputField
                  label="Imagen"
                  value={project.image}
                  onChange={(value) => updateProject(index, { image: value })}
                  hint="Ruta local (/projects/...) o URL https."
                  placeholder="/projects/proyecto.webp"
                />
              </div>
              <CheckboxField
                label="Mostrar en el sitio"
                checked={project.visible}
                onChange={(value) => updateProject(index, { visible: value })}
              />
            </div>
          </section>
        ))}
        <button
          type="button"
          className="admin-add"
          onClick={addProject}
          disabled={content.projects.length >= 30}
        >
          + Añadir proyecto
        </button>
      </div>
    );
  }

  function renderSeo() {
    if (!content) return null;
    return (
      <div className="admin-stack">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Metadatos</h2>
          </div>
          <div className="admin-form">
            <LocalizedField
              label="Título de la página"
              value={content.seo.title}
              onChange={(lang, value) =>
                updateContent((previous) => ({
                  ...previous,
                  seo: { ...previous.seo, title: { ...previous.seo.title, [lang]: value } },
                }))
              }
            />
            <LocalizedField
              label="Descripción"
              value={content.seo.description}
              onChange={(lang, value) =>
                updateContent((previous) => ({
                  ...previous,
                  seo: { ...previous.seo, description: { ...previous.seo.description, [lang]: value } },
                }))
              }
              multiline
              rows={4}
              hint="Recomendado: entre 120 y 160 caracteres."
            />
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'checking') {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <span className="admin-brand">
            Kael<span>.</span>
          </span>
          <p className="admin-loading">Comprobando sesión…</p>
        </div>
      </div>
    );
  }

  if (phase === 'login') {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <a className="admin-brand" href="/">
            Kael<span>.</span>
          </a>
          <p className="admin-kicker">Panel privado</p>
          <h1>Iniciar sesión</h1>
          <p className="admin-sub">Edita el contenido público del portafolio.</p>
          <form className="admin-login-form" onSubmit={handleLogin}>
            <label className="field">
              <span className="field-label">Contraseña</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </label>
            {loginError && (
              <p className="admin-alert is-error" role="alert">
                {loginError}
              </p>
            )}
            <button type="submit" className="admin-btn admin-btn-primary admin-btn-block" disabled={busy}>
              {busy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
          <a className="admin-back" href="/">
            ← Volver al sitio
          </a>
        </div>
      </div>
    );
  }

  const info = SECTION_INFO[tab];

  return (
    <div className="admin">
      <header className="admin-bar">
        <div className="admin-bar-inner">
          <a className="admin-brand" href="/">
            Kael<span>.</span>
            <small>panel</small>
          </a>
          <div className="admin-bar-actions">
            <a className="admin-btn admin-btn-ghost" href="/" target="_blank" rel="noreferrer">
              Ver sitio ↗
            </a>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={() => void handleLogout()}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-side">
          <nav className="admin-tabs" aria-label="Secciones del panel">
            {TABS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`admin-tab${tab === item.id ? ' is-active' : ''}`}
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => setTab(item.id)}
              >
                <span>{pad(index + 1)}</span>
                {item.label}
              </button>
            ))}
          </nav>
          <p className="admin-side-note">Los cambios se publican al guardar.</p>
        </aside>

        <main className="admin-main">
          <div className="admin-savebar">
            <div className="admin-save-status" aria-live="polite">
              {saving
                ? 'Guardando…'
                : loadingContent && !content
                  ? 'Cargando contenido…'
                  : dirty
                    ? 'Cambios sin guardar'
                    : savedNotice || 'Todo guardado'}
            </div>
            <div className="admin-save-actions">
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={handleReload}
                disabled={saving || loadingContent}
              >
                Recargar
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={handleDiscard}
                disabled={!dirty || saving}
              >
                Descartar
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => void handleSave()}
                disabled={!dirty || saving || !content}
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </div>

          {saveError && (
            <p className="admin-alert is-error" role="alert">
              {saveError}
            </p>
          )}

          {loadingContent && !content ? (
            <p className="admin-loading">Cargando contenido…</p>
          ) : loadError && !content ? (
            <div className="admin-retry">
              <p className="admin-alert is-error" role="alert">
                {loadError}
              </p>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => setReloadTick((value) => value + 1)}
              >
                Reintentar
              </button>
            </div>
          ) : content ? (
            <>
              <header className="admin-page-head">
                <p className="admin-page-kicker">Contenido del sitio</p>
                <h1>{info.title}</h1>
                <p>{info.description}</p>
              </header>
              {tab === 'profile' && renderProfile()}
              {tab === 'socials' && renderSocials()}
              {tab === 'stack' && renderStack()}
              {tab === 'projects' && renderProjects()}
              {tab === 'seo' && renderSeo()}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
