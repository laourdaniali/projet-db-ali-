/* ============================================================
   RoomBook – script.js
   Logique complète (données en mémoire = simulation BDD)
   ============================================================ */

'use strict';

// ══════════════════════════════════════════════════════════════
// BASE DE DONNÉES SIMULÉE (remplace les requêtes SQL/PHP)
// ══════════════════════════════════════════════════════════════

const DB = {
  salles: [
    { id: 1, nom: 'Salle Azur',   capacite: 10, equipements: 'Vidéoprojecteur, Tableau blanc, Climatisation', couleur: '#3B82F6' },
    { id: 2, nom: 'Salle Jade',   capacite:  6, equipements: 'Écran TV 65", Webcam, Paperboard',              couleur: '#10B981' },
    { id: 3, nom: 'Salle Corail', capacite: 20, equipements: 'Vidéoprojecteur, Système visioconférence, Micro', couleur: '#F97316' },
  ],
  employes: [
    { id: 1, nom: 'Amir Benali',    email: 'a.benali@entreprise.ma',  departement: 'Informatique' },
    { id: 2, nom: 'Sara Tazi',      email: 's.tazi@entreprise.ma',     departement: 'Marketing'    },
    { id: 3, nom: 'Karim Idrissi',  email: 'k.idrissi@entreprise.ma', departement: 'RH'           },
    { id: 4, nom: 'Nadia Chraibi',  email: 'n.chraibi@entreprise.ma', departement: 'Finance'      },
    { id: 5, nom: 'Youssef Alaoui', email: 'y.alaoui@entreprise.ma',  departement: 'Direction'    },
  ],
  reservations: [],
  nextId: 1,
};

// Générer des réservations initiales autour d'aujourd'hui
(function seedReservations() {
  const today = new Date();
  const fmt = d => d.toISOString().split('T')[0];
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const seeds = [
    { salle_id:1, employe_id:1, date: fmt(today),      h_debut:'09:00', h_fin:'10:30', titre:'Réunion sprint dev',        statut:'confirmee' },
    { salle_id:2, employe_id:2, date: fmt(today),      h_debut:'11:00', h_fin:'12:00', titre:'Brief campagne Q2',         statut:'confirmee' },
    { salle_id:3, employe_id:5, date: fmt(today),      h_debut:'14:00', h_fin:'16:00', titre:'Assemblée générale',        statut:'confirmee' },
    { salle_id:1, employe_id:3, date: fmt(add(today,1)),h_debut:'09:30', h_fin:'11:00', titre:'Entretiens recrutement',   statut:'en_attente'},
    { salle_id:2, employe_id:4, date: fmt(add(today,1)),h_debut:'13:00', h_fin:'14:00', titre:'Point budget mensuel',     statut:'confirmee' },
    { salle_id:1, employe_id:2, date: fmt(add(today,2)),h_debut:'10:00', h_fin:'11:30', titre:'Revue stratégie marketing',statut:'confirmee' },
    { salle_id:3, employe_id:1, date: fmt(add(today,2)),h_debut:'15:00', h_fin:'17:00', titre:'Formation interne PHP',    statut:'en_attente'},
    { salle_id:2, employe_id:5, date: fmt(add(today,3)),h_debut:'09:00', h_fin:'10:00', titre:'Comité de direction',      statut:'confirmee' },
    { salle_id:1, employe_id:4, date: fmt(add(today,4)),h_debut:'11:00', h_fin:'12:30', titre:'Audit financier Q1',       statut:'confirmee' },
    { salle_id:3, employe_id:3, date: fmt(add(today,4)),h_debut:'14:30', h_fin:'16:00', titre:'Séminaire RH bien-être',   statut:'en_attente'},
  ];

  seeds.forEach(s => {
    DB.reservations.push({
      id: DB.nextId++,
      salle_id:   s.salle_id,
      employe_id: s.employe_id,
      date_reservation: s.date,
      heure_debut: s.h_debut,
      heure_fin:   s.h_fin,
      titre:  s.titre,
      statut: s.statut,
    });
  });
})();

// ══════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════

const qs  = s => document.querySelector(s);
const qsa = s => document.querySelectorAll(s);

const todayStr = () => new Date().toISOString().split('T')[0];

