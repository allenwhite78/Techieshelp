/**
 * G3 core (content plan section 2, wave 3): a static website on a private S3 bucket behind CloudFront with Origin Access
 * Control. Sources checked 12 Dec 2026 against the CloudFront Developer Guide, CloudFront pricing and the AWS CLI v2
 * reference (2.43.x):
 * - Restrict access to an S3 origin: OAC bucket policy (cloudfront.amazonaws.com, s3:GetObject, AWS:SourceArn), "Sign
 *   requests (recommended)" is the only setting that guarantees HTTPS to S3, Object Ownership "Bucket owner enforced",
 *   S3 website endpoints can't use OAC, OAI to OAC migration.
 * - Get started with a standard distribution (console wizard: Single website or app, Amazon S3, Browse S3, Use
 *   recommended origin settings, security protections, CloudFront updates the bucket policy) and the CLI tutorial
 *   (create-origin-access-control shorthand, create-distribution config, put-bucket-policy, wait distribution-deployed,
 *   clean-up order).
 * - Managed cache policies: CachingOptimized 658327ea-f89d-4fab-a63d-7e88639e58f6.
 * - Alternate domain names: ACM certificate in us-east-1 covering the name in its SAN.
 * - CloudFront pricing: flat-rate plans (Free $0 with 1M requests and 100 GB a month) and pay-as-you-go.
 */
import type { GuideSeed } from '.'

const CF = 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide'
const CLI = 'https://docs.aws.amazon.com/cli/latest/reference'
const S = {
  oac: { title: 'Restrict access to an Amazon S3 origin (origin access control)', url: `${CF}/private-content-restricting-access-to-s3.html` },
  start: { title: 'Get started with a CloudFront standard distribution', url: `${CF}/GettingStarted.SimpleDistribution.html` },
  cliTutorial: { title: 'Get started with a standard distribution using the AWS CLI', url: `${CF}/get-started-cli-tutorial.html` },
  cachePolicies: { title: 'Use managed cache policies', url: `${CF}/using-managed-cache-policies.html` },
  cnames: { title: 'Requirements for using alternate domain names', url: `${CF}/cnames-and-https-requirements.html` },
  pricing: { title: 'Amazon CloudFront pricing', url: 'https://aws.amazon.com/cloudfront/pricing/' },
  createOac: { title: 'aws cloudfront create-origin-access-control', url: `${CLI}/cloudfront/create-origin-access-control.html` },
  createDist: { title: 'aws cloudfront create-distribution', url: `${CLI}/cloudfront/create-distribution.html` },
  invalidate: { title: 'aws cloudfront create-invalidation', url: `${CLI}/cloudfront/create-invalidation.html` },
  requestCert: { title: 'aws acm request-certificate', url: `${CLI}/acm/request-certificate.html` },
  kc: { title: 'How do I use CloudFront to serve a static website hosted on Amazon S3?', url: 'https://aws.amazon.com/premiumsupport/knowledge-center/cloudfront-serve-static-website/' },
  putPab: { title: 'aws s3api put-public-access-block', url: `${CLI}/s3api/put-public-access-block.html` },
}

const ENV = 'export AWS_PROFILE={{profile}} AWS_REGION={{region}}'

const DIST = `cat > distribution-config.json <<EOF
{
  "CallerReference": "{{bucket}}-$(date +%s)",
  "Comment": "Static site {{bucket}}",
  "Enabled": true,
  "DefaultRootObject": "index.html",
  "Origins": { "Quantity": 1, "Items": [ {
    "Id": "s3-{{bucket}}",
    "DomainName": "{{bucket}}.s3.{{region}}.amazonaws.com",
    "S3OriginConfig": { "OriginAccessIdentity": "" },
    "OriginAccessControlId": "$OAC_ID" } ] },
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3-{{bucket}}",
    "ViewerProtocolPolicy": "redirect-to-https",
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "Compress": true,
    "AllowedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"],
      "CachedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"] } } }
}
EOF
read -r DIST_ID DOMAIN_NAME <<< "$(aws cloudfront create-distribution --distribution-config file://distribution-config.json \\
  --query 'Distribution.[Id,DomainName]' --output text)"
echo "$DIST_ID $DOMAIN_NAME"`

