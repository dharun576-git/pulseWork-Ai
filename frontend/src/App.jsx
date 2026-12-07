import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import TaskForm from "./components/TaskForm.jsx";
import api from "./api.js";
import "./App.css";

const API_URL = "/api";

const App = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workspaceName, setWorkspaceName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketStatus, setSocketStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const socketRef = useRef(null);
  const activeWorkspaceId = useRef(null);

  useEffect(() => {
    let isMounted = true;
    api.get(`${API_URL}/workspace`)
      .then(({ data }) => {
        if (isMounted) {
          setWorkspaces(data);
          setActiveWorkspace(data[0] ?? null);
          if (data.length === 0) setLoading(false);
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("Token");
    if (!token) return undefined;

    const socket = io(new URL(api.defaults.baseURL).origin, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const joinActiveWorkspace = () => {
      const workspaceId = activeWorkspaceId.current;
      if (!workspaceId) return;
      socket.emit("workspace:join", workspaceId, (response) => {
        if (response?.error) {
          setSocketStatus("disconnected");
          setError(response.error);
        } else {
          setSocketStatus("connected");
        }
      });
    };
    const handleWorkspaceTask = ({ action, task, taskId }) => {
      if (action === "deleted") {
        setTasks((current) => current.filter((item) => item._id !== taskId));
        return;
      }
      setTasks((current) => {
        const exists = current.some((item) => item._id === task._id);
        return exists
          ? current.map((item) => item._id === task._id ? task : item)
          : [task, ...current];
      });
    };

    socket.on("connect", () => {
      setSocketStatus("connected");
      joinActiveWorkspace();
    });
    socket.on("disconnect", () => setSocketStatus("disconnected"));
    socket.on("connect_error", (connectionError) => {
      setSocketStatus("disconnected");
      setError(connectionError.message || "Unable to connect to workspace updates.");
    });
    socket.on("workspace:task", handleWorkspaceTask);

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const activeWorkspaceIdValue = activeWorkspace?._id ?? null;

  useEffect(() => {
    activeWorkspaceId.current = activeWorkspaceIdValue;
    if (!activeWorkspaceIdValue) {
      return undefined;
    }

    let isCurrent = true;
    Promise.all([
      api.get(`${API_URL}/workspace/${activeWorkspaceIdValue}`),
      api.get(`${API_URL}/tasks`, { params: { workspaceId: activeWorkspaceIdValue } }),
    ])
      .then(([workspaceResponse, taskResponse]) => {
        if (isCurrent) {
          setActiveWorkspace(workspaceResponse.data);
          setTasks(taskResponse.data);
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.response?.data?.message ?? "Unable to load workspace details.");
        }
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit("workspace:join", activeWorkspaceIdValue, (response) => {
        if (response?.error) {
          setSocketStatus("disconnected");
          setError(response.error);
        } else {
          setSocketStatus("connected");
        }
      });
    }
    return () => {
      isCurrent = false;
      socket?.emit("workspace:leave", activeWorkspaceIdValue);
    };
  }, [activeWorkspaceIdValue]);

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsCreatingWorkspace(true);
    try {
      const { data } = await api.post(`${API_URL}/workspace`, { name: workspaceName });
      setLoading(true);
      setTasks([]);
      setIsFormOpen(false);
      setEditingTask(null);
      setWorkspaces((current) => [data, ...current]);
      setActiveWorkspace(data);
      setWorkspaceName("");
      setNotice("Workspace created.");
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to create the workspace.");
    } finally {
      setIsCreatingWorkspace(false);
    }
  };

  const handleInviteMember = async (event) => {
    event.preventDefault();
    if (!activeWorkspace) return;
    setError("");
    setNotice("");
    setIsInviting(true);
    try {
      const { data } = await api.post(
        `${API_URL}/workspace/${activeWorkspace._id}/members`,
        { email: memberEmail }
      );
      setActiveWorkspace((current) => ({
        ...current,
        members: [...(current.members ?? []), data],
      }));
      setWorkspaces((current) => current.map((workspace) =>
        workspace._id === activeWorkspace._id
          ? { ...workspace, memberCount: (workspace.memberCount ?? 0) + 1 }
          : workspace
      ));
      setMemberEmail("");
      setNotice(`${data.name} added to the workspace.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to add this member.");
    } finally {
      setIsInviting(false);
    }
  };

  const closeTaskForm = () => {
    setIsFormOpen(false);
    setEditingTask(null);
  };

  const handleSaveTask = async (formData) => {
    if (!activeWorkspace) return;
    setError("");
    try {
      if (editingTask) {
        const { data } = await api.put(`${API_URL}/tasks/${editingTask._id}`, formData);
        setTasks((current) => current.map((task) =>
          task._id === data.task._id ? data.task : task
        ));
      } else {
        const { data } = await api.post(`${API_URL}/tasks/wsTask`, {
          ...formData,
          workspaceId: activeWorkspace._id,
        });
        setTasks((current) => current.some((task) => task._id === data._id)
          ? current
          : [data, ...current]);
      }
      closeTaskForm();
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to save the task.");
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setError("");
    try {
      await api.delete(`${API_URL}/tasks/${task._id}`);
      setTasks((current) => current.filter((item) => item._id !== task._id));
      if (editingTask?._id === task._id) closeTaskForm();
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to delete the task.");
    }
  };

  const handleSelectWorkspace = (workspace) => {
    if (activeWorkspace?._id === workspace._id) return;
    setError("");
    setLoading(true);
    setTasks([]);
    setIsFormOpen(false);
    setEditingTask(null);
    setActiveWorkspace(workspace);
  };

  return (
    <main className="workspace-page">
      <section className="workspace-heading">
        <div>
          <p className="workspace-eyebrow">TEAM COLLABORATION</p>
          <h1>Your workspaces</h1>
          <p className="workspace-subtitle">Bring your team together and keep shared work moving.</p>
        </div>
        <span className={`connection-indicator ${socketStatus}`} aria-live="polite">
          <span /> {socketStatus === "connected" ? "Live updates on" : "Connecting to live updates"}
        </span>
      </section>

      {(error || notice) && (
        <div className={error ? "workspace-alert error" : "workspace-alert success"} role={error ? "alert" : "status"}>
          {error || notice}
          <button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      <div className="workspace-layout">
        <aside className="workspace-sidebar">
          <div className="workspace-list-heading">
            <h2>Workspaces</h2>
            <span>{workspaces.length}</span>
          </div>
          {loading && workspaces.length === 0 ? (
            <p className="workspace-muted">Loading workspaces...</p>
          ) : workspaces.length ? (
            <div className="workspace-list">
              {workspaces.map((workspace) => (
                <button
                  type="button"
                  className={`workspace-list-item ${activeWorkspace?._id === workspace._id ? "active" : ""}`}
                  key={workspace._id}
                  onClick={() => handleSelectWorkspace(workspace)}
                >
                  <span className="workspace-avatar">{workspace.name.slice(0, 1).toUpperCase()}</span>
                  <span className="workspace-list-copy">
                    <strong>{workspace.name}</strong>
                    <small>{workspace.memberCount ?? 1} {workspace.memberCount === 1 ? "member" : "members"}</small>
                  </span>
                  {workspace.role === "Admin" && <span className="workspace-admin-dot" title="Admin" />}
                </button>
              ))}
            </div>
          ) : (
            <p className="workspace-muted">No workspaces yet. Create one to get started.</p>
          )}

          <form className="create-workspace-form" onSubmit={handleCreateWorkspace}>
            <label htmlFor="workspace-name">Create a workspace</label>
            <input
              id="workspace-name"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="e.g. Product team"
              minLength={3}
              maxLength={120}
              required
            />
            <button type="submit" disabled={isCreatingWorkspace}>
              {isCreatingWorkspace ? "Creating..." : "＋ Create workspace"}
            </button>
          </form>
        </aside>

        <section className="workspace-content">
          {activeWorkspace ? (
            <>
              <header className="workspace-main-heading">
                <div>
                  <p className="workspace-eyebrow">WORKSPACE</p>
                  <h2>{activeWorkspace.name}</h2>
                  <p className="workspace-subtitle">
                    {activeWorkspace.members?.length ?? activeWorkspace.memberCount ?? 1} members · shared tasks
                  </p>
                </div>
                {!isFormOpen && (
                  <button
                    type="button"
                    className="workspace-primary-button"
                    onClick={() => { setEditingTask(null); setIsFormOpen(true); }}
                  >
                    ＋ New task
                  </button>
                )}
              </header>

              {activeWorkspace.role === "Admin" && (
                <section className="workspace-members-card" aria-labelledby="members-title">
                  <div className="members-card-heading">
                    <div>
                      <h3 id="members-title">Workspace members</h3>
                      <p>Invite anyone with a PulseWorks account.</p>
                    </div>
                    <span>{activeWorkspace.members?.length ?? 0} people</span>
                  </div>
                  <form className="invite-member-form" onSubmit={handleInviteMember}>
                    <input
                      type="email"
                      value={memberEmail}
                      onChange={(event) => setMemberEmail(event.target.value)}
                      placeholder="teammate@example.com"
                      aria-label="Member email address"
                      required
                    />
                    <button type="submit" disabled={isInviting}>
                      {isInviting ? "Adding..." : "Add member"}
                    </button>
                  </form>
                  <ul className="workspace-members-list">
                    {(activeWorkspace.members ?? []).map((member) => (
                      <li key={member._id}>
                        <span className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</span>
                        <span><strong>{member.name}</strong><small>{member.email}</small></span>
                        <span className={`member-role ${member.role === "Admin" ? "admin" : ""}`}>{member.role}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {isFormOpen && (
                <TaskForm
                  key={editingTask?._id ?? `${activeWorkspace._id}-new`}
                  task={editingTask}
                  onSubmit={handleSaveTask}
                  onCancel={closeTaskForm}
                />
              )}

              <section className="shared-tasks-section">
                <div className="shared-tasks-heading">
                  <div>
                    <h3>Shared tasks</h3>
                    <p>Changes appear live for everyone in this workspace.</p>
                  </div>
                  <span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
                </div>
                {loading ? (
                  <p className="workspace-empty-state">Loading tasks...</p>
                ) : tasks.length ? (
                  <div className="shared-task-grid">
                    {tasks.map((task) => (
                      <article className="shared-task-card" key={task._id}>
                        <div className="shared-task-card-top">
                          <span className={`task-status ${task.status?.toLowerCase().replace(" ", "-")}`}>
                            {task.status}
                          </span>
                          <span className="task-created-by">
                            {task.userId?.name ? `By ${task.userId.name}` : `Owner: ${task.owner}`}
                          </span>
                        </div>
                        <h4>{task.title}</h4>
                        <p>{task.description || "No description added."}</p>
                        <div className="shared-task-card-bottom">
                          <span>Assigned to <strong>{task.owner}</strong></span>
                          <div>
                            <button type="button" onClick={() => { setEditingTask(task); setIsFormOpen(true); }}>
                              Edit
                            </button>
                            <button type="button" className="delete-task-button" onClick={() => handleDeleteTask(task)}>
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="workspace-empty-state">
                    <span className="empty-state-icon">✓</span>
                    <h4>No shared tasks yet</h4>
                    <p>Create a task and it will be available to everyone in this workspace.</p>
                    {!isFormOpen && (
                      <button type="button" onClick={() => { setEditingTask(null); setIsFormOpen(true); }}>
                        Create the first task
                      </button>
                    )}
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="workspace-empty-state no-workspace-state">
              <span className="empty-state-icon">✳</span>
              <h2>Create a workspace to start collaborating</h2>
              <p>Set up a shared space, add teammates, and create tasks together.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
