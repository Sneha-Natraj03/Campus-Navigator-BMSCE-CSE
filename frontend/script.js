const API = "/api";
const $ = (id) => document.getElementById(id);
let facultyCache = [];

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
  document.querySelectorAll(".nav").forEach(b => b.classList.toggle("active", b.dataset.page === id));
  if (id === "mapPage") loadLocations();
  if (id === "facultyPage") loadFaculty();
  if (id === "adminPage") loadFacultyOptions();
}
document.querySelectorAll(".nav").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
document.querySelectorAll(".quick-card").forEach(b => b.addEventListener("click", () => {
  showPage("searchPage"); $("mainSearch").value = b.dataset.search; runSearch("mainSearch", "mainResults");
}));
$("dashboardSearchBtn").addEventListener("click", () => runSearch("dashboardSearch", "dashboardResults"));
$("mainSearchBtn").addEventListener("click", () => runSearch("mainSearch", "mainResults"));
$("dashboardSearch").addEventListener("keydown", e => { if(e.key === "Enter") runSearch("dashboardSearch","dashboardResults"); });
$("mainSearch").addEventListener("keydown", e => { if(e.key === "Enter") runSearch("mainSearch","mainResults"); });

async function runSearch(inputId, resultId) {
  const q = $(inputId).value.trim();
  const target = $(resultId);
  if (!q) { target.innerHTML = '<p class="empty">Please enter a search term.</p>'; return; }
  target.innerHTML = '<p class="muted">Searching...</p>';
  try {
    const [faculty, locations] = await Promise.all([
      api(`/faculty/search?q=${encodeURIComponent(q)}`),
      api("/locations")
    ]);
    const matchingLocations = locations.filter(l => Object.values(l).join(" ").toLowerCase().includes(q.toLowerCase()));
    const cards = [];
    faculty.forEach(f => cards.push(`<article class="result-card"><h3>👨‍🏫 ${escapeHtml(f.name)}</h3><p>${escapeHtml(f.department)} · ${escapeHtml(f.designation)}</p><p>Cabin: <b>${escapeHtml(f.cabinNo)}</b> · ${escapeHtml(f.building)} · ${escapeHtml(f.floor)}</p><button onclick="openFaculty('${f.id}')">View timetable & live status</button></article>`));
    matchingLocations.forEach(l => cards.push(`<article class="result-card"><h3>📍 ${escapeHtml(l.name)}</h3><p>${escapeHtml(l.building)} · ${escapeHtml(l.floor)} · Room ${escapeHtml(l.room)}</p></article>`));
    target.innerHTML = cards.length ? cards.join("") : '<p class="empty">No matching faculty or campus locations found.</p>';
  } catch (e) { target.innerHTML = `<p class="empty">${escapeHtml(e.message)}</p>`; }
}
async function loadLocations() {
  try {
    const locations = await api("/locations");
    $("locationsGrid").innerHTML = locations.map(l => `<article class="location-card"><div class="emoji">📍</div><h3>${escapeHtml(l.name)}</h3><p>${escapeHtml(l.building)}</p><p>${escapeHtml(l.floor)} · ${escapeHtml(l.room)}</p></article>`).join("") || '<p class="empty">No locations have been added.</p>';
  } catch(e) { $("locationsGrid").innerHTML = `<p class="empty">${escapeHtml(e.message)}</p>`; }
}
async function loadFaculty() {
  try {
    facultyCache = await api("/faculty");
    $("facultyGrid").innerHTML = facultyCache.map(f => `<article class="faculty-card" onclick="openFaculty('${f.id}')"><div>👨‍🏫</div><h3>${escapeHtml(f.name)}</h3><p>${escapeHtml(f.department)}</p><p>${escapeHtml(f.designation)}</p><p>${escapeHtml(f.email || "Email not listed")}</p><p>Cabin: ${escapeHtml(f.cabinNo)}</p><p>${escapeHtml(f.building)} · ${escapeHtml(f.floor)}</p><small>Click for profile and timetable</small></article>`).join("") || '<p class="empty">No faculty records yet.</p>';
  } catch(e) { $("facultyGrid").innerHTML = `<p class="empty">${escapeHtml(e.message)}</p>`; }
}
async function loadToday() {
  try {
    const data = await api("/timetable/today");
    $("todayClasses").innerHTML = data.classes.length ? data.classes.map(t => `<article class="result-card"><h3>${escapeHtml(t.subject)} · ${escapeHtml(t.classroom)}</h3><p>${escapeHtml(t.startTime)}–${escapeHtml(t.endTime)} · ${escapeHtml(t.classroomBuilding)} · ${escapeHtml(t.classroomFloor)}</p><p>${escapeHtml(t.faculty?.name || "Faculty not found")}</p></article>`).join("") : `<p class="empty">No timetable entries for ${data.day}. Add your college's timetable in Admin.</p>`;
  } catch(e) { $("todayClasses").innerHTML = `<p class="empty">${escapeHtml(e.message)}</p>`; }
}
async function openFaculty(id) {
  try {
    const [details, availability] = await Promise.all([
      api(`/faculty/${id}/timetable`),
      api(`/availability?facultyId=${encodeURIComponent(id)}`)
    ]);
    const f = details.faculty, status = availability.status;
    $("modalContent").innerHTML = `
      <p class="eyebrow">FACULTY PROFILE</p><h2>${escapeHtml(f.name)}</h2>
      <p class="muted">${escapeHtml(f.department)} · ${escapeHtml(f.designation)}</p>
      <p class="muted">${escapeHtml(f.qualification || "Qualification not listed")} · ${escapeHtml(f.email || "Email not listed")}</p>
      ${f.researchInterests ? `<p><b>Research interests:</b> ${escapeHtml(f.researchInterests)}</p>` : ""}
      <div class="detail-grid">
        <div class="detail"><small>Cabin number</small><b>${escapeHtml(f.cabinNo)}</b></div>
        <div class="detail"><small>Building</small><b>${escapeHtml(f.building)}</b></div>
        <div class="detail"><small>Floor</small><b>${escapeHtml(f.floor)}</b></div>
        <div class="detail"><small>Current status</small><b class="${status === "Teaching" ? "status busy" : "status"}">${escapeHtml(status)}</b></div>
      </div>
      ${availability.currentClass ? `<h3>Current class</h3><div class="period"><strong>${escapeHtml(availability.currentClass.subject)}</strong>${escapeHtml(availability.currentClass.startTime)}–${escapeHtml(availability.currentClass.endTime)} · ${escapeHtml(availability.currentClass.classroom)}<br>${escapeHtml(availability.currentClass.classroomBuilding)} · ${escapeHtml(availability.currentClass.floor)}</div>` : `<p class="empty">No class is scheduled for this faculty member at the current time. Their cabin is ${escapeHtml(f.cabinNo)}, ${escapeHtml(f.building)}, ${escapeHtml(f.floor)}.</p>`}
      <h3>Weekly timetable</h3>
      ${details.timetable.length ? details.timetable.map(t => `<div class="period"><strong>${escapeHtml(t.day)} · ${escapeHtml(t.subject)}</strong>${escapeHtml(t.startTime)}–${escapeHtml(t.endTime)} · ${escapeHtml(t.classroom)} · ${escapeHtml(t.classroomBuilding)} · ${escapeHtml(t.classroomFloor)}</div>`).join("") : '<p class="empty">No timetable added yet.</p>'}
      <p class="muted">Availability is calculated from the timetable entered by the admin. It is not live GPS tracking.</p>`;
    $("modal").classList.remove("hidden");
  } catch(e) { alert(e.message); }
}
window.openFaculty = openFaculty;
$("closeModal").addEventListener("click", () => $("modal").classList.add("hidden"));
$("modal").addEventListener("click", e => { if(e.target === $("modal")) $("modal").classList.add("hidden"); });

