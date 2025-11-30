// src/App.jsx
import React, { useEffect, useState, useContext, createContext, useRef } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";
import {
  Users,
  FileText,
  Star,
  Plus,
  Search,
  Trash2,
  Calendar,
  Layers,
  MessageSquare,
  Moon,
  Sun,
  Home,
  TrendingUp,
  LogOut,
  Lock,
  X,
} from "lucide-react";

/* -------------------------
   Inline styles (single-file)
   ------------------------- */
const styles = `
:root { --bg:#f5f7fb; --card:#fff; --muted:#6b7280; --accent:#2563eb; --danger:#ef4444; }
*{box-sizing:border-box;font-family:Inter,Segoe UI,Roboto,Helvetica,Arial;}
html,body,#root { height: 100%; }
body { margin:0; background:var(--bg); -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale; }
.app { display:flex; min-height:100vh; }
.sidebar { width:240px; background: linear-gradient(180deg,#0b1220,#071028); color:#fff; padding:20px; display:flex; flex-direction:column; gap:12px; }
.sidebar h2 { margin:0 0 8px 0; font-size:20px; }
.navlink { display:block; color:#cbd5e1; padding:10px 12px; margin-bottom:6px; text-decoration:none; border-radius:8px; font-weight:600;}
.navlink.active, .navlink:hover { background:rgba(255,255,255,0.04); color:#fff; transform: translateX(2px); }
.main { flex:1; padding:20px; overflow:auto; background: linear-gradient(180deg,#eef6ff, #f8fbff); }
.topbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; gap:12px; }
.card { background:var(--card); padding:16px; border-radius:10px; box-shadow:0 4px 18px rgba(16,24,40,0.08); }
.grid { display:grid; gap:16px; }
.grid.cols-4 { grid-template-columns:repeat(4,1fr); }
.table { width:100%; border-collapse:collapse; margin-top:12px; }
.table th, .table td { text-align:left; padding:10px; border-bottom:1px solid #eef3fb; }
.button { background:var(--accent); color:#fff; padding:8px 12px; border-radius:8px; border:none; cursor:pointer; font-weight:700; }
.button.ghost { background:transparent; color:var(--accent); border:1px solid rgba(37,99,235,0.12); }
.input, textarea, select { width:100%; padding:10px; border-radius:8px; border:1px solid #e6eef9; outline:none; font-size:14px; }
.small { font-size:13px; color:var(--muted); }
.right { text-align:right; }
.modal-backdrop { position:fixed; inset:0; background:rgba(2,6,23,0.6); display:flex; align-items:center; justify-content:center; z-index:80; padding:16px; }
.modal { width:100%; max-width:900px; background:var(--card); padding:20px; border-radius:12px; box-shadow:0 8px 30px rgba(2,6,23,0.2); }
.row { display:flex; gap:12px; align-items:center; }
.col { flex:1; }
.badge { display:inline-block; padding:6px 10px; border-radius:999px; background:#eef2ff; color:#3730a3; font-weight:700; font-size:13px; }
.table td.actions { width:180px; }

/* login carousel */
.login-wrap { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:28px; background-color:#071427; }
.login-card { width:100%; max-width:540px; border-radius:12px; overflow:hidden; display:flex; box-shadow:0 12px 50px rgba(2,6,23,0.6); }
.login-left { flex:1 1 55%; min-height:420px; display:flex; align-items:center; justify-content:center; color:#fff; padding:20px; position:relative; }
.login-right { flex:1 1 45%; background:var(--card); padding:28px; }
.login-overlay { position:absolute; inset:0; background:linear-gradient(180deg, rgba(2,6,23,0.28), rgba(2,6,23,0.48)); display:flex; align-items:flex-end; justify-content:center; padding:20px; }
.login-title { font-size:20px; font-weight:800; margin-bottom:6px; }
.login-sub { color:#e6eef8; opacity:0.9; font-size:13px; }
.carousel-dots { position:absolute; bottom:18px; left:18px; display:flex; gap:6px; }
.dot { width:10px; height:10px; border-radius:99px; background:rgba(255,255,255,0.35); cursor:pointer; border:1px solid rgba(255,255,255,0.12); }
.dot.active { background:#fff; transform:scale(1.15); }

/* small responsive tweaks */
@media (max-width:900px) {
  .sidebar { display:none; }
  .app { flex-direction:column; }
  .login-card { flex-direction:column; }
  .login-left, .login-right { flex-basis:100%; }
}
`;

/* ---------------------------
   localStorage Hook
   --------------------------- */
