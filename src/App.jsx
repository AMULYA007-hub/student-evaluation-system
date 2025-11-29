// src/App.js
import React, { useEffect, useState, useMemo, createContext, useContext } from "react";
import ReactDOM from "react-dom/client";

/* ----------------------------------------------------------------------
  Student Evaluation Admin Panel - Single file App.js
  - Tabs: Dashboard / Students / Evaluations / Attendance / Teacher Feedback / Courses
  - Sidebar + Topbar
  - Hash-based routing (URL hash shows active tab)
  - Role-based access: teacher (modify), student (read-only)
  - Multi-course registration per student
  - Attendance per student (history + stats)
  - Teacher feedback per student
  - LocalStorage persistence
  - Export to JSON / CSV
------------------------------------------------------------------------ */

/* -------------------- useLocalStorage hook -------------------- */
const useLocalStorage = (key, initialValue) => {
  const [state, setState] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initialValue;
    } catch (e) {
      console.warn("localStorage read error", e);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn("localStorage write error", e);
    }
  }, [key, state]);

  return [state, setState];
};

/* -------------------- App Context -------------------- */
const AppContext = createContext(null);
const AppProvider = ({ children }) => {
  // Demo data (stable ids)
  const initialUsers = [
    { id: 1, username: "teacher", password: "teacher123", role: "teacher", name: "Dr. Smith" },
    { id: 2, username: "student", password: "student123", role: "student", name: "Alice Student" }
  ];

  const initialCourses = [
    { id: "CS101", name: "Computer Science 101" },
    { id: "MATH201", name: "Mathematics 201" },
    { id: "PHY301", name: "Physics 301" }
  ];

  // a few initial students
  const initialStudents = [
    { id: 1001, name: "Alice Student", roll: "R1001", department: "CSE", year: "2", courses: ["CS101","PHY301"], userId:2 },
    { id: 1002, name: "Bob Elliott", roll: "R1002", department: "Math", year: "1", courses: ["MATH201"] },
    { id: 1003, name: "Cathy Li", roll: "R1003", department: "CSE", year: "3", courses: ["CS101","MATH201"] }
  ];

  const initialAttendance = [
    { id: 1, studentId: 1001, date: "2025-11-01", status: "Present", courseId: "CS101" },
    { id: 2, studentId: 1001, date: "2025-11-02", status: "Absent", courseId: "CS101" },
    { id: 3, studentId: 1002, date: "2025-11-02", status: "Present", courseId: "MATH201" }
  ];

  const initialFeedback = [
    { id: 1, studentId: 1001, teacher: "Dr. Smith", courseId: "CS101", category: "Academic", text: "Strong algorithms skills", date: "2025-11-10" }
  ];

  const [users, setUsers] = useLocalStorage("ses_users", initialUsers);
  const [currentUser, setCurrentUser] = useLocalStorage("ses_currentUser", null);

  const [courses, setCourses] = useLocalStorage("ses_courses", initialCourses);
  const [students, setStudents] = useLocalStorage("ses_students", initialStudents);
  const [attendance, setAttendance] = useLocalStorage("ses_attendance", initialAttendance);
  const [feedback, setFeedback] = useLocalStorage("ses_feedback", initialFeedback);

  // Auth helpers
  const login = (username, password) => {
    const u = users.find((x) => x.username === username && x.password === password);
    if (!u) return { success: false, message: "Invalid credentials" };
    setCurrentUser(u);
    return { success: true, user: u };
  };

  const logout = () => setCurrentUser(null);

  const value = {
    users, setUsers,
    currentUser, setCurrentUser, login, logout,
    courses, setCourses,
    students, setStudents,
    attendance, setAttendance,
    feedback, setFeedback
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};

/* -------------------- Small UI primitives -------------------- */
const Icon = ({ children }) => <span style={{marginRight:8}}>{children}</span>;

const Button = ({ children, onClick, className = "", title = "", disabled = false }) => (
  <button title={title} onClick={onClick} disabled={disabled} className={`btn ${className}`}>{children}</button>
);

/* -------------------- Hash routing helper -------------------- */
const TABS = ["dashboard","students","evaluations","attendance","teacherFeedback","courses"];
const getTabFromHash = () => {
  const hash = window.location.hash.replace("#","") || "dashboard";
  return TABS.includes(hash) ? hash : "dashboard";
};

/* -------------------- Login Page -------------------- */
const LoginPage = () => {
  const { login } = useApp();
  const [username, setUsername] = useState("teacher");
  const [password, setPassword] = useState("teacher123");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    setError("");
    const res = login(username.trim(), password);
    if (!res.success) setError(res.message);
  };

  return (
    <div className="center-screen">
      <div className="card auth-card">
        <h2>Sign In</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={submit} className="form">
          <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} /></label>
          <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
          <div style={{display:'flex', gap:8}}>
            <Button className="primary" onClick={submit} title="Login">Login</Button>
            <Button onClick={()=>{setUsername("student"); setPassword("student123");}}>Use Student Demo</Button>
          </div>
          <p className="muted">Demo accounts: teacher/teacher123 (edit), student/student123 (view)</p>
        </form>
      </div>
    </div>
  );
};