async function loadFacultyOptions() {
  try {
    facultyCache = await api("/faculty");
    $("facultySelect").innerHTML = '<option value="">Select faculty</option>' + facultyCache.map(f => `<option value="${f.id}">${escapeHtml(f.name)} — ${escapeHtml(f.department)}</option>`).join("");
  } catch(e) { adminMessage(e.message, true); }
}
function adminMessage(message, error = false) {
  $("adminMessage").textContent = message;
  $("adminMessage").style.color = error ? "#b91c1c" : "#166534";
}
$("facultyForm").addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());
  try { await api("/faculty", { method:"POST", body:JSON.stringify(body) }); e.target.reset(); adminMessage("Faculty saved successfully."); await loadFacultyOptions(); await loadFaculty(); }
  catch(err) { adminMessage(err.message, true); }
});
$("timetableForm").addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());
  try { await api("/timetable", { method:"POST", body:JSON.stringify(body) }); e.target.reset(); adminMessage("Timetable period saved successfully."); loadToday(); }
  catch(err) { adminMessage(err.message, true); }
});
$("locationForm").addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());
  try { await api("/locations", { method:"POST", body:JSON.stringify(body) }); e.target.reset(); adminMessage("Campus location saved successfully."); await loadLocations(); }
  catch(err) { adminMessage(err.message, true); }
});
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
loadToday();
