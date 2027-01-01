import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { aiProfiles } from '../../data/aiProjects';
import CodeBlock from './CodeBlock';

const Project = ({ project }) => {
  const { t } = useTranslation();
  const text = (key) => t(`ai.projects.items.${project.id}.${key}`);
  const folder = `.claude/skills/${project.skill}`;
  const files = [
    { path: `${folder}/SKILL.md`, code: text('skill') },
    ...project.files.map((f) => (f.script
      ? { path: `${folder}/${f.path}`, code: f.script.trimEnd() }
      : { path: f.path, code: text(f.key) })),
  ];
  // Programada va siempre sin argumentos: cada skill sabe qué hacer sin ellos.
  const command = project.cron && `${project.cron} cd /path/to/folder && /path/to/claude -p "/${project.skill}" > ${project.output}`;

  return (
    <details className="ai-project">
      <summary>
        <span className="ai-project-icon" aria-hidden="true">{project.icon}</span>
        <span className="ai-project-head">
          <strong>{text('title')}</strong>
          <span>{text('text')}</span>
          <span className="ai-project-when"><span aria-hidden="true">⏱</span> {project.cron ? t(`ai.projects.when.${project.id}`) : t('ai.projects.onDemand')}</span>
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
          <CodeBlock code={project.args ? `/${project.skill} ${project.args}` : `/${project.skill}`} label={t('ai.projects.run')} />
          {command ? (
            <>
              <h4>{t('ai.projects.auto')}</h4>
              <p>{t('ai.projects.autoText', { file: project.output })}</p>
              <CodeBlock code={command} label={t('ai.projects.auto')} />
            </>
          ) : <p>{t('ai.projects.onDemandText')}</p>}
          <h4>{t('ai.projects.result')}</h4>
          <pre className="ai-result">{text('result')}</pre>
        </div>
      </div>
    </details>
  );
};

/** Mini proyectos por perfil (día a día y oficios): cada uno se despliega con sus ficheros, su comando y cómo programarlo. */
export default function Projects() {
  const { t } = useTranslation();
  const [profileId, setProfileId] = useState(aiProfiles[0].id);
  const profile = aiProfiles.find((p) => p.id === profileId);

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
      {profile.projects.map((p) => <Project key={p.id} project={p} />)}
      <p className="ai-warning"><strong>{t('ai.projects.privacy')}</strong> {t('ai.projects.privacyText')}</p>
    </>
  );
}
