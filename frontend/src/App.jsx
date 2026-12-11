import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import api from "./api.js";



const App = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [tasks, setTasks] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    Promise.all([api.get("/api/tasks"), api.get("/api/workspace")])
      .then(([taskResponse, workspaceResponse]) => {
        if (isCurrent) {
          setTasks(taskResponse.data);
          setWorkspaces(workspaceResponse.data);
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.response?.data?.message ?? "Unable to load your dashboard.");
        }
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const matchingTasks = useMemo(() => tasks.filter((task) =>
    [task.title, task.description, task.owner, task.status]
      .some((value) => String(value ?? "").toLowerCase().includes(searchQuery))
  ), [searchQuery, tasks]);
  const matchingWorkspaces = useMemo(() => workspaces.filter((workspace) =>
    workspace.name.toLowerCase().includes(searchQuery)
  ), [searchQuery, workspaces]);
  const completedTasks = tasks.filter((task) => task.status === "Done").length;

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">PULSEWORKS OVERVIEW</p>
          <h1>Your dashboard</h1>
          <p>Keep track of your tasks and the workspaces you collaborate in.</p>
        </div>
        <Link className="dashboard-primary-button" to="/workspaces">
          Browse workspaces
        </Link>
      </header>

      {error && <p className="workspace-alert error" role="alert">{error}</p>}

      <section className="dashboard-stats" aria-label="Your work summary">
        <article className="dashboard-stat-card">
          <span>My tasks</span>
          <strong>{loading ? "—" : tasks.length}</strong>
        </article>
        <article className="dashboard-stat-card">
          <span>Workspaces</span>
          <strong>{loading ? "—" : workspaces.length}</strong>
        </article>
        <article className="dashboard-stat-card">
          <span>Completed tasks</span>
          <strong>{loading ? "—" : completedTasks}</strong>
        </article>
      </section>

      <section className="dashboard-section" aria-labelledby="dashboard-tasks-title">
        <div className="dashboard-section-heading">
          <div>
            <p className="dashboard-eyebrow">YOUR WORK</p>
            <h2 id="dashboard-tasks-title">Recent tasks</h2>
          </div>
          <Link to="/tasks">View all tasks</Link>
        </div>
        {loading ? (
          <p className="dashboard-empty">Loading tasks...</p>
        ) : matchingTasks.length ? (
          <div className="dashboard-task-list">
            {matchingTasks.slice(0, 4).map((task) => (
              <Link className="dashboard-task-row" to={`/tasks/${task._id}`} key={task._id}>
                <span className={`dashboard-task-status ${task.status?.toLowerCase().replace(" ", "-")}`}>
                  {task.status}
                </span>
                <span className="dashboard-task-copy">
                  <strong>{task.title}</strong>
                  <small>{task.description || `Owner: ${task.owner || "Unassigned"}`}</small>
                </span>
                <span className="dashboard-task-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty">
            <p>{searchQuery ? "No tasks match your search." : "You don't have any tasks yet."}</p>
            {!searchQuery && <Link to="/tasks">Create your first task</Link>}
          </div>
        )}
      </section>

      <section className="dashboard-section" aria-labelledby="dashboard-workspaces-title">
        <div className="dashboard-section-heading">
          <div>
            <p className="dashboard-eyebrow">TEAM COLLABORATION</p>
            <h2 id="dashboard-workspaces-title">Your workspaces</h2>
          </div>
          <Link to="/workspaces">View all workspaces</Link>
        </div>
        {loading ? (
          <p className="dashboard-empty">Loading workspaces...</p>
        ) : matchingWorkspaces.length ? (
          <div className="dashboard-workspace-grid">
            {matchingWorkspaces.slice(0, 3).map((workspace) => (
              <Link
                className="dashboard-workspace-card"
                to={`/workspaces/${workspace._id}`}
                key={workspace._id}
              >
                <span className="workspace-avatar">{workspace.name.slice(0, 1).toUpperCase()}</span>
                <span className="dashboard-workspace-copy">
                  <strong>{workspace.name}</strong>
                  <small>{workspace.memberCount ?? 1} members · {workspace.role}</small>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty">
            <p>{searchQuery ? "No workspaces match your search." : "Join or create a workspace to collaborate."}</p>
            <Link to="/workspaces">{searchQuery ? "Browse workspaces" : "Go to workspaces"}</Link>
          </div>
        )}
      </section>
    </main>
  );
};

export default App;
