/**
 * Upgrade guide (C2 proposal round 2, batch F): move a Ruby app from 3.3 to 3.4. Brings the /end-of-support/ruby page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 21 Dec 2026: Ruby 3.4.0 release announcement; Ruby 3.3.11 announcement (security fixes only until the end
 * of March 2027); Ruby maintenance branches; bundle update reference; rbenv README.
 * Run here on 21 Dec 2026 with Ruby 3.3.14 / Bundler 2.5.22 and Ruby 3.4.13 / Bundler 2.6.9 (conda-forge builds).
 */
import type { GuideSeed } from '.'

const S = {
  release: { title: 'Ruby 3.4.0 Released (ruby-lang.org)', url: 'https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/' },
  eol: { title: 'Ruby 3.3.11 Released (ruby-lang.org)', url: 'https://www.ruby-lang.org/en/news/2026/03/26/ruby-3-3-11-released/' },
  news4: { title: 'NEWS for Ruby 4.0.0 (docs.ruby-lang.org)', url: 'https://docs.ruby-lang.org/en/4.0/NEWS_md.html' },
  update: { title: 'bundle update (RubyGems guides)', url: 'https://guides.rubygems.org/command-reference/bundle-update' },
  rbenv: { title: 'rbenv README (GitHub)', url: 'https://github.com/rbenv/rbenv' },
}