function formatDate(str) {
  const [y,m,d] = str.split('-');
  const names = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
  const mois  = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
  const dt = new Date(+y, +m-1, +d);
  return `${names[dt.getDay()]} ${+d} ${mois[dt.getMonth()]}`;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

function getSalle(id)   { return DB.salles.find(s => s.id === +id); }
function getEmploye(id) { return DB.employes.find(e => e.id === +id); }

function timeToMin(t) {
  const [h,m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Vérification de conflit SQL-like :
// WHERE salle_id=? AND date=? AND statut!='annulee' AND heure_debut < fin AND heure_fin > debut
function checkConflict(salleId, date, debut, fin, excludeId = null) {
  return DB.reservations.some(r =>
    r.salle_id === +salleId &&
    r.date_reservation === date &&
    r.statut !== 'annulee' &&
    r.id !== excludeId &&
    timeToMin(r.heure_debut) < timeToMin(fin) &&
    timeToMin(r.heure_fin)   > timeToMin(debut)
  );
}

function showToast(msg, type = 'success') {
  const t = qs('#toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 3200);
}

function initials(nom) {
  return nom.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
}

// ══════════════════════════════════════════════════════════════
// ÉTAT GLOBAL
// ══════════════════════════════════════════════════════════════

let currentView    = 'planning';
let weekOffset     = 0;          // décalage en semaines par rapport à aujourd'hui
let currentEmploye = null;       // employé connecté simulé
let editingId      = null;       // ID de la réservation en cours d'édition

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  populateSidebar();
  populateSelects();
  bindNav();
  bindWeekNav();
  bindModal();
  bindFilters();
  renderPlanning();
  renderSalles();
});

// ══════════════════════════════════════════════════════════════
// SIDEBAR – Légende salles & sélecteur employé
// ══════════════════════════════════════════════════════════════

function populateSidebar() {
  // Légende salles
  const container = qs('#sidebar-salles');
  container.innerHTML = DB.salles.map(s => `
    <div class="salle-legend-item">
      <div class="salle-dot" style="background:${s.couleur}"></div>
      <span>${s.nom} (${s.capacite}p.)</span>
    </div>`).join('');

  // Sélecteur employé
  const sel = qs('#employe-select');
  DB.employes.forEach(e => {
    const opt = document.createElement('option');
    opt.value = e.id; opt.textContent = e.nom;
    sel.appendChild(opt);
  });

  sel.addEventListener('change', () => {
    const emp = getEmploye(sel.value);
    currentEmploye = emp || null;
    qs('#user-initials').textContent = emp ? initials(emp.nom) : '--';
    qs('#user-name').textContent     = emp ? emp.nom : 'Choisir…';
    qs('#user-dept').textContent     = emp ? emp.departement : '';
    if (currentView === 'reservations') renderReservations();
  });
}

// ══════════════════════════════════════════════════════════════
// SELECTS DES FORMULAIRES
// ══════════════════════════════════════════════════════════════

function populateSelects() {
  // Modal salle
  const formSalle = qs('#form-salle');
  DB.salles.forEach(s => {
    const o = new Option(`${s.nom} (${s.capacite} pers.)`, s.id);
    formSalle.appendChild(o);
  });

  // Modal employé
  const formEmp = qs('#form-employe');
  DB.employes.forEach(e => {
    const o = new Option(e.nom, e.id);
    formEmp.appendChild(o);
  });

  // Filtre salle (vue Réservations)
  const fSalle = qs('#filter-salle');
  DB.salles.forEach(s => {
    const o = new Option(s.nom, s.id);
    fSalle.appendChild(o);
  });
}

// ══════════════════════════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════════════════════════

function bindNav() {
  qsa('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      qsa('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const v = btn.dataset.view;
      showView(v);
    });
  });
}

function showView(v) {
  currentView = v;
  qsa('.view').forEach(el => el.classList.remove('active'));
  qs(`#view-${v}`).classList.add('active');

  const titles = { planning: 'Planning Hebdomadaire', reservations: 'Toutes les Réservations', salles: 'Nos Salles' };
  qs('#page-title').textContent = titles[v] || '';

  const weekNavEl = qs('.week-nav');
  weekNavEl.style.display = v === 'planning' ? 'flex' : 'none';

  if (v === 'planning')      renderPlanning();
  if (v === 'reservations')  renderReservations();
  if (v === 'salles')        renderSalles();
}

