const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, "data", "campus.json");

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "frontend")));

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}
function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Campus Navigator backend is running" });
});

app.get("/api/locations", (req, res) => {
  res.json(readData().locations);
});

app.post("/api/locations", (req, res) => {
  const { name, building, floor, room } = req.body;
  if (![name, building, floor, room].every(v => String(v || "").trim())) {
    return res.status(400).json({ message: "Please provide name, building, floor and room." });
  }
  const data = readData();
  const location = { id: makeId("loc"), name, building, floor, room };
  data.locations.push(location);
  saveData(data);
  res.status(201).json(location);
});

app.get("/api/faculty", (req, res) => {
  res.json(readData().faculty);
});

app.get("/api/faculty/search", (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (!q) return res.status(400).json({ message: "Enter a search term." });
  const data = readData();
  const matches = data.faculty.filter(f => {
    const timetable = data.timetable.filter(t => t.facultyId === f.id);
    const searchable = [
      f.name, f.department, f.designation, f.qualification, f.email, f.researchInterests, f.cabinNo, f.building, f.floor,
      ...timetable.flatMap(t => [t.subject, t.classroom, t.day])
    ].join(" ").toLowerCase();
    return searchable.includes(q);
  });
  res.json(matches);
});

function currentPeriod(data, facultyId, date) {
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const day = dayNames[date.getDay()];
  const minutes = date.getHours() * 60 + date.getMinutes();
  return data.timetable.find(t => {
    if (t.facultyId !== facultyId || t.day.toLowerCase() !== day.toLowerCase()) return false;
    const [sh, sm] = t.startTime.split(":").map(Number);
    const [eh, em] = t.endTime.split(":").map(Number);
    return minutes >= sh * 60 + sm && minutes < eh * 60 + em;
  }) || null;
}

app.get("/api/faculty/:id/timetable", (req, res) => {
  const data = readData();
  const faculty = data.faculty.find(f => f.id === req.params.id);
  if (!faculty) return res.status(404).json({ message: "Faculty member not found." });
  const timetable = data.timetable
    .filter(t => t.facultyId === faculty.id)
    .sort((a, b) => ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].indexOf(a.day)
      - ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].indexOf(b.day)
      || a.startTime.localeCompare(b.startTime));
  res.json({ faculty, timetable });
});

app.get("/api/availability", (req, res) => {
  const data = readData();
  const facultyId = String(req.query.facultyId || "");
  const faculty = data.faculty.find(f => f.id === facultyId);
  if (!faculty) return res.status(404).json({ message: "Faculty member not found." });
  const at = req.query.at ? new Date(req.query.at) : new Date();
  if (Number.isNaN(at.getTime())) return res.status(400).json({ message: "Invalid date/time." });
  const period = currentPeriod(data, facultyId, at);
  res.json({
    faculty,
    checkedAt: at.toISOString(),
    status: period ? "Teaching" : "Free / no scheduled class",
    currentClass: period ? {
      subject: period.subject, classroom: period.classroom,
      building: period.classroomBuilding, floor: period.classroomFloor,
      startTime: period.startTime, endTime: period.endTime
    } : null,
    cabin: { cabinNo: faculty.cabinNo, building: faculty.building, floor: faculty.floor }
  });
});

app.post("/api/faculty", (req, res) => {
  const { name, department, designation, cabinNo, building, floor } = req.body;
  if (![name, department, designation, cabinNo, building, floor].every(v => String(v || "").trim())) {
    return res.status(400).json({ message: "Fill in all faculty details, including cabin, building and floor." });
  }
  const data = readData();
  const faculty = {
    id: makeId("fac"), name, department, designation,
    cabinNo, building, floor
  };
  data.faculty.push(faculty);
  saveData(data);
  res.status(201).json(faculty);
});

app.post("/api/timetable", (req, res) => {
  const { facultyId, day, subject, startTime, endTime, classroom, classroomBuilding, classroomFloor } = req.body;
  if (![facultyId, day, subject, startTime, endTime, classroom, classroomBuilding, classroomFloor].every(v => String(v || "").trim())) {
    return res.status(400).json({ message: "Fill in all timetable fields." });
  }
  const data = readData();
  if (!data.faculty.some(f => f.id === facultyId)) {
    return res.status(404).json({ message: "Select a valid faculty member." });
  }
  if (startTime >= endTime) return res.status(400).json({ message: "End time must be later than start time." });
  const entry = {
    id: makeId("tt"), facultyId, day, subject, startTime, endTime,
    classroom, classroomBuilding, classroomFloor
  };
  data.timetable.push(entry);
  saveData(data);
  res.status(201).json(entry);
});

app.get("/api/timetable/today", (req, res) => {
  const data = readData();
  const now = new Date();
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = dayNames[now.getDay()];
  const classes = data.timetable
    .filter(t => t.day === today)
    .map(t => ({ ...t, faculty: data.faculty.find(f => f.id === t.facultyId) }))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  res.json({ day: today, classes });
});

// Public website: disable all data modifications
app.use("/api", (req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(403).json({
      message: "This website is view-only."
    });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`Campus Navigator server running at http://localhost:${PORT}`);
});