/**
 * Upgrade guide (C2 proposal round 4, batch L): move AWS Lambda functions off old runtimes before the 2027 blocks.
 * Brings the /end-of-support/aws-lambda page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (AWS):
 * - Lambda runtimes and Runtime deprecation: python3.11, java8.al2, java11 and java17 deprecate 30 Jun 2027; most old runtimes
 *   block create on 29 Jul 2027 and update on 31 Aug 2027; java*.al2023 identifiers; what each phase stops; list-functions.
 * - Weighted aliases; update-function-configuration; Node.js 24 announcement (callback handlers removed).
 * Not run (no AWS account or CLI here).
 */
import type { GuideSeed } from '.'

const L = 'https://docs.aws.amazon.com/lambda/latest/dg'
const S = {
  runtimes: { title: 'Lambda runtimes (AWS)', url: `${L}/lambda-runtimes.html` },
  policy: { title: 'Runtime deprecation (AWS)', url: `${L}/runtime-support-policy.html` },
  alias: { title: 'Canary deployments with a weighted alias (AWS)', url: `${L}/configuring-alias-routing.html` },
  config: { title: 'update-function-configuration (AWS CLI)', url: 'https://docs.aws.amazon.com/cli/latest/reference/lambda/update-function-configuration.html' },
  node24: { title: 'Node.js 24 runtime now available in AWS Lambda (AWS)', url: 'https://aws.amazon.com/blogs/compute/node-js-24-runtime-now-available-in-aws-lambda/' },
}