function useLocalStorage(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initialValue;
    } catch (e) {
      console.warn("useLocalStorage parse error", e);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn("useLocalStorage write error", e);
    }
  }, [key, state]);

  return [state, setState];
}

/* ---------------------------
   App Context & Provider
   --------------------------- */
const AppContext = createContext();

function AppProvider({ children }) {
  const initialUsers = [
    { id: 1, username: "admin", password: "admin123", role: "admin", name: "Administrator" },
    { id: 2, username: "teacher", password: "teacher123", role: "teacher", name: "Mr. Smith" },
    { id: 3, username: "student", password: "student123", role: "student", name: "Alice Student" },
  ];

  const initialClasses = [
    { id: "CS101", name: "Computer Science 101", teacher: "Mr. Smith" },
    { id: "MATH201", name: "Mathematics 201", teacher: "Ms. Johnson" },
  ];

  const initialStudents = [
    { id: 101, name: "Alice Student", email: "alice@example.com", course: "CS101", grade: "A", age: 20 },
    { id: 102, name: "Bob Learner", email: "bob@example.com", course: "CS101", grade: "B+", age: 21 },
    { id: 103, name: "Charlie P", email: "charlie@example.com", course: "MATH201", grade: "A-", age: 19 },
    { id: 104, name: "David", email: "david@example.com", course: "CS101", grade: "B", age: 22 },
    { id: 105, name: "Eva", email: "eva@example.com", course: "MATH201", grade: "A", age: 20 },
    { id: 106, name: "Frank", email: "frank@example.com", course: "CS101", grade: "B-", age: 23 },
    { id: 107, name: "Grace", email: "grace@example.com", course: "CS101", grade: "A", age: 18 },
    { id: 108, name: "Hannah", email: "hannah@example.com", course: "MATH201", grade: "B+", age: 21 },
    { id: 109, name: "Ian", email: "ian@example.com", course: "CS101", grade: "A-", age: 22 },
    { id: 110, name: "Julia", email: "julia@example.com", course: "MATH201", grade: "B", age: 20 },
  ];

  const [users, setUsers] = useLocalStorage("users", initialUsers);
  const [currentUser, setCurrentUser] = useLocalStorage("currentUser", null);
  const [isAuthenticated, setIsAuthenticated] = useLocalStorage("isAuthenticated", false);

  const [classes, setClasses] = useLocalStorage("classes", initialClasses);
  const [students, setStudents] = useLocalStorage("students", initialStudents);

  const [evaluations, setEvaluations] = useLocalStorage("evaluations", [
    { id: 1, studentId: 101, studentName: "Alice Student", type: "Midterm", score: 90, maxScore: 100, date: "2024-10-15", classId: "CS101" },
    { id: 2, studentId: 102, studentName: "Bob Learner", type: "Quiz", score: 72, maxScore: 100, date: "2024-10-18", classId: "CS101" },
    { id: 3, studentId: 103, studentName: "Charlie P", type: "Project", score: 85, maxScore: 100, date: "2024-10-20", classId: "MATH201" },
    { id: 4, studentId: 104, studentName: "David", type: "Midterm", score: 65, maxScore: 100, date: "2024-10-22", classId: "CS101" },
    { id: 5, studentId: 105, studentName: "Eva", type: "Quiz", score: 95, maxScore: 100, date: "2024-10-25", classId: "MATH201" },
  ]);

  const [teacherFeedback, setTeacherFeedback] = useLocalStorage("teacherFeedback", [
    { id: 1, studentId: 101, studentName: "Alice Student", category: "Academic", type: "Strength", text: "Great participation", date: "2024-10-20", classId: "CS101" },
  ]);

  const [attendance, setAttendance] = useLocalStorage("attendance", [
    { id: 1, studentId: 101, studentName: "Alice Student", date: "2024-10-20", status: "Present", classId: "CS101" },
    { id: 2, studentId: 102, studentName: "Bob Learner", date: "2024-10-20", status: "Absent", classId: "CS101" },
  ]);

  const [studentToTeacherFeedback, setStudentToTeacherFeedback] = useLocalStorage("studentToTeacherFeedback", [
    { id: 1, studentName: "Alice Student", teacherName: "Mr. Smith", rating: 5, category: "Teaching", text: "Clear explanations", date: "2024-10-22", classId: "CS101" },
  ]);

  const [darkMode, setDarkMode] = useLocalStorage("darkMode", false);
  const [selectedClass, setSelectedClass] = useLocalStorage("selectedClass", classes[0]?.id || "");

  function login(username, password) {
    const u = users.find((x) => x.username === username && x.password === password);
    if (u) {
      setCurrentUser(u);
      setIsAuthenticated(true);
      return { success: true, user: u };
    }
    return { success: false, message: "Invalid credentials" };
  }

  function logout() {
    setCurrentUser(null);
    setIsAuthenticated(false);
  }

  function register(username, password, name, role = "student") {
    if (users.find((x) => x.username === username)) return { success: false, message: "Username exists" };
    const newUser = { id: Date.now(), username, password, name, role };
    setUsers([...users, newUser]);
    if (role === "student") {
      setStudents([...students, { id: Date.now() + 1, name, email: `${username}@demo.local`, course: classes[0]?.id || "", grade: "N/A", age: 18 }]);
    }
    return { success: true };
  }

  const value = {
    users,
    currentUser,
    isAuthenticated,
    login,
    logout,
    register,
    classes,
    setClasses,
    students,
    setStudents,
    evaluations,
    setEvaluations,
    teacherFeedback,
    setTeacherFeedback,
    attendance,
    setAttendance,
    studentToTeacherFeedback,
    setStudentToTeacherFeedback,
    darkMode,
    setDarkMode,
    selectedClass,
    setSelectedClass,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}

/* ---------------------------
   Modal component
   --------------------------- */
function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal>
      <div className="modal card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="button ghost" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------------------
   Login page with image carousel
   --------------------------- */
function LoginPage() {
  const { login, register } = useApp();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: "", password: "", name: "", role: "student" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // carousel state
  const images = [
    "/backgrounds/login-1.jpg",
    "/backgrounds/login-2.jpg",
    "/backgrounds/login-3.jpg",
  ];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % images.length), 5000);
    return () => clearInterval(t);
  }, [images.length]);

  function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (isLogin) {
      const res = login(form.username, form.password);
      if (res.success) {
        navigate("/");
      } else {
        setError(res.message);
      }
    } else {
      if (!form.name) return setError("Please enter name");
      const res = register(form.username, form.password, form.name, form.role);
      if (!res.success) setError(res.message);
      else {
        setIsLogin(true);
        setForm({ username: "", password: "", name: "", role: "student" });
      }
    }
  }

  return (
    <div className="login-wrap">
      <style>{styles}</style>
      <div className="login-card">
        <div
          className="login-left"
          style={{
            backgroundImage: `url('${images[index]}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="login-overlay">
            <div style={{ textAlign: "center" }}>
              <div className="login-title">Student Evaluation System</div>
              <div className="login-sub">Manage students, evaluations, feedback & attendance</div>
            </div>
          </div>
          <div className="carousel-dots">
            {images.map((_, i) => (
              <div key={i} className={`dot ${i === index ? "active" : ""}`} onClick={() => setIndex(i)} />
            ))}
          </div>
        </div>

        <div className="login-right">
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>{isLogin ? "Sign in" : "Create account"}</h2>
              <div className="small">Demo: admin/admin123</div>
            </div>
            {error && <div style={{ color: "var(--danger)", marginTop: 8 }}>{error}</div>}
          </div>

          <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
            {!isLogin && (
              <input className="input" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            )}
            <input className="input" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <input type="password" className="input" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            {!isLogin && (
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button className="button" type="submit">{isLogin ? "Sign in" : "Register"}</button>
              <button type="button" className="button ghost" onClick={() => setIsLogin(!isLogin)}>
                {isLogin ? "Create account" : "Back to sign in"}
              </button>
            </div>
            <div className="small">By using this demo you accept that data is stored locally in your browser.</div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------
   Sidebar component
   --------------------------- */
function Sidebar({ active }) {
  const { currentUser, logout, setSelectedClass, classes } = useApp();
  return (
    <aside className="sidebar">
      <h2>Student Portal</h2>
      <div style={{ marginBottom: 6 }}>
        <div style={{ fontWeight: 800 }}>{currentUser?.name || "Guest"}</div>
        <div className="small">{currentUser?.role || "Not signed in"}</div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <Link to="/" className={`navlink ${active === "dashboard" ? "active" : ""}`}>🏠 Dashboard</Link>
        <Link to="/students" className={`navlink ${active === "students" ? "active" : ""}`}>👩‍🎓 Students</Link>
        <Link to="/evaluations" className={`navlink ${active === "evaluations" ? "active" : ""}`}>📄 Evaluations</Link>
        <Link to="/feedback" className={`navlink ${active === "feedback" ? "active" : ""}`}>⭐ Teacher Feedback</Link>
        <Link to="/attendance" className={`navlink ${active === "attendance" ? "active" : ""}`}>📅 Attendance</Link>
        <Link to="/student-feedback" className={`navlink ${active === "studentFeedback" ? "active" : ""}`}>✉️ Student → Teacher</Link>
      </nav>

      <div style={{ marginTop: 12 }}>
        <div className="small" style={{ marginBottom: 8 }}>Selected class</div>
        <select className="input" onChange={(e) => setSelectedClass(e.target.value)} defaultValue={classes[0]?.id || ""}>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div style={{ marginTop: "auto" }}>
        <button className="button ghost" onClick={logout} style={{ width: "100%" }}>
          <LogOut size={14} style={{ verticalAlign: "middle", marginRight: 8 }} /> Logout
        </button>
      </div>
    </aside>
  );
}

/* ---------------------------
   Dashboard with SVG chart
   --------------------------- */
function Dashboard() {
  const { students, evaluations, attendance, selectedClass, classes } = useApp();

  // choose students for selected class
  const classStudents = students.filter(s => !selectedClass || s.course === selectedClass);
  const classEvals = evaluations.filter(e => !selectedClass || e.classId === selectedClass);
  const classAttendance = attendance.filter(a => !selectedClass || a.classId === selectedClass);

  const avgScore = classEvals.length > 0
    ? (classEvals.reduce((acc, e) => acc + (e.score / e.maxScore) * 100, 0) / classEvals.length).toFixed(1)
    : 0;

  const presentCount = classAttendance.filter((a) => a.status === "Present").length;
  const attendanceRate = classAttendance.length ? ((presentCount / classAttendance.length) * 100).toFixed(1) : 0;

  // Build grade distribution based on latest evaluation per student (or average)
  const gradeBuckets = { "90-100": 0, "80-89": 0, "70-79": 0, "60-69": 0, "<60": 0 };
  const byStudent = {};
  classEvals.forEach(ev => {
    if (!byStudent[ev.studentId]) byStudent[ev.studentId] = [];
    byStudent[ev.studentId].push(ev);
  });

  // compute average percentage per student
  Object.keys(byStudent).forEach(sid => {
    const arr = byStudent[sid];
    const avg = arr.reduce((acc, e) => acc + (e.score / e.maxScore) * 100, 0) / arr.length;
    if (avg >= 90) gradeBuckets["90-100"]++;
    else if (avg >= 80) gradeBuckets["80-89"]++;
    else if (avg >= 70) gradeBuckets["70-79"]++;
    else if (avg >= 60) gradeBuckets["60-69"]++;
    else gradeBuckets["<60"]++;
  });

  // fallback - if no evaluations, classify by student's letter grade (approx)
  if (Object.values(gradeBuckets).reduce((a,b)=>a+b,0) === 0) {
    classStudents.forEach(s => {
      const g = (s.grade || "").toUpperCase();
      if (g.startsWith("A")) gradeBuckets["90-100"]++;
      else if (g.startsWith("B")) gradeBuckets["80-89"]++;
      else if (g.startsWith("C")) gradeBuckets["70-79"]++;
      else if (g.startsWith("D")) gradeBuckets["60-69"]++;
      else gradeBuckets["<60"]++;
    });
  }

  // Chart data
  const chartData = [
    { key: "90-100", label: "90-100", value: gradeBuckets["90-100"], color: "#10b981" },
    { key: "80-89", label: "80-89", value: gradeBuckets["80-89"], color: "#3b82f6" },
    { key: "70-79", label: "70-79", value: gradeBuckets["70-79"], color: "#f59e0b" },
    { key: "60-69", label: "60-69", value: gradeBuckets["60-69"], color: "#ef4444" },
    { key: "<60", label: "<60", value: gradeBuckets["<60"], color: "#6b7280" },
  ];

  return (
    <div>
      <div className="card" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>Dashboard</h2>
            <div className="small">Overview for {selectedClass || "all classes"}</div>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ textAlign: "right" }}>
              <div className="small">Average Score</div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{avgScore}%</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="small">Attendance Rate</div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{attendanceRate}%</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="small">Total Students</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{classStudents.length}</div>
        </div>
        <div className="card">
          <div className="small">Average Score</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{avgScore}%</div>
        </div>
        <div className="card">
          <div className="small">Evaluations</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{classEvals.length}</div>
        </div>
        <div className="card">
          <div className="small">Attendance Entries</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{classAttendance.length}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <h3 style={{ marginTop: 0 }}>Grade Distribution</h3>
        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ width: 360, height: 260 }}>
            <DonutChart data={chartData} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="small">Breakdown</div>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              {chartData.map(d => (
                <div key={d.key} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <div style={{ width: 14, height: 14, background: d.color, borderRadius: 4 }} />
                    <div style={{ fontWeight: 700 }}>{d.label}</div>
                  </div>
                  <div>{d.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent Evaluations</h3>
        <table className="table">
          <thead><tr><th>Student</th><th>Type</th><th>Score</th><th>Class</th><th>Date</th></tr></thead>
          <tbody>
            {classEvals.slice().reverse().slice(0, 8).map(ev => (
              <tr key={ev.id}>
                <td>{ev.studentName}</td>
                <td>{ev.type}</td>
                <td>{ev.score}/{ev.maxScore} ({((ev.score/ev.maxScore)*100).toFixed(1)}%)</td>
                <td>{ev.classId}</td>
                <td>{ev.date}</td>
              </tr>
            ))}
            {classEvals.length === 0 && <tr><td colSpan={5} className="small">No evaluations yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------
   DonutChart - pure SVG, no deps
   --------------------------- */
function DonutChart({ data, size = 240, inner = 70 }) {
  const total = data.reduce((acc, d) => acc + d.value, 0) || 1;
  const center = size / 2;
  const radius = size / 2 - 8;
  let cumulative = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Grade distribution donut chart">
      <defs>
        <filter id="shadow">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.08"/>
        </filter>
      </defs>
      <g transform={`translate(${center}, ${center})`} filter="url(#shadow)">
        {/* background circle */}
        <circle r={radius} fill="#fff" />
        {/* slices */}
        {data.map((d, idx) => {
          const startAngle = (cumulative / total) * Math.PI * 2;
          const sliceAngle = (d.value / total) * Math.PI * 2;
          const endAngle = startAngle + sliceAngle;
          cumulative += d.value;

          const x1 = Math.cos(startAngle) * radius;
          const y1 = Math.sin(startAngle) * radius;
          const x2 = Math.cos(endAngle) * radius;
          const y2 = Math.sin(endAngle) * radius;
          const large = sliceAngle > Math.PI ? 1 : 0;

          const path = `M ${Math.cos(startAngle)*(inner)} ${Math.sin(startAngle)*(inner)}
                        L ${x1} ${y1}
                        A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}
                        L ${Math.cos(endAngle)*(inner)} ${Math.sin(endAngle)*(inner)}
                        A ${inner} ${inner} 0 ${large} 0 ${Math.cos(startAngle)*(inner)} ${Math.sin(startAngle)*(inner)}
                        Z`;

          return <path key={d.key} d={path} fill={d.color} stroke="#fff" strokeWidth="1" />;
        })}
        {/* center circle */}
        <circle r={inner} fill="#fff" />
        <text x="0" y="-6" textAnchor="middle" style={{ fontSize: 18, fontWeight: 800 }}>{total}</text>
        <text x="0" y="16" textAnchor="middle" style={{ fontSize: 12, fill: "#6b7280" }}>students</text>
      </g>
    </svg>
  );
}

/* ---------------------------
   Students page
   --------------------------- */
function StudentsPage() {
  const { students, setStudents, teacherFeedback, studentToTeacherFeedback, attendance, setAttendance, classes, selectedClass, setSelectedClass } = useApp();
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: "", email: "", course: classes[0]?.id || "", grade: "", age: "" });

  function addStudent(e) {
    e.preventDefault();
    const id = Date.now();
    setStudents([...students, { ...newStudent, id }]);
    setNewStudent({ name: "", email: "", course: classes[0]?.id || "", grade: "", age: "" });
    setShowAdd(false);
  }

  function removeStudent(id) {
    if (!confirm("Delete this student?")) return;
    setStudents(students.filter((s) => s.id !== id));
  }

  const filtered = students.filter((s) => {
    if (selectedClass && s.course !== selectedClass) return false;
    return s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="card row" style={{ marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <input placeholder="Search students..." className="input" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="input" style={{ width: 180 }}>
            <option value="">All classes</option>
            {classes.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
          <button className="button" onClick={() => setShowAdd(true)}>+ Add Student</button>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Class</th><th>Grade</th><th>Action</th></tr></thead>
          <tbody>
            {filtered.map((s) => (
              <React.Fragment key={s.id}>
                <tr>
                  <td>{s.id}</td>
                  <td>{s.name}</td>
                  <td>{s.email}</td>
                  <td>{s.course}</td>
                  <td>{s.grade}</td>
                  <td className="actions">
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="button ghost" onClick={() => setExpanded(expanded === s.id ? null : s.id)}>{expanded === s.id ? "Hide" : "View"}</button>
                      <button className="button" style={{ background: "var(--danger)" }} onClick={() => removeStudent(s.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
                {expanded === s.id && (
                  <tr>
                    <td colSpan={6} style={{ background: "#fbfdff" }}>
                      <div style={{ display: "flex", gap: 18, padding: 12 }}>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ marginTop: 0 }}>Attendance history</h4>
                          {(attendance.filter((a) => a.studentId === s.id).length === 0) ? (
                            <div className="small">No attendance recorded</div>
                          ) : (
                            <ul>
                              {attendance.filter((a) => a.studentId === s.id).map((a) => <li key={a.id}>{a.date} — {a.status}</li>)}
                            </ul>
                          )}
                        </div>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ marginTop: 0 }}>Teacher feedback</h4>
                          {(teacherFeedback.filter((f) => f.studentId === s.id).length === 0) ? (
                            <div className="small">No feedback</div>
                          ) : (
                            <ul>
                              {teacherFeedback.filter((f) => f.studentId === s.id).map((f) => <li key={f.id}><b>{f.type}</b>: {f.text} <span className="small">({f.date})</span></li>)}
                            </ul>
                          )}
                        </div>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ marginTop: 0 }}>Student → Teacher feedback</h4>
                          {(studentToTeacherFeedback.filter((f) => f.studentName === s.name).length === 0) ? (
                            <div className="small">No student feedback</div>
                          ) : (
                            <ul>
                              {studentToTeacherFeedback.filter((f) => f.studentName === s.name).map((f) => <li key={f.id}><b>{f.teacherName}</b>: {f.text} <span className="small">({f.date})</span></li>)}
                            </ul>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {filtered.length === 0 && <tr><td colSpan={6} className="small">No students found</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Student">
        <form onSubmit={addStudent} style={{ display: "grid", gap: 8 }}>
          <input className="input" placeholder="Full name" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} required />
          <input className="input" placeholder="Email" value={newStudent.email} onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })} required />
          <select className="input" value={newStudent.course} onChange={(e) => setNewStudent({ ...newStudent, course: e.target.value })}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="input" placeholder="Grade" value={newStudent.grade} onChange={(e) => setNewStudent({ ...newStudent, grade: e.target.value })} />
          <input className="input" placeholder="Age" value={newStudent.age} onChange={(e) => setNewStudent({ ...newStudent, age: e.target.value })} />
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="button ghost" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="button" type="submit">Add</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------------------------
   Evaluations page
   --------------------------- */
function EvaluationsPage() {
  const { evaluations, setEvaluations, students, classes } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [newEval, setNewEval] = useState({ studentId: "", type: "", score: "", maxScore: 100, classId: classes[0]?.id || "" });

  function addEval(e) {
    e.preventDefault();
    const st = students.find((s) => s.id === parseInt(newEval.studentId));
    if (!st) return alert("Pick a student");
    setEvaluations([...evaluations, { ...newEval, id: Date.now(), studentName: st.name, score: parseInt(newEval.score), maxScore: parseInt(newEval.maxScore), studentId: parseInt(newEval.studentId) }]);
    setShowAdd(false);
    setNewEval({ studentId: "", type: "", score: "", maxScore: 100, classId: classes[0]?.id || "" });
  }

  function removeEval(id) {
    if (!confirm("Delete evaluation?")) return;
    setEvaluations(evaluations.filter((e) => e.id !== id));
  }

  return (
    <div>
      <div className="card row" style={{ marginBottom: 12 }}>
        <div className="col">
          <h3 style={{ margin: 0 }}>Evaluations</h3>
          <div className="small">Create and manage evaluations</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="button" onClick={() => setShowAdd(true)}>+ Add Evaluation</button>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>Student</th><th>Type</th><th>Score</th><th>Class</th><th>When</th><th></th></tr></thead>
          <tbody>
            {evaluations.map((ev) => (
              <tr key={ev.id}>
                <td>{ev.studentName}</td>
                <td>{ev.type}</td>
                <td>{ev.score}/{ev.maxScore} ({((ev.score/ev.maxScore)*100).toFixed(1)}%)</td>
                <td>{ev.classId}</td>
                <td>{ev.date || ""}</td>
                <td><button className="button" style={{ background: "var(--danger)" }} onClick={() => removeEval(ev.id)}>Delete</button></td>
              </tr>
            ))}
            {evaluations.length === 0 && <tr><td colSpan={6} className="small">No evaluations</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Evaluation">
        <form onSubmit={addEval} style={{ display: "grid", gap: 8 }}>
          <select className="input" value={newEval.studentId} onChange={(e) => setNewEval({ ...newEval, studentId: e.target.value })} required>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input className="input" placeholder="Type (Midterm, Quiz...)" value={newEval.type} onChange={(e) => setNewEval({ ...newEval, type: e.target.value })} required />
          <div style={{ display: "flex", gap: 8 }}>
            <input className="input" placeholder="Score" value={newEval.score} onChange={(e) => setNewEval({ ...newEval, score: e.target.value })} required />
            <input className="input" placeholder="Max score" value={newEval.maxScore} onChange={(e) => setNewEval({ ...newEval, maxScore: e.target.value })} required />
          </div>
          <select className="input" value={newEval.classId} onChange={(e) => setNewEval({ ...newEval, classId: e.target.value })}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="button ghost" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="button" type="submit">Add</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------------------------
   Teacher Feedback page
   --------------------------- */
function TeacherFeedbackPage() {
  const { teacherFeedback, setTeacherFeedback, students, classes } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ studentId: "", type: "Strength", category: "", text: "", classId: classes[0]?.id || "" });

  function add() {
    if (!form.studentId || !form.text) return alert("fill fields");
    const st = students.find((s) => s.id === parseInt(form.studentId));
    setTeacherFeedback([...teacherFeedback, { ...form, id: Date.now(), studentName: st?.name || "", studentId: parseInt(form.studentId), date: new Date().toISOString().split("T")[0] }]);
    setShowAdd(false);
    setForm({ studentId: "", type: "Strength", category: "", text: "", classId: classes[0]?.id || "" });
  }

  function remove(id) {
    if (!confirm("Delete feedback?")) return;
    setTeacherFeedback(teacherFeedback.filter((f) => f.id !== id));
  }

  return (
    <div>
      <div className="card row" style={{ marginBottom: 12 }}>
        <div className="col">
          <h3 style={{ margin: 0 }}>Teacher Feedback</h3>
          <div className="small">Add teacher's feedback for students</div>
        </div>
        <div>
          <button className="button" onClick={() => setShowAdd(true)}>+ Add</button>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>Student</th><th>Type</th><th>Category</th><th>Text</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {teacherFeedback.map((f) => (
              <tr key={f.id}>
                <td>{f.studentName}</td>
                <td>{f.type}</td>
                <td>{f.category}</td>
                <td>{f.text}</td>
                <td>{f.date}</td>
                <td><button className="button" style={{ background: "var(--danger)" }} onClick={() => remove(f.id)}>Delete</button></td>
              </tr>
            ))}
            {teacherFeedback.length === 0 && <tr><td colSpan={6} className="small">No teacher feedback</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Teacher Feedback">
        <div style={{ display: "grid", gap: 8 }}>
          <select className="input" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="Strength">Strength</option>
            <option value="Area for Improvement">Area for Improvement</option>
          </select>
          <input className="input" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <textarea className="input" placeholder="Feedback text" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="button ghost" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="button" onClick={add}>Add</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------------------
   Attendance page
   --------------------------- */
function AttendancePage() {
  const { attendance, setAttendance, students, classes } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ studentId: "", date: new Date().toISOString().split("T")[0], status: "Present", classId: classes[0]?.id || "" });

  function add(e) {
    e.preventDefault();
    const st = students.find((s) => s.id === parseInt(form.studentId));
    if (!st) return alert("Pick student");
    setAttendance([...attendance, { ...form, id: Date.now(), studentId: parseInt(form.studentId), studentName: st.name }]);
    setShowAdd(false);
    setForm({ studentId: "", date: new Date().toISOString().split("T")[0], status: "Present", classId: classes[0]?.id || "" });
  }

  function remove(id) {
    if (!confirm("Delete record?")) return;
    setAttendance(attendance.filter((a) => a.id !== id));
  }

  return (
    <div>
      <div className="card row" style={{ marginBottom: 12 }}>
        <div className="col">
          <h3 style={{ margin: 0 }}>Attendance</h3>
          <div className="small">Record student attendance</div>
        </div>
        <div>
          <button className="button" onClick={() => setShowAdd(true)}>+ Record</button>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>Student</th><th>Date</th><th>Status</th><th>Class</th><th></th></tr></thead>
          <tbody>
            {attendance.map((a) => (
              <tr key={a.id}>
                <td>{a.studentName}</td>
                <td>{a.date}</td>
                <td>{a.status}</td>
                <td>{a.classId}</td>
                <td><button className="button" style={{ background: "var(--danger)" }} onClick={() => remove(a.id)}>Delete</button></td>
              </tr>
            ))}
            {attendance.length === 0 && <tr><td colSpan={5} className="small">No attendance records</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Record Attendance">
        <form onSubmit={add} style={{ display: "grid", gap: 8 }}>
          <select className="input" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
          </select>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="button ghost" type="button" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="button" type="submit">Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------------------------
   Student -> Teacher page
   --------------------------- */
function StudentToTeacherPage() {
  const { studentToTeacherFeedback, setStudentToTeacherFeedback, classes } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ studentName: "", teacherName: "", rating: 5, category: "", text: "", classId: classes[0]?.id || "" });

  function add(e) {
    e.preventDefault();
    if (!form.studentName || !form.teacherName || !form.text) return alert("Fill required");
    setStudentToTeacherFeedback([...studentToTeacherFeedback, { ...form, id: Date.now(), date: new Date().toISOString().split("T")[0] }]);
    setShowAdd(false);
    setForm({ studentName: "", teacherName: "", rating: 5, category: "", text: "", classId: classes[0]?.id || "" });
  }

  function remove(id) {
    if (!confirm("Delete?")) return;
    setStudentToTeacherFeedback(studentToTeacherFeedback.filter((f) => f.id !== id));
  }

  return (
    <div>
      <div className="card row" style={{ marginBottom: 12 }}>
        <div className="col">
          <h3 style={{ margin: 0 }}>Student → Teacher Feedback</h3>
          <div className="small">Students can give feedback to teachers</div>
        </div>
        <div>
          <button className="button" onClick={() => setShowAdd(true)}>+ Submit</button>
        </div>
      </div>

      <div className="card">
        {studentToTeacherFeedback.length === 0 ? <div className="small">No feedback yet</div> : studentToTeacherFeedback.map((f) => (
          <div key={f.id} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div><b>{f.studentName}</b> → {f.teacherName} <span className="small">({f.date})</span></div>
              <div><span className="badge">{f.rating}★</span></div>
            </div>
            <div className="small">{f.category}</div>
            <div>{f.text}</div>
            <div style={{ textAlign: "right", marginTop: 6 }}>
              <button className="button" style={{ background: "var(--danger)" }} onClick={() => remove(f.id)}>Delete</button>
            </div>
            <hr />
          </div>
        ))}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Student Feedback to Teacher">
        <form onSubmit={add} style={{ display: "grid", gap: 8 }}>
          <input className="input" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="Your name" required />
          <input className="input" value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} placeholder="Teacher name" required />
          <select className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: parseInt(e.target.value) })}>
            <option value={5}>5 - Excellent</option>
            <option value={4}>4 - Very Good</option>
            <option value={3}>3 - Good</option>
            <option value={2}>2 - Fair</option>
            <option value={1}>1 - Poor</option>
          </select>
          <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category (Teaching Quality...)" />
          <textarea className="input" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="Feedback text" required />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="button ghost" type="button" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="button" type="submit">Submit</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------------------------
   ProtectedRoute wrapper
   --------------------------- */
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) return <Navigate to="/login" />;
  return children;
}

/* ---------------------------
   App shell and routing
   --------------------------- */
function AppShell() {
  const { isAuthenticated, darkMode, setDarkMode } = useApp();
  const [active, setActive] = useState("dashboard");

  useEffect(() => {
    function updateActive() {
      const path = window.location.pathname;
      if (path === "/") setActive("dashboard");
      else setActive(path.replace("/", ""));
    }
    updateActive();
    window.addEventListener("popstate", updateActive);
    return () => window.removeEventListener("popstate", updateActive);
  }, []);

  return (
    <div className="app" style={{ background: darkMode ? "#071427" : undefined, color: darkMode ? "#e6eef8" : undefined }}>
      <style>{styles}</style>
      <Sidebar active={active} />
      <main className="main">
        <div className="topbar card" style={{ marginBottom: 12 }}>
          <div>
            <div className="small">Student Evaluation System</div>
            <div style={{ fontWeight: 800 }}>Welcome</div>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <label className="small" style={{ alignSelf: "center" }}>Dark</label>
            <input type="checkbox" checked={darkMode} onChange={() => setDarkMode(!darkMode)} />
          </div>
        </div>

        <Routes>
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/students" element={<ProtectedRoute><StudentsPage /></ProtectedRoute>} />
          <Route path="/evaluations" element={<ProtectedRoute><EvaluationsPage /></ProtectedRoute>} />
          <Route path="/feedback" element={<ProtectedRoute><TeacherFeedbackPage /></ProtectedRoute>} />
          <Route path="/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
          <Route path="/student-feedback" element={<ProtectedRoute><StudentToTeacherPage /></ProtectedRoute>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<div className="card">Page not found</div>} />
        </Routes>
      </main>
    </div>
  );
}

/* ---------------------------
   App root
   --------------------------- */
export default function App() {
  return (
    <AppProvider>
      <Router>
        <AppShell />
      </Router>
    </AppProvider>
  );
}