// ══════════════════════════════════════════════════════════════
// SEMAINE NAV
// ══════════════════════════════════════════════════════════════

function getWeekStart(offset) {
  const d = new Date();
  // Lundi de la semaine courante
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - (day - 1) + offset * 7);
  return d.toISOString().split('T')[0];
}

function bindWeekNav() {
  qs('#prev-week').addEventListener('click', () => { weekOffset--; renderPlanning(); });
  qs('#next-week').addEventListener('click', () => { weekOffset++; renderPlanning(); });
  qs('#today-btn').addEventListener('click', () => { weekOffset = 0; renderPlanning(); });
}

// ══════════════════════════════════════════════════════════════
// PLANNING
// ══════════════════════════════════════════════════════════════

function renderPlanning() {
  const weekStart = getWeekStart(weekOffset);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = todayStr();

  // Week label
  qs('#week-label').textContent =
    `${formatDate(days[0])} – ${formatDate(days[6])}`;

  // Horaires affichés (8h → 19h par pas de 1h)
  const hours = [];
  for (let h = 8; h <= 19; h++) hours.push(`${String(h).padStart(2,'0')}:00`);

  // THEAD
  const thead = qs('#planning-head');
  thead.innerHTML = `<tr>
    <th>Heure</th>
    ${days.map(d => `<th class="${d===today?'today-col':''}">${formatDate(d)}</th>`).join('')}
  </tr>`;

  // TBODY : une ligne par heure, une colonne par jour
  // On groupe les réservations par (date, heure_debut_arrondie)
  const tbody = qs('#planning-body');
  tbody.innerHTML = '';

  hours.forEach(h => {
    const tr = document.createElement('tr');
    // Colonne heure
    const tdH = document.createElement('td');
    tdH.textContent = h;
    tr.appendChild(tdH);

    days.forEach(d => {
      const td = document.createElement('td');
      const cell = document.createElement('div');
      cell.className = 'planning-cell';

      // Réservations qui commencent dans ce créneau (±1h)
      const resas = DB.reservations.filter(r =>
        r.date_reservation === d &&
        r.heure_debut.slice(0,2) === h.slice(0,2)
      );

      resas.forEach(r => {
        const salle = getSalle(r.salle_id);
        const emp   = getEmploye(r.employe_id);
        const chip  = document.createElement('div');
        chip.className = `resa-chip ${r.statut === 'annulee' ? 'annulee' : ''}`;
        chip.style.cssText = `
          background: ${salle.couleur}22;
          border-left: 3px solid ${salle.couleur};
          color: ${salle.couleur};
        `;
        chip.innerHTML = `
          <div class="chip-title">${r.titre}</div>
          <div class="chip-sub">${r.heure_debut.slice(0,5)}–${r.heure_fin.slice(0,5)} · ${emp.nom.split(' ')[0]}</div>
        `;
        chip.title = `${r.titre}\n${emp.nom}\n${salle.nom}\n${r.heure_debut.slice(0,5)}–${r.heure_fin.slice(0,5)}\nStatut: ${r.statut}`;
        chip.addEventListener('click', () => openEdit(r.id));
        cell.appendChild(chip);
      });

      td.appendChild(cell);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });
}

// ══════════════════════════════════════════════════════════════
// RÉSERVATIONS (liste)
// ══════════════════════════════════════════════════════════════

function renderReservations() {
  let resas = [...DB.reservations].sort((a,b) =>
    (a.date_reservation + a.heure_debut).localeCompare(b.date_reservation + b.heure_debut)
  );

  // Filtres
  const fSalle  = qs('#filter-salle').value;
  const fStatut = qs('#filter-statut').value;
  const fDate   = qs('#filter-date').value;

  if (fSalle)  resas = resas.filter(r => r.salle_id   === +fSalle);
  if (fStatut) resas = resas.filter(r => r.statut     === fStatut);
  if (fDate)   resas = resas.filter(r => r.date_reservation === fDate);

  const tbody = qs('#reservations-tbody');

  if (resas.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8">
      <div class="empty-state"><div class="empty-icon">📋</div><p>Aucune réservation trouvée.</p></div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = resas.map(r => {
    const salle = getSalle(r.salle_id);
    const emp   = getEmploye(r.employe_id);
    const badgeClass = { confirmee:'badge-confirmee', en_attente:'badge-attente', annulee:'badge-annulee' }[r.statut];
    const badgeLabel = { confirmee:'Confirmée', en_attente:'En attente', annulee:'Annulée' }[r.statut];

    return `<tr>
      <td><strong>#${r.id}</strong></td>
      <td>
        <span class="salle-tag">
          <span class="salle-color-dot" style="background:${salle.couleur}"></span>
          ${salle.nom}
        </span>
      </td>
      <td>${emp.nom}</td>
      <td>${formatDate(r.date_reservation)}</td>
      <td>${r.heure_debut.slice(0,5)} – ${r.heure_fin.slice(0,5)}</td>
      <td>${r.titre}</td>
      <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn-sm" onclick="openEdit(${r.id})">Modifier</button>
          ${r.statut!=='annulee'
            ? `<button class="btn-sm danger" onclick="cancelResa(${r.id})">Annuler</button>`
            : `<button class="btn-sm danger" onclick="deleteResa(${r.id})">Supprimer</button>`}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function bindFilters() {
  qs('#filter-salle').addEventListener('change',  renderReservations);
  qs('#filter-statut').addEventListener('change', renderReservations);
  qs('#filter-date').addEventListener('change',   renderReservations);
}

// ══════════════════════════════════════════════════════════════
// SALLES (cartes)
// ══════════════════════════════════════════════════════════════

function renderSalles() {
  const grid = qs('#salles-grid');
  grid.innerHTML = DB.salles.map(s => {
    const total     = DB.reservations.filter(r => r.salle_id === s.id).length;
    const aujourdui = DB.reservations.filter(r => r.salle_id === s.id && r.date_reservation === todayStr() && r.statut !== 'annulee').length;
    return `
      <div class="salle-card">
        <div class="salle-card-header">
          <div class="salle-card-accent" style="background:${s.couleur}"></div>
          <div class="salle-card-name">${s.nom}</div>
          <div class="salle-card-cap">Capacité : ${s.capacite} personnes</div>
        </div>
        <div class="salle-card-body">
          <div class="salle-equip">🖥 ${s.equipements}</div>
          <div class="salle-stats">
            <div class="stat-box">
              <div class="stat-num">${aujourdui}</div>
              <div class="stat-lbl">Résa aujourd'hui</div>
            </div>
            <div class="stat-box">
              <div class="stat-num">${total}</div>
              <div class="stat-lbl">Total réservations</div>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');
}

// ══════════════════════════════════════════════════════════════
// MODAL
// ══════════════════════════════════════════════════════════════

function openModal() {
  qs('#modal-overlay').classList.add('open');
}
function closeModal() {
  qs('#modal-overlay').classList.remove('open');
  qs('#reservation-form').reset();
  qs('#conflict-alert').style.display = 'none';
  qs('#form-id').value = '';
  qs('#modal-title').textContent = 'Nouvelle Réservation';
  qs('#form-submit').textContent = 'Enregistrer';
  editingId = null;
}

function bindModal() {
  qs('#open-modal').addEventListener('click', () => {
    editingId = null;
    // Pré-remplir employé connecté
    if (currentEmploye) qs('#form-employe').value = currentEmploye.id;
    // Pré-remplir date = aujourd'hui
    qs('#form-date').value = todayStr();
    openModal();
  });

  qs('#modal-close').addEventListener('click',  closeModal);
  qs('#modal-cancel').addEventListener('click', closeModal);
  qs('#modal-overlay').addEventListener('click', e => {
    if (e.target === qs('#modal-overlay')) closeModal();
  });

  // Vérification conflit en temps réel
  ['#form-salle','#form-date','#form-debut','#form-fin'].forEach(sel => {
    qs(sel).addEventListener('change', checkConflictUI);
  });

  qs('#reservation-form').addEventListener('submit', submitForm);
}

function checkConflictUI() {
  const salleId = qs('#form-salle').value;
  const date    = qs('#form-date').value;
  const debut   = qs('#form-debut').value;
  const fin     = qs('#form-fin').value;
  const alert   = qs('#conflict-alert');

  if (!salleId || !date || !debut || !fin) { alert.style.display='none'; return; }
  if (timeToMin(fin) <= timeToMin(debut))  { alert.style.display='none'; return; }

  const conflict = checkConflict(salleId, date, debut, fin, editingId);
  alert.style.display = conflict ? 'block' : 'none';
}

function openEdit(id) {
  const r = DB.reservations.find(x => x.id === id);
  if (!r) return;
  editingId = id;

  qs('#form-id').value       = id;
  qs('#form-salle').value    = r.salle_id;
  qs('#form-employe').value  = r.employe_id;
  qs('#form-titre').value    = r.titre;
  qs('#form-date').value     = r.date_reservation;
  qs('#form-debut').value    = r.heure_debut.slice(0,5);
  qs('#form-fin').value      = r.heure_fin.slice(0,5);
  qs('#form-statut').value   = r.statut;

  qs('#modal-title').textContent  = 'Modifier la Réservation';
  qs('#form-submit').textContent  = 'Mettre à jour';
  openModal();
}

function submitForm(e) {
  e.preventDefault();

  const salleId  = +qs('#form-salle').value;
  const empId    = +qs('#form-employe').value;
  const titre    = qs('#form-titre').value.trim();
  const date     = qs('#form-date').value;
  const debut    = qs('#form-debut').value;
  const fin      = qs('#form-fin').value;
  const statut   = qs('#form-statut').value;

  // Validation basique
  if (!salleId || !empId || !titre || !date || !debut || !fin) {
    showToast('Veuillez remplir tous les champs obligatoires.', 'error'); return;
  }
  if (timeToMin(fin) <= timeToMin(debut)) {
    showToast("L'heure de fin doit être après l'heure de début.", 'error'); return;
  }
  if (checkConflict(salleId, date, debut, fin, editingId)) {
    showToast('Conflit horaire détecté pour cette salle.', 'error'); return;
  }

  if (editingId) {
    // UPDATE
    const idx = DB.reservations.findIndex(r => r.id === editingId);
    DB.reservations[idx] = { id: editingId, salle_id: salleId, employe_id: empId,
      date_reservation: date, heure_debut: debut, heure_fin: fin, titre, statut };
    showToast('Réservation mise à jour avec succès.', 'success');
  } else {
    // INSERT
    DB.reservations.push({ id: DB.nextId++, salle_id: salleId, employe_id: empId,
      date_reservation: date, heure_debut: debut, heure_fin: fin, titre, statut });
    showToast('Réservation créée avec succès.', 'success');
  }

  closeModal();
  // Rafraîchir la vue active
  if (currentView === 'planning')     renderPlanning();
  if (currentView === 'reservations') renderReservations();
  if (currentView === 'salles')       renderSalles();
}

// ══════════════════════════════════════════════════════════════
// ACTIONS INLINE
// ══════════════════════════════════════════════════════════════

function cancelResa(id) {
  if (!confirm('Annuler cette réservation ?')) return;
  const r = DB.reservations.find(x => x.id === id);
  if (!r) return;
  r.statut = 'annulee';
  showToast('Réservation annulée.', 'info');
  renderReservations();
  if (currentView === 'planning') renderPlanning();
  if (currentView === 'salles')   renderSalles();
}

function deleteResa(id) {
  if (!confirm('Supprimer définitivement cette réservation ?')) return;
  const idx = DB.reservations.findIndex(r => r.id === id);
  if (idx === -1) return;
  DB.reservations.splice(idx, 1);
  showToast('Réservation supprimée.', 'info');
  renderReservations();
  if (currentView === 'planning') renderPlanning();
  if (currentView === 'salles')   renderSalles();
}

// Exposer au HTML inline
window.openEdit   = openEdit;
window.cancelResa = cancelResa;
window.deleteResa = deleteResa;

fetch("connect.php")
  .then(r => r.json())
  .then(data => {
    console.log('connect.php:', data);
  })
  .catch(err => console.error('Erreur fetch connect.php:', err));
