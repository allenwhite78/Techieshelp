/**
 * G3 (Google Cloud), guide 3: deploy a container to Cloud Run privately with its own service account, test it with an
 * identity token, optionally make it public, then roll out and roll back revisions safely.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Deploying container images: Cloud Run Developer on the service, Service Account User on the service identity,
 *   Artifact Registry Reader on the repository; gcloud run deploy SERVICE --image IMAGE_URL [--region];
 *   --allow-unauthenticated / --no-allow-unauthenticated (asks if omitted); revisions are immutable and any change makes a
 *   new one.
 * - Introduction to service identity: without one, Cloud Run uses the Compute Engine default service account, which may
 *   have Editor on the project; a user-managed service account with minimal permissions is recommended.
 * - Configure service identity for services: --service-account on gcloud run deploy or services update; deployer needs
 *   Service Account User; console Security tab > Service account.
 * - Allowing public access: Security tab "Allow public access" / "Require authentication"; recommended way to go public
 *   is disabling the Cloud Run Invoker IAM check, which also works under domain restricted sharing.
 * - Authenticating developers: curl -H "Authorization: Bearer $(gcloud auth print-identity-token)" SERVICE_URL with
 *   Cloud Run Invoker (run.routes.invoke).
 * - Rollouts, rollbacks and traffic migration: --no-traffic --tag; update-traffic --to-revisions REV=PCT, --to-latest,
 *   --to-tags; roll back with --to-revisions REVISION=100 (immediate, no health checks re-run).
 * - Quickstart clean-up: gcloud run services delete SERVICE --region REGION; delete Artifact Registry images to stop
 *   storage charges.
 * - gcloud CLI 570.0.0 help: run deploy (--image, --region, --service-account, --[no-]allow-unauthenticated,
 *   --[no-]invoker-iam-check, --no-traffic, --tag; sample image us-docker.pkg.dev/cloudrun/container/hello:latest),
 *   run services update (--[no-]invoker-iam-check, for an existing service), run services update-traffic, run revisions list, run services describe/delete, iam service-accounts create.
 * Not run here (no Google Cloud project); syntax checked with gcloud's own help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.cloud.google.com'
const S = {
  deploy: { title: 'Deploying container images to Cloud Run', url: `${D}/run/docs/deploying` },
  identity: { title: 'Introduction to service identity (Cloud Run)', url: `${D}/run/docs/securing/service-identity` },
  configIdentity: { title: 'Configure service identity for services (Cloud Run)', url: `${D}/run/docs/configuring/services/service-identity` },
  public: { title: 'Allowing public (unauthenticated) access (Cloud Run)', url: `${D}/run/docs/authenticating/public` },
  devAuth: { title: 'Authenticating developers (Cloud Run)', url: `${D}/run/docs/authenticating/developers` },
  traffic: { title: 'Rollouts, rollbacks and traffic migration (Cloud Run)', url: `${D}/run/docs/rollouts-rollbacks-traffic-migration` },
  quickstart: { title: 'Deploy a sample container to Cloud Run', url: `${D}/run/docs/quickstarts/deploy-container` },
  gDeploy: { title: 'gcloud run deploy (reference)', url: `${D}/sdk/gcloud/reference/run/deploy` },
  gTraffic: { title: 'gcloud run services update-traffic (reference)', url: `${D}/sdk/gcloud/reference/run/services/update-traffic` },
}

export const gcpCloudRunDeploy: GuideSeed = {
  slug: 'gcp-cloud-run-deploy',
  title: 'Deploy to Cloud Run privately, with its own service account and safe rollbacks',
  summary: 'Put a container on Cloud Run the careful way: its own service account instead of the default one, private until you say otherwise, tested with an identity token, and new versions rolled out with no traffic first so you can roll back in one command.',
  outcome: 'By the end a Cloud Run service runs as a dedicated service account, only callers with Cloud Run Invoker (or everyone, if you choose) can reach it, and you can move traffic between revisions or back again instantly.',
  inShort: 'Create a service account for the service with gcloud iam service-accounts create. Deploy with gcloud run deploy --image … --service-account … --no-allow-unauthenticated, then call it with an identity token. Make it public only if it should be, by turning off the invoker IAM check. Deploy updates with --no-traffic --tag, test the tagged URL, shift traffic with update-traffic, and roll back with --to-revisions PREVIOUS=100.',
  keyPoints: [
    { point: 'Without a service account of its own, Cloud Run uses the Compute Engine default service account, which may hold Editor on the whole project.' },
    { point: 'Deploy with --no-allow-unauthenticated so the service is private until you decide otherwise.' },
    { point: 'To go public, Google recommends turning off the Cloud Run Invoker IAM check; it also works where domain restricted sharing blocks allUsers.' },
    { point: 'Every deploy or config change makes a new immutable revision, so rolling back is a traffic change, not a rebuild.' },
    { point: 'Rolling back takes effect immediately and doesn’t re-run health checks.' },
  ],
  guideType: 'deploy',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'Cloud Run',
  difficulty: 'beginner',
  timeMinutes: 35,
  costNote: 'Cloud Run bills for use above its free tier; stored container images in Artifact Registry are charged',
  freeToTry: true,
  worksWith: 'Cloud Run services, gcloud CLI 570 (December 2026)',
  licences: 'A Google Cloud project with billing enabled.',
  roles: [{ role: 'Cloud Run Developer on the service, Service Account User on its service account, Artifact Registry Reader on your image repository' }],
  prerequisites: [
    { item: 'A project ({{project}}) with billing linked, and a region for the service ({{region}}).' },
    { item: 'A container image: your own in Artifact Registry, or Google’s sample us-docker.pkg.dev/cloudrun/container/hello:latest to practise with.' },
    { item: 'The gcloud CLI signed in, with {{project}} set as the default project.' },
  ],
  blastRadius: 'Creates one Cloud Run service and one service account in one project.',
  productionWarning: 'Making a service public exposes it to the whole internet. Keep it private unless it’s meant to be a public website or API.',
  sceneSlug: 'guide-gcp-cloud-run',
  variables: [
    { key: 'project', label: 'Project ID', default: 'contoso-prod-app', pattern: '^[a-z][a-z0-9-]{4,28}[a-z0-9]$' },
    { key: 'region', label: 'Region', default: 'europe-west2', pattern: '^[a-z]+-[a-z]+\\d$' },
    { key: 'service', label: 'Service name', default: 'hello', pattern: '^[a-z][a-z0-9-]{0,48}[a-z0-9]$' },
  ],
  steps: [
    {
      key: 'sa',
      title: 'Create a service account for the service',
      diagramFocus: ['sa'],
      why: 'The service runs as its service account. A dedicated one with no roles can’t touch anything else in the project, unlike the Compute Engine default service account, which may have Editor.',
      cli: { tool: 'gcloud', code: 'gcloud iam service-accounts create {{service}}-run \\\n  --display-name="Cloud Run {{service}}"' },
      portal: {
        settings: [{ setting: 'Roles for the new service account', value: 'None yet; add only what the code needs (for example a Secret Manager secret, a bucket)' }],
      },
      watchOut: 'Whoever deploys needs Service Account User on this service account, not on the whole project.',
      verify: { shell: 'bash', code: 'gcloud iam service-accounts list --filter="email~^{{service}}-run@"', expected: 'One row for {{service}}-run@{{project}}.iam.gserviceaccount.com.' },
      rollback: 'gcloud iam service-accounts delete {{service}}-run@{{project}}.iam.gserviceaccount.com',
      sources: [S.identity, S.configIdentity],
    },
    {
      key: 'deploy',
      title: 'Deploy privately with that service account',
      diagramFocus: ['run', 'sa'],
      why: 'Deploying with --no-allow-unauthenticated keeps the service behind IAM, so only callers with Cloud Run Invoker can reach it. The first deploy creates the first revision.',
      portal: {
        breadcrumb: [{ item: 'Cloud Run' }, { item: 'Services' }, { item: 'Deploy container' }, { item: 'Containers, Networking, Security' }, { item: 'Security tab' }],
        settings: [
          { setting: 'Service account', value: '{{service}}-run' },
          { setting: 'Authentication', value: 'Require authentication' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud run deploy {{service}} \\\n  --image=us-docker.pkg.dev/cloudrun/container/hello:latest \\\n  --region={{region}} \\\n  --service-account={{service}}-run@{{project}}.iam.gserviceaccount.com \\\n  --no-allow-unauthenticated' },
      watchOut: 'If you leave out both --allow-unauthenticated and --no-allow-unauthenticated, gcloud asks; answer no unless the service should be public.',
      verify: { shell: 'bash', code: "gcloud run services describe {{service}} --region={{region}} \\\n  --format='value(spec.template.spec.serviceAccountName,status.url)'", expected: 'The {{service}}-run service account and the service URL.' },
      rollback: 'gcloud run services delete {{service}} --region={{region}}',
      sources: [S.deploy, S.configIdentity, S.public, S.gDeploy],
    },
    {
      key: 'test',
      title: 'Call it with an identity token',
      diagramFocus: ['user', 'run'],
      why: 'A private service needs a Google identity token from a caller with Cloud Run Invoker (Cloud Run Admin also works). Calling it this way proves it’s up and still private.',
      cli: { tool: 'gcloud', code: 'URL=$(gcloud run services describe {{service}} --region={{region}} --format="value(status.url)")\ncurl -H "Authorization: Bearer $(gcloud auth print-identity-token)" "$URL"\ncurl -s -o /dev/null -w "%{http_code}\\n" "$URL"   # without a token' },
      verify: { expected: 'The first call returns the sample page; the second, without a token, is refused (a 4xx status, not the page).' },
      rollback: 'Nothing to undo.',
      sources: [S.devAuth],
    },
    {
      key: 'public',
      title: 'Make it public only if it should be',
      diagramFocus: ['run'],
      why: 'Some services are public websites or APIs. Google’s recommended way to make one public is to turn off the Cloud Run Invoker IAM check, which also works when the organisation’s domain restricted sharing policy blocks granting roles to allUsers.',
      portal: {
        breadcrumb: [{ item: 'Cloud Run' }, { item: '{{service}}' }, { item: 'Security tab' }],
        settings: [{ setting: 'Authentication', value: 'Allow public access' }],
      },
      cli: { tool: 'gcloud', code: 'gcloud run services update {{service}} --region={{region}} --no-invoker-iam-check' },
      watchOut: 'Skip this step for internal services; they stay private by default.',
      verify: { expected: 'curl "$URL" without a token now returns the page.' },
      rollback: 'gcloud run services update {{service}} --region={{region}} --invoker-iam-check (or select Require authentication, then Identity and Access Management (IAM)) makes it private again.',
      sources: [S.public, S.gDeploy],
    },
    {
      key: 'rollout',
      title: 'Roll out new versions with no traffic first',
      diagramFocus: ['run'],
      why: 'Every change makes a new immutable revision. Deploying it with --no-traffic and a tag gives it its own test URL; once it looks right, move traffic across, gradually if you like. Rolling back is sending 100% to the previous revision.',
      cli: { tool: 'gcloud', code: '# deploy a new revision, tagged, with no traffic\ngcloud run deploy {{service}} --region={{region}} \\\n  --image=IMAGE_URL --no-traffic --tag=green\n# test it at its tagged URL (green---…), then shift traffic\ngcloud run services update-traffic {{service}} --region={{region}} --to-tags=green=10\ngcloud run services update-traffic {{service}} --region={{region}} --to-latest\n# roll back: list revisions and send all traffic to the previous one\ngcloud run revisions list --service={{service}} --region={{region}}\ngcloud run services update-traffic {{service}} --region={{region}} --to-revisions=PREVIOUS_REVISION=100' },
      watchOut: 'Rolling back changes routing immediately and doesn’t re-run deployment health checks, so check the old revision still works with today’s dependencies.',
      verify: { expected: 'gcloud run services describe shows the traffic split you set.' },
      rollback: 'gcloud run services update-traffic {{service}} --region={{region}} --to-revisions=PREVIOUS_REVISION=100',
      sources: [S.traffic, S.gTraffic, S.deploy],
    },
  ],
  finalChecks: 'The service runs as its own service account, it’s private (or public on purpose), a tagged revision can be tested without traffic, and you’ve practised a rollback.',
  teardown: 'gcloud run services delete {{service}} --region={{region}}, delete the service account, and delete any images you pushed to Artifact Registry (stored images are charged).',
  related: {
    tools: ['dockerfile-generator', 'cicd-pipeline-generator', 'cloud-service-selector'],
    walkthroughs: ['gcp-cloud-run-scale-to-zero', 'container-build-deploy'],
    articles: ['dockerfile-best-practices', 'choosing-cloud-compute-aws-azure-gcp'],
    cheatSheets: [],
    guides: ['gcp-iam-least-privilege', 'gcp-organization-folders-projects', 'docker-compose-ubuntu'],
  },
  nextSteps: [
    { label: 'How Cloud Run scales to zero', href: '/walkthroughs/gcp-cloud-run-scale-to-zero' },
    { label: 'Dockerfile generator', href: '/apps/dockerfile-generator' },
  ],
  faqs: [
    { question: 'Which service account does Cloud Run use by default?', answer: 'The Compute Engine default service account, which may have Editor on the project. Google recommends a user-managed one with minimal permissions.' },
    { question: 'How do I make a Cloud Run service public?', answer: 'Google recommends turning off the Cloud Run Invoker IAM check (Allow public access in the console, --no-invoker-iam-check in gcloud).' },
    { question: 'How do I call a private Cloud Run service?', answer: 'With an identity token from a caller that has Cloud Run Invoker, for example curl -H "Authorization: Bearer $(gcloud auth print-identity-token)" URL.' },
    { question: 'How do I roll back?', answer: 'Send 100% of traffic to the previous revision with gcloud run services update-traffic --to-revisions REVISION=100. It takes effect immediately.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, Google Cloud) under the label-to-source check. Commands checked against gcloud CLI 570.0.0 help, not run (no project here); the sample image name comes from gcloud run deploy --help.',
}
