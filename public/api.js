// ============================================================
// api.js — Connects your frontend to the backend
// ============================================================
// Place this file in the same folder as your index.html
// Then add this line to your HTML <head>:
//   <script src="api.js"></script>
//
// This file replaces all localStorage (DB.get / DB.set)
// with real HTTP calls to your backend server.
// ============================================================

const API_BASE = 'http://localhost:3000/api';

// ─── Main API helper ─────────────────────────────────────────
async function apiCall(method, endpoint, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, options);
  const data = await res.json();

  if (!res.ok) {
    showToast(data.error || 'Server error', 'error');
    throw new Error(data.error);
  }
  return data;
}

// ─── Override: Login ─────────────────────────────────────────
// This replaces the doLogin() function in your frontend
async function doLogin() {
  const role = document.getElementById('loginRole').value;
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  const err = document.getElementById('loginError');

  try {
    const result = await apiCall('POST', '/login', { username: user, password: pass, role });
    err.style.display = 'none';
    currentUser = result.user;
    launchApp();
  } catch (e) {
    err.style.display = 'block';
  }
}

// ─── Override: DB helpers ────────────────────────────────────
// These replace DB.get() and DB.set() — now they call the server

const DB = {
  // Cache to avoid re-fetching (optional performance boost)
  _cache: {},

  async fetch(name, params = '') {
    const key = name + params;
    const data = await apiCall('GET', `/${name}${params}`);
    this._cache[key] = data;
    return data;
  },

  // Keep sync versions as fallback for code that needs them
  get(name) { return this._cache[name] || null; },
  set(name, data) { this._cache[name] = data; },
  init(name, data) { if (!this._cache[name]) this._cache[name] = data; },
};

// ─── Students API ─────────────────────────────────────────────
const StudentsAPI = {
  async getAll(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return await apiCall('GET', `/students${params ? '?' + params : ''}`);
  },
  async add(student) {
    return await apiCall('POST', '/students', student);
  },
  async update(id, student) {
    return await apiCall('PUT', `/students/${id}`, student);
  },
  async delete(id) {
    return await apiCall('DELETE', `/students/${id}`);
  },
};

// ─── Teachers API ─────────────────────────────────────────────
const TeachersAPI = {
  async getAll() {
    return await apiCall('GET', '/teachers');
  },
  async add(teacher) {
    return await apiCall('POST', '/teachers', teacher);
  },
  async delete(id) {
    return await apiCall('DELETE', `/teachers/${id}`);
  },
};

// ─── Attendance API ───────────────────────────────────────────
const AttendanceAPI = {
  async getByDate(date) {
    return await apiCall('GET', `/attendance?date=${date}`);
  },
  async save(date, records) {
    return await apiCall('POST', '/attendance', { date, records });
  },
};

// ─── Assignments API ──────────────────────────────────────────
const AssignmentsAPI = {
  async getAll(cls, section) {
    let q = '';
    if (cls) q += `class=${cls}&`;
    if (section) q += `section=${section}`;
    return await apiCall('GET', `/assignments${q ? '?' + q : ''}`);
  },
  async add(assignment) {
    return await apiCall('POST', '/assignments', assignment);
  },
  async saveMarks(id, marks) {
    return await apiCall('PUT', `/assignments/${id}/marks`, { marks });
  },
  async delete(id) {
    return await apiCall('DELETE', `/assignments/${id}`);
  },
};

// ─── Exam Marks API ───────────────────────────────────────────
const ExamMarksAPI = {
  async getAll(cls, section) {
    let q = '';
    if (cls) q += `class=${cls}&`;
    if (section) q += `section=${section}`;
    return await apiCall('GET', `/exammarks${q ? '?' + q : ''}`);
  },
  async add(exam) {
    return await apiCall('POST', '/exammarks', exam);
  },
  async saveMarks(id, marks) {
    return await apiCall('PUT', `/exammarks/${id}/marks`, { marks });
  },
};

// ─── Notices API ──────────────────────────────────────────────
const NoticesAPI = {
  async getAll(category = '') {
    return await apiCall('GET', `/notices${category ? '?category=' + category : ''}`);
  },
  async add(notice) {
    return await apiCall('POST', '/notices', notice);
  },
  async delete(id) {
    return await apiCall('DELETE', `/notices/${id}`);
  },
};

// ─── Leaves API ───────────────────────────────────────────────
const LeavesAPI = {
  async getAll(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return await apiCall('GET', `/leaves${params ? '?' + params : ''}`);
  },
  async apply(leave) {
    return await apiCall('POST', '/leaves', leave);
  },
  async action(id, actor, action) {
    return await apiCall('PUT', `/leaves/${id}/action`, { actor, action });
  },
};

// ─── Events API ───────────────────────────────────────────────
const EventsAPI = {
  async getAll() {
    return await apiCall('GET', '/events');
  },
  async add(event) {
    return await apiCall('POST', '/events', event);
  },
  async delete(id) {
    return await apiCall('DELETE', `/events/${id}`);
  },
};

// ─── Dashboard Stats ──────────────────────────────────────────
const DashboardAPI = {
  async getStats() {
    return await apiCall('GET', '/dashboard');
  },
};

console.log('✅ api.js loaded — frontend connected to backend!');
