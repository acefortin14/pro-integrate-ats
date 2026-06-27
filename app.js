/* Pro Integrate ATS - local browser prototype
   Data is saved to this browser using localStorage. Small CV/JD attachments are stored as Base64.
*/

const DB_KEY = 'proIntegrateATS.v1';
const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

const STAGES = [
  'New', 'Pre-screened', 'Endorsed', 'Client Interview', 'Final Interview', 'Offered', 'Hired', 'Rejected', 'Withdrawn'
];

const ROLE_PAGES = {
  'Admin': ['executive', 'candidates', 'requirements', 'performance', 'salesops', 'admin'],
  'Recruitment Manager': ['executive', 'candidates', 'requirements', 'performance', 'salesops'],
  'Sales & Operations': ['executive', 'candidates', 'requirements', 'salesops', 'performance'],
  'Recruiter': ['executive', 'candidates', 'requirements', 'performance']
};

const PAGE_LABELS = {
  executive: 'Executive Module',
  candidates: 'Candidate Database',
  requirements: 'Client Requirements & JD',
  performance: 'Recruiter Performance',
  salesops: 'Sales Forecast & Actual Revenue',
  admin: 'Admin Control'
};

let db = loadDB();
let session = JSON.parse(localStorage.getItem('proIntegrateATS.session') || 'null');
let currentPage = 'executive';

