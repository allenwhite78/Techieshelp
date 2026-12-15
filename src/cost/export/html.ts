/**
 * The interactive HTML dashboard (premium studios handoff §3.4): one self-contained file with a board's cards for
 * every loaded month and a month picker. It works offline: no scripts, fonts, images or requests from anywhere
 * (its Content-Security-Policy forbids them), no tracking, and the figures are embedded as JSON and drawn with
 * plain DOM calls, never as HTML. Aggregates only: no line items or resource names beyond the top lists.
 */
import { daysInMonth } from '../insights'
import { WIDGETS, budgetWord, formatMoney, headline, monthLabel, type Board, type ReviewData } from '../review'
import { cardTitle } from './pack'

type MonthJson = {
  period: string; label: string; prevLabel: string | null; currency: string; basis: string
  headline: { label: string; value: string; detail: string }[]
  summary: string[]
  current: number[]; previous: number[]; days: number; axis: string[]
  changes: { name: string; delta: number; text: string }[]
  services: { name: string; cost: number; text: string }[]
  accounts: { name: string; cost: number; text: string }[]
  unusual: string[][]
  teams: string[][]
  tags: { name: string; share: number }[]
  commitments: string[][]
  budgets: string[][]
  notes: string[]
  titles: Record<string, string>
}

export function monthJson(d: ReviewData): MonthJson {
  const money = formatMoney(d.currency)
  const signed = (n: number) => `${n < 0 ? '−' : '+'}${money(Math.abs(n))}`
  return {
    period: d.period, label: monthLabel(d.period), prevLabel: d.previousPeriod ? monthLabel(d.previousPeriod) : null, currency: d.currency,
    basis: d.basis === 'billed' ? 'invoiced (billed) cost' : 'amortized (effective) cost',
    headline: headline(d), summary: d.summary,
    current: d.current.map((x) => Math.round(x.cost * 100) / 100), previous: d.previous.map((x) => Math.round(x.cost * 100) / 100),
    days: Math.max(d.current.length, daysInMonth(d.period)),
    axis: [0, 1, 2, 3, 4].map((k) => { const top = Math.max(1, ...d.current.map((x) => x.cost), ...d.previous.slice(0, daysInMonth(d.period)).map((x) => x.cost)); return formatMoney(d.currency)((top * k) / 4).replace(/\.\d\d$/, '') }),
    changes: [...d.movers].filter((m) => Math.abs(m.delta) >= 0.5).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 8).map((m) => ({ name: m.key, delta: m.delta, text: signed(m.delta) })),
    services: d.services.map((s) => ({ name: s.name, cost: s.cost, text: money(s.cost) })),
    accounts: d.accounts.map((s) => ({ name: s.name, cost: s.cost, text: money(s.cost) })),
    unusual: d.anomalies.slice(0, 12).map((a) => [a.day, a.service, money(a.cost), money(a.expected)]),
    teams: d.teams.map((t) => [t.team, money(t.direct), money(t.shared), money(t.total), t.previous === null ? '–' : money(t.previous)]),
    tags: d.tags.map((t) => ({ name: t.key, share: Math.round(t.share * 1000) / 10 })),
    commitments: d.commitments.map((c) => [c.name, c.type, money(c.used), money(c.unused), c.utilisation == null ? '–' : `${Math.round(c.utilisation * 100)}%`, c.ends ?? 'Not known']),
    budgets: d.budgets.map((b) => [b.name, money(b.monthly), money(b.spent), money(b.forecast), budgetWord(b)]),
    notes: d.notes.map((n) => `${n.day}: ${n.text}`),
    titles: Object.fromEntries(Object.keys(WIDGETS).map((k) => [k, cardTitle({ kind: k as keyof typeof WIDGETS }, d)])),
  }
}

