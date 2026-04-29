import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const initialSubject = { name: "", weeklyTargetHours: 5, difficulty: "medium" };
const initialTask = {
  title: "",
  subject: "",
  dueDate: "",
  estimatedHours: "",
  priority: ""
};
const initialSession = { subject: "", durationMinutes: "45", focusScore: "", notes: "" };
const initialAuth = { name: "", email: "", password: "" };

const TABS = ["dashboard", "subjects", "tasks", "sessions", "planner"];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("planner_token") || "");
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(initialAuth);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [plan, setPlan] = useState([]);
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [subjectForm, setSubjectForm] = useState(initialSubject);
  const [taskForm, setTaskForm] = useState(initialTask);
  const [sessionForm, setSessionForm] = useState(initialSession);
  const [autoBusy, setAutoBusy] = useState(false);

  const pendingTasks = useMemo(
    () => tasks.filter((task) => task.status === "pending"),
    [tasks]
  );

  const studyStreak = useMemo(() => {
    if (!sessions.length) return 0;
    const days = new Set(
      sessions.map((session) => new Date(session.sessionDate).toISOString().slice(0, 10))
    );
    let streak = 0;
    const cursor = new Date();
    while (days.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [sessions]);

  const loadAll = async (authToken = token) => {
    if (!authToken) return;
    setLoading(true);
    setError("");
    try {
      const [me, data] = await Promise.all([
        api.getMe(authToken),
        api.getDashboard(hoursPerDay, authToken)
      ]);
      setUser(me);
      setSubjects(data.subjects);
      setTasks(data.tasks);
      setSessions(data.sessions);
      setAnalytics(data.analytics);
      setPlan(data.plan);
      const firstSubject = data.subjects[0]?._id || "";
      if (!taskForm.subject && firstSubject) {
        setTaskForm((prev) => ({ ...prev, subject: firstSubject }));
      }
      if (!sessionForm.subject && firstSubject) {
        setSessionForm((prev) => ({ ...prev, subject: firstSubject }));
      }
    } catch (e) {
      setError(e.message || "Could not load planner data.");
      if (e.message?.includes("Authentication")) handleLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadAll(token).catch(console.error);
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (token) loadAll(token).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoursPerDay]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const payload =
        authMode === "register"
          ? { name: authForm.name, email: authForm.email, password: authForm.password }
          : { email: authForm.email, password: authForm.password };
      const response =
        authMode === "register" ? await api.register(payload) : await api.login(payload);
      localStorage.setItem("planner_token", response.token);
      setToken(response.token);
      setAuthForm(initialAuth);
    } catch (e2) {
      setAuthError(e2.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("planner_token");
    setToken("");
    setUser(null);
    setSubjects([]);
    setTasks([]);
    setSessions([]);
    setPlan([]);
    setAnalytics(null);
    setAuthMode("login");
  };

  const submitSubject = async (e) => {
    e.preventDefault();
    await api.createSubject(
      {
        ...subjectForm,
        weeklyTargetHours: Number(subjectForm.weeklyTargetHours)
      },
      token
    );
    setSubjectForm(initialSubject);
    setSuccess("Subject added.");
    await loadAll();
  };

  const submitTask = async (e) => {
    e.preventDefault();
    const payload = {
      title: taskForm.title,
      subject: taskForm.subject
    };
    if (taskForm.dueDate) payload.dueDate = taskForm.dueDate;
    if (taskForm.estimatedHours) payload.estimatedHours = Number(taskForm.estimatedHours);
    if (taskForm.priority) payload.priority = Number(taskForm.priority);
    await api.createTask(payload, token);
    setTaskForm((prev) => ({ ...initialTask, subject: prev.subject }));
    setSuccess("Task created with smart defaults.");
    await loadAll();
  };

  const submitSession = async (e) => {
    e.preventDefault();
    const payload = {
      subject: sessionForm.subject,
      durationMinutes: Number(sessionForm.durationMinutes || 45)
    };
    if (sessionForm.focusScore) payload.focusScore = Number(sessionForm.focusScore);
    if (sessionForm.notes) payload.notes = sessionForm.notes;
    await api.createSession(payload, token);
    setSessionForm((prev) => ({ ...initialSession, subject: prev.subject }));
    setSuccess("Study session logged.");
    await loadAll();
  };

  const runWeekAutomation = async () => {
    setAutoBusy(true);
    setSuccess("");
    try {
      const result = await api.generateWeekTasks(token);
      setSuccess(result.message);
      setActiveTab("tasks");
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setAutoBusy(false);
    }
  };

  const runQuickSession = async () => {
    setAutoBusy(true);
    setSuccess("");
    try {
      await api.quickSession(
        {
          subject: sessionForm.subject || subjects[0]?._id,
          durationMinutes: 45,
          focusScore: 7
        },
        token
      );
      setSuccess("Quick 45 min session added.");
      await loadAll();
    } catch (e) {
      setError(e.message);
    } finally {
      setAutoBusy(false);
    }
  };

  const markTaskDone = async (id) => {
    await api.updateTaskStatus(id, "done", token);
    await loadAll();
  };

  const removeTask = async (id) => {
    await api.deleteTask(id, token);
    await loadAll();
  };

  const removeSubject = async (id) => {
    await api.deleteSubject(id, token);
    await loadAll();
  };

  const removeSession = async (id) => {
    await api.deleteSession(id, token);
    await loadAll();
  };

  if (!token) {
    return (
      <div className="authPage">
        <div className="authCard">
          <p className="tag">Smart Study Planner</p>
          <h1>{authMode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p>Private planner with smart automation and minimum manual input.</p>
          <form onSubmit={handleAuthSubmit}>
            {authMode === "register" && (
              <input
                placeholder="Enter full name"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                required
              />
            )}
            <input
              type="email"
              placeholder="Enter email address"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Enter password (min 6)"
              minLength={6}
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            <button type="submit" disabled={authLoading}>
              {authLoading ? "Please wait..." : authMode === "login" ? "Login" : "Register"}
            </button>
          </form>
          {authError && <p className="authError">{authError}</p>}
          <button
            type="button"
            className="textButton"
            onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
          >
            {authMode === "login"
              ? "No account? Register now"
              : "Already registered? Login"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="hero">
        <div className="heroTop">
          <div>
            <p className="tag">Focused Learning Workspace</p>
            <h1>Smart Study Planner</h1>
            <p>Automation-enabled planner so you can study more and type less.</p>
          </div>
          <div className="userBadge">
            <span>{user?.name}</span>
            <button type="button" className="textButton" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
        <nav className="tabs">
          {TABS.map((tab) => (
            <button
              key={tab}
              className={activeTab === tab ? "tab active" : "tab"}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab}
            </button>
          ))}
        </nav>
      </header>

      <section className="automationStrip panel">
        <button type="button" onClick={runWeekAutomation} disabled={autoBusy}>
          Auto-generate week tasks
        </button>
        <button type="button" onClick={runQuickSession} disabled={autoBusy}>
          Quick log 45 min session
        </button>
        <p className="muted">Tip: Add subjects once, then run automation daily.</p>
      </section>

      {success && <section className="panel success">{success}</section>}
      {error && <section className="panel error">{error}</section>}
      {loading && <section className="panel">Loading planner...</section>}

      {!loading && (
        <>
          {activeTab === "dashboard" && (
            <>
              <section className="grid stats">
                <Card title="Pending Hours" value={`${analytics?.pendingHours ?? 0}h`} />
                <Card title="Studied Hours" value={`${analytics?.studiedHours ?? 0}h`} />
                <Card title="Completion Rate" value={`${analytics?.completionRate ?? 0}%`} />
                <Card title="Study Streak" value={`${studyStreak} day${studyStreak === 1 ? "" : "s"}`} />
              </section>

              <section className="grid twoCol">
                <div className="panel">
                  <h3>Top Priority Tasks</h3>
                  {pendingTasks.length === 0 && <p className="muted">No pending tasks.</p>}
                  {pendingTasks.slice(0, 6).map((task) => (
                    <div className="listItem compact" key={task._id}>
                      <div>
                        <strong>{task.title}</strong>
                        <p>
                          {task.subject?.name} | due{" "}
                          {new Date(task.dueDate).toLocaleDateString()} | p{task.priority}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="panel">
                  <h3>Recent Sessions</h3>
                  {sessions.length === 0 && <p className="muted">Start logging sessions.</p>}
                  {sessions.slice(0, 6).map((session) => (
                    <div key={session._id} className="listItem compact">
                      <div>
                        <strong>{session.subject?.name}</strong>
                        <p>
                          {session.durationMinutes} min | focus {session.focusScore}/10
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === "subjects" && (
            <section className="grid forms">
              <form className="panel" onSubmit={submitSubject}>
                <h3>Add Subject</h3>
                <input
                  placeholder="Subject name (e.g. Physics)"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  required
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Weekly target hours (e.g. 8)"
                  value={subjectForm.weeklyTargetHours}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, weeklyTargetHours: e.target.value })
                  }
                  required
                />
                <select
                  value={subjectForm.difficulty}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, difficulty: e.target.value })
                  }
                >
                  <option value="easy">Easy difficulty</option>
                  <option value="medium">Medium difficulty</option>
                  <option value="hard">Hard difficulty</option>
                </select>
                <button type="submit">Create Subject</button>
              </form>

              <div className="panel">
                <h3>All Subjects</h3>
                {subjects.length === 0 && <p className="muted">No subjects yet.</p>}
                {subjects.map((subject) => (
                  <div key={subject._id} className="listItem compact">
                    <div>
                      <strong>{subject.name}</strong>
                      <p>
                        {subject.weeklyTargetHours}h/week | {subject.difficulty}
                      </p>
                    </div>
                    <button className="danger" onClick={() => removeSubject(subject._id)} type="button">
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "tasks" && (
            <section className="grid forms">
              <form className="panel" onSubmit={submitTask}>
                <h3>Add Task (Quick Mode)</h3>
                <input
                  placeholder="Task title (e.g. Thermodynamics revision)"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  required
                />
                <select
                  value={taskForm.subject}
                  onChange={(e) => setTaskForm({ ...taskForm, subject: e.target.value })}
                  required
                >
                  <option value="">Select subject</option>
                  {subjects.map((subject) => (
                    <option key={subject._id} value={subject._id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
                <details className="optionalDetails">
                  <summary>Optional advanced details</summary>
                  <div className="detailsGrid">
                    <input
                      type="date"
                      placeholder="Due date (optional)"
                      value={taskForm.dueDate}
                      onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    />
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      placeholder="Estimated hours (optional)"
                      value={taskForm.estimatedHours}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, estimatedHours: e.target.value })
                      }
                    />
                    <input
                      type="number"
                      min="1"
                      max="5"
                      placeholder="Priority 1-5 (optional)"
                      value={taskForm.priority}
                      onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    />
                  </div>
                </details>
                <button type="submit">Create Task</button>
              </form>

              <div className="panel">
                <h3>Task Board</h3>
                {tasks.length === 0 && <p className="muted">No tasks yet.</p>}
                {tasks.map((task) => (
                  <div className="listItem" key={task._id}>
                    <div>
                      <strong>{task.title}</strong>
                      <p>
                        {task.subject?.name} | due {new Date(task.dueDate).toLocaleDateString()} |{" "}
                        {task.estimatedHours}h | p{task.priority}
                      </p>
                    </div>
                    <div className="rowButtons">
                      <button
                        disabled={task.status === "done"}
                        onClick={() => markTaskDone(task._id)}
                        type="button"
                      >
                        {task.status === "done" ? "Done" : "Mark Done"}
                      </button>
                      <button className="danger" onClick={() => removeTask(task._id)} type="button">
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "sessions" && (
            <section className="grid forms">
              <form className="panel" onSubmit={submitSession}>
                <h3>Log Session (Minimal)</h3>
                <select
                  value={sessionForm.subject}
                  onChange={(e) => setSessionForm({ ...sessionForm, subject: e.target.value })}
                  required
                >
                  <option value="">Select subject</option>
                  {subjects.map((subject) => (
                    <option key={subject._id} value={subject._id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Duration in minutes (default 45)"
                  value={sessionForm.durationMinutes}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, durationMinutes: e.target.value })
                  }
                  required
                />
                <details className="optionalDetails">
                  <summary>Optional notes and focus score</summary>
                  <div className="detailsGrid">
                    <input
                      type="number"
                      min="1"
                      max="10"
                      placeholder="Focus score 1-10"
                      value={sessionForm.focusScore}
                      onChange={(e) =>
                        setSessionForm({ ...sessionForm, focusScore: e.target.value })
                      }
                    />
                    <textarea
                      placeholder="Notes (optional)"
                      value={sessionForm.notes}
                      onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
                    />
                  </div>
                </details>
                <button type="submit">Save Session</button>
              </form>

              <div className="panel">
                <h3>Recent Sessions</h3>
                {sessions.length === 0 && <p className="muted">No sessions logged yet.</p>}
                {sessions.map((session) => (
                  <div className="listItem" key={session._id}>
                    <div>
                      <strong>{session.subject?.name}</strong>
                      <p>
                        {session.durationMinutes} min | focus {session.focusScore}/10 |{" "}
                        {new Date(session.sessionDate).toLocaleDateString()}
                      </p>
                    </div>
                    <button className="danger" onClick={() => removeSession(session._id)} type="button">
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "planner" && (
            <section className="panel">
              <div className="planHeader">
                <h3>Weekly Auto Plan</h3>
                <label>
                  Hours/day
                  <input
                    type="number"
                    min="1"
                    max="12"
                    placeholder="e.g. 4"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(Number(e.target.value))}
                  />
                </label>
              </div>
              <div className="planGrid">
                {plan.map((day) => (
                  <article key={day.dateLabel} className="dayCard">
                    <h4>
                      {day.day} <span>{day.dateLabel}</span>
                    </h4>
                    <p className="hours">{day.plannedHours}h planned</p>
                    {day.sessions.length === 0 && <p className="muted">No sessions scheduled</p>}
                    {day.sessions.map((session, idx) => (
                      <p key={`${session.taskId}-${idx}`} className="chip">
                        {session.subjectName}: {session.taskTitle} ({session.hours}h, p
                        {session.priority})
                      </p>
                    ))}
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="panel card">
      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}

