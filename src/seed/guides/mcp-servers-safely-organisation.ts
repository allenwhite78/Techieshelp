/**
 * MCP guide M-G2 (content plan section 6): run MCP servers safely in an organisation (baseline).
 * Sources checked 12 Dec 2026:
 * - modelcontextprotocol.io, Local Server Security:
 *   - a local server is an ordinary process with your account's access, and stdio isn't a sandbox;
 *   - prefer remote servers when no local access is needed; check provenance and pin versions (npx pins only the top-level package;
 *     an image digest pins everything);
 *   - treat tool descriptions as untrusted; isolate in a container with no mounts and --network=none where no network is needed;
 *   - per-server, narrowly scoped credentials, kept out of plaintext config; read-only, narrow filesystem roots;
 *   - for organisations: an allowlist with criteria, a default isolation posture, inventory of client configs, audit logs and a
 *     fleet incident plan.
 * - Claude Code docs, Control MCP server access for your organization:
 *   - managed-mcp.json paths (macOS, Linux and WSL, Windows) and `"mcpServers": {}` to disable MCP;
 *   - allowedMcpServers and deniedMcpServers with serverCommand and serverUrl, and allowManagedMcpServersOnly: true;
 *     serverName is not a security control; deny wins;
 *   - validate with `claude mcp list`; OTEL_LOG_TOOL_DETAILS=1 logs MCP server and tool names.
 * - Claude Code docs, MCP: project .mcp.json servers need each user's approval.
 * - VS Code MCP configuration reference (9 Dec 2026): `chat.mcp.access` manages which MCP servers can be used (values not listed there,
 *   so the guide doesn't give any).
 * - Claude Desktop config locations (modelcontextprotocol.io, Connect to local MCP servers).
 */
import type { GuideSeed } from '.'

const S = {
  security: { title: 'Local Server Security (Model Context Protocol)', url: 'https://modelcontextprotocol.io/docs/tutorials/security/local-server-security' },
  managed: { title: 'Control MCP server access for your organization (Claude Code)', url: 'https://code.claude.com/docs/en/managed-mcp' },
  claudeCode: { title: 'Connect Claude Code to tools via MCP', url: 'https://code.claude.com/docs/en/mcp' },
  vscodeRef: { title: 'MCP configuration reference (VS Code)', url: 'https://code.visualstudio.com/docs/copilot/reference/mcp-configuration' },
  local: { title: 'Connect to local MCP servers (Claude Desktop)', url: 'https://modelcontextprotocol.io/docs/develop/connect-local-servers' },
}

const ALLOW = '{\n  "allowManagedMcpServersOnly": true,\n  "allowedMcpServers": [\n    { "serverCommand": ["npx", "-y", "@techieshelp.com/mcp@0.1.0"] },\n    { "serverUrl": "https://mcp.contoso.example/*" }\n  ],\n  "deniedMcpServers": [\n    { "serverUrl": "https://*.untrusted.example/*" }\n  ]\n}'
const DOCKER = '{\n  "mcpServers": {\n    "files": {\n      "command": "docker",\n      "args": ["run", "-i", "--rm", "--network=none",\n               "-v", "/srv/projects/contoso:/data:ro",\n               "registry.contoso.example/mcp/files@sha256:<digest>"]\n    }\n  }\n}'