export const awsLambdaOldRuntimesUpgrade: GuideSeed = {
  slug: 'aws-lambda-old-runtimes-upgrade',
  title: 'Move AWS Lambda functions off old runtimes',
  summary: 'AWS blocks updates to functions on old Lambda runtimes from 31 August 2027. List the functions affected in every region, choose a new runtime, test it as a new version, move traffic over a little at a time, and keep a quick way back.',
  outcome: 'By the end none of your functions use a runtime that AWS is retiring, each one was tested before it took live traffic, and your templates match what’s running.',
  inShort: 'Python 3.11 and the older Java 8, 11 and 17 runtimes lose support on Lambda on 30 June 2027. Python 3.10, Node.js 20, Ruby 3.2 and others have already lost it. From 29 July you can’t create functions on most of these, and from 31 August you can’t update them. They keep running, but without fixes. List your functions by runtime, publish the current one as a version behind an alias, change the runtime, test, publish again, and move traffic over gradually. If it goes wrong, point the alias back.',
  keyPoints: [
    { point: 'Functions on old runtimes don’t stop. You lose security fixes first, then the ability to change them.' },
    { point: 'For Java, you can keep the same Java version and only move to Amazon Linux 2023.' },
    { point: 'After 31 August 2027 you can’t go back to an old runtime, so move while you still can.' },
    { point: 'Callers must use an alias. Otherwise a change goes live the moment you make it.' },
    { point: 'Lambda is regional: check every region and every account.' },
  ],
  guideType: 'migrate',
  category: 'aws',
  vendors: ['aws'],
  product: 'AWS Lambda',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free, apart from the usual charge for test runs',
  freeToTry: true,
  worksWith: 'Lambda functions deployed as zip files, AWS CLI version 2 (December 2026)',
  roles: [
    { role: 'An IAM role allowed to list, read, update, publish and invoke the functions, and to manage their aliases' },
  ],
  prerequisites: [
    { item: 'AWS CLI version 2, signed in to the right account. The commands are written for bash.' },
    { item: 'The function’s source code, and the way you normally build and deploy it.' },
    { item: 'A test event that’s safe to run, with no real customer data.' },
  ],
  blastRadius: 'One function at a time, and whatever calls it. With an alias, you decide how much traffic the new version gets.',
  productionWarning: 'If you deploy with CloudFormation, SAM, CDK or Terraform, make the change there. Otherwise the next deployment puts the old runtime back, or fails.',
  sceneSlug: 'guide-aws-lambda-runtimes',
  variables: [
    { key: 'region', label: 'Region', default: 'eu-west-2', pattern: '^[a-z]{2}(-[a-z]+)+-[0-9]$' },
    { key: 'fn', label: 'Function name', default: 'orders-api', pattern: '^[A-Za-z0-9_-]{1,64}$' },
    { key: 'runtime', label: 'New runtime', default: 'python3.14', pattern: '^[a-z0-9.]+$', help: 'Step 2 helps you choose' },
    { key: 'alias', label: 'Alias your callers use', default: 'live', pattern: '^[A-Za-z][A-Za-z0-9_-]*$' },
  ],
  steps: [
    {
      key: 'list',
      title: 'List your functions by runtime',
      diagramFocus: ['old'],
      why: 'You need to know how many there are and where. Old published versions count too, if something still calls them.',
      cli: { tool: 'aws', code: 'aws lambda list-functions --region {{region}} --query "Functions[?Runtime!=null].[Runtime,FunctionName]" --output text | sort\n\n# one runtime, including published versions\naws lambda list-functions --region {{region}} --function-version ALL --query "Functions[?Runtime==\'python3.11\'].FunctionArn" --output text' },
      watchOut: 'Repeat this for every region and account. Functions built as container images don’t appear with a runtime, and AWS doesn’t warn you about those, so check their base images yourself.',
      verify: { expected: 'A list of runtimes and functions. Compare it with the dates in step 2.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.policy, S.runtimes],
    },
    {
      key: 'choose',
      title: 'Choose the new runtime',
      diagramFocus: ['old', 'fresh'],
      why: 'Pick the newest one your code and libraries support, so you don’t have to do this again soon.',
      portal: {
        settings: [
          { setting: 'python3.11 (support ends 30 June 2027), python3.10 and older', value: 'python3.14, or python3.13. Both last until June 2029' },
          { setting: 'java8.al2, java11, java17 (all 30 June 2027)', value: 'java25 or java21. For the same Java version: java8.al2023, java11.al2023 or java17.al2023' },
          { setting: 'nodejs22.x (30 May 2027), nodejs20.x and older', value: 'nodejs24.x, or nodejs26.x' },
          { setting: 'ruby3.3 (31 March 2027), ruby3.2', value: 'ruby4.0 or ruby3.4' },
          { setting: 'dotnet6', value: 'dotnet10' },
          { setting: 'provided.al2', value: 'provided.al2023' },
        ],
      },
      watchOut: 'From Node.js 24, Lambda no longer accepts handlers that use a callback. Change them to async first. The new runtimes use Amazon Linux 2023, so rebuild any compiled libraries, and check that your layers support the new runtime. AWS can change these dates, so check its table.',
      verify: { expected: 'A target runtime for every function, and a list of code changes for the ones that need them.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.runtimes, S.policy, S.node24],
    },
    {
      key: 'freeze',
      title: 'Save the current version behind an alias',
      diagramFocus: ['old', 'alias'],
      why: 'A published version can’t change, so it’s your way back. Callers that use the alias stay on it while you work.',
      cli: { tool: 'aws', code: 'OLD=$(aws lambda publish-version --region {{region}} --function-name {{fn}} --description "before runtime change" --query Version --output text)\necho "old version: $OLD"\n\naws lambda create-alias --region {{region}} --function-name {{fn}} --name {{alias}} --function-version "$OLD"' },
      watchOut: 'If the alias already exists, leave it where it is and note its version number. Then change every caller to use the alias: API Gateway, event source mappings, schedules and other functions. Permissions given to the function don’t cover the alias, so add those too.',
      verify: { shell: 'bash', code: 'aws lambda get-alias --region {{region}} --function-name {{fn}} --name {{alias}}\naws lambda list-event-source-mappings --region {{region}} --function-name {{fn}} --query "EventSourceMappings[].FunctionArn"', expected: 'The alias points to the version you just published. The second command lists triggers that still skip the alias: move those to it.' },
      rollback: 'Point the callers back at the function itself, then delete the alias.',
      sources: [S.alias, S.policy],
    },
    {
      key: 'change',
      title: 'Change the runtime and test it',
      diagramFocus: ['fresh'],
      why: 'This changes only the unpublished version, called $LATEST. Your callers use the alias, so they don’t see it.',
      cli: { tool: 'aws', code: 'aws lambda update-function-configuration --region {{region}} --function-name {{fn}} --runtime {{runtime}}\naws lambda wait function-updated-v2 --region {{region}} --function-name {{fn}}\n\n# upload code rebuilt for the new runtime\naws lambda update-function-code --region {{region}} --function-name {{fn}} --zip-file fileb://function.zip\naws lambda wait function-updated-v2 --region {{region}} --function-name {{fn}}\n\naws lambda invoke --region {{region}} --function-name {{fn}} --cli-binary-format raw-in-base64-out --payload file://test-event.json response.json' },
      watchOut: 'A test run does real work: it can send messages or change data. Use a safe event. The command can succeed even when your code failed, so look for FunctionError in its output.',
      verify: { shell: 'bash', code: 'cat response.json\naws logs tail /aws/lambda/{{fn}} --region {{region}} --since 10m', expected: 'The response you expect, no FunctionError, and no import or library errors in the log.' },
      rollback: 'Before 31 August 2027, run update-function-configuration again with the old runtime and upload the old code. Callers were never affected.',
      sources: [S.config, S.policy],
    },
    {
      key: 'shift',
      title: 'Move live traffic over gradually',
      diagramFocus: ['alias', 'fresh', 'old'],
      why: 'Sending 10% first limits the damage if real traffic finds something your test didn’t.',
      cli: { tool: 'aws', code: 'NEW=$(aws lambda publish-version --region {{region}} --function-name {{fn}} --description "{{runtime}}" --query Version --output text)\n\n# 10% to the new version\naws lambda update-alias --region {{region}} --function-name {{fn}} --name {{alias}} --routing-config "AdditionalVersionWeights={$NEW=0.1}"\n\n# later, all of it\naws lambda update-alias --region {{region}} --function-name {{fn}} --name {{alias}} --function-version "$NEW" --routing-config "AdditionalVersionWeights={}"' },
      watchOut: 'Run this in the same terminal, or type the version numbers in yourself. Wait long enough between the two to see your normal traffic, including any daily jobs.',
      verify: { shell: 'bash', code: 'aws lambda get-alias --region {{region}} --function-name {{fn}} --name {{alias}}', expected: 'The alias points to the new version with no routing weights. In CloudWatch, errors and duration look the same as before.' },
      rollback: 'aws lambda update-alias --region {{region}} --function-name {{fn}} --name {{alias}} --function-version "$OLD" --routing-config "AdditionalVersionWeights={}". It takes effect within moments.',
      sources: [S.alias],
    },
    {
      key: 'templates',
      title: 'Update your templates and clear up',
      diagramFocus: ['fresh', 'alias'],
      why: 'If the template still names the old runtime, the next deployment undoes your work. From 31 August 2027 it fails instead.',
      cli: { tool: 'other', code: "# in each repository that deploys functions\ngrep -rnE 'python3\\.(8|9|10|11)|nodejs(16|18|20|22)\\.x|java(8\\.al2|11|17)\\b|ruby3\\.[23]|dotnet6|provided\\.al2\\b' . --include='*.yml' --include='*.yaml' --include='*.json' --include='*.tf' --include='*.ts' --include='*.py'" },
      watchOut: 'CDK and some frameworks create helper functions of their own on older runtimes. Update the framework to move those. The search also finds java11.al2023 and java17.al2023, which are fine.',
      verify: { expected: 'The templates name the new runtime, a deployment from them changes nothing you didn’t expect, and step 1’s list has no old runtimes.' },
      rollback: 'Revert the template change.',
      sources: [S.policy, S.runtimes],
    },
  ],
  finalChecks: 'Step 1 shows no retiring runtimes in any region or account, every alias points to a version on a new runtime, and your templates match.',
  teardown: 'After a few weeks, delete old versions that no alias uses, with aws lambda delete-function and --qualifier followed by the version number. Never leave out --qualifier: without it, the command deletes the whole function.',
  related: {
    tools: ['cicd-pipeline-generator', 'json-yaml-formatter'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['java-17-to-25-lts', 'eks-cluster-version-upgrade'],
  },
  nextSteps: [
    { label: 'Java 17 to Java 25', href: '/guides/java-17-to-25-lts' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'Will my function stop working when its runtime is deprecated?', answer: 'No. AWS says it keeps running. It stops getting security fixes, and AWS support won’t help with it. Later you can’t create functions on that runtime, and then you can’t update them.' },
    { question: 'Can I still change the runtime after 31 August 2027?', answer: 'Yes, to a supported one. That’s the only change you can make to a blocked function, and you can’t go back afterwards.' },
    { question: 'Do I have to move from Java 17 to a newer Java?', answer: 'Not on Lambda. The java17 runtime on Amazon Linux 2 ends, but java17.al2023 is supported until June 2029. There are matching ones for Java 8 and 11.' },
    { question: 'Why has Amazon Linux 2 got anything to do with it?', answer: 'The older runtimes are built on it, and Amazon Linux 2 reached its end of life on 30 June 2026. AWS still sends important fixes to these runtimes until their own dates.' },
    { question: 'What about functions built from container images?', answer: 'The block dates are for zip functions. For images, change the FROM line to a newer AWS base image, rebuild and deploy. AWS doesn’t send deprecation notices for them.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch L) under the label-to-source check. Not run (no AWS account or CLI here), so try steps 3 to 5 on a small function at the next review. AWS has moved these dates before: recheck the table each time. Other sites still show an earlier date for nodejs22.x; this guide uses the one on AWS’s page. Ours, not AWS’s: the order of steps, starting at 10%, moving callers to an alias and checking event source mappings, the safe test event, the template search, and when to delete old versions. The FAQ’s statement that the block dates don’t cover container images is our reading of the policy.',
}