const POLICY = `ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
cat > bucket-policy.json <<EOF
{ "Version": "2012-10-17",
  "Statement": [ { "Sid": "AllowCloudFrontServicePrincipalReadOnly", "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::{{bucket}}/*",
    "Condition": { "StringEquals": { "AWS:SourceArn": "arn:aws:cloudfront::$ACCOUNT:distribution/$DIST_ID" } } } ] }
EOF
aws s3api put-bucket-policy --bucket {{bucket}} --policy file://bucket-policy.json
aws cloudfront wait distribution-deployed --id "$DIST_ID"`

export const awsS3CloudfrontStaticSiteOac: GuideSeed = {
  slug: 'aws-s3-cloudfront-static-site-oac',
  title: 'Static website on S3 and CloudFront with Origin Access Control',
  summary: 'Host a static website from a private S3 bucket behind CloudFront: Block Public Access on, Origin Access Control so only your distribution can read the bucket, HTTPS by default, a custom domain with an ACM certificate, and safe updates with invalidations. Console and AWS CLI.',
  outcome: 'By the end your site is served over HTTPS from CloudFront, the S3 bucket itself refuses direct requests, and you can publish updates with one sync and one invalidation.',
  inShort: 'Create an S3 bucket with Block Public Access on and static website hosting off, and upload the site. Create a CloudFront distribution with the bucket as an S3 origin and an Origin Access Control that signs every request, with index.html as the default root object and HTTP redirected to HTTPS. Allow only that distribution to read the bucket with a bucket policy, then add your domain with an ACM certificate from us-east-1.',
  keyPoints: [
    { point: 'The bucket stays private: Block Public Access on, and no S3 website hosting (website endpoints can’t use Origin Access Control).' },
    { point: 'The bucket policy allows s3:GetObject to CloudFront only when the request comes from your distribution’s ARN.' },
    { point: '“Sign requests” is the only Origin Access Control setting that guarantees HTTPS between CloudFront and S3.' },
    { point: 'A custom domain needs an ACM certificate in us-east-1 that covers the name.' },
    { point: 'Publish with aws s3 sync, then invalidate the changed paths so visitors get the new version.' },
  ],
  guideType: 'deploy',
  category: 'aws',
  vendors: ['aws'],
  product: 'Amazon CloudFront',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'Small sites often cost nothing: CloudFront’s Free flat-rate plan includes 1 million requests and 100 GB of transfer a month, and pay-as-you-go pricing is still available. S3 storage for a static site is pennies; ACM public certificates for CloudFront are free.',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'AWS CLI 2.x, Amazon S3 and CloudFront consoles (December 2026)',
  licences: 'Any AWS account.',
  roles: [{ role: 'An identity with S3, CloudFront and ACM permissions (for example AdministratorAccess) for setup' }],
  prerequisites: [
    { item: 'The built site in a local folder, with index.html at its top level.' },
    { item: 'AWS CLI v2 signed in through IAM Identity Center. Run every CLI step in the same terminal.' },
    { item: 'For a custom domain: access to its DNS (Route 53, Cloudflare or your DNS host).' },
  ],
  blastRadius: 'Creates a new bucket, an Origin Access Control, a distribution and, optionally, a certificate. Nothing existing changes until you point your domain’s DNS at the distribution.',
  productionWarning: 'If the domain already serves a live site, test on the cloudfront.net address first and lower nothing else until it works; the DNS change in step 7 is the moment visitors switch over.',
  sceneSlug: 'guide-aws-s3-cloudfront',
  variables: [
    { key: 'region', label: 'Bucket Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-\\d$' },
    { key: 'profile', label: 'CLI profile name', default: 'admin', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'bucket', label: 'Bucket name', default: 'www-contoso-example-site', pattern: '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$', help: 'Globally unique. No dots, so the S3 endpoint’s certificate matches.' },
    { key: 'siteDir', label: 'Local site folder', default: './public', pattern: '^[^\\s]{1,200}$' },
    { key: 'domain', label: 'Custom domain (optional)', default: 'www.contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
  ],
  steps: [
    {
      key: 'private-bucket',
      title: 'Create a private bucket (no website hosting)',
      diagramFocus: ['s3'],
      why: 'CloudFront reads the bucket through its normal S3 endpoint, so the bucket never needs to be public. S3 website hosting would need a public website endpoint, which can’t use Origin Access Control.',
      portal: {
        breadcrumb: [{ item: 'S3 console' }, { item: 'Buckets' }, { item: 'Create bucket' }],
        settings: [
          { setting: 'Bucket name', value: '{{bucket}}' },
          { setting: 'Object Ownership', value: 'ACLs disabled (Bucket owner enforced)' },
          { setting: 'Block all public access', value: 'On' },
          { setting: 'Static website hosting', value: 'Leave disabled' },
        ],
      },
      cli: { tool: 'aws', code: `${ENV}\naws s3api create-bucket --bucket {{bucket}} --create-bucket-configuration LocationConstraint={{region}}\naws s3api put-public-access-block --bucket {{bucket}} \\\n  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true\naws s3api put-bucket-ownership-controls --bucket {{bucket}} --ownership-controls 'Rules=[{ObjectOwnership=BucketOwnerEnforced}]'` },
      watchOut: 'In us-east-1, leave out --create-bucket-configuration. Encrypting with your own KMS key (SSE-KMS) also needs a statement in the key policy for CloudFront; the default S3-managed encryption needs nothing extra.',
      verify: { shell: 'bash', code: 'aws s3api get-public-access-block --bucket {{bucket}}', expected: 'All four settings true.' },
      rollback: 'aws s3 rb s3://{{bucket}} (once empty).',
      sources: [S.oac, S.putPab],
    },
    {
      key: 'upload',
      title: 'Upload the site',
      diagramFocus: ['s3'],
      why: 'sync uploads only what changed and, with --delete, removes files you’ve deleted locally, so the bucket matches your build folder exactly.',
      cli: { tool: 'aws', code: 'aws s3 sync {{siteDir}} s3://{{bucket}}/ --delete' },
      verify: { shell: 'bash', code: 'aws s3 ls s3://{{bucket}}/index.html', expected: 'One line listing index.html.' },
      rollback: 'Upload the previous build the same way, or turn on bucket versioning if you want to roll back individual files.',
      sources: [S.cliTutorial],
    },
    {
      key: 'oac',
      title: 'Create an Origin Access Control that signs every request',
      diagramFocus: ['oac'],
      why: 'Origin Access Control makes CloudFront sign its requests to S3, so the bucket policy can trust your distribution and nothing else. “Sign requests (recommended)” is the only setting that guarantees HTTPS between CloudFront and S3.',
      portal: {
        breadcrumb: [{ item: 'CloudFront console' }, { item: 'Origin access' }, { item: 'Create control setting' }],
        settings: [
          { setting: 'Name', value: 'oac-{{bucket}}' },
          { setting: 'Signing behavior', value: 'Sign requests (recommended)' },
          { setting: 'Origin type', value: 'S3' },
        ],
      },
      cli: { tool: 'aws', code: "OAC_ID=$(aws cloudfront create-origin-access-control \\\n  --origin-access-control-config Name=oac-{{bucket}},SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3 \\\n  --query OriginAccessControl.Id --output text)\necho \"$OAC_ID\"" },
      watchOut: 'In the console’s create-distribution wizard, “Use recommended origin settings” creates the Origin Access Control for you: you can skip this step and go straight to step 4.',
      verify: { shell: 'bash', code: 'aws cloudfront get-origin-access-control --id "$OAC_ID" --query OriginAccessControl.OriginAccessControlConfig', expected: 'SigningBehavior always, SigningProtocol sigv4, OriginAccessControlOriginType s3.' },
      rollback: 'aws cloudfront delete-origin-access-control --id "$OAC_ID" --if-match <ETag from get-origin-access-control> (once no distribution uses it).',
      sources: [S.oac, S.kc, S.cliTutorial, S.createOac],
    },
    {
      key: 'distribution',
      title: 'Create the CloudFront distribution',
      diagramFocus: ['cloudfront'],
      why: 'The distribution serves the site over HTTPS from edge locations, caches it with AWS’s managed CachingOptimized policy, and returns index.html for the bare domain.',
      portal: {
        breadcrumb: [{ item: 'CloudFront console' }, { item: 'Create distribution' }],
        settings: [
          { setting: 'First choice', value: 'Single website or app' },
          { setting: 'Origin type', value: 'Amazon S3, Browse S3: {{bucket}}' },
          { setting: 'Settings', value: 'Use recommended origin settings', note: 'Creates the Origin Access Control' },
          { setting: 'Enable security protections', value: 'Your choice (AWS WAF has its own charges)' },
          { setting: 'After creating', value: 'General → Settings → Edit → Default root object: index.html' },
        ],
      },
      cli: { tool: 'aws', code: DIST },
      verify: { shell: 'bash', code: "aws cloudfront get-distribution --id \"$DIST_ID\" --query 'Distribution.[Status,DomainName]'", expected: '"InProgress" then "Deployed", and a dxxxx.cloudfront.net domain.' },
      rollback: 'Disable the distribution, wait for it to deploy, then delete it (see the teardown).',
      sources: [S.start, S.cliTutorial, S.cachePolicies, S.createDist],
    },
    {
      key: 'bucket-policy',
      title: 'Let only your distribution read the bucket',
      diagramFocus: ['s3', 'oac'],
      why: 'The AWS:SourceArn condition means CloudFront can read the bucket only on behalf of this distribution, not any distribution in any account.',
      portal: {
        breadcrumb: [{ item: 'S3 console' }, { item: '{{bucket}}' }, { item: 'Permissions' }, { item: 'Bucket policy' }],
        settings: [{ setting: 'Console wizard', value: 'Already done: CloudFront updates the bucket policy for you', note: 'Check it’s there' }],
      },
      cli: { tool: 'aws', code: POLICY },
      verify: { shell: 'bash', code: 'curl -sI "https://$DOMAIN_NAME/" | head -1\ncurl -sI "https://{{bucket}}.s3.{{region}}.amazonaws.com/index.html" | head -1', expected: 'HTTP/2 200 from CloudFront, and HTTP/1.1 403 Forbidden from the bucket directly.' },
      rollback: 'aws s3api delete-bucket-policy --bucket {{bucket}} (the site then returns 403 through CloudFront too).',
      sources: [S.oac, S.cliTutorial],
    },
    {
      key: 'certificate',
      title: 'Request a certificate for your domain in us-east-1',
      diagramFocus: ['acm'],
      why: 'CloudFront only uses ACM certificates from US East (N. Virginia), whatever Region your bucket is in, and the certificate must name your domain.',
      portal: {
        breadcrumb: [{ item: 'Certificate Manager console (Region: US East (N. Virginia))' }, { item: 'Request' }, { item: 'Request a public certificate' }],
        settings: [
          { setting: 'Fully qualified domain name', value: '{{domain}}' },
          { setting: 'Validation method', value: 'DNS validation' },
          { setting: 'Then', value: 'Add the CNAME it shows to your DNS (DNS only, if you use Cloudflare)' },
        ],
      },
      cli: { tool: 'aws', code: "CERT_ARN=$(aws acm request-certificate --domain-name {{domain}} --validation-method DNS \\\n  --region us-east-1 --query CertificateArn --output text)\naws acm describe-certificate --certificate-arn \"$CERT_ARN\" --region us-east-1 \\\n  --query 'Certificate.DomainValidationOptions[0].ResourceRecord'" },
      verify: { shell: 'bash', code: "aws acm describe-certificate --certificate-arn \"$CERT_ARN\" --region us-east-1 --query Certificate.Status", expected: '"ISSUED" once the validation record has been found.' },
      rollback: 'aws acm delete-certificate --certificate-arn "$CERT_ARN" --region us-east-1 (once no distribution uses it), and remove the validation record.',
      sources: [S.cnames, S.requestCert],
    },
    {
      key: 'custom-domain',
      title: 'Add the domain to the distribution and point DNS at it',
      diagramFocus: ['dns', 'cloudfront'],
      why: 'CloudFront answers for your domain only if it’s listed as an alternate domain name with a certificate that covers it. The DNS record is what sends visitors there.',
      portal: {
        breadcrumb: [{ item: 'CloudFront console' }, { item: 'your distribution' }, { item: 'General' }, { item: 'Settings' }, { item: 'Edit' }],
        settings: [
          { setting: 'Alternate domain name (CNAME)', value: '{{domain}}' },
          { setting: 'Custom SSL certificate', value: 'The certificate from step 6' },
          { setting: 'DNS', value: '{{domain}} CNAME → your dxxxx.cloudfront.net name', note: 'Route 53: an alias A/AAAA record instead' },
        ],
      },
      watchOut: 'Change DNS only after the cloudfront.net address works. If the domain is on Cloudflare, set the record to DNS only (grey cloud): CloudFront already provides the CDN and HTTPS.',
      verify: { shell: 'bash', code: 'curl -sI https://{{domain}}/ | head -1', expected: 'HTTP/2 200, served by CloudFront.' },
      rollback: 'Point the DNS record back at the old site, then remove the alternate domain name from the distribution.',
      sources: [S.cnames, S.start],
    },
    {
      key: 'publish-updates',
      title: 'Publish updates with sync and an invalidation',
      diagramFocus: ['cloudfront', 's3'],
      why: 'CloudFront keeps serving cached copies until they expire. An invalidation tells it to fetch the new files now.',
      cli: { tool: 'aws', code: 'aws s3 sync {{siteDir}} s3://{{bucket}}/ --delete\naws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*"' },
      watchOut: 'Invalidate only the paths that changed if you deploy often; or give assets versioned file names so only index.html needs invalidating.',
      verify: { shell: 'bash', code: "aws cloudfront list-invalidations --distribution-id \"$DIST_ID\" --query 'InvalidationList.Items[0].Status'", expected: '"Completed" after a minute or two, and the new content at https://{{domain}}/.' },
      rollback: 'Sync the previous build and invalidate again.',
      sources: [S.invalidate, S.cliTutorial],
    },
  ],
  finalChecks: 'https://{{domain}}/ loads over HTTPS and http:// redirects to it; the bucket’s own URL returns 403; the bucket has Block Public Access on and static website hosting off; the bucket policy names your distribution’s ARN; a test change appears after sync and an invalidation.',
  teardown: 'Remove the DNS record first. Then disable the distribution, wait until it has deployed, and delete it. Empty and delete the bucket, delete the Origin Access Control, and delete the certificate in us-east-1.',
  goodLooksLike: [
    { item: 'Private bucket: Block Public Access on, Bucket owner enforced, no website hosting' },
    { item: 'Origin Access Control with Sign requests' },
    { item: 'Bucket policy limited to this distribution’s ARN' },
    { item: 'HTTP redirects to HTTPS; default root object index.html' },
    { item: 'Custom domain with an ACM certificate from us-east-1' },
  ],
  related: {
    tools: ['security-header-builder', 'ssl-certificate-csr-toolkit', 'egress-cost-estimator', 'dns-lookup'],
    walkthroughs: ['aws-cloudfront-s3-oac', 'cdn-cache-hit-miss', 'aws-route53-routing-policies'],
    articles: ['why-first-https-visit-is-slower', 'cloud-egress-costs-aws-azure'],
    cheatSheets: ['aws-cli', 'http-status-codes'],
    guides: ['aws-new-account-lockdown', 'cloudflare-move-dns'],
  },
  nextSteps: [
    { label: 'How CloudFront reaches a private bucket (walkthrough)', href: '/walkthroughs/aws-cloudfront-s3-oac' },
    { label: 'Move your DNS to Cloudflare', href: '/guides/cloudflare-move-dns' },
  ],
  faqs: [
    { question: 'Should I use the S3 website endpoint with CloudFront?', answer: 'Not if you want the bucket private. Website endpoints can only be used as a custom origin, which can’t use Origin Access Control. Use the bucket’s normal endpoint with OAC and set index.html as the default root object.' },
    { question: 'What’s the difference between OAC and OAI?', answer: 'Origin access identity (OAI) is the legacy method; AWS recommends Origin Access Control, which signs requests with SigV4 (and, with a key policy statement, works with SSE-KMS buckets). AWS documents a no-downtime move from OAI to OAC.' },
    { question: 'Why does my CloudFront certificate have to be in us-east-1?', answer: 'CloudFront is a global service and only uses ACM certificates requested or imported in US East (N. Virginia), whatever Region your bucket is in.' },
    { question: 'Why do I get 403 Access Denied from CloudFront?', answer: 'Usually the bucket policy doesn’t name this distribution’s ARN, the default root object isn’t set to index.html, or the file name differs in case.' },
    { question: 'How much does it cost?', answer: 'For a small site, often nothing: CloudFront’s Free plan includes 1 million requests and 100 GB of transfer a month. S3 storage for a static site costs pennies.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from the CloudFront Developer Guide (restrict access to S3 with OAC, the standard-distribution console tutorial, the CLI tutorial, managed cache policies, alternate domain name requirements) and CloudFront pricing. The distribution config follows AWS’s CLI tutorial, using the managed CachingOptimized cache policy ID instead of the tutorial’s legacy TTL and ForwardedValues fields, and DefaultRootObject. The S3 origin uses the Regional endpoint form {{bucket}}.s3.{{region}}.amazonaws.com (the tutorial is in us-east-1 and uses bucket.s3.amazonaws.com); check at review. Console labels for Object Ownership, Default root object and the alternate domain fields are from the console as commonly shown, not a fetched page; check at review. The 403 from the direct bucket URL is the expected result of Block Public Access plus a CloudFront-only policy. Commands not run here: the AWS CLI isn’t installable in this workspace; the Guides freshness job runs aws <command> help on each.',
}