export const ruby33To34Upgrade: GuideSeed = {
  slug: 'ruby-33-to-34-upgrade',
  title: 'Move a Ruby app from Ruby 3.3 to Ruby 3.4',
  summary: 'Move a Bundler-managed Ruby app from 3.3 to 3.4. Let Ruby 3.3 tell you which gems will go missing, add them, install 3.4 beside the old version, update the lock file, fix what the tests find, then switch over with the old Ruby still there.',
  outcome: 'By the end the app runs on Ruby 3.4 with every library it needs named in its Gemfile, its tests pass, and Ruby 3.3 is still installed in case you need to switch back.',
  inShort: 'On Ruby 3.3, run the tests through bundle exec: Ruby names each library, such as csv or base64, that 3.4 no longer includes by default. Add those to the Gemfile. Install 3.4 beside 3.3, change .ruby-version, run bundle update --ruby and bundle install, then run the tests with deprecation warnings on. Fix code that depends on the old Hash#inspect text or error message quotes. Deploy one environment at a time.',
  keyPoints: [
    { point: 'csv, base64, bigdecimal, drb, mutex_m and others must now be in your Gemfile, or bundle exec fails with LoadError.' },
    { point: 'Ruby 3.3 warns about them, but only when you run through Bundler.' },
    { point: 'Hash#inspect output changed: {:user=>1} is now {user: 1}. Tests and logs that match the old text break.' },
    { point: 'Changing a string literal now gives a deprecation warning when warnings are on.' },
    { point: 'Ruby 3.3 gets security fixes only, until the end of March 2027.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['ruby'],
  product: 'Ruby',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free (Ruby is open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Ruby 3.3 to 3.4 on Linux, with Bundler and rbenv (December 2026)',
  roles: [{ role: 'Permission to change the app’s repository and deploy it' }],
  prerequisites: [
    { item: 'An app with a Gemfile, a Gemfile.lock and a .ruby-version file, running on Ruby 3.3.' },
    { item: 'Tests, or a list of the things you’ll check by hand.' },
    { item: 'rbenv with the ruby-build plugin, or another way to install Ruby versions side by side.' },
  ],
  blastRadius: 'One app. Ruby 3.3 stays installed, so other apps on the server aren’t affected.',
  sceneSlug: 'guide-ruby-34',
  variables: [
    { key: 'oldVersion', label: 'Ruby version today', default: '3.3.14', pattern: '^3\\.3\\.[0-9]+$' },
    { key: 'newVersion', label: 'Ruby 3.4 version', default: '3.4.13', pattern: '^3\\.4\\.[0-9]+$' },
    { key: 'testCommand', label: 'Test command', default: 'rake', pattern: '^[A-Za-z0-9_./-]+$', help: 'Runs after bundle exec, for example rake or rspec' },
  ],
  steps: [
    {
      key: 'warnings',
      title: 'Let Ruby 3.3 list the missing libraries',
      diagramFocus: ['old', 'gemfile'],
      why: 'Ruby 3.4 moved a group of libraries from “default” to “bundled” gems. Under Bundler, a bundled gem loads only if the Gemfile names it. Ruby 3.3 already warns about each one your app uses.',
      cli: { tool: 'other', code: 'ruby -v\nRUBYOPT="-W:deprecated" bundle exec {{testCommand}} 2>&1 | grep "no longer be part of the default gems" | sort -u' },
      watchOut: 'The warning appears only through bundle exec, and only for code the tests load. Search for require lines too: abbrev, base64, bigdecimal, csv, drb, getoptlong, mutex_m, nkf, observer, resolv-replace, rinda and syslog.',
      verify: { expected: 'A line for each library, such as “csv was loaded from the standard library, but will no longer be part of the default gems starting from Ruby 3.4.0”. No lines means the tests don’t load any.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.release, S.eol],
    },
    {
      key: 'gemfile',
      title: 'Add them to the Gemfile',
      diagramFocus: ['gemfile'],
      why: 'Naming the gems works on 3.3 as well, so you can release this change on its own before you touch the Ruby version.',
      cli: { tool: 'other', code: '# one name for each library from step 1, for example:\nbundle add csv base64\nbundle exec {{testCommand}}' },
      watchOut: 'If a warning comes from another gem and not your own code, update that gem first: its newer version may already declare the library.',
      verify: { shell: 'bash', code: 'RUBYOPT="-W:deprecated" bundle exec {{testCommand}} 2>&1 | grep -c "no longer be part of the default gems"', expected: '0, and the tests still pass on Ruby 3.3.' },
      rollback: 'Put back Gemfile and Gemfile.lock from version control.',
      sources: [S.release],
    },
    {
      key: 'install',
      title: 'Install Ruby 3.4 and update the lock file',
      diagramFocus: ['new', 'gemfile'],
      why: 'rbenv keeps each Ruby in its own folder, so 3.3 stays as it is. Gems with compiled parts are installed again for 3.4, because they’re built for one Ruby version.',
      cli: { tool: 'other', code: 'git switch -c ruby-3.4\nrbenv install {{newVersion}}\nrbenv local {{newVersion}}\nbundle update --ruby\nbundle install' },
      watchOut: 'If rbenv doesn’t know the version, update ruby-build. If your Gemfile has a ruby line with a number in it, change that too. A gem that fails to compile usually needs a newer version: run bundle update with its name.',
      verify: { shell: 'bash', code: 'ruby -v && grep -A1 "RUBY VERSION" Gemfile.lock', expected: 'ruby {{newVersion}}, and the same version in Gemfile.lock if your Gemfile sets one.' },
      rollback: 'Go back to your main branch. Its .ruby-version selects {{oldVersion}} again.',
      sources: [S.rbenv, S.update],
    },
    {
      key: 'test',
      title: 'Run the tests and fix what changed',
      diagramFocus: ['new'],
      why: 'Most failures come from text that changed, not from broken logic. Turning on deprecation warnings also shows what a later Ruby will stop allowing.',
      portal: {
        settings: [
          { setting: 'Hash#inspect', value: '{user: 1} and {"k" => 2}, not {:user=>1} and {"k"=>2}' },
          { setting: 'Error messages', value: 'Quote names with \' on both sides, not ` and \'' },
          { setting: 'Backtraces', value: 'Show the class before the method, such as Kernel#require' },
          { setting: 'URI', value: 'The default parser follows RFC 3986, which is stricter in places' },
          { setting: 'String literals', value: 'Changing one in place warns: use +"text" or dup' },
          { setting: 'Timeout.timeout', value: 'Rejects negative values' },
        ],
      },
      cli: { tool: 'other', code: 'RUBYOPT="-W:deprecated" bundle exec {{testCommand}}' },
      watchOut: 'Check anything that reads your logs or error text, such as alerts and log parsers. They depend on the old format as much as your tests do.',
      verify: { expected: 'The tests pass on {{newVersion}} with no LoadError.' },
      rollback: 'Go back to your main branch, which still uses {{oldVersion}}.',
      sources: [S.release, S.news4],
    },
    {
      key: 'deploy',
      title: 'Switch over, one environment at a time',
      diagramFocus: ['new', 'old'],
      why: 'With both Rubies installed on the server, moving forward or back is a deploy and a restart, not a reinstall.',
      cli: { tool: 'other', code: '# on the server\nrbenv install {{newVersion}}\n# deploy the ruby-3.4 branch, then in the app’s folder:\nbundle install\nbundle exec ruby -v' },
      watchOut: 'Restart every process that runs the app, including background workers and scheduled jobs. If a systemd unit or cron line has the path to Ruby 3.3 written in it, change that. For containers, change the base image’s Ruby version instead.',
      verify: { expected: 'ruby {{newVersion}}, the app answers requests, and the logs show no LoadError after the workers and jobs have run.' },
      rollback: 'Deploy the previous release and restart. Ruby {{oldVersion}} and its gems are still installed.',
      sources: [S.rbenv],
    },
  ],
  finalChecks: 'Every environment reports ruby {{newVersion}}, tests pass without LoadError, background workers and scheduled jobs have run cleanly, and nothing still points at Ruby 3.3.',
  teardown: 'After a few quiet weeks, remove the old version with rbenv uninstall {{oldVersion}}, once no other app uses it.',
  related: {
    tools: ['dockerfile-generator', 'systemd-unit-generator', 'cron-task-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['python-310-to-313-upgrade', 'nodejs-to-26-lts'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Move a Python app to Python 3.13', href: '/guides/python-310-to-313-upgrade' },
  ],
  faqs: [
    { question: 'Why do I get “cannot load such file -- csv” in Ruby 3.4?', answer: 'csv is no longer a default gem, so Bundler loads it only if your Gemfile names it. Run bundle add csv. The same goes for base64, bigdecimal, drb and several others.' },
    { question: 'When does Ruby 3.3 reach end of life?', answer: 'At the end of March 2027. Since March 2026 it has had security fixes only.' },
    { question: 'Should I go to Ruby 3.4 or Ruby 4.0?', answer: 'Ruby’s maintainers suggest either. Going to 3.4 first is the smaller step, because 3.3 already warns about what it removes. Ruby 4.0 makes more libraries into bundled gems, such as ostruct, logger and benchmark.' },
    { question: 'Why did my tests fail on hash output?', answer: 'Ruby 3.4 prints hashes in the modern style: {user: 1} instead of {:user=>1}. Update tests and log parsers that match the old text.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch F) under the label-to-source check. Run here with Ruby 3.3.14 and 3.4.13 on a small app: the csv, base64 and mutex_m warnings under bundle exec (and none without it), LoadError for csv on 3.4, the fix, the Hash#inspect test failure, the string literal warning, and bundle update --ruby changing the lock file. Not run: rbenv, bundle add and gems from rubygems.org (not reachable here). Ours, not Ruby’s: the grep filters, releasing the Gemfile change first, updating a gem that causes a warning, the branch name, the advice on logs, workers and cron, and going to 3.4 before 4.0. Corrected on 21 Dec 2026 in re-audit round 10: it’s backtraces, not error messages, that gained the class name.',
}