/** JSON that can sit inside a <script> element: no "<" can close it early. */
export const scriptJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const CSS = `
:root{--bg:#f6f8fb;--card:#fff;--ink:#0b1220;--muted:#5f6b7d;--line:#d9dee6;--brand:#0b6b5e;--prev:#94a3b8;--up:#b45309;--down:#0f766e;--tint:#e6f3f1}
@media (prefers-color-scheme:dark){:root{--bg:#06080c;--card:#0e131b;--ink:#e6edf6;--muted:#9aa7b8;--line:#253041;--brand:#3cc6b0;--prev:#64748b;--up:#f59e0b;--down:#2dd4bf;--tint:#0f2a27}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header{padding:20px 24px 8px;display:flex;flex-wrap:wrap;gap:12px 24px;align-items:end;justify-content:space-between}
h1{margin:0;font-size:22px}header p{margin:2px 0 0;color:var(--muted);font-size:13px}
label{font-size:14px}select{font:inherit;padding:4px 8px;border-radius:6px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;padding:8px 24px 24px}
@media (max-width:860px){main{grid-template-columns:1fr}.card{grid-column:auto!important}}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;min-width:0}
.card h2{margin:0 0 10px;font-size:16px}.s1{grid-column:span 1}.s2{grid-column:span 2}.s3{grid-column:span 3}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.tile{border:1px solid var(--line);border-radius:8px;padding:10px}
.tile span{display:block;color:var(--muted);font-size:12px}.tile b{display:block;font-size:20px;margin:4px 0}.tile small{color:var(--muted)}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line)}th{color:var(--muted);font-weight:600}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.bars{display:grid;gap:6px}.bar{display:grid;grid-template-columns:minmax(0,40%) 1fr auto;gap:8px;align-items:center;font-size:13px}.bar i{display:block;height:10px;border-radius:2px;background:var(--brand)}
.bar i.up{background:var(--up)}.bar i.down{background:var(--down)}.bar span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bar span:last-child{font-variant-numeric:tabular-nums}
.empty{color:var(--muted)}ul{margin:0;padding-left:18px}svg{width:100%;height:auto;display:block}.legend{font-size:12px;color:var(--muted);margin-top:4px}
.legend b{display:inline-block;width:14px;height:3px;vertical-align:middle;margin:0 4px 0 10px}
footer{padding:0 24px 24px;color:var(--muted);font-size:12px}
.wrap{overflow-x:auto}`

