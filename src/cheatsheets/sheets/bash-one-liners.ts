import type { Sheet } from '../types'

export const sheet: Sheet = {
  slug: 'bash-one-liners',
  title: 'Bash one-liners cheat sheet',
  area: 'linux-devops',
  summary: 'One-line Bash commands for the jobs that come up every day: finding files, searching text, counting and sorting, processing logs, disk space and quick loops.',
  description: 'Bash one-liners on one page: find, grep, awk, sed, sort and uniq for logs and files, disk usage, processes and ports, loops, and safer scripting habits.',
  inShort:
    'Most admin tasks are a pipeline: find or grep to select, awk or cut to pick fields, sort and uniq -c to count, and head to show the top. find with -exec or xargs acts on many files, sed edits text in place, and du and df find what fills the disk. Quote variables, test commands with echo before running them for real, and prefer -print0 with xargs -0 for odd file names.',
  version: '1.0',
  checked: '2026-12-10',
  pages: 2,
  tools: ['regex-tester', 'powershell-bash-translator', 'jq-playground'],
  sheets: ['regular-expressions', 'linux-permissions-chmod', 'cron-syntax'],
  articles: ['regex-for-sysadmins-log-patterns', 'powershell-vs-bash-commands', 'jq-and-jsonpath-for-cloud-cli'],
  sources: [
    { title: 'GNU Bash reference manual', url: 'https://www.gnu.org/software/bash/manual/bash.html' },
    { title: 'GNU findutils manual', url: 'https://www.gnu.org/software/findutils/manual/html_mono/find.html' },
    { title: 'GNU grep manual', url: 'https://www.gnu.org/software/grep/manual/grep.html' },
    { title: 'GNU awk user’s guide', url: 'https://www.gnu.org/software/gawk/manual/gawk.html' },
  ],
  faqs: [
    { question: 'How do I find the largest files on Linux?', answer: 'du -ah /var 2>/dev/null | sort -rh | head -20 lists the 20 largest files and folders, or find / -xdev -type f -size +500M to find single big files.' },
    { question: 'How do I count the most common lines in a log?', answer: 'Extract the field you care about, then sort | uniq -c | sort -rn | head. For example awk \'{print $1}\' access.log | sort | uniq -c | sort -rn | head counts top client IPs.' },
    { question: 'How do I replace text in many files?', answer: 'grep -rl old . | xargs sed -i \'s/old/new/g\'. Run it without -i first, or with -i.bak to keep backups.' },
    { question: 'What does 2>&1 mean?', answer: 'Send standard error to the same place as standard output, so both end up in the file or pipe.' },
  ],
  blocks: [
    {
      kind: 'commands',
      title: 'Find files',
      lang: 'bash',
      items: [
        { cmd: 'find /var/log -name "*.log" -mtime -1', desc: '.log files changed in the last day' },
        { cmd: 'find / -xdev -type f -size +500M', desc: 'Files over 500 MB on this filesystem' },
        { cmd: 'find . -type f -name "*.tmp" -delete', desc: 'Delete matches (run without -delete first)' },
        { cmd: 'find /srv -type f -mtime +30 -print0 | xargs -0 gzip', desc: 'Compress files older than 30 days, safe with spaces' },
        { cmd: 'find . -type d -empty', desc: 'Empty directories' },
      ],
    },
    {
      kind: 'commands',
      title: 'Search text',
      lang: 'bash',
      items: [
        { cmd: 'grep -rin "timeout" /etc/nginx', desc: 'Recursive, case-insensitive, with line numbers' },
        { cmd: 'grep -v "^#" app.conf | grep -v "^$"', desc: 'Config without comments and blank lines' },
        { cmd: 'grep -E "ERROR|FATAL" app.log | tail -50', desc: 'Last 50 errors' },
        { cmd: 'grep -c "HTTP/1.1\\" 500" access.log', desc: 'Count 500 responses' },
        { cmd: 'zgrep "Failed password" /var/log/auth.log*', desc: 'Search compressed logs too' },
      ],
    },
    {
      kind: 'commands',
      title: 'Fields, counts and sorting',
      lang: 'bash',
      items: [
        { cmd: "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head", desc: 'Top client IPs' },
        { cmd: "awk '$9 >= 500' access.log", desc: 'Lines where field 9 (status) is 500 or more' },
        { cmd: "cut -d, -f2,5 users.csv", desc: 'Columns 2 and 5 of a CSV' },
        { cmd: "sort -t, -k3 -n data.csv", desc: 'Sort numerically by the third column' },
        { cmd: "wc -l *.log", desc: 'Line counts' },
        { cmd: "tail -f app.log | grep --line-buffered ERROR", desc: 'Follow only errors' },
      ],
    },
    {
      kind: 'commands',
      title: 'Edit text',
      lang: 'bash',
      items: [
        { cmd: "sed -i.bak 's/old.example/new.example/g' app.conf", desc: 'Replace in place, keep a .bak' },
        { cmd: "sed -n '100,120p' big.log", desc: 'Print lines 100 to 120' },
        { cmd: "grep -rl 'old' . | xargs sed -i 's/old/new/g'", desc: 'Replace across many files' },
        { cmd: "tr -d '\\r' < win.txt > unix.txt", desc: 'Strip Windows line endings' },
      ],
    },
    {
      kind: 'commands',
      title: 'Disk, processes and ports',
      lang: 'bash',
      items: [
        { cmd: 'df -h', desc: 'Free space per filesystem' },
        { cmd: 'du -sh /var/* 2>/dev/null | sort -rh | head', desc: 'Biggest folders under /var' },
        { cmd: 'lsof +L1', desc: 'Deleted files still held open (space not freed)' },
        { cmd: 'ps aux --sort=-%mem | head', desc: 'Top memory users' },
        { cmd: 'ss -tlnp', desc: 'Listening TCP ports and their processes' },
        { cmd: 'pgrep -af java', desc: 'Find processes by name with arguments' },
      ],
    },
    {
      kind: 'commands',
      title: 'Loops',
      lang: 'bash',
      items: [
        { cmd: 'for h in web01 web02; do ssh "$h" uptime; done', desc: 'Run on several hosts' },
        { cmd: 'while read -r u; do id "$u"; done < users.txt', desc: 'Once per line of a file' },
        { cmd: 'for f in *.log; do gzip "$f"; done', desc: 'Once per file' },
        { cmd: 'watch -n 5 "ss -tn | wc -l"', desc: 'Repeat every 5 seconds' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Safer habits',
      items: [
        'Quote variables: "$file", or names with spaces break things.',
        'Put echo in front of destructive commands in a loop to see what they would do.',
        'Start scripts with set -euo pipefail so errors stop them.',
        'Use -print0 with xargs -0 (or find -exec … +) for file names with spaces.',
        'rm -rf "$DIR/" with an empty $DIR becomes rm -rf /: check it is set.',
      ],
    },
  ],
}
