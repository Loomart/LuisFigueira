import { useTranslation } from 'react-i18next';
import { aiProjects } from '../../data/aiProjects';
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
  const command = `${project.cron} cd /path/to/folder && /path/to/claude -p "/${project.skill}" > ${project.output}`;

  return (
    <details className="ai-project">
      <summary>
        <span className="ai-project-icon" aria-hidden="true">{project.icon}</span>
        <span className="ai-project-head">
          <strong>{text('title')}</strong>
          <span>{text('text')}</span>
          <span className="ai-project-when"><span aria-hidden="true">⏱</span> {t(`ai.projects.when.${project.id}`)}</span>
        </span>
      </summary>
      <div className="ai-project-body">
        <div>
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
          <CodeBlock code={`/${project.skill}`} label={t('ai.projects.run')} />
          <h4>{t('ai.projects.auto')}</h4>
          <p>{t('ai.projects.autoText', { file: project.output })}</p>
          <CodeBlock code={command} label={t('ai.projects.auto')} />
          <h4>{t('ai.projects.result')}</h4>
          <pre className="ai-result">{text('result')}</pre>
        </div>
      </div>
    </details>
  );
};

/** Mini proyectos del día a día: cada uno se despliega con sus ficheros, su comando y cómo programarlo. */
export default function Projects() {
  const { t } = useTranslation();
  return (
    <>
      <div className="ai-setup">
        <h3>{t('ai.projects.howTitle')}</h3>
        <ol>{t('ai.projects.how', { returnObjects: true }).map((step) => <li key={step}>{step}</li>)}</ol>
      </div>
      {aiProjects.map((p) => <Project key={p.id} project={p} />)}
      <p className="ai-warning"><strong>{t('ai.projects.privacy')}</strong> {t('ai.projects.privacyText')}</p>
    </>
  );
}
