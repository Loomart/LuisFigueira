import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { aiProfiles } from '../../data/aiProjects';
import CodeBlock from './CodeBlock';
import { parseCron, skillMd, weekdayName } from './skillFile';

const scripts = import.meta.glob('./projects/*', { query: '?raw', import: 'default', eager: true });
const loaders = import.meta.glob('../../data/aiSkills/*.json', { import: 'default' });
const loadSkills = (profileId) => loaders[`../../data/aiSkills/${profileId}.json`]();

const Project = ({ project }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage;
  const texts = project[lang] ?? project.en;
  const folder = `.claude/skills/${project.skill}`;
  const files = [
    { path: `${folder}/SKILL.md`, code: skillMd(project, texts) },
    ...project.files.map((path) => {
      const name = path.split('/').pop();
      return path.startsWith('scripts/')
        ? { path: `${folder}/${path}`, code: scripts[`./projects/${name}`].trimEnd() }
        : { path, code: texts.data[name] };
    }),
  ];
  const args = texts.args ?? project.args;
  const output = `${project.skill}.md`;
  // Programada va siempre sin argumentos: cada skill sabe qué hacer sin ellos.
  const command = project.cron && `${project.cron} cd /path/to/folder && /path/to/claude -p "/${project.skill}" > ${output}`;
  const when = () => {
    const { key, day, from, to, ...rest } = parseCron(project.cron);
    const name = (n) => (n === undefined ? undefined : weekdayName(n, lang));
    return t(`ai.projects.when.${key}`, { ...rest, day: name(day), from: name(from), to: name(to) });
  };

  return (
    <details className="ai-project">
      <summary>
        <span className="ai-project-icon" aria-hidden="true">{project.icon}</span>
        <span className="ai-project-head">
          <strong>{texts.title}</strong>
          <span>{texts.text}</span>
          <span className="ai-project-when"><span aria-hidden="true">⏱</span> {project.cron ? when() : t('ai.projects.onDemand')}</span>
        </span>
      </summary>
      <div className="ai-project-body">
        <div>
          {project.needs && (
            <>
              <h4>{t('ai.projects.needsTitle')}</h4>
              <p>{t(`ai.projects.needs.${project.needs}`)}</p>
            </>
          )}
          <h4>{t('ai.projects.files')}</h4>
          {files.map((f) => (
            <div key={f.path}>
              <p className="ai-path">{f.path}</p>
              <CodeBlock code={f.code} label={f.path} />
            </div>
          ))}
        </div>
        <div>
          <h4>{t('ai.projects.run')}</h4>
          <CodeBlock code={args ? `/${project.skill} ${args}` : `/${project.skill}`} label={t('ai.projects.run')} />
          {command ? (
            <>
              <h4>{t('ai.projects.auto')}</h4>
              <p>{t('ai.projects.autoText', { file: output })}</p>
              <CodeBlock code={command} label={t('ai.projects.auto')} />
            </>
          ) : <p>{t('ai.projects.onDemandText')}</p>}
          <h4>{t('ai.projects.result')}</h4>
          <pre className="ai-result">{texts.result}</pre>
        </div>
      </div>
    </details>
  );
};

/** Mini proyectos por perfil (día a día y oficios): cada uno se despliega con sus ficheros, su comando y cómo programarlo. */
export default function Projects() {
  const { t } = useTranslation();
  const [profileId, setProfileId] = useState(aiProfiles[0].id);
  const [loaded, setLoaded] = useState({}); // por perfil: lista de skills, o 'error'
  const [attempt, setAttempt] = useState(0);
  const skills = loaded[profileId];

  useEffect(() => {
    let active = true;
    const done = (value) => active && setLoaded((prev) => ({ ...prev, [profileId]: value }));
    loadSkills(profileId).then(done, () => done('error'));
    return () => { active = false; };
  }, [profileId, attempt]);

  const retry = () => {
    setLoaded((prev) => ({ ...prev, [profileId]: undefined }));
    setAttempt((n) => n + 1);
  };

  return (
    <>
      <div className="ai-setup">
        <h3>{t('ai.projects.howTitle')}</h3>
        <ol>{t('ai.projects.how', { returnObjects: true }).map((step) => <li key={step}>{step}</li>)}</ol>
      </div>
      <div className="ai-profiles" role="group" aria-label={t('ai.projects.profilesLabel')}>
        {aiProfiles.map((p) => (
          <button key={p.id} type="button" aria-pressed={p.id === profileId} onClick={() => setProfileId(p.id)}>
            <span aria-hidden="true">{p.icon}</span> {t(`ai.projects.profiles.${p.id}`)}
          </button>
        ))}
      </div>
      {!skills && <p role="status">{t('ai.projects.loading')}</p>}
      {skills === 'error' && (
        <p role="alert">{t('ai.projects.loadError')} <button type="button" className="ai-retry" onClick={retry}>{t('ai.projects.retry')}</button></p>
      )}
      {Array.isArray(skills) && skills.map((p) => <Project key={p.skill} project={p} />)}
      <p className="ai-warning"><strong>{t('ai.projects.privacy')}</strong> {t('ai.projects.privacyText')}</p>
    </>
  );
}