const JS = `
(function(){
var data=JSON.parse(document.getElementById('cost-data').textContent);
var board=JSON.parse(document.getElementById('cost-board').textContent);
var main=document.querySelector('main'),pick=document.getElementById('month');
function el(tag,attrs,text){var e=document.createElement(tag);if(attrs)for(var k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e}
function svg(tag,attrs){var e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e}
function empty(c,t){c.appendChild(el('p',{'class':'empty'},t))}
function table(c,heads,rows,num,label){if(!rows.length)return false;var w=el('div',{'class':'wrap',tabindex:'0',role:'region','aria-label':label}),t=el('table'),h=el('tr');heads.forEach(function(x,i){h.appendChild(el('th',num.indexOf(i)>=0?{'class':'n',scope:'col'}:{scope:'col'},x))});var th=el('thead');th.appendChild(h);t.appendChild(th);var tb=el('tbody');rows.forEach(function(r){var tr=el('tr');r.forEach(function(x,i){tr.appendChild(el('td',num.indexOf(i)>=0?{'class':'n'}:null,x))});tb.appendChild(tr)});t.appendChild(tb);w.appendChild(t);c.appendChild(w);return true}
function bars(c,items,value,text,cls){if(!items.length)return false;var max=Math.max.apply(null,items.map(function(x){return Math.abs(value(x))}).concat([1e-9]));var b=el('div',{'class':'bars'});items.forEach(function(x){var r=el('div',{'class':'bar'});r.appendChild(el('span',{title:x.name},x.name));var i=el('i',{'class':cls?cls(x):''});i.style.width=Math.max(1,Math.abs(value(x))/max*100)+'%';var wrap=el('span');wrap.appendChild(i);r.appendChild(wrap);r.appendChild(el('span',null,text(x)));b.appendChild(r)});c.appendChild(b);return true}
function trend(c,m){if(!m.current.length){empty(c,'No daily figures for this month.');return}
var W=1000,H=260,P={l:64,r:12,t:10,b:26},n=m.days,prev=m.previous.slice(0,n),max=Math.max.apply(null,m.current.concat(prev).concat([1]))*1.08;
var s=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Daily cost in '+m.label+(m.prevLabel&&prev.length?', with '+m.prevLabel+' behind it':'')});
var x=function(i){return P.l+(n<2?0:i/(n-1))*(W-P.l-P.r)},y=function(v){return H-P.b-(v/max)*(H-P.t-P.b)};
[0,0.25,0.5,0.75,1].forEach(function(f){var v=max/1.08*f;s.appendChild(svg('line',{x1:P.l,x2:W-P.r,y1:y(v),y2:y(v),stroke:'var(--line)','stroke-width':'1'}));var t=svg('text',{x:P.l-8,y:y(v)+4,'font-size':'12',fill:'var(--muted)','text-anchor':'end'});t.textContent=m.axis[Math.round(f*4)];s.appendChild(t)});
function line(vals,col,dash){if(!vals.length)return;s.appendChild(svg('polyline',{points:vals.map(function(v,i){return x(i).toFixed(1)+','+y(v).toFixed(1)}).join(' '),fill:'none',stroke:col,'stroke-width':'2.5','stroke-dasharray':dash||'','stroke-linejoin':'round'}))}
line(prev,'var(--prev)','6 5');line(m.current,'var(--brand)');
[1,8,15,22,n].forEach(function(d){var t=svg('text',{x:x(d-1),y:H-6,'font-size':'12',fill:'var(--muted)','text-anchor':d===1?'start':d===n?'end':'middle'});t.textContent=String(d);s.appendChild(t)});
c.appendChild(s);var lg=el('p',{'class':'legend'});var a=el('b');a.style.background='var(--brand)';lg.appendChild(a);lg.appendChild(document.createTextNode(m.label));if(m.prevLabel&&prev.length){var b=el('b');b.style.background='var(--prev)';lg.appendChild(b);lg.appendChild(document.createTextNode(m.prevLabel))}c.appendChild(lg)}
var draw={
headline:function(c,m){var t=el('div',{'class':'tiles'});m.headline.forEach(function(h){var d=el('div',{'class':'tile'});d.appendChild(el('span',null,h.label));d.appendChild(el('b',null,h.value));d.appendChild(el('small',null,h.detail));t.appendChild(d)});c.appendChild(t)},
summary:function(c,m){if(!m.summary.length)return empty(c,'Nothing to summarise yet.');m.summary.forEach(function(p){c.appendChild(el('p',null,p))})},
trend:trend,
changes:function(c,m){if(!bars(c,m.changes,function(x){return x.delta},function(x){return x.text},function(x){return x.delta>0?'up':'down'}))empty(c,m.prevLabel?'Nothing changed by more than a few pence.':'Add the month before to see what changed.')},
services:function(c,m){if(!bars(c,m.services,function(x){return x.cost},function(x){return x.text}))empty(c,'No spend this month.')},
accounts:function(c,m){if(!bars(c,m.accounts,function(x){return x.cost},function(x){return x.text}))empty(c,'No spend this month.')},
unusual:function(c,m){if(!table(c,['Day','Service','Spent','Usual'],m.unusual,[2,3],'Unusual days'))empty(c,'No unusual days this month.')},
teams:function(c,m){if(!table(c,['Team','Own spend','Shared in','Total','Last month'],m.teams,[1,2,3,4],'Teams'))empty(c,'No mapping in this project.')},
tags:function(c,m){if(!bars(c,m.tags,function(x){return x.share},function(x){return x.share+'%'}))empty(c,'No tags in this month’s bill.')},
commitments:function(c,m){if(!table(c,['Commitment','Type','Used','Unused','Use','Ends'],m.commitments,[2,3,4],'Commitments'))empty(c,'No reservations or savings plans this month.')},
budgets:function(c,m){if(!table(c,['Budget','Monthly','Spent','Month-end estimate','Status'],m.budgets,[1,2,3],'Budgets'))empty(c,'No budgets in this project.')},
notes:function(c,m){if(!m.notes.length)return empty(c,'No notes this month.');var u=el('ul');m.notes.forEach(function(n){u.appendChild(el('li',null,n))});c.appendChild(u)}};
function render(){var m=data.filter(function(x){return x.period===pick.value})[0]||data[data.length-1];while(main.firstChild)main.removeChild(main.firstChild);
document.getElementById('basis').textContent=m.basis+' in '+m.currency;
board.widgets.forEach(function(w){var c=el('section',{'class':'card s'+w.size,'aria-label':m.titles[w.kind]});c.appendChild(el('h2',null,m.titles[w.kind]));if(draw[w.kind])draw[w.kind](c,m);main.appendChild(c)})}
data.forEach(function(m){pick.appendChild(el('option',{value:m.period},m.label))});pick.value=data[data.length-1].period;pick.addEventListener('change',render);render();
})();`

/** The dashboard as one HTML file. `months` oldest first; the newest opens first. */
export function buildDashboardHtml(board: Board, months: ReviewData[], today = new Date().toISOString().slice(0, 10)): string {
  const last = months.at(-1)!
  const title = `${last.project}: ${board.name}`
  const csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="generator" content="Techies Help Cloud Cost Explorer">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body>
<header>
<div><h1>${esc(title)}</h1><p>Made ${esc(today)} with Cloud Cost Explorer · <span id="basis"></span> · works offline; nothing in this file contacts the internet.</p></div>
<label>Month <select id="month"></select></label>
</header>
<main></main>
<footer>Every figure comes from the bills loaded into the project “${esc(last.project)}”. Techies Help · techieshelp.com</footer>
<script type="application/json" id="cost-data">${scriptJson(months.map(monthJson))}</script>
<script type="application/json" id="cost-board">${scriptJson({ name: board.name, widgets: board.widgets.map((w) => ({ kind: w.kind, size: w.size })) })}</script>
<script>${JS}</script>
</body>
</html>
`
}
