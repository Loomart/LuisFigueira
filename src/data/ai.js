/**
 * Catálogo de la página Inteligencia Artificial (/ia).
 *
 * Para añadir un recurso: una entrada aquí (en la sección que toque) y su descripción en
 * `ai.items.<id>` de los cuatro translation.json. Solo enlaces oficiales y comandos copiados
 * de la documentación del proyecto (última revisión: 2026-12-31).
 *
 * - by:      quién lo publica
 * - url:     página o repositorio oficial
 * - command: comando para instalarlo (opcional; sin claves reales, solo TU_CLAVE y similares)
 * - runs:    solo MCP, 'local' (en tu equipo) o 'remote' (servicio alojado)
 * - access:  solo MCP, 'none' | 'account' (inicio de sesión) | 'key' (token o clave)
 */
const SKILLS_REPO = 'https://github.com/anthropics/skills/tree/main/skills';
const MCP_REPO = 'https://github.com/modelcontextprotocol/servers/tree/main/src';

export const aiSections = [
  {
    id: 'skills',
    icon: '🧩',
    // Los ejemplos de Anthropic se instalan como complementos de Claude Code, dentro de una sesión.
    commands: [
      '/plugin marketplace add anthropics/skills',
      '/plugin install example-skills@anthropic-agent-skills',
      '/plugin install document-skills@anthropic-agent-skills',
    ],
    example: true,
    items: [
      { id: 'skillCreator', name: 'skill-creator', by: 'Anthropic', url: `${SKILLS_REPO}/skill-creator` },
      { id: 'mcpBuilder', name: 'mcp-builder', by: 'Anthropic', url: `${SKILLS_REPO}/mcp-builder` },
      { id: 'webappTesting', name: 'webapp-testing', by: 'Anthropic', url: `${SKILLS_REPO}/webapp-testing` },
      { id: 'frontendDesign', name: 'frontend-design', by: 'Anthropic', url: `${SKILLS_REPO}/frontend-design` },
      { id: 'webArtifacts', name: 'web-artifacts-builder', by: 'Anthropic', url: `${SKILLS_REPO}/web-artifacts-builder` },
      { id: 'documentSkills', name: 'docx · pdf · pptx · xlsx', by: 'Anthropic', url: SKILLS_REPO },
    ],
  },
  // Mini proyectos: sus datos están en aiProjects.js y se pintan con Projects.jsx.
  { id: 'projects', icon: '🏡', items: [] },
  {
    id: 'mcp',
    icon: '🔌',
    items: [
      { id: 'playwright', name: 'Playwright', by: 'Microsoft', url: 'https://github.com/microsoft/playwright-mcp', runs: 'local', access: 'none', command: 'claude mcp add playwright -- npx -y @playwright/mcp@latest' },
      { id: 'github', name: 'GitHub', by: 'GitHub', url: 'https://github.com/github/github-mcp-server', runs: 'remote', access: 'key', command: 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/ --header "Authorization: Bearer YOUR_GITHUB_PAT"' },
      { id: 'supabase', name: 'Supabase', by: 'Supabase', url: 'https://supabase.com/docs/guides/ai-tools/mcp', runs: 'remote', access: 'account', command: 'claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?read_only=true&project_ref=YOUR_PROJECT_REF"' },
      { id: 'context7', name: 'Context7', by: 'Upstash', url: 'https://github.com/upstash/context7', runs: 'remote', access: 'key', command: 'claude mcp add --header "Authorization: Bearer YOUR_API_KEY" --transport http context7 https://mcp.context7.com/mcp' },
      { id: 'sentry', name: 'Sentry', by: 'Sentry', url: 'https://mcp.sentry.dev/', runs: 'remote', access: 'account', command: 'claude mcp add --transport http sentry https://mcp.sentry.dev/mcp' },
      { id: 'filesystem', name: 'Filesystem', by: 'MCP', url: `${MCP_REPO}/filesystem`, runs: 'local', access: 'none', command: 'claude mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem /path/to/folder' },
      { id: 'git', name: 'Git', by: 'MCP', url: `${MCP_REPO}/git`, runs: 'local', access: 'none', command: 'claude mcp add git -- uvx mcp-server-git' },
      { id: 'fetch', name: 'Fetch', by: 'MCP', url: `${MCP_REPO}/fetch`, runs: 'local', access: 'none', command: 'claude mcp add fetch -- uvx mcp-server-fetch' },
      { id: 'memory', name: 'Memory', by: 'MCP', url: `${MCP_REPO}/memory`, runs: 'local', access: 'none', command: 'claude mcp add memory -- npx -y @modelcontextprotocol/server-memory' },
    ],
    more: 'https://registry.modelcontextprotocol.io/',
  },
  {
    id: 'agents',
    icon: '🤖',
    items: [
      { id: 'claudeCode', name: 'Claude Code', by: 'Anthropic', url: 'https://code.claude.com/docs/en/overview', command: 'curl -fsSL https://claude.ai/install.sh | bash' },
      { id: 'codex', name: 'Codex CLI', by: 'OpenAI', url: 'https://github.com/openai/codex', command: 'curl -fsSL https://chatgpt.com/codex/install.sh | sh' },
      { id: 'antigravity', name: 'Antigravity CLI', by: 'Google', url: 'https://antigravity.google/download' },
      { id: 'opencode', name: 'OpenCode', by: 'OpenCode', url: 'https://opencode.ai/docs/', command: 'curl -fsSL https://opencode.ai/v2/install | bash' },
      { id: 'subagents', name: 'Subagents', by: 'Claude Code', url: 'https://code.claude.com/docs/en/sub-agents' },
    ],
  },
  {
    id: 'build',
    icon: '🛠️',
    items: [
      { id: 'claudeAgentSdk', name: 'Claude Agent SDK', by: 'Anthropic', url: 'https://code.claude.com/docs/en/agent-sdk/overview', command: 'pip install claude-agent-sdk' },
      { id: 'openaiAgents', name: 'OpenAI Agents SDK', by: 'OpenAI', url: 'https://openai.github.io/openai-agents-python/', command: 'pip install openai-agents' },
      { id: 'adk', name: 'Agent Development Kit', by: 'Google', url: 'https://adk.dev/', command: 'pip install google-adk' },
      { id: 'langgraph', name: 'LangGraph', by: 'LangChain', url: 'https://docs.langchain.com/oss/python/langgraph/overview', command: 'pip install -U langgraph' },
      { id: 'ollama', name: 'Ollama', by: 'Ollama', url: 'https://ollama.com/', command: 'curl -fsSL https://ollama.com/install.sh | sh' },
      { id: 'springAi', name: 'Spring AI', by: 'Spring', url: 'https://docs.spring.io/spring-ai/reference/' },
    ],
  },
  {
    id: 'learn',
    icon: '📖',
    items: [
      { id: 'skillsSpec', name: 'Agent Skills', by: 'agentskills.io', url: 'https://agentskills.io/' },
      { id: 'mcpSpec', name: 'Model Context Protocol', by: 'modelcontextprotocol.io', url: 'https://modelcontextprotocol.io/' },
      { id: 'agentsMd', name: 'AGENTS.md', by: 'agents.md', url: 'https://agents.md/' },
      { id: 'a2a', name: 'Agent2Agent (A2A)', by: 'a2a-protocol.org', url: 'https://a2a-protocol.org/' },
      { id: 'effectiveAgents', name: 'Building effective agents', by: 'Anthropic', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
      { id: 'mcpSecurity', name: 'MCP Security Cheat Sheet', by: 'OWASP', url: 'https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet.html' },
    ],
  },
];