/* -------------------- Generic Modal -------------------- */
const Modal = ({ title, children, onClose }) => {
  useEffect(()=> {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return ()=> window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

/* -------------------- Student Detail (shows courses, attendance, feedback) -------------------- */
const StudentDetail = ({ studentId, onClose }) => {
  const { students, attendance, feedback, courses } = useApp();
  const student = students.find(s => s.id === studentId);
  if (!student) return null;

  const studentAttendance = attendance.filter(a => a.studentId === studentId).sort((a,b)=> b.date.localeCompare(a.date));
  const total = studentAttendance.length;
  const present = studentAttendance.filter(a => a.status === "Present").length;
  const attendancePct = total ? ((present/total)*100).toFixed(1) : "0.0";

  const studentFeedback = feedback.filter(f => f.studentId === studentId).sort((a,b)=> b.date.localeCompare(a.date));

  return (
    <Modal title={`Student: ${student.name}`} onClose={onClose}>
      <div style={{display:'grid', gap:8}}>
        <div><b>Roll:</b> {student.roll}</div>
        <div><b>Department:</b> {student.department}</div>
        <div><b>Year:</b> {student.year}</div>
        <div><b>Courses:</b> {student.courses.map(cid => courses.find(c=>c.id===cid)?.name || cid).join(", ")}</div>

        <hr />

        <h4>Attendance — {present}/{total} ({attendancePct}%)</h4>
        <div className="att-list">
          {studentAttendance.length ? studentAttendance.map(a => (
            <div key={a.id} className="att-row">
              <div style={{width:120}}>{a.date}</div>
              <div style={{width:120}}>{a.courseId}</div>
              <div className={`tag ${a.status==="Present" ? "green" : a.status==="Absent" ? "red" : "yellow"}`}>{a.status}</div>
            </div>
          )) : <div className="muted">No attendance recorded</div>}
        </div>

        <hr />

        <h4>Teacher Feedback ({studentFeedback.length})</h4>
        <div className="feedback-list">
          {studentFeedback.length ? studentFeedback.map(f => (
            <div key={f.id} className="feedback-item">
              <div className="meta">{f.teacher} • {f.date} • {f.courseId || "—"}</div>
              <div>{f.text}</div>
            </div>
          )) : <div className="muted">No feedback</div>}
        </div>
      </div>
    </Modal>
  );
};

/* -------------------- Add/Edit Forms -------------------- */
const AddStudentForm = ({ initial = null, onSave, onCancel }) => {
  const { courses } = useApp();
  const [name, setName] = useState(initial?.name || "");
  const [roll, setRoll] = useState(initial?.roll || "");
  const [department, setDepartment] = useState(initial?.department || "");
  const [year, setYear] = useState(initial?.year || "");
  const [selectedCourses, setSelectedCourses] = useState(initial?.courses || []);

  const toggleCourse = (id) => {
    setSelectedCourses(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]);
  };

  const submit = () => {
    if (!name.trim() || !roll.trim()) return alert("Name and Roll are required");
    const payload = {
      id: initial?.id || Date.now(),
      name: name.trim(),
      roll: roll.trim(),
      department: department.trim(),
      year: year.trim() || "1",
      courses: selectedCourses
    };
    onSave(payload);
  };

  return (
    <div className="form-grid">
      <label>Name<input value={name} onChange={e=>setName(e.target.value)} /></label>
      <label>Roll<input value={roll} onChange={e=>setRoll(e.target.value)} /></label>
      <label>Department<input value={department} onChange={e=>setDepartment(e.target.value)} /></label>
      <label>Year<input value={year} onChange={e=>setYear(e.target.value)} /></label>

      <div style={{gridColumn:'1/-1'}}>
        <div style={{marginBottom:8}}><b>Select courses</b></div>
        <div className="courses-grid">
          {courses.map(c => (
            <label key={c.id} className="course-chip">
              <input type="checkbox" checked={selectedCourses.includes(c.id)} onChange={()=>toggleCourse(c.id)} /> {c.name}
            </label>
          ))}
        </div>
      </div>

      <div style={{gridColumn:'1/-1', display:'flex', gap:8, marginTop:8}}>
        <Button className="primary" onClick={submit}>Save</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
};

const AddEvaluationForm = ({ onSave, onCancel }) => {
  const { students, courses } = useApp();
  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [courseId, setCourseId] = useState(courses[0]?.id || "");
  const [type, setType] = useState("Midterm");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [comments, setComments] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const submit = () => {
    if (!studentId || !score) return alert("Select student and enter score");
    onSave({
      id: Date.now(),
      studentId: Number(studentId),
      courseId,
      type,
      score: Number(score),
      maxScore: Number(maxScore),
      comments,
      date
    });
  };

  return (
    <div className="form-grid">
      <label>Student
        <select value={studentId} onChange={e=>setStudentId(e.target.value)}>
          <option value="">--select--</option>
          {students.map(s=> <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>

      <label>Course
        <select value={courseId} onChange={e=>setCourseId(e.target.value)}>
          {courses.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      <label>Type<input value={type} onChange={e=>setType(e.target.value)} /></label>
      <label>Score<input type="number" value={score} onChange={e=>setScore(e.target.value)} /></label>
      <label>Max Score<input type="number" value={maxScore} onChange={e=>setMaxScore(e.target.value)} /></label>
      <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
      <label style={{gridColumn:'1/-1'}}>Comments<textarea value={comments} onChange={e=>setComments(e.target.value)} /></label>

      <div style={{gridColumn:'1/-1', display:'flex', gap:8}}>
        <Button className="primary" onClick={submit}>Add Evaluation</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
};

const AddAttendanceForm = ({ onSave, onCancel }) => {
  const { students, courses } = useApp();
  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [courseId, setCourseId] = useState(courses[0]?.id || "");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState("Present");

  const submit = () => {
    if (!studentId) return alert("Select student");
    onSave({ id: Date.now(), studentId: Number(studentId), courseId, date, status });
  };

  return (
    <div className="form-grid">
      <label>Student
        <select value={studentId} onChange={e=>setStudentId(e.target.value)}>
          <option value="">--select--</option>
          {students.map(s=> <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>

      <label>Course
        <select value={courseId} onChange={e=>setCourseId(e.target.value)}>
          {courses.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
      <label>Status
        <select value={status} onChange={e=>setStatus(e.target.value)}>
          <option>Present</option>
          <option>Absent</option>
          <option>Late</option>
        </select>
      </label>

      <div style={{gridColumn:'1/-1', display:'flex', gap:8}}>
        <Button className="primary" onClick={submit}>Record</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
};

const AddFeedbackForm = ({ onSave, onCancel }) => {
  const { students, courses, currentUser } = useApp();
  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [courseId, setCourseId] = useState("");
  const [category, setCategory] = useState("Academic");
  const [text, setText] = useState("");
  const date = new Date().toISOString().split("T")[0];

  const submit = () => {
    if (!studentId || !text.trim()) return alert("Select student and add feedback");
    onSave({ id: Date.now(), studentId: Number(studentId), teacher: currentUser?.name || "Teacher", courseId, category, text: text.trim(), date });
  };

  return (
    <div className="form-grid">
      <label>Student
        <select value={studentId} onChange={e=>setStudentId(e.target.value)}>
          <option value="">--select--</option>
          {students.map(s=> <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>

      <label>Course (optional)
        <select value={courseId} onChange={e=>setCourseId(e.target.value)}>
          <option value="">(none)</option>
          {courses.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      <label>Category<input value={category} onChange={e=>setCategory(e.target.value)} /></label>
      <label style={{gridColumn:'1/-1'}}>Feedback<textarea value={text} onChange={e=>setText(e.target.value)} /></label>

      <div style={{gridColumn:'1/-1', display:'flex', gap:8}}>
        <Button className="primary" onClick={submit}>Add Feedback</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
};

/* -------------------- CSV / JSON Export helpers -------------------- */
const downloadJSON = (obj, filename="export.json") => {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
};

const arrayToCSV = (arr, columns) => {
  const header = columns.join(",");
  const rows = arr.map(item => columns.map(col => {
    const v = item[col] ?? "";
    // escape
    const s = String(v).replace(/"/g, '""');
    return `"${s}"`;
  }).join(","));
  return [header, ...rows].join("\n");
};

const downloadCSV = (arr, columns, filename="export.csv") => {
  const csv = arrayToCSV(arr, columns);
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
};

/* -------------------- Main Dashboard Component -------------------- */
const DashboardUI = () => {
  const { currentUser, logout, students, setStudents, attendance, setAttendance, feedback, setFeedback, courses, setCourses } = useApp();
  const [tab, setTab] = useState(getTabFromHash());
  const [query, setQuery] = useState("");
  const [darkMode, setDarkMode] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ses_dark")) || false; } catch { return false; }
  });

  useEffect(()=> {
    const onHash = () => setTab(getTabFromHash());
    window.addEventListener("hashchange", onHash);
    return ()=> window.removeEventListener("hashchange", onHash);
  },[]);

  useEffect(()=> {
    localStorage.setItem("ses_dark", JSON.stringify(darkMode));
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark"); else root.classList.remove("dark");
  }, [darkMode]);

  // modals & selected
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showEditStudent, setShowEditStudent] = useState(null); // student id
  const [showAddEval, setShowAddEval] = useState(false);
  const [showAddAttendance, setShowAddAttendance] = useState(false);
  const [showAddFeedback, setShowAddFeedback] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const canEdit = currentUser?.role === "teacher";

  // CRUD operations
  const addStudent = (s) => setStudents(prev => [...prev, s]);
  const updateStudent = (s) => setStudents(prev => prev.map(x => x.id === s.id ? s : x));
  const deleteStudent = (id) => {
    if (!canEdit) return alert("Only teacher can delete");
    if (!window.confirm("Delete student and related data?")) return;
    setStudents(prev => prev.filter(x=>x.id !== id));
    setAttendance(prev => prev.filter(a=>a.studentId !== id));
    setFeedback(prev => prev.filter(f=>f.studentId !== id));
  };

  const addEvaluation = (e) => {
    // evaluations can be stored in feedback with type 'evaluation' OR in a separate store.
    // For simplicity we push into feedback with category 'Evaluation'.
    setFeedback(prev => [...prev, { ...e, id: Date.now(), teacher: currentUser?.name || "Teacher", date: e.date || new Date().toISOString().split("T")[0] }]);
  };

  const recordAttendance = (a) => setAttendance(prev => [...prev, a]);
  const addFeedback = (f) => setFeedback(prev => [...prev, f]);

  // filtered students for table
  const filteredStudents = useMemo(()=> students.filter(s =>
    !query ? true : `${s.name} ${s.roll}`.toLowerCase().includes(query.toLowerCase())
  ), [students, query]);

  // export handlers
  const exportAllJSON = () => {
    const data = { students, attendance, feedback, courses };
    downloadJSON(data, `ses-export-${new Date().toISOString().split("T")[0]}.json`);
  };

  const exportStudentsCSV = () => {
    // flatten students: courses to semicolon separated
    const arr = students.map(s => ({
      id: s.id, name: s.name, roll: s.roll, department: s.department, year: s.year, courses: (s.courses||[]).join(";")
    }));
    downloadCSV(arr, ["id","name","roll","department","year","courses"], "students.csv");
  };

  // UI render
  return (
    <div className={`app-root ${darkMode ? "dark" : ""}`}>
      <div className="topbar">
        <div className="brand">Student Evaluation System</div>

        <div className="top-actions">
          <input className="search" placeholder="Search students (name/roll)" value={query} onChange={e=>setQuery(e.target.value)} />
          <Button onClick={()=>{ window.location.hash = "dashboard"; setTab("dashboard"); }}>🏠 Dashboard</Button>
          <Button onClick={()=>{ window.location.hash = "students"; setTab("students"); }}>👥 Students</Button>
          <Button onClick={()=>{ window.location.hash = "evaluations"; setTab("evaluations"); }}>📝 Evaluations</Button>
          <Button onClick={()=>{ window.location.hash = "attendance"; setTab("attendance"); }}>📅 Attendance</Button>
          <Button onClick={()=>{ window.location.hash = "teacherFeedback"; setTab("teacherFeedback"); }}>⭐ Feedback</Button>
          <Button onClick={()=>{ window.location.hash = "courses"; setTab("courses"); }}>📚 Courses</Button>

          <Button onClick={() => setDarkMode(!darkMode)} title="Toggle dark mode">{darkMode ? "🌙" : "☀️"}</Button>

          <div className="user-info">
            <div>{currentUser?.name} ({currentUser?.role})</div>
            <Button onClick={logout}>Logout</Button>
          </div>
        </div>
      </div>

      <div className="layout">
        <aside className="left-sidebar">
          <div className="side-block">
            <h4>Actions</h4>
            <Button className="primary" onClick={() => { if (!canEdit) return alert("Only teacher can add students"); setShowAddStudent(true); }}>➕ Add Student</Button>
            <Button onClick={() => { if (!canEdit) return alert("Only teacher can record attendance"); setShowAddAttendance(true); }}>➕ Record Attendance</Button>
            <Button onClick={() => { if (!canEdit) return alert("Only teacher can add feedback"); setShowAddFeedback(true); }}>➕ Add Feedback</Button>
            <hr />
            <Button onClick={exportAllJSON}>⬇️ Export All (JSON)</Button>
            <Button onClick={exportStudentsCSV}>⬇️ Students CSV</Button>
          </div>

          <div className="side-block">
            <h4>Quick Stats</h4>
            <div>Total Students: <b>{students.length}</b></div>
            <div>Total Attendance Records: <b>{attendance.length}</b></div>
            <div>Total Feedback: <b>{feedback.length}</b></div>
            <div>Total Courses: <b>{courses.length}</b></div>
          </div>
        </aside>

        <main className="main-content">
          {tab === "dashboard" && (
            <div>
              <h2>Dashboard</h2>
              <div className="grid-cards">
                <div className="card">Students<br/><b>{students.length}</b></div>
                <div className="card">Attendance Records<br/><b>{attendance.length}</b></div>
                <div className="card">Feedback Items<br/><b>{feedback.length}</b></div>
                <div className="card">Courses<br/><b>{courses.length}</b></div>
              </div>
              <div style={{marginTop:12}}>
                <h3>Latest Feedback</h3>
                <div className="table small">
                  <div className="row head"><div>Date</div><div>Student</div><div>Course</div><div>Teacher</div><div>Text</div></div>
                  {feedback.slice(-6).reverse().map(f => {
                    const s = students.find(x=>x.id===f.studentId);
                    return <div className="row" key={f.id}><div>{f.date}</div><div>{s?.name||'—'}</div><div>{f.courseId||'—'}</div><div>{f.teacher}</div><div>{f.text}</div></div>
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "students" && (
            <div>
              <h2>Students</h2>
              <div className="table">
                <div className="row head"><div>Name</div><div>Roll</div><div>Dept</div><div>Year</div><div>Courses</div><div>Attendance %</div><div>Feedback</div><div>Actions</div></div>
                {filteredStudents.map(s => {
                  const stuAtt = attendance.filter(a => a.studentId === s.id);
                  const tot = stuAtt.length;
                  const pres = stuAtt.filter(a => a.status === "Present").length;
                  const pct = tot ? Math.round((pres/tot)*100) : 0;
                  const stuFbCount = feedback.filter(f => f.studentId === s.id).length;
                  return (
                    <div className="row" key={s.id}>
                      <div>{s.name}</div>
                      <div>{s.roll}</div>
                      <div>{s.department}</div>
                      <div>{s.year}</div>
                      <div>{(s.courses||[]).map(cid=> courses.find(c=>c.id===cid)?.name || cid).join(", ")}</div>
                      <div>{pct}%</div>
                      <div>{stuFbCount}</div>
                      <div>
                        <Button onClick={()=>setSelectedStudent(s.id)} className="small">View</Button>
                        {canEdit && <Button className="small" onClick={()=>setShowEditStudent(s.id)}>Edit</Button>}
                        {canEdit && <Button className="small danger" onClick={()=>deleteStudent(s.id)}>Delete</Button>}
                      </div>
                    </div>
                  );
                })}
                {filteredStudents.length===0 && <div className="muted">No students found</div>}
              </div>
            </div>
          )}

          {tab === "evaluations" && (
            <div>
              <h2>Evaluations (as Feedback entries)</h2>
              <div className="muted">Note: Evaluations are stored under feedback with 'category' (e.g., 'Evaluation'). Use Add Feedback to add evaluation-type entries.</div>
              <div className="table">
                <div className="row head"><div>Date</div><div>Student</div><div>Course</div><div>Teacher</div><div>Category</div><div>Text</div></div>
                {feedback.map(f => {
                  const s = students.find(x=>x.id===f.studentId);
                  return <div className="row" key={f.id}><div>{f.date}</div><div>{s?.name||'—'}</div><div>{f.courseId||'—'}</div><div>{f.teacher}</div><div>{f.category||'—'}</div><div>{f.text}</div></div>
                })}
                {feedback.length===0 && <div className="muted">No feedback/evaluations</div>}
              </div>
            </div>
          )}

          {tab === "attendance" && (
            <div>
              <h2>Attendance</h2>
              <div className="table">
                <div className="row head"><div>Date</div><div>Student</div><div>Course</div><div>Status</div></div>
                {attendance.map(a => {
                  const s = students.find(x=>x.id===a.studentId);
                  return <div className="row" key={a.id}><div>{a.date}</div><div>{s?.name||'—'}</div><div>{a.courseId}</div><div>{a.status}</div></div>
                })}
                {attendance.length===0 && <div className="muted">No attendance records</div>}
              </div>
            </div>
          )}

          {tab === "teacherFeedback" && (
            <div>
              <h2>Teacher Feedback</h2>
              <div className="table">
                <div className="row head"><div>Date</div><div>Student</div><div>Course</div><div>Teacher</div><div>Category</div><div>Text</div></div>
                {feedback.length ? feedback.map(f => {
                  const s = students.find(x=>x.id===f.studentId);
                  return <div className="row" key={f.id}><div>{f.date}</div><div>{s?.name||'—'}</div><div>{f.courseId||'—'}</div><div>{f.teacher}</div><div>{f.category||'—'}</div><div>{f.text}</div></div>
                }) : <div className="muted">No feedback yet</div>}
              </div>
            </div>
          )}

          {tab === "courses" && (
            <div>
              <h2>Courses</h2>
              <div className="table small">
                <div className="row head"><div>ID</div><div>Name</div></div>
                {courses.map(c => <div className="row" key={c.id}><div>{c.id}</div><div>{c.name}</div></div>)}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Modals */}
      {showAddStudent && <Modal title="Add Student" onClose={()=>setShowAddStudent(false)}><AddStudentForm onSave={(s)=>{addStudent(s); setShowAddStudent(false);}} onCancel={()=>setShowAddStudent(false)} /></Modal>}
      {showEditStudent && <Modal title="Edit Student" onClose={()=>setShowEditStudent(null)}><AddStudentForm initial={students.find(x=>x.id===showEditStudent)} onSave={(s)=>{updateStudent(s); setShowEditStudent(null);}} onCancel={()=>setShowEditStudent(null)} /></Modal>}

      {showAddEval && <Modal title="Add Evaluation" onClose={()=>setShowAddEval(false)}><AddEvaluationForm onSave={(e)=>{addEvaluation(e); setShowAddEval(false);}} onCancel={()=>setShowAddEval(false)} /></Modal>}
      {showAddAttendance && <Modal title="Record Attendance" onClose={()=>setShowAddAttendance(false)}><AddAttendanceForm onSave={(a)=>{recordAttendance(a); setShowAddAttendance(false);}} onCancel={()=>setShowAddAttendance(false)} /></Modal>}
      {showAddFeedback && <Modal title="Add Feedback" onClose={()=>setShowAddFeedback(false)}><AddFeedbackForm onSave={(f)=>{addFeedback(f); setShowAddFeedback(false);}} onCancel={()=>setShowAddFeedback(false)} /></Modal>}

      {selectedStudent && <StudentDetail studentId={selectedStudent} onClose={()=>setSelectedStudent(null)} />}
    </div>
  );
};

/* -------------------- Root App -------------------- */
const App = () => (
  <AppProvider>
    <Main />
  </AppProvider>
);

/* -------------------- Main: decides login vs dashboard -------------------- */
const Main = () => {
  const { currentUser } = useApp();
  return currentUser ? <DashboardUI /> : <LoginPage />;
};

/* -------------------- Small CSS injection -------------------- */
const injectStyles = () => {
  if (document.getElementById("ses-styles")) return;
  const css = `
  :root{--bg:#f8fafc;--card:#fff;--muted:#6b7280;--accent:#2563eb;--danger:#dc2626}
  .dark{--bg:#0b1220;--card:#0f1724;--muted:#9ca3af;--accent:#60a5fa;--danger:#fca5a5;color:#e6eef8}
  body{margin:0;font-family:Inter,system-ui,Segoe UI,Arial;background:var(--bg);color:inherit}
  .center-screen{height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}
  .card{background:var(--card);padding:20px;border-radius:10px;box-shadow:0 8px 30px rgba(2,6,23,0.08);width:380px}
  .auth-card input{width:100%;padding:8px;margin:6px 0;border-radius:6px;border:1px solid #e6eef8}
  .form label{display:block;margin-bottom:8px;font-size:14px}
  .btn{padding:8px 10px;border-radius:8px;border:none;background:transparent;cursor:pointer}
  .btn.primary{background:var(--accent);color:white}
  .btn.danger{background:var(--danger);color:white}
  .btn.small{padding:6px 8px;font-size:13px}
  .error{background:#fee2e2;padding:8px;border-radius:6px;color:#991b1b;margin-bottom:8px}
  .muted{color:var(--muted);padding:12px}
  .topbar{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:var(--card);box-shadow:0 2px 6px rgba(2,6,23,0.04)}
  .brand{font-weight:700}
  .top-actions{display:flex;align-items:center;gap:8px}
  .search{padding:8px;border-radius:8px;border:1px solid #e6eef8}
  .layout{display:flex;min-height:calc(100vh - 64px)}
  .left-sidebar{width:260px;padding:16px;border-right:1px solid #e6eef8;background:var(--card)}
  .left-sidebar .side-block{margin-bottom:18px}
  .main-content{flex:1;padding:18px;overflow:auto}
  .grid-cards{display:flex;gap:12px}
  .grid-cards .card{flex:1;padding:12px}
  .table{border-radius:8px;border:1px solid #e6eef8;overflow:hidden}
  .table.small{font-size:14px}
  .row{display:grid;grid-template-columns:2fr 1fr 1fr 0.7fr 2fr 0.8fr 0.8fr 1fr;padding:10px;border-bottom:1px solid #f3f6fb;align-items:center}
  .row.head{background:#f8fafc;font-weight:600}
  .muted{color:var(--muted)}
  .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .courses-grid{display:flex;flex-wrap:wrap;gap:6px;padding:6px}
  .course-chip{display:flex;align-items:center;gap:6px;padding:6px;background:#f8fafc;border-radius:6px}
  .modal-overlay{position:fixed;inset:0;background:rgba(2,6,23,0.45);display:flex;align-items:center;justify-content:center;z-index:60}
  .modal-card{width:760px;background:var(--card);border-radius:8px;overflow:hidden}
  .modal-header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #eef2ff}
  .modal-body{padding:16px}
  .close{background:none;border:none;font-size:20px;cursor:pointer}
  .att-row{display:flex;gap:12px;align-items:center;border-bottom:1px dashed #eef2ff;padding:8px 0}
  .tag{padding:4px 8px;border-radius:6px;font-size:12px}
  .tag.green{background:#dcfce7;color:#166534}
  .tag.red{background:#fee2e2;color:#991b1b}
  .tag.yellow{background:#fff7ed;color:#92400e}
  .feedback-item{padding:8px;border-bottom:1px solid #fbfbfb}
  .meta{font-size:12px;color:var(--muted)}
  .small .row{grid-template-columns:1fr 2fr}
  .user-info{display:flex;flex-direction:column;align-items:flex-end}
  `;
  const s = document.createElement("style");
  s.id = "ses-styles";
  s.innerHTML = css;
  document.head.appendChild(s);
};

injectStyles();

/* -------------------- Mount -------------------- */
const rootElem = document.getElementById("root");
if (rootElem) {
  const root = ReactDOM.createRoot(rootElem);
  root.render(<App />);
}

export default App;
