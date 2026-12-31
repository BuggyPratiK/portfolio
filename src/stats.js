const NAMES = {
  home: 'Home',
  syncro: 'Syncro',
  boomstack: 'BOOM STACK',
  'cloud-build': 'Cloud build system',
  proof: 'Proof of work',
  decisions: 'Design decisions',
};

const table = (caption, rows) => `<table><caption>${caption}</caption>${
  rows.map(([name, count]) => `<tr><th scope="row">${name}</th><td>${count}</td></tr>`).join('')
  || '<tr><td>Nothing yet</td></tr>'
}</table>`;

export const statsPage = (totals, pages, days) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Visits</title>
<style>
@font-face{font-family:"Montagu Slab";src:url(/fonts/montagu-slab.woff2) format("woff2");font-weight:100 700}
body{margin:0;padding:clamp(20px,4.4vw,72px);background:#2a1f27;color:#ecdfd3;font:340 17px/1.62 "Montagu Slab",Georgia,serif}
h1{margin:0 0 24px;font-size:32px;font-weight:300}
.tables{display:flex;flex-wrap:wrap;gap:36px 72px;align-items:flex-start}
table{border-collapse:collapse;min-width:240px}
caption{text-align:left;color:#bfaeac;padding-bottom:6px}
th{text-align:left;font-weight:340;padding:4px 32px 4px 0}
td{text-align:right;font-weight:600}
p{color:#bfaeac;max-width:58ch;margin:36px 0 0}
</style>
</head>
<body>
<h1>Visits</h1>
<div class="tables">
${table('Visits', [['Today', totals.today], ['Last 7 days', totals.week], ['Last 30 days', totals.month], ['All time', totals.ever]])}
${table('Page views, last 30 days', pages.map(row => [NAMES[row.page], row.views]))}
${table('Visits by day', days.map(row => [row.day, row.visits]))}
</div>
<p>Days are in Indian time. Visits from this browser aren't counted anymore.</p>
<script>
// Whoever can open this page is the owner, whose own visits would only blur the numbers
try { localStorage.setItem('uncounted', '1'); } catch { /* storage is switched off */ }
</script>
</body>
</html>`;
