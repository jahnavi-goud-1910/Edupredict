// Shared logic: storage, access guard, risk rules and extra features
const get = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const clean = s => String(s).replace(/[<>&"'`\\]/g, '').trim();
const page = location.pathname.split('/').pop();
const role = localStorage.getItem('edu_role'), uid = localStorage.getItem('edu_id');

if (page !== 'login.html') {
  const need = page.startsWith('teacher') ? 'teacher' : 'student';
  if (!uid || role !== need) location.replace('login.html');
}
// Load only the logged-in student's record
if (role === 'student') {
  const rec = get('edu_students', {})[uid];
  rec ? put('edu_student_data', rec) : localStorage.removeItem('edu_student_data');
}

const RULES = [ // [label, value, [[below, points]], advice]
  ['Attendance', d => d.att, [[50,30],[65,22],[75,15],[85,6]], 'attend classes regularly'],
  ['Internal marks', d => (d.ia1+d.ia2)/60*100, [[40,25],[55,18],[65,10],[75,4]], 'revise internal topics'],
  ['Assignments', d => d.assign, [[40,23],[60,15],[75,8]], 'submit pending work'],
  ['Lab', d => d.lab, [[50,17],[70,9]], 'practise lab exercises'],
  ['Behaviour', d => (d.b_participation+d.b_discipline+d.b_study+d.b_collab)/4, [[2,5],[3,3],[4,1]], 'participate and study consistently']
];
const points = (d, r) => (r[2].find(([below]) => r[1](d) < below) || [0,0])[1];
const calcRisk = d => Math.min(RULES.reduce((s, r) => s + points(d, r), 0), 100);
const level = n => n >= 60 ? 'High' : n >= 30 ? 'Medium' : 'Low';

function saveStudent(d) {
  const inRange = (v, max, min = 0) => Number.isFinite(v) && v >= min && v <= max;
  const ok = inRange(d.ia1,30) && inRange(d.ia2,30) && ['att','assign','lab'].every(k => inRange(d[k],100))
    && ['b_participation','b_discipline','b_study','b_collab'].every(k => inRange(d[k],5,1));
  if (!ok) { alert('Please enter valid marks and give all four star ratings.'); return false; }
  const all = get('edu_students', {});
  d.history = [...(all[d.id]?.history || []), { at: new Date().toLocaleString('en-IN'), score: calcRisk(d) }];
  all[d.id] = d; put('edu_students', all); put('edu_student_data', d);
  return true;
}
function logout() { ['edu_role','edu_id','edu_name','edu_student_data'].forEach(k => localStorage.removeItem(k)); location.href = 'login.html'; }

function card(title, html) {
  const el = document.createElement('div');
  el.className = 'card'; el.style.marginBottom = '22px';
  el.innerHTML = `<div class="card-title">${title}</div>${html}`;
  document.querySelector('#mainPage, .page').appendChild(el);
  return el;
}

function exportCSV() {
  const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['Name','ID','Attendance','IA avg','Risk','Score'],
    ...allStudents.map(s => [s.name,s.id,s.att,s.ia1,s.riskLevel,s.riskScore])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'students.csv'; a.click();
}

document.head.insertAdjacentHTML('beforeend', `<style>@media(max-width:760px){
  [class*=grid],.form-row{grid-template-columns:1fr!important}
  nav,.filter-row,.table-head,.btn-row,.action-row,.dash-header,.welcome-card,.risk-hero{flex-wrap:wrap;gap:10px}
  .table-card,.card{overflow-x:auto}}</style>`);

document.addEventListener('DOMContentLoaded', () => {
  if (page === 'teacher-dashboard.html') {
    const row = document.querySelector('.filter-row');
    row.insertAdjacentHTML('beforeend', `<select class="filter"><option value="">Sort: default</option><option value="riskScore">Highest risk</option><option value="att">Lowest attendance</option><option value="name">Name</option></select><button class="filter">Export CSV</button>`);
    row.querySelector('select:last-of-type').onchange = e => {
      const k = e.target.value; if (!k) return;
      allStudents.sort((a, b) => k === 'name' ? a.name.localeCompare(b.name) : k === 'att' ? a.att - b.att : b.riskScore - a.riskScore);
      filterTable(document.querySelector('.search-input').value);
    };
    row.querySelector('button').onclick = exportCSV;
  }
  const d = get('edu_student_data', null);
  if (role !== 'student' || !d) return;

  if (page === 'prediction-result.html') {
    const why = RULES.filter(r => points(d, r)).map(r => `<li>${r[0]} added ${points(d, r)} risk points: ${r[3]}.</li>`);
    card('🔍 Why this risk level', `<ul>${why.join('') || '<li>No risk factors found.</li>'}</ul>`);
    if (d.subjects) card('📚 Subject-wise advice', '<ul>' + d.subjects.map(s => {
      const weak = [s.ia < 18 && 'revise for internals', s.lab < 60 && 'practise lab work', s.assign < 60 && 'submit better assignments'].filter(Boolean);
      return `<li><b>${s.name}</b> (IA ${s.ia}/30, Lab ${s.lab}%, Assignment ${s.assign}%): ${weak.join(', ') || 'doing well'}.</li>`;
    }).join('') + '</ul>');
    const el = card('🎛️ What if I improve?', [['att','Attendance',100],['ia1','Internal average',30],['assign','Assignments',100],['lab','Lab',100]]
      .map(([k,l,m]) => `<label style="display:block">${l}: <b>${d[k]}</b><input type="range" data-k="${k}" max="${m}" value="${d[k]}" style="width:100%"></label>`).join('') + '<p></p>');
    const sim = { ...d }, out = el.querySelector('p');
    const show = () => { const s = calcRisk(sim); out.textContent = `Simulated score: ${s}/100 (${level(s)} risk). Now: ${calcRisk(d)}/100.`; };
    el.oninput = e => { sim[e.target.dataset.k] = +e.target.value; if (e.target.dataset.k === 'ia1') sim.ia2 = sim.ia1; e.target.previousElementSibling.textContent = e.target.value; show(); };
    show();
  }
  if (page === 'student-dashboard.html' && d.history) {
    const el = card('📉 Risk score over time (lower is better)', '<canvas height="90"></canvas>');
    new Chart(el.querySelector('canvas'), { type: 'line',
      data: { labels: d.history.map(h => h.at), datasets: [{ label: 'Risk score', data: d.history.map(h => h.score), borderColor: '#00d4aa' }] },
      options: { scales: { y: { min: 0, max: 100 } } } });
  }
});

// Subject-wise marks entered by the student
const SUBJECTS = ['Data Structures','Computer Networks','DBMS','Operating Systems','Web Technologies'];
document.addEventListener('DOMContentLoaded', () => {
  if (page !== 'student-form.html') return;
  const old = get('edu_student_data', null)?.subjects || [];
  // Reuse the form's own slider markup so the styling matches
  const hide = ['r_ia1','r_ia2','r_assign','r_lab'].map(id => document.getElementById(id).closest('.range-group'));
  const slider = (i, k, label, max) => {
    const v = old[i]?.[k] ?? 0;
    return `<div class="range-group"><label>${label}</label><div class="range-row">
      <input type="range" id="sub_${k}${i}" min="0" max="${max}" value="${v}" oninput="updateVal(this,'v_${k}${i}')">
      <div class="range-val" id="v_${k}${i}">${v}</div></div></div>`;
  };
  hide[0].insertAdjacentHTML('beforebegin', SUBJECTS.map((n, i) => `<div style="grid-column:1/-1;font-weight:700">${n}</div>` +
    slider(i,'ia','Internal (out of 30)',30) + slider(i,'lab','Lab (%)',100) + slider(i,'assign','Assignment (%)',100)).join(''));
  hide.forEach(g => g.style.display = 'none');
});
function readSubjects() {
  const v = id => +document.getElementById(id).value;
  return SUBJECTS.map((name, i) => ({ name, ia: v('sub_ia' + i), lab: v('sub_lab' + i), assign: v('sub_assign' + i) }));
}