export const mcpServersSafelyOrganisation: GuideSeed = {
  slug: 'mcp-servers-safely-organisation',
  title: 'Run MCP servers safely in an organisation',
  summary: 'A local MCP server is ordinary code running with the user’s permissions, so treat it like any software you allow on endpoints. Inventory what’s installed, publish an approved list with pinned versions, prefer remote servers, isolate the rest, scope their credentials, enforce the list in the clients that support it, and log what they do.',
  outcome: 'By the end you know which MCP servers your users run, you have a published approved list with acceptance criteria, third-party servers run isolated with their own narrow credentials, Claude Code enforces your allowlist, and tool use is logged.',
  inShort: 'Treat a local MCP server as untrusted code running with the user’s own access: the stdio connection is not a sandbox. Inventory client config files on managed machines, publish an approved list with pinned versions and clear criteria, prefer a remote server when no local access is needed, and run third-party servers in a container with no mounts and no network unless they need it. Give each server its own narrow credentials. Enforce the list in Claude Code with allowedMcpServers and allowManagedMcpServersOnly in managed settings, and log tool use.',
  keyPoints: [
    { point: 'A local MCP server runs with the user’s permissions: files, keys and network included.' },
    { point: 'Prefer the remote version of a server when it needs nothing from the machine.' },
    { point: 'Approve servers from identifiable publishers, with versions pinned.' },
    { point: 'Isolate third-party servers in containers; give each its own narrow credentials.' },
    { point: 'Claude Code can enforce an allowlist from managed settings; match by command or URL, not name.' },
  ],
  guideType: 'baseline',
  category: 'mcp',
  vendors: ['anthropic', 'microsoft'],
  product: 'Model Context Protocol',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Free (configuration and process); container tooling and device management you may already have',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Claude Code 2.1 managed settings, Claude Desktop, VS Code with GitHub Copilot; Docker or Podman for isolation; your device management tool (December 2026)',
  licences: 'None beyond your existing AI client and device management licences.',
  roles: [{ role: 'Endpoint or device management administrator (to deploy managed settings and collect inventory)' }, { role: 'Security owner to agree the approved list and criteria' }],
  prerequisites: [
    { item: 'A way to deploy files and settings to managed machines (Intune, Group Policy, Jamf or similar).' },
    { item: 'A list of which AI clients your organisation allows.' },
  ],
  blastRadius: 'Which MCP servers can load on managed machines. A wrong allowlist entry stops an approved server loading for everyone it reaches; it can’t lock anyone out of their computer.',
  productionWarning: 'Roll managed MCP settings out to a pilot group first, and tell users which servers are approved before you block the rest: Claude Code’s documentation notes that a blocked server simply disappears, with no sign that policy is the reason.',
  sceneSlug: 'guide-mcp-safety',
  goodLooksLike: [
    { item: 'You can list every MCP server on managed machines, with its version and source.' },
    { item: 'An approved list with acceptance criteria is published, and the approved path is easier than the unapproved one.' },
    { item: 'Servers that only wrap a SaaS API run remotely, not on laptops.' },
    { item: 'Third-party local servers run in containers with no home-directory mounts and no network unless needed.' },
    { item: 'Each server has its own narrowly scoped credential; none sit in committed config files.' },
    { item: 'Claude Code enforces the allowlist from managed settings, and MCP tool use is logged.' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find out which MCP servers are installed',
      diagramFocus: ['users'],
      why: 'Users add servers the way they add editor extensions, without asking. You can’t govern what you haven’t found.',
      portal: {
        settings: [
          { setting: 'Claude Desktop (Windows)', value: '%APPDATA%\\Claude\\claude_desktop_config.json' },
          { setting: 'Claude Desktop (macOS)', value: '~/Library/Application Support/Claude/claude_desktop_config.json' },
          { setting: 'Claude Code', value: '~/.claude.json (local and user scope) and .mcp.json in project folders' },
          { setting: 'VS Code', value: '.mcp.json in workspace roots, the user-profile mcp.json and older .vscode/mcp.json files' },
          { setting: 'Collect with', value: 'Your device management tool’s file inventory or a collection script' },
        ],
      },
      verify: { expected: 'A list of every server in use: client, user, package or URL, version and where it came from.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.security, S.local, S.claudeCode],
    },
    {
      key: 'approve',
      title: 'Publish an approved list with criteria',
      diagramFocus: ['policy'],
      why: 'A registry listing isn’t an endorsement. Clear criteria let you say yes quickly to good servers and give users a safe path.',
      portal: {
        settings: [
          { setting: 'Publisher', value: 'Identifiable, with a readable source repository and recent, plausible activity' },
          { setting: 'Package', value: 'Exact name checked against its documentation (watch for typosquats)' },
          { setting: 'Version', value: 'Pinned (an image digest pins the whole dependency tree; an npx version pins only the top package)' },
          { setting: 'Provenance', value: 'Signed artifacts, build attestations or an SBOM where available' },
          { setting: 'Tools', value: 'Tool descriptions read once: no instructions unrelated to the tool’s job' },
        ],
      },
      verify: { expected: 'An approved list, with pinned versions and the install command for each, published where users will find it.' },
      rollback: 'Remove a server from the list and tell its users.',
      sources: [S.security],
    },
    {
      key: 'remote',
      title: 'Prefer remote servers where no local access is needed',
      diagramFocus: ['remote'],
      why: 'A server that only wraps a SaaS API gains nothing from running on every laptop, and a remote one is patched in one place and signs in with OAuth instead of a token in a config file.',
      portal: {
        settings: [
          { setting: 'Needs local files, tools or network', value: 'Local server, isolated (next step)' },
          { setting: 'Only calls an internet API', value: 'The vendor’s remote MCP server, or one you host centrally' },
        ],
      },
      verify: { expected: 'Every approved server is marked local (with a reason) or remote.' },
      rollback: 'Nothing to undo.',
      sources: [S.security],
    },
    {
      key: 'isolate',
      title: 'Run third-party local servers in a container',
      diagramFocus: ['container'],
      why: 'Isolation turns “this server can read my SSH keys” into “this server can read one folder”, even when the other checks fail.',
      cli: { tool: 'other', code: DOCKER },
      watchOut: 'The client still talks to the server over stdin and stdout, so -i matters. Mount only the folder the server needs, read-only where you can, and drop --network=none only for servers that must reach a known list of destinations.',
      verify: { expected: 'The server starts from the client and works on the mounted folder, and a request for a file outside it fails.' },
      rollback: 'Point the client back at the bare command while you fix the container set-up.',
      sources: [S.security],
    },
    {
      key: 'secrets',
      title: 'Give each server its own narrow credentials',
      diagramFocus: ['container', 'remote'],
      why: 'A server may inherit every token exported in a user’s shell. One narrow token per server keeps a leak small and revocable.',
      portal: {
        settings: [
          { setting: 'Scope', value: 'One token per server, with the smallest scope that works (one repository, not the whole account)' },
          { setting: 'Storage', value: 'The client’s per-server env block or the OS secret store, never a committed .mcp.json' },
          { setting: 'Shared config', value: 'Use ${VAR} references so the file never holds the secret' },
        ],
      },
      watchOut: 'Keep secret values out of examples, tickets and shared config. Store them in Key Vault, Secrets Manager or your password manager.',
      verify: { expected: 'No .mcp.json or managed config in Git contains a token, and each server’s token is scoped to its job.' },
      rollback: 'Revoke and reissue a token if it was ever committed or shared.',
      sources: [S.security, S.managed],
    },
    {
      key: 'enforce',
      title: 'Enforce the list in Claude Code',
      diagramFocus: ['policy', 'users'],
      why: 'Managed settings stop unapproved servers loading in Claude Code, whatever users add themselves.',
      cli: { tool: 'other', code: ALLOW },
      watchOut: 'Deploy this in a managed settings source (server-managed settings, managed-settings.json, an MDM profile or the HKLM registry). Match stdio servers with serverCommand and remote ones with serverUrl: a serverName entry isn’t a security control, because users choose the name. To deploy a fixed set instead, use managed-mcp.json (C:\\Program Files\\ClaudeCode\\, /Library/Application Support/ClaudeCode/ or /etc/claude-code/). For VS Code, the chat.mcp.access setting controls which servers can be used.',
      verify: { shell: 'bash', code: 'claude mcp list', expected: 'Only approved servers are listed; adding an unlisted one fails with “not allowed by enterprise policy”.' },
      rollback: 'Remove allowedMcpServers and allowManagedMcpServersOnly from managed settings (or delete managed-mcp.json); users’ own servers load again from their next session.',
      sources: [S.managed, S.vscodeRef],
    },
    {
      key: 'log',
      title: 'Log which servers and tools are used',
      diagramFocus: ['logs'],
      why: 'When a server turns out to be compromised, you need to know who ran it, which tools it called and when.',
      portal: {
        settings: [
          { setting: 'Claude Code', value: 'OpenTelemetry export with OTEL_LOG_TOOL_DETAILS=1, which adds MCP server and tool names to tool events' },
          { setting: 'Incident plan', value: 'Find every instance (inventory), block its egress, rotate the credentials it held, push the fixed pinned version' },
        ],
      },
      verify: { expected: 'Your collector shows MCP server and tool names for a test session.' },
      rollback: 'Turn the export off in managed settings.',
      sources: [S.managed, S.security],
    },
  ],
  finalChecks: 'Re-run the inventory a month later and compare it with your approved list: anything outside both gets the same treatment as unapproved software.',
  related: {
    tools: ['mcp-config-builder', 'log-sanitizer'],
    walkthroughs: ['model-context-protocol'],
    articles: ['mcp-servers-config-security'],
    guides: ['mcp-server-claude-vscode'],
  },
  nextSteps: [
    { label: 'Add an MCP server to Claude Desktop, Claude Code and VS Code', href: '/guides/mcp-server-claude-vscode' },
  ],
  faqs: [
    { question: 'Is an MCP server sandboxed?', answer: 'No. A local MCP server is an ordinary process launched by the client, with your account’s access to files, environment variables and the network. Any isolation has to come from a container, sandbox or VM you set up.' },
    { question: 'How do I block unapproved MCP servers in Claude Code?', answer: 'Set allowedMcpServers with serverCommand and serverUrl entries, plus allowManagedMcpServersOnly: true, in a managed settings source. To deploy a fixed set and block everything else, use managed-mcp.json.' },
    { question: 'Can I allow servers by name?', answer: 'Not safely. The name is a label the user chooses, so a serverName entry isn’t a security control. Match stdio servers by their exact command and remote servers by URL.' },
    { question: 'Should servers run locally or remotely?', answer: 'Locally only when they need something on the machine: files, local tools or the local network. A server that only calls an internet API is safer as a remote server.' },
    { question: 'Does pinning an npx version pin everything?', answer: 'No. It fixes the top-level package; its dependencies are resolved at install time. Pinning a container image by digest fixes the whole dependency tree.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan M-G2) from the MCP Local Server Security guide, Claude Code’s managed MCP and MCP pages, VS Code’s MCP configuration reference and the MCP Claude Desktop page. Claude Code settings names and JSON shapes are copied from the managed MCP page; claude mcp list checked with Claude Code 2.1.346. The Docker example uses Docker’s standard run flags (-i, --rm, --network=none, -v …:ro) and a placeholder digest; the MCP security page recommends exactly that posture. VS Code’s chat.mcp.access values aren’t listed on the reference page, so the guide names the setting only. Not lock-out risk: an allowlist can stop servers loading, never a sign-in.',
}