const $ = (id) => document.getElementById(id);
const peso = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 })}`;
const num = (v) => Number(String(v || '').replace(/,/g, '')) || 0;
const today = () => new Date().toISOString().slice(0, 10);
const uid = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
const canAdmin = () => currentUser()?.role === 'Admin';
const canManage = () => ['Admin', 'Recruitment Manager', 'Sales & Operations'].includes(currentUser()?.role);

function seedData() {
  const users = [
    { id: 'u_admin', name: 'System Admin', email: 'admin@prointegrate.net', password: 'admin123', role: 'Admin', active: true },
    { id: 'u_manager', name: 'Recruitment Manager', email: 'manager@prointegrate.net', password: 'manager123', role: 'Recruitment Manager', active: true },
    { id: 'u_sales', name: 'Sales & Operations', email: 'salesops@prointegrate.net', password: 'sales123', role: 'Sales & Operations', active: true },
    { id: 'u_rec1', name: 'Ace Recruiter', email: 'recruiter@prointegrate.net', password: 'recruiter123', role: 'Recruiter', active: true },
    { id: 'u_rec2', name: 'Diane Recruiter', email: 'diane@prointegrate.net', password: 'recruiter123', role: 'Recruiter', active: true }
  ];
  const clients = [
    { id: 'c1', name: 'Pro Integrate Shared Services', accountOwner: 'Sales & Operations', status: 'Active' },
    { id: 'c2', name: 'Client A', accountOwner: 'Sales & Operations', status: 'Active' },
    { id: 'c3', name: 'Client B', accountOwner: 'Sales & Operations', status: 'Active' }
  ];
  const requirements = [
    { id: 'r1', clientId: 'c1', roleTitle: 'Data Engineer', openings: 2, salaryMin: 100000, salaryMax: 145000, feePercent: 18, adminFeePercent: 5, budget: 290000, probability: 70, forecastCloseDate: today(), status: 'Open', jdAttachment: null, notes: 'Sample requirement with forecast revenue calculation.' },
    { id: 'r2', clientId: 'c2', roleTitle: 'Workday Compensation & Benefits Consultant', openings: 1, salaryMin: 100000, salaryMax: 130000, feePercent: 18, adminFeePercent: 5, budget: 130000, probability: 55, forecastCloseDate: today(), status: 'Open', jdAttachment: null, notes: '' },
    { id: 'r3', clientId: 'c3', roleTitle: 'Site Reliability Engineer', openings: 1, salaryMin: 100000, salaryMax: 110000, feePercent: 15, adminFeePercent: 5, budget: 110000, probability: 45, forecastCloseDate: today(), status: 'Open', jdAttachment: null, notes: '' }
  ];
  const candidates = [
    { id: 'cand1', name: 'Juan Dela Cruz', email: 'juan.sample@email.com', phone: '09170000001', clientId: 'c1', requirementId: 'r1', recruiterId: 'u_rec1', source: 'Job Portal', stage: 'Endorsed', currentSalary: 90000, expectedSalary: 120000, placementFee: 21600, duplicateFlag: false, cvAttachment: null, notes: 'Strong data engineering background.', createdAt: today(), updatedAt: today() },
    { id: 'cand2', name: 'Maria Santos', email: 'maria.sample@email.com', phone: '09170000002', clientId: 'c2', requirementId: 'r2', recruiterId: 'u_rec2', source: 'LinkedIn', stage: 'Client Interview', currentSalary: 95000, expectedSalary: 130000, placementFee: 23400, duplicateFlag: false, cvAttachment: null, notes: 'For client interview.', createdAt: today(), updatedAt: today() },
    { id: 'cand3', name: 'Carlo Reyes', email: 'carlo.sample@email.com', phone: '09170000003', clientId: 'c3', requirementId: 'r3', recruiterId: 'u_rec1', source: 'Referral', stage: 'Hired', currentSalary: 95000, expectedSalary: 110000, placementFee: 16500, duplicateFlag: false, cvAttachment: null, notes: 'Joined successfully.', createdAt: today(), updatedAt: today() }
  ];
  const revenue = [
    { id: 'rev1', clientId: 'c1', requirementId: 'r1', label: 'Data Engineer Q3 Pipeline', forecast: 52200, actual: 0, probability: 70, date: today(), owner: 'Sales & Operations', notes: 'Sample forecast record.' },
    { id: 'rev2', clientId: 'c3', requirementId: 'r3', label: 'SRE Placement', forecast: 16500, actual: 16500, probability: 100, date: today(), owner: 'Sales & Operations', notes: 'Sample actual revenue record.' }
  ];
  return { users, clients, requirements, candidates, revenue, createdAt: new Date().toISOString() };
}

function loadDB() {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || seedData();
  } catch (error) {
    console.warn(error);
    return seedData();
  }
}

function saveDB() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (error) {
    alert('Unable to save. Attachment may be too large for browser storage. Please use a smaller file or export data first.');
    console.error(error);
  }
}

function currentUser() {
  if (!session) return null;
  return db.users.find(u => u.id === session.userId) || null;
}

function init() {
  $('login-form').addEventListener('submit', handleLogin);
  $('logout-btn').addEventListener('click', logout);
  document.querySelectorAll('[data-demo]').forEach(button => {
    button.addEventListener('click', () => {
      const [email, pass] = button.dataset.demo.split('|');
      $('login-email').value = email;
      $('login-password').value = pass;
    });
  });

  if (currentUser()) openApp();
}

document.addEventListener('DOMContentLoaded', init);

function handleLogin(event) {
  event.preventDefault();
  const email = $('login-email').value.trim().toLowerCase();
  const password = $('login-password').value;
  const user = db.users.find(u => u.email.toLowerCase() === email && u.password === password && u.active);
  if (!user) return showToast('Invalid credentials or inactive user.');
  session = { userId: user.id, startedAt: new Date().toISOString() };
  localStorage.setItem('proIntegrateATS.session', JSON.stringify(session));
  currentPage = 'executive';
  openApp();
}

function logout() {
  session = null;
  localStorage.removeItem('proIntegrateATS.session');
  $('app-shell').classList.add('hidden');
  $('login-screen').classList.remove('hidden');
}

function openApp() {
  $('login-screen').classList.add('hidden');
  $('app-shell').classList.remove('hidden');
  renderNav();
  renderUser();
  renderPage(currentPage);
}

function renderUser() {
  const user = currentUser();
  $('current-user').innerHTML = `<strong>${escapeHtml(user.name)}</strong><br><span>${escapeHtml(user.role)}</span>`;
}

function renderNav() {
  const pages = ROLE_PAGES[currentUser().role] || ['executive', 'candidates'];
  $('nav').innerHTML = pages.map(page => `<button class="nav-btn ${page === currentPage ? 'active' : ''}" data-page="${page}">${PAGE_LABELS[page]}</button>`).join('');
  document.querySelectorAll('.nav-btn').forEach(btn => btn.addEventListener('click', () => {
    currentPage = btn.dataset.page;
    renderNav();
    renderPage(currentPage);
  }));
}

function renderPage(page) {
  const allowed = ROLE_PAGES[currentUser().role] || [];
  if (!allowed.includes(page)) page = 'executive';
  const renderers = {
    executive: renderExecutive,
    candidates: renderCandidates,
    requirements: renderRequirements,
    performance: renderPerformance,
    salesops: renderSalesOps,
    admin: renderAdmin
  };
  renderers[page]();
}

function showToast(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2800);
}

function getClient(id) { return db.clients.find(c => c.id === id) || { name: 'Unassigned' }; }
function getReq(id) { return db.requirements.find(r => r.id === id) || { roleTitle: 'Unassigned', feePercent: 0, salaryMax: 0 }; }
function getUser(id) { return db.users.find(u => u.id === id) || { name: 'Unassigned', role: '' }; }
function recruiters() { return db.users.filter(u => u.role === 'Recruiter' && u.active); }
function stageBadge(stage) {
  const cls = stage === 'Hired' ? 'green' : ['Rejected', 'Withdrawn'].includes(stage) ? 'red' : ['Offered', 'Final Interview'].includes(stage) ? 'orange' : 'gray';
  return `<span class="badge ${cls}">${escapeHtml(stage)}</span>`;
}
function attachmentLink(att) {
  if (!att || !att.data) return '<span class="muted">No file</span>';
  return `<a href="${att.data}" download="${escapeHtml(att.name)}">${escapeHtml(att.name)}</a><br><span class="small muted">${Math.round((att.size || 0) / 1024)} KB</span>`;
}
async function readAttachment(fileInputId) {
  const input = $(fileInputId);
  if (!input || !input.files || !input.files[0]) return null;
  const file = input.files[0];
  if (file.size > MAX_ATTACHMENT_BYTES) {
    alert('File is above 2 MB. This local version stores files inside the browser, so please use a smaller file for the prototype.');
    return null;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ id: uid('file'), name: file.name, type: file.type, size: file.size, data: reader.result, uploadedAt: new Date().toISOString() });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
function options(items, valueKey = 'id', labelKey = 'name', selected = '') {
  return items.map(item => `<option value="${escapeHtml(item[valueKey])}" ${item[valueKey] === selected ? 'selected' : ''}>${escapeHtml(item[labelKey])}</option>`).join('');
}
function stageOptions(selected = '') { return STAGES.map(s => `<option ${s === selected ? 'selected' : ''}>${s}</option>`).join(''); }

function computeRequirementForecast(req) {
  const avgSalary = ((num(req.salaryMin) + num(req.salaryMax)) / 2) || num(req.salaryMax);
  const grossFee = avgSalary * num(req.openings) * (num(req.feePercent) / 100);
  const probabilityAdjusted = grossFee * (num(req.probability) / 100);
  return probabilityAdjusted;
}
function computeActualFromCandidates() {
  return db.candidates.filter(c => c.stage === 'Hired').reduce((sum, c) => sum + num(c.placementFee), 0);
}
function revenueTotals() {
  const reqForecast = db.requirements.filter(r => r.status !== 'Closed').reduce((s, r) => s + computeRequirementForecast(r), 0);
  const manualForecast = db.revenue.reduce((s, r) => s + num(r.forecast), 0);
  const manualActual = db.revenue.reduce((s, r) => s + num(r.actual), 0);
  const candidateActual = computeActualFromCandidates();
  return { forecast: reqForecast + manualForecast, actual: manualActual + candidateActual, reqForecast, manualForecast, manualActual, candidateActual };
}

function renderExecutive() {
  const totals = revenueTotals();
  const activeReq = db.requirements.filter(r => r.status === 'Open').length;
  const totalOpenings = db.requirements.filter(r => r.status === 'Open').reduce((s, r) => s + num(r.openings), 0);
  const activeCandidates = db.candidates.filter(c => !['Rejected', 'Withdrawn', 'Hired'].includes(c.stage)).length;
  const duplicateCount = db.candidates.filter(c => c.duplicateFlag).length;
  const stageCounts = STAGES.map(s => ({ label: s, value: db.candidates.filter(c => c.stage === s).length }));
  const maxStage = Math.max(1, ...stageCounts.map(x => x.value));
  const clientRows = db.clients.map(client => {
    const reqs = db.requirements.filter(r => r.clientId === client.id);
    const cands = db.candidates.filter(c => c.clientId === client.id);
    const actual = db.revenue.filter(r => r.clientId === client.id).reduce((s, r) => s + num(r.actual), 0) + cands.filter(c => c.stage === 'Hired').reduce((s, c) => s + num(c.placementFee), 0);
    const forecast = reqs.reduce((s, r) => s + computeRequirementForecast(r), 0) + db.revenue.filter(r => r.clientId === client.id).reduce((s, r) => s + num(r.forecast), 0);
    return { client, reqs: reqs.length, cands: cands.length, forecast, actual };
  });

  $('view').innerHTML = `
    <div class="page-head">
      <div><h2>Executive Module</h2><p>Visible to all roles. Shows pipeline, sales forecast, actual revenue, candidate volume, and recruitment productivity.</p></div>
      <button class="ghost" onclick="exportCSV('candidates')">Export Candidate CSV</button>
    </div>
    <div class="grid four">
      <div class="card metric"><span>Forecasted Revenue</span><strong>${peso(totals.forecast)}</strong><small>Requirements + sales forecast</small></div>
      <div class="card metric"><span>Actual Revenue</span><strong>${peso(totals.actual)}</strong><small>Manual actual + hired placement fees</small></div>
      <div class="card metric"><span>Open Requirements</span><strong>${activeReq}</strong><small>${totalOpenings} total openings</small></div>
      <div class="card metric"><span>Active Candidates</span><strong>${activeCandidates}</strong><small>${duplicateCount} duplicate flagged</small></div>
    </div>

    <div class="grid two" style="margin-top:16px;">
      <div class="card">
        <h3>Candidate Pipeline</h3>
        <div class="bars">${stageCounts.map(row => `
          <div class="bar-row"><strong>${escapeHtml(row.label)}</strong><div class="bar-track"><span class="bar-fill" style="width:${Math.round((row.value / maxStage) * 100)}%"></span></div><span>${row.value}</span></div>
        `).join('')}</div>
      </div>
      <div class="card">
        <h3>Revenue Status</h3>
        <div class="grid two">
          <div class="notice"><strong>Sales Forecast</strong><br>${peso(totals.manualForecast)} manual sales forecast</div>
          <div class="notice"><strong>Requirement Forecast</strong><br>${peso(totals.reqForecast)} probability-adjusted requirements</div>
          <div class="notice"><strong>Actual Revenue</strong><br>${peso(totals.actual)}</div>
          <div class="warning"><strong>Revenue Gap</strong><br>${peso(Math.max(0, totals.forecast - totals.actual))}</div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px;">
      <div class="toolbar"><h3>Client Executive Summary</h3><span class="muted">Candidate database and requirements are consolidated here.</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Client</th><th>Requirements</th><th>Candidates</th><th>Forecasted Revenue</th><th>Actual Revenue</th><th>Gap</th></tr></thead>
        <tbody>${clientRows.map(row => `<tr><td><strong>${escapeHtml(row.client.name)}</strong></td><td>${row.reqs}</td><td>${row.cands}</td><td>${peso(row.forecast)}</td><td>${peso(row.actual)}</td><td>${peso(Math.max(0, row.forecast - row.actual))}</td></tr>`).join('') || `<tr><td colspan="6">No client records yet.</td></tr>`}</tbody>
      </table></div>
    </div>
  `;
}

function renderCandidates() {
  const user = currentUser();
  const filterText = (window.candidateSearch || '').toLowerCase();
  const filterStage = window.candidateStageFilter || '';
  const rows = db.candidates.filter(c => {
    const searchable = [c.name, c.email, c.phone, getClient(c.clientId).name, getReq(c.requirementId).roleTitle, getUser(c.recruiterId).name, c.stage].join(' ').toLowerCase();
    return (!filterText || searchable.includes(filterText)) && (!filterStage || c.stage === filterStage);
  });

  $('view').innerHTML = `
    <div class="page-head"><div><h2>Candidate Database</h2><p>Visible to all views. Recruiters can add candidates, attach CVs, move stages, and detect duplicates.</p></div></div>
    <div class="card">
      <h3>Add Candidate</h3>
      <form id="candidate-form" class="form-grid">
        <label>Candidate Name<input id="cand-name" required placeholder="Full name"></label>
        <label>Email<input id="cand-email" type="email" placeholder="candidate@email.com"></label>
        <label>Mobile Number<input id="cand-phone" placeholder="09xxxxxxxxx"></label>
        <label>Source<select id="cand-source"><option>Job Portal</option><option>LinkedIn</option><option>Referral</option><option>Agency</option><option>Direct</option><option>Facebook</option></select></label>
        <label>Client<select id="cand-client" required>${options(db.clients)}</select></label>
        <label>Requirement<select id="cand-req" required>${options(db.requirements.map(r => ({ id: r.id, name: `${getClient(r.clientId).name} - ${r.roleTitle}` })))}</select></label>
        <label>Recruiter<select id="cand-recruiter" required>${options(recruiters(), 'id', 'name', user.role === 'Recruiter' ? user.id : '')}</select></label>
        <label>Stage<select id="cand-stage">${stageOptions('New')}</select></label>
        <label>Current Salary<input id="cand-current" type="number" min="0" placeholder="0"></label>
        <label>Expected / Offer Salary<input id="cand-expected" type="number" min="0" placeholder="0"></label>
        <label>Placement Fee<input id="cand-fee" type="number" min="0" placeholder="Auto if blank"></label>
        <label>Attach CV<input id="cand-cv" type="file" accept=".pdf,.doc,.docx,.txt"></label>
        <label class="fullrow">Remarks / Summary<textarea id="cand-notes" placeholder="Interview summary, gaps, availability, next steps"></textarea></label>
        <div class="fullrow actions"><button class="primary" type="submit">Save Candidate</button><span class="muted small">Duplicate check uses email, phone, and exact name.</span></div>
      </form>
    </div>

    <div class="card" style="margin-top:16px;">
      <div class="toolbar">
        <h3>All Candidates</h3>
        <div>
          <input id="candidate-search" placeholder="Search candidate, client, role" value="${escapeHtml(window.candidateSearch || '')}">
          <select id="candidate-stage-filter"><option value="">All stages</option>${STAGES.map(s => `<option ${filterStage === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <button class="ghost" onclick="exportCSV('candidates')">Export CSV</button>
        </div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>Candidate</th><th>Client / Requirement</th><th>Recruiter</th><th>Stage</th><th>Salary / Fee</th><th>CV</th><th>Duplicate</th><th>Remarks</th><th>Action</th></tr></thead>
        <tbody>${rows.map(c => `
          <tr>
            <td><strong>${escapeHtml(c.name)}</strong><br><span class="muted small">${escapeHtml(c.email || '')}<br>${escapeHtml(c.phone || '')}</span></td>
            <td>${escapeHtml(getClient(c.clientId).name)}<br><span class="muted small">${escapeHtml(getReq(c.requirementId).roleTitle)}</span></td>
            <td>${escapeHtml(getUser(c.recruiterId).name)}</td>
            <td><select onchange="updateCandidateStage('${c.id}', this.value)">${stageOptions(c.stage)}</select></td>
            <td><span class="small muted">Expected/Offer</span><br>${peso(c.expectedSalary)}<br><span class="small muted">Fee</span> ${peso(c.placementFee)}</td>
            <td>${attachmentLink(c.cvAttachment)}</td>
            <td>${c.duplicateFlag ? '<span class="badge red">Duplicate</span>' : '<span class="badge green">Clear</span>'}</td>
            <td>${escapeHtml(c.notes || '')}</td>
            <td>${canManage() ? `<button class="danger" onclick="deleteCandidate('${c.id}')">Delete</button>` : '<span class="muted small">No delete access</span>'}</td>
          </tr>`).join('') || '<tr><td colspan="9">No candidates found.</td></tr>'}</tbody>
      </table></div>
    </div>
  `;
  $('candidate-form').addEventListener('submit', saveCandidate);
  $('candidate-search').addEventListener('input', (e) => { window.candidateSearch = e.target.value; renderCandidates(); });
  $('candidate-stage-filter').addEventListener('change', (e) => { window.candidateStageFilter = e.target.value; renderCandidates(); });
}

async function saveCandidate(event) {
  event.preventDefault();
  const name = $('cand-name').value.trim();
  const email = $('cand-email').value.trim().toLowerCase();
  const phone = $('cand-phone').value.trim();
  const requirementId = $('cand-req').value;
  const req = getReq(requirementId);
  const expectedSalary = num($('cand-expected').value);
  const autoFee = expectedSalary * (num(req.feePercent) / 100);
  const duplicate = db.candidates.some(c =>
    (email && c.email && c.email.toLowerCase() === email) ||
    (phone && c.phone && c.phone === phone) ||
    (name && c.name && c.name.toLowerCase() === name.toLowerCase())
  );
  const cvAttachment = await readAttachment('cand-cv');
  db.candidates.push({
    id: uid('cand'), name, email, phone,
    source: $('cand-source').value,
    clientId: $('cand-client').value,
    requirementId,
    recruiterId: $('cand-recruiter').value,
    stage: $('cand-stage').value,
    currentSalary: num($('cand-current').value),
    expectedSalary,
    placementFee: num($('cand-fee').value) || autoFee,
    duplicateFlag: duplicate,
    cvAttachment,
    notes: $('cand-notes').value.trim(),
    createdAt: today(), updatedAt: today()
  });
  saveDB();
  showToast(duplicate ? 'Candidate saved and flagged as duplicate.' : 'Candidate saved.');
  renderCandidates();
}

window.updateCandidateStage = function(id, stage) {
  const candidate = db.candidates.find(c => c.id === id);
  if (!candidate) return;
  candidate.stage = stage;
  candidate.updatedAt = today();
  saveDB();
  showToast('Candidate stage updated.');
  renderCandidates();
};
window.deleteCandidate = function(id) {
  if (!confirm('Delete this candidate record?')) return;
  db.candidates = db.candidates.filter(c => c.id !== id);
  saveDB();
  renderCandidates();
};

function renderRequirements() {
  const rows = db.requirements;
  $('view').innerHTML = `
    <div class="page-head"><div><h2>Client Requirements & JD</h2><p>Track client roles, salary budget, placement fee %, admin fee %, forecast probability, and attach JD files.</p></div></div>
    <div class="card">
      <h3>Add Client Requirement</h3>
      <form id="req-form" class="form-grid">
        <label>Client<select id="req-client" required>${options(db.clients)}</select></label>
        <label class="wide">Role / Requirement Title<input id="req-title" required placeholder="e.g., Data Engineer"></label>
        <label>Openings<input id="req-openings" type="number" min="1" value="1" required></label>
        <label>Salary Min<input id="req-salary-min" type="number" min="0" placeholder="0"></label>
        <label>Salary Max<input id="req-salary-max" type="number" min="0" placeholder="0"></label>
        <label>Placement Fee %<input id="req-fee" type="number" min="0" step="0.01" value="18"></label>
        <label>Admin Fee %<input id="req-admin-fee" type="number" min="0" step="0.01" value="5"></label>
        <label>Client Budget<input id="req-budget" type="number" min="0" placeholder="0"></label>
        <label>Probability %<input id="req-prob" type="number" min="0" max="100" value="50"></label>
        <label>Forecast Close Date<input id="req-close" type="date" value="${today()}"></label>
        <label>Status<select id="req-status"><option>Open</option><option>On Hold</option><option>Closed</option><option>Cancelled</option></select></label>
        <label>Attach JD<input id="req-jd" type="file" accept=".pdf,.doc,.docx,.txt"></label>
        <label class="fullrow">Notes<textarea id="req-notes" placeholder="Client instructions, must-have skills, interview process, bill rate notes"></textarea></label>
        <div class="fullrow actions"><button class="primary" type="submit">Save Requirement</button><span class="muted small">Forecast = average salary × openings × placement fee % × probability.</span></div>
      </form>
    </div>
    <div class="card" style="margin-top:16px;">
      <div class="toolbar"><h3>All Client Requirements</h3><button class="ghost" onclick="exportCSV('requirements')">Export CSV</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Client</th><th>Requirement</th><th>Openings</th><th>Salary Budget</th><th>Fees</th><th>Status</th><th>Forecast Revenue</th><th>JD</th><th>Notes</th><th>Action</th></tr></thead>
        <tbody>${rows.map(r => `
          <tr>
            <td><strong>${escapeHtml(getClient(r.clientId).name)}</strong></td>
            <td>${escapeHtml(r.roleTitle)}<br><span class="muted small">Close: ${escapeHtml(r.forecastCloseDate || '')}</span></td>
            <td>${r.openings}</td>
            <td>${peso(r.salaryMin)} - ${peso(r.salaryMax)}<br><span class="small muted">Budget: ${peso(r.budget)}</span></td>
            <td>Placement: ${r.feePercent}%<br>Admin: ${r.adminFeePercent}%</td>
            <td><span class="badge ${r.status === 'Open' ? 'green' : 'gray'}">${escapeHtml(r.status)}</span></td>
            <td>${peso(computeRequirementForecast(r))}<br><span class="small muted">${r.probability}% probability</span></td>
            <td>${attachmentLink(r.jdAttachment)}</td>
            <td>${escapeHtml(r.notes || '')}</td>
            <td>${canManage() ? `<button class="danger" onclick="deleteRequirement('${r.id}')">Delete</button>` : '<span class="muted small">No delete access</span>'}</td>
          </tr>`).join('') || '<tr><td colspan="10">No requirements yet.</td></tr>'}</tbody>
      </table></div>
    </div>
  `;
  $('req-form').addEventListener('submit', saveRequirement);
}

async function saveRequirement(event) {
  event.preventDefault();
  const jdAttachment = await readAttachment('req-jd');
  db.requirements.push({
    id: uid('req'), clientId: $('req-client').value, roleTitle: $('req-title').value.trim(),
    openings: num($('req-openings').value), salaryMin: num($('req-salary-min').value), salaryMax: num($('req-salary-max').value),
    feePercent: num($('req-fee').value), adminFeePercent: num($('req-admin-fee').value), budget: num($('req-budget').value),
    probability: num($('req-prob').value), forecastCloseDate: $('req-close').value, status: $('req-status').value,
    jdAttachment, notes: $('req-notes').value.trim()
  });
  saveDB();
  showToast('Requirement saved.');
  renderRequirements();
}
window.deleteRequirement = function(id) {
  if (!confirm('Delete this requirement? Candidates assigned to it will remain but become unassigned.')) return;
  db.requirements = db.requirements.filter(r => r.id !== id);
  db.candidates.forEach(c => { if (c.requirementId === id) c.requirementId = ''; });
  db.revenue.forEach(r => { if (r.requirementId === id) r.requirementId = ''; });
  saveDB();
  renderRequirements();
};

function recruiterStats() {
  return recruiters().map(rec => {
    const cands = db.candidates.filter(c => c.recruiterId === rec.id);
    const endorsed = cands.filter(c => ['Endorsed', 'Client Interview', 'Final Interview', 'Offered', 'Hired'].includes(c.stage)).length;
    const interviews = cands.filter(c => ['Client Interview', 'Final Interview', 'Offered', 'Hired'].includes(c.stage)).length;
    const offers = cands.filter(c => ['Offered', 'Hired'].includes(c.stage)).length;
    const hires = cands.filter(c => c.stage === 'Hired').length;
    const active = cands.filter(c => !['Rejected', 'Withdrawn', 'Hired'].includes(c.stage)).length;
    const duplicates = cands.filter(c => c.duplicateFlag).length;
    const actualRevenue = cands.filter(c => c.stage === 'Hired').reduce((s, c) => s + num(c.placementFee), 0);
    return { rec, total: cands.length, active, endorsed, interviews, offers, hires, duplicates, actualRevenue,
      endorseRate: cands.length ? Math.round((endorsed / cands.length) * 100) : 0,
      hireRate: cands.length ? Math.round((hires / cands.length) * 100) : 0 };
  });
}

function renderPerformance() {
  const user = currentUser();
  let stats = recruiterStats();
  if (user.role === 'Recruiter') stats = stats.filter(s => s.rec.id === user.id);
  const team = recruiterStats();
  const targetCV = 80;
  const targetHires = 2;
  $('view').innerHTML = `
    <div class="page-head"><div><h2>Recruiter Performance</h2><p>Productivity, conversion, duplicate control, hires, and actual placement revenue.</p></div></div>
    <div class="grid two">
      <div class="card"><h3>Monthly KPI Basis</h3>
        <div class="stack">
          <div class="kpi-row"><strong>CV Endorsements Target</strong><span>${targetCV}/month</span></div>
          <div class="progress"><span style="width:${Math.min(100, Math.round((team.reduce((s,x)=>s+x.endorsed,0)/Math.max(1,targetCV*team.length))*100))}%"></span></div>
          <div class="kpi-row"><strong>Hires Target</strong><span>${targetHires}/recruiter/month</span></div>
          <div class="progress"><span style="width:${Math.min(100, Math.round((team.reduce((s,x)=>s+x.hires,0)/Math.max(1,targetHires*team.length))*100))}%"></span></div>
        </div>
      </div>
      <div class="card"><h3>Team Highlights</h3>
        <div class="grid three">
          <div class="notice"><strong>${team.reduce((s,x)=>s+x.total,0)}</strong><br>Total Candidates</div>
          <div class="notice"><strong>${team.reduce((s,x)=>s+x.endorsed,0)}</strong><br>Endorsed</div>
          <div class="notice"><strong>${peso(team.reduce((s,x)=>s+x.actualRevenue,0))}</strong><br>Recruiter Revenue</div>
        </div>
      </div>
    </div>
    <div class="card" style="margin-top:16px;">
      <div class="toolbar"><h3>${user.role === 'Recruiter' ? 'My Performance' : 'Recruiter Scorecard'}</h3><button class="ghost" onclick="exportCSV('performance')">Export CSV</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Recruiter</th><th>Total Candidates</th><th>Active</th><th>Endorsed</th><th>Interviews</th><th>Offers</th><th>Hires</th><th>Endorse Rate</th><th>Hire Rate</th><th>Duplicates</th><th>Actual Revenue</th></tr></thead>
        <tbody>${stats.map(s => `<tr>
          <td><strong>${escapeHtml(s.rec.name)}</strong><br><span class="muted small">${escapeHtml(s.rec.email)}</span></td>
          <td>${s.total}</td><td>${s.active}</td><td>${s.endorsed}</td><td>${s.interviews}</td><td>${s.offers}</td><td>${s.hires}</td>
          <td>${s.endorseRate}%</td><td>${s.hireRate}%</td><td>${s.duplicates}</td><td>${peso(s.actualRevenue)}</td>
        </tr>`).join('') || '<tr><td colspan="11">No recruiter data.</td></tr>'}</tbody>
      </table></div>
    </div>
  `;
}

function renderSalesOps() {
  const totals = revenueTotals();
  $('view').innerHTML = `
    <div class="page-head"><div><h2>Sales Forecast & Actual Revenue</h2><p>Track projected revenue, actual revenue, revenue gap, and sales/operations notes per client requirement.</p></div></div>
    <div class="grid four">
      <div class="card metric"><span>Total Forecast</span><strong>${peso(totals.forecast)}</strong><small>Manual + requirements</small></div>
      <div class="card metric"><span>Total Actual</span><strong>${peso(totals.actual)}</strong><small>Manual + placements</small></div>
      <div class="card metric"><span>Revenue Gap</span><strong>${peso(Math.max(0, totals.forecast - totals.actual))}</strong><small>Forecast - Actual</small></div>
      <div class="card metric"><span>Actual Attainment</span><strong>${totals.forecast ? Math.round((totals.actual / totals.forecast) * 100) : 0}%</strong><small>Based on forecast</small></div>
    </div>
    <div class="card" style="margin-top:16px;">
      <h3>Add Revenue Record</h3>
      <form id="revenue-form" class="form-grid">
        <label>Client<select id="rev-client" required>${options(db.clients)}</select></label>
        <label>Requirement<select id="rev-req"><option value="">General / Not tagged</option>${options(db.requirements.map(r => ({ id: r.id, name: `${getClient(r.clientId).name} - ${r.roleTitle}` })))}</select></label>
        <label class="wide">Label<input id="rev-label" required placeholder="e.g., Q3 pipeline or placement"></label>
        <label>Forecasted Revenue<input id="rev-forecast" type="number" min="0" value="0"></label>
        <label>Actual Revenue<input id="rev-actual" type="number" min="0" value="0"></label>
        <label>Probability %<input id="rev-prob" type="number" min="0" max="100" value="50"></label>
        <label>Date<input id="rev-date" type="date" value="${today()}"></label>
        <label class="fullrow">Notes<textarea id="rev-notes" placeholder="Sales commitment, invoice status, collection remarks"></textarea></label>
        <div class="fullrow actions"><button class="primary" type="submit">Save Revenue</button></div>
      </form>
    </div>
    <div class="card" style="margin-top:16px;">
      <div class="toolbar"><h3>Revenue Records</h3><button class="ghost" onclick="exportCSV('revenue')">Export CSV</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Client</th><th>Requirement</th><th>Label</th><th>Forecast</th><th>Actual</th><th>Probability</th><th>Gap</th><th>Notes</th><th>Action</th></tr></thead>
        <tbody>${db.revenue.map(r => `<tr>
          <td>${escapeHtml(r.date || '')}</td><td>${escapeHtml(getClient(r.clientId).name)}</td><td>${escapeHtml(getReq(r.requirementId).roleTitle)}</td><td><strong>${escapeHtml(r.label)}</strong></td>
          <td>${peso(r.forecast)}</td><td>${peso(r.actual)}</td><td>${r.probability}%</td><td>${peso(Math.max(0, num(r.forecast)-num(r.actual)))}</td><td>${escapeHtml(r.notes || '')}</td>
          <td>${canManage() ? `<button class="danger" onclick="deleteRevenue('${r.id}')">Delete</button>` : '<span class="muted small">No delete access</span>'}</td>
        </tr>`).join('') || '<tr><td colspan="10">No revenue records yet.</td></tr>'}</tbody>
      </table></div>
    </div>
  `;
  $('revenue-form').addEventListener('submit', saveRevenue);
}
function saveRevenue(event) {
  event.preventDefault();
  db.revenue.push({ id: uid('rev'), clientId: $('rev-client').value, requirementId: $('rev-req').value,
    label: $('rev-label').value.trim(), forecast: num($('rev-forecast').value), actual: num($('rev-actual').value), probability: num($('rev-prob').value),
    date: $('rev-date').value, owner: currentUser().name, notes: $('rev-notes').value.trim() });
  saveDB();
  showToast('Revenue record saved.');
  renderSalesOps();
}
window.deleteRevenue = function(id) {
  if (!confirm('Delete this revenue record?')) return;
  db.revenue = db.revenue.filter(r => r.id !== id);
  saveDB();
  renderSalesOps();
};

function renderAdmin() {
  if (!canAdmin()) return renderExecutive();
  $('view').innerHTML = `
    <div class="page-head"><div><h2>Admin Control</h2><p>Manage users, clients, data export/import, and reset demo data.</p></div></div>
    <div class="grid two">
      <div class="card">
        <h3>Add User</h3>
        <form id="user-form" class="stack">
          <label>Name<input id="user-name" required></label>
          <label>Email<input id="user-email" type="email" required></label>
          <label>Password<input id="user-pass" required placeholder="Temporary password"></label>
          <label>Role<select id="user-role"><option>Recruiter</option><option>Recruitment Manager</option><option>Sales & Operations</option><option>Admin</option></select></label>
          <button class="primary" type="submit">Create User</button>
        </form>
      </div>
      <div class="card">
        <h3>Add Client</h3>
        <form id="client-form" class="stack">
          <label>Client Name<input id="client-name" required></label>
          <label>Account Owner<input id="client-owner" placeholder="Sales owner / account manager"></label>
          <button class="primary" type="submit">Create Client</button>
        </form>
        <div class="actions" style="margin-top:16px;">
          <button class="ghost" onclick="downloadBackup()">Export Full Backup</button>
          <label class="ghost" style="display:inline-flex;align-items:center;gap:8px;">Import Backup<input id="import-backup" type="file" accept="application/json" style="display:none"></label>
          <button class="danger" onclick="resetDemoData()">Reset Demo Data</button>
        </div>
      </div>
    </div>
    <div class="grid two" style="margin-top:16px;">
      <div class="card">
        <h3>Users</h3>
        <div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${db.users.map(u => `<tr><td><strong>${escapeHtml(u.name)}</strong></td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.role)}</td><td>${u.active ? '<span class="badge green">Active</span>' : '<span class="badge red">Inactive</span>'}</td><td><button class="ghost" onclick="toggleUser('${u.id}')">${u.active ? 'Deactivate' : 'Activate'}</button></td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="card">
        <h3>Clients</h3>
        <div class="table-wrap"><table><thead><tr><th>Client</th><th>Owner</th><th>Requirements</th><th>Candidates</th><th>Action</th></tr></thead><tbody>
          ${db.clients.map(c => `<tr><td><strong>${escapeHtml(c.name)}</strong></td><td>${escapeHtml(c.accountOwner || '')}</td><td>${db.requirements.filter(r=>r.clientId===c.id).length}</td><td>${db.candidates.filter(x=>x.clientId===c.id).length}</td><td><button class="danger" onclick="deleteClient('${c.id}')">Delete</button></td></tr>`).join('')}
        </tbody></table></div>
      </div>
    </div>
  `;
  $('user-form').addEventListener('submit', saveUser);
  $('client-form').addEventListener('submit', saveClient);
  $('import-backup').addEventListener('change', importBackup);
}
function saveUser(event) {
  event.preventDefault();
  const email = $('user-email').value.trim().toLowerCase();
  if (db.users.some(u => u.email.toLowerCase() === email)) return showToast('Email already exists.');
  db.users.push({ id: uid('user'), name: $('user-name').value.trim(), email, password: $('user-pass').value, role: $('user-role').value, active: true });
  saveDB(); renderAdmin(); showToast('User created.');
}
function saveClient(event) {
  event.preventDefault();
  db.clients.push({ id: uid('client'), name: $('client-name').value.trim(), accountOwner: $('client-owner').value.trim(), status: 'Active' });
  saveDB(); renderAdmin(); showToast('Client created.');
}
window.toggleUser = function(id) {
  const u = db.users.find(x => x.id === id);
  if (!u) return;
  if (u.id === currentUser().id) return showToast('You cannot deactivate your own account while logged in.');
  u.active = !u.active;
  saveDB(); renderAdmin();
};
window.deleteClient = function(id) {
  if (!confirm('Delete this client and related requirements, candidates, and revenue records?')) return;
  db.clients = db.clients.filter(c => c.id !== id);
  db.requirements = db.requirements.filter(r => r.clientId !== id);
  db.candidates = db.candidates.filter(c => c.clientId !== id);
  db.revenue = db.revenue.filter(r => r.clientId !== id);
  saveDB(); renderAdmin(); showToast('Client deleted.');
};
window.resetDemoData = function() {
  if (!confirm('Reset all data to demo records? This cannot be undone unless you exported a backup.')) return;
  db = seedData(); saveDB(); renderNav(); renderAdmin(); showToast('Demo data reset.');
};

function download(filename, text, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
window.downloadBackup = function() { download(`pro-integrate-ats-backup-${today()}.json`, JSON.stringify(db, null, 2), 'application/json'); };
function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!imported.users || !imported.clients || !imported.requirements || !imported.candidates || !imported.revenue) throw new Error('Invalid file');
      db = imported; saveDB(); renderAdmin(); showToast('Backup imported.');
    } catch (error) { alert('Invalid backup file.'); }
  };
  reader.readAsText(file);
}

window.exportCSV = function(type) {
  let rows = [];
  if (type === 'candidates') rows = db.candidates.map(c => ({
    name: c.name, email: c.email, phone: c.phone, client: getClient(c.clientId).name, requirement: getReq(c.requirementId).roleTitle,
    recruiter: getUser(c.recruiterId).name, source: c.source, stage: c.stage, currentSalary: c.currentSalary, expectedSalary: c.expectedSalary,
    placementFee: c.placementFee, duplicateFlag: c.duplicateFlag, cvFile: c.cvAttachment?.name || '', notes: c.notes || ''
  }));
  if (type === 'requirements') rows = db.requirements.map(r => ({
    client: getClient(r.clientId).name, roleTitle: r.roleTitle, openings: r.openings, salaryMin: r.salaryMin, salaryMax: r.salaryMax,
    feePercent: r.feePercent, adminFeePercent: r.adminFeePercent, budget: r.budget, probability: r.probability, status: r.status,
    forecastRevenue: Math.round(computeRequirementForecast(r)), jdFile: r.jdAttachment?.name || '', notes: r.notes || ''
  }));
  if (type === 'revenue') rows = db.revenue.map(r => ({
    date: r.date, client: getClient(r.clientId).name, requirement: getReq(r.requirementId).roleTitle, label: r.label, forecast: r.forecast,
    actual: r.actual, probability: r.probability, gap: Math.max(0, num(r.forecast)-num(r.actual)), owner: r.owner, notes: r.notes || ''
  }));
  if (type === 'performance') rows = recruiterStats().map(s => ({ recruiter: s.rec.name, totalCandidates: s.total, active: s.active, endorsed: s.endorsed, interviews: s.interviews, offers: s.offers, hires: s.hires, endorseRate: `${s.endorseRate}%`, hireRate: `${s.hireRate}%`, duplicates: s.duplicates, actualRevenue: s.actualRevenue }));
  if (!rows.length) return showToast('No rows to export.');
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(','), ...rows.map(row => headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  download(`pro-integrate-${type}-${today()}.csv`, csv, 'text/csv');
};
