/**
 * G2: Static Web Apps with Microsoft Entra sign-in (deploy). Sources checked 10 Dec 2026 against Microsoft Learn:
 * Authentication and authorization for Static Web Apps (pre-configured GitHub and Entra ID providers, any user by
 * default, anonymous/authenticated roles, a custom provider disables the pre-configured ones, /.auth/login/aad and
 * /.auth/logout, 401 response override, block a provider with a 404 route, single tenant needs a custom provider),
 * Custom authentication in Static Web Apps (auth.identityProviders.azureActiveDirectory registration with openIdIssuer
 * …/<tenant>/v2.0 and setting names, Standard plan only, callback /.auth/login/aad/callback), App Service Entra
 * provider configuration (Web redirect URI, client secret recommended, otherwise implicit flow; copy the value once;
 * issuer format), and the az staticwebapp / az ad app references.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  auth: { title: 'Authenticate and authorize Static Web Apps', url: `${LEARN}/azure/static-web-apps/authentication-authorization` },
  custom: { title: 'Custom authentication in Azure Static Web Apps', url: `${LEARN}/azure/static-web-apps/authentication-custom` },
  aad: { title: 'Configure your App Service app to use Microsoft Entra sign-in', url: `${LEARN}/azure/app-service/configure-authentication-provider-aad` },
  swaCli: { title: 'az staticwebapp', url: `${LEARN}/cli/azure/staticwebapp` },
  settingsCli: { title: 'az staticwebapp appsettings', url: `${LEARN}/cli/azure/staticwebapp/appsettings` },
  appCli: { title: 'az ad app', url: `${LEARN}/cli/azure/ad/app` },
}

export const azureStaticWebAppsEntraSignIn: GuideSeed = {
  slug: 'azure-static-web-apps-entra-sign-in',
  title: 'Static Web Apps with Microsoft Entra sign-in',
  summary: 'Put an Azure Static Web App behind Microsoft Entra sign-in for your organisation only: register your own app in Microsoft Entra ID, configure it as a custom provider (which switches off the built-in GitHub and any-Microsoft-account providers), and require sign-in on every route.',
  outcome: 'By the end only people in your Microsoft Entra tenant can open the site; everyone else is sent to sign in, and GitHub and personal Microsoft accounts can’t be used.',
  inShort: 'To restrict an Azure Static Web App to your organisation, move it to the Standard plan, register an app in Microsoft Entra ID with the redirect URI https://<site>/.auth/login/aad/callback and a client secret, store the client ID and secret as app settings, and add an auth.identityProviders.azureActiveDirectory section to staticwebapp.config.json with openIdIssuer https://login.microsoftonline.com/<tenant-id>/v2.0. Then require the authenticated role on /* and redirect 401s to /.auth/login/aad.',
  keyPoints: [
    { point: 'The built-in Microsoft Entra provider accepts any Microsoft account: for your organisation only, you need a custom provider.' },
    { point: 'Custom authentication needs the Standard plan.' },
    { point: 'Registering a custom provider switches off the pre-configured GitHub and Entra ID providers.' },
    { point: 'Use a client secret (kept in an app setting) so sign-in uses the authorisation code flow, not the implicit flow.' },
    { point: 'Protect routes in staticwebapp.config.json, and send unauthenticated visitors to /.auth/login/aad.' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure', 'microsoft'],
  product: 'Azure Static Web Apps',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Custom authentication needs the Static Web Apps Standard plan, which has a monthly charge per app; the Free plan can’t restrict sign-in to one tenant. Check the Azure pricing calculator',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Azure CLI, Azure portal, Static Web Apps Standard plan, Microsoft Entra ID (December 2026)',
  licences: 'Microsoft Entra ID (included with Microsoft 365 and Azure) and the Static Web Apps Standard plan.',
  roles: [
    { role: 'Contributor on the static web app' },
    { role: 'Application Developer (or Application Administrator) in Microsoft Entra ID to register the app' },
  ],
  prerequisites: [
    { item: 'A static web app {{swaName}} in {{rg}}, deployed from a repository you can change.' },
    { item: 'Its default host name, {{host}} (or your custom domain).' },
    { item: 'Your Microsoft Entra tenant ID, {{tenantId}}.' },
  ],
  blastRadius: 'One site. After the change, only people in your tenant can sign in; GitHub and personal Microsoft accounts stop working on it.',
  productionWarning: 'Deploying the config with a mistake can lock everyone out of the site (not out of Azure). Test on a preview environment first, and keep the previous config to redeploy.',
  sceneSlug: 'guide-swa-entra',
  variables: [
    { key: 'rg', label: 'Resource group', default: 'rg-web-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'swaName', label: 'Static web app name', default: 'stapp-intranet-001', pattern: '^[A-Za-z0-9-]{2,60}$' },
    { key: 'host', label: 'Site host name', default: 'nice-sea-0123.azurestaticapps.net', pattern: '^[a-z0-9.-]+\\.[a-z]{2,}$' },
    { key: 'tenantId', label: 'Tenant ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' },
    { key: 'clientId', label: 'Application (client) ID', default: '11111111-1111-1111-1111-111111111111', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$', help: 'From step 2.' },
  ],
  steps: [
    {
      key: 'standard',
      title: 'Move the site to the Standard plan',
      diagramFocus: ['swa'],
      why: 'Custom authentication, which is what restricts sign-in to your tenant, is only available on the Standard plan.',
      cli: { tool: 'az', code: 'az staticwebapp update --resource-group {{rg}} --name {{swaName}} --sku Standard' },
      verify: { shell: 'bash', code: 'az staticwebapp show --resource-group {{rg}} --name {{swaName}} --query sku.name --output tsv', expected: 'Standard' },
      rollback: 'az staticwebapp update --resource-group {{rg}} --name {{swaName}} --sku Free (only after removing the custom provider)',
      sources: [S.custom, S.swaCli],
    },
    {
      key: 'register',
      title: 'Register the app in Microsoft Entra ID',
      diagramFocus: ['entra'],
      why: 'Your own single-tenant registration is what limits sign-in to your organisation. The redirect URI must match the site’s callback exactly.',
      cli: { tool: 'az', code: 'az ad app create --display-name "{{swaName}}" --sign-in-audience AzureADMyOrg \\\n  --web-redirect-uris "https://{{host}}/.auth/login/aad/callback"' },
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'App registrations' }, { item: 'New registration' }],
        settings: [
          { setting: 'Supported account types', value: 'Accounts in this organizational directory only (single tenant)' },
          { setting: 'Redirect URI', value: 'Web: https://{{host}}/.auth/login/aad/callback' },
        ],
      },
      verify: { shell: 'bash', code: 'az ad app list --display-name "{{swaName}}" --query "[].{appId:appId, audience:signInAudience}" --output table', expected: 'One app with audience AzureADMyOrg; note its appId for the next steps.' },
      rollback: 'az ad app delete --id {{clientId}}',
      sources: [S.aad, S.custom, S.appCli],
    },
    {
      key: 'secret',
      title: 'Create a client secret in the portal',
      diagramFocus: ['entra'],
      why: 'With a client secret, sign-in uses the authorisation code flow; without one it falls back to the implicit flow, which Microsoft doesn’t recommend. The value is shown only once.',
      portal: {
        breadcrumb: [{ item: 'App registrations' }, { item: '{{swaName}}' }, { item: 'Certificates & secrets' }, { item: 'Client secrets' }, { item: 'New client secret' }],
        settings: [
          { setting: 'Expires', value: 'As short as your rotation process allows' },
          { setting: 'Value', value: 'Copy it straight into the next step', note: 'Never into a file, ticket or chat' },
        ],
      },
      watchOut: 'Put a reminder in for the expiry date: when the secret expires, sign-in to the site fails. The app credential rotation guide covers replacing it without downtime.',
      verify: { expected: 'A client secret listed with its expiry date.' },
      rollback: 'Delete the secret from Client secrets.',
      sources: [S.aad],
    },
    {
      key: 'settings',
      title: 'Store the client ID and secret as app settings',
      diagramFocus: ['swa'],
      why: 'The config file names the settings rather than holding the values, so nothing sensitive goes into your repository.',
      cli: { tool: 'az', code: 'az staticwebapp appsettings set --resource-group {{rg}} --name {{swaName}} --setting-names AZURE_CLIENT_ID={{clientId}}' },
      portal: {
        breadcrumb: [{ item: 'Static Web Apps' }, { item: '{{swaName}}' }, { item: 'Environment variables' }, { item: 'Add' }],
        settings: [{ setting: 'AZURE_CLIENT_SECRET', value: 'Paste the secret value here', note: 'In the portal, not on the command line' }],
      },
      verify: { shell: 'bash', code: 'az staticwebapp appsettings list --resource-group {{rg}} --name {{swaName}} --query "properties | keys(@)" --output tsv', expected: 'AZURE_CLIENT_ID and AZURE_CLIENT_SECRET (names only).' },
      rollback: 'az staticwebapp appsettings delete --resource-group {{rg}} --name {{swaName}} --setting-names AZURE_CLIENT_ID AZURE_CLIENT_SECRET',
      sources: [S.custom, S.settingsCli],
    },
    {
      key: 'provider',
      title: 'Add the custom provider to staticwebapp.config.json',
      diagramFocus: ['swa', 'entra'],
      why: 'This tells the site to sign people in through your registration and only accept tokens from your tenant. It also switches off the built-in GitHub and Entra ID providers.',
      cli: { tool: 'other', code: '{\n  "auth": {\n    "identityProviders": {\n      "azureActiveDirectory": {\n        "registration": {\n          "openIdIssuer": "https://login.microsoftonline.com/{{tenantId}}/v2.0",\n          "clientIdSettingName": "AZURE_CLIENT_ID",\n          "clientSecretSettingName": "AZURE_CLIENT_SECRET"\n        }\n      }\n    }\n  }\n}' },
      verify: { expected: 'After deploying, /.auth/login/aad takes you to your organisation’s sign-in page, and /.auth/login/github no longer works.' },
      rollback: 'Remove the auth section and redeploy.',
      sources: [S.custom, S.auth],
    },
    {
      key: 'routes',
      title: 'Require sign-in on every route',
      diagramFocus: ['users', 'swa'],
      why: 'Without route rules, signing in is optional. Requiring the authenticated role everywhere, and redirecting 401s to sign-in, makes the whole site private.',
      cli: { tool: 'other', code: '{\n  "routes": [\n    { "route": "/logout", "redirect": "/.auth/logout" },\n    { "route": "/*", "allowedRoles": ["authenticated"] }\n  ],\n  "responseOverrides": {\n    "401": {\n      "redirect": "/.auth/login/aad?post_login_redirect_uri=.referrer",\n      "statusCode": 302\n    }\n  }\n}' },
      watchOut: 'Merge these keys into the same staticwebapp.config.json as the auth section: one file holds both.',
      verify: { expected: 'In a private browser window, any page redirects to Microsoft sign-in; after signing in with a work account you return to the page you asked for.' },
      rollback: 'Remove the /* rule and the 401 override, and redeploy.',
      sources: [S.auth],
    },
    {
      key: 'test',
      title: 'Test with an account from another organisation',
      diagramFocus: ['users', 'entra'],
      why: 'The point of a single-tenant registration is that outsiders can’t get in. Prove it.',
      portal: {
        settings: [
          { setting: 'Your work account', value: 'Signs in and sees the site' },
          { setting: 'A personal Microsoft account or another tenant', value: 'Refused at sign-in' },
        ],
      },
      verify: { expected: 'Only accounts in your tenant can open the site.' },
      rollback: 'Nothing to undo: this step only tests.',
      sources: [S.auth, S.custom],
    },
  ],
  goodLooksLike: [
    { item: 'The site uses a single-tenant custom Entra provider; GitHub and personal accounts can’t sign in.' },
    { item: 'Every route requires the authenticated role, with 401s redirected to sign-in.' },
    { item: 'The client secret lives only in an app setting, with an expiry date someone is tracking.' },
  ],
  teardown: 'To undo, remove the auth section and route rules from staticwebapp.config.json and redeploy, then:\n\naz staticwebapp appsettings delete --resource-group {{rg}} --name {{swaName}} --setting-names AZURE_CLIENT_ID AZURE_CLIENT_SECRET\naz ad app delete --id {{clientId}}\naz staticwebapp update --resource-group {{rg}} --name {{swaName}} --sku Free\n\nMoving back to Free stops the Standard charge.',
  related: {
    tools: ['jwt-decoder', 'graph-permission-finder', 'security-header-builder'],
    walkthroughs: ['openid-connect-tokens', 'oauth2-authorisation-code-pkce'],
    articles: ['finding-secrets-in-code-and-logs'],
    cheatSheets: ['azure-cli'],
    guides: ['entra-app-secret-certificate-rotation', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'App registration secret and certificate rotation', href: '/guides/entra-app-secret-certificate-rotation' },
    { label: 'JWT Decoder', href: '/apps/jwt-decoder' },
    { label: 'OpenID Connect tokens (walkthrough)', href: '/walkthroughs/openid-connect-tokens' },
  ],
  faqs: [
    { question: 'Does Static Web Apps’ built-in Entra sign-in limit access to my organisation?', answer: 'No. The pre-configured Microsoft Entra provider accepts any Microsoft account. To limit sign-in to one tenant, configure a custom provider with your own app registration.' },
    { question: 'Which Static Web Apps plan do I need for custom authentication?', answer: 'The Standard plan. Custom authentication isn’t available on Free.' },
    { question: 'What redirect URI does the app registration need?', answer: 'https://<your-site>/.auth/login/aad/callback, as a Web platform redirect URI.' },
    { question: 'How do I make every page require sign-in?', answer: 'Add a route for /* with allowedRoles ["authenticated"] and a 401 response override that redirects to /.auth/login/aad.' },
    { question: 'What happens when the client secret expires?', answer: 'Sign-in to the site fails. Add a new secret before the old one expires and update the app setting.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: SWA authentication (pre-configured providers accept anyone; custom provider disables them; login/logout routes; 401 override with post_login_redirect_uri=.referrer; single tenant via custom provider; allowedRoles route pattern), SWA custom authentication (azureActiveDirectory registration block, v2 issuer, setting names, Standard only, callback URL), App Service Entra provider (Web redirect URI, client secret recommended vs implicit flow, copy once, issuer format). We name the secret setting AZURE_CLIENT_SECRET (clientSecretSettingName names the setting that holds the secret). CLI per az staticwebapp, appsettings and az ad app references; flags checked by the freshness CI.',
}
