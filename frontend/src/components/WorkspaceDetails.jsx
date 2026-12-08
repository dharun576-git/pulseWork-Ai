import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import TaskForm from "./TaskForm.jsx";
import api from "../api.js";
import createSocket from "../socket.js";
import "../App.css";

const API_URL = "/api";

const WorkspaceDetails = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [memberEmail, setMemberEmail] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [workspaceLoadState, setWorkspaceLoadState] = useState({
    workspaceId: null,
    loading: true,
  });
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState(null);
  const [socketStatus, setSocketStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const socketRef = useRef(null);
  const activeWorkspaceId = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("Token");
    if (!token) return undefined;

    const socket = createSocket(token);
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
    socket.connect();

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const activeWorkspaceIdValue = workspaceId ?? null;
  const currentWorkspace = loadedWorkspaceId === activeWorkspaceIdValue ? activeWorkspace : null;
  const isWorkspaceLoading = workspaceLoadState.loading
    || workspaceLoadState.workspaceId !== activeWorkspaceIdValue;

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
          setLoadedWorkspaceId(activeWorkspaceIdValue);
          setError("");
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.response?.data?.message ?? "Unable to load workspace details.");
        }
      })
      .finally(() => {
        if (isCurrent) {
          setWorkspaceLoadState({ workspaceId: activeWorkspaceIdValue, loading: false });
        }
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

  return (
    <main className="workspace-page">
      <section className="workspace-heading">
        <div>
          <button
            type="button"
            className="workspace-back-button"
            onClick={() => navigate("/workspaces")}
          >
            ← All workspaces
          </button>
          <p className="workspace-eyebrow">TEAM COLLABORATION</p>
          <h1>{currentWorkspace?.name ?? "Workspace"}</h1>
          <p className="workspace-subtitle">Collaborate with your team and keep shared work moving.</p>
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

      <section className="workspace-content workspace-detail-content">
        {isWorkspaceLoading ? (
          <p className="workspace-empty-state">Loading workspace...</p>
        ) : currentWorkspace ? (
            <>
              <header className="workspace-main-heading">
                <div>
                  <p className="workspace-eyebrow">WORKSPACE</p>
                  <h2>{currentWorkspace.name}</h2>
                  <p className="workspace-subtitle">
                    {currentWorkspace.members?.length ?? currentWorkspace.memberCount ?? 1} members · shared tasks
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

              {currentWorkspace.role === "Admin" && (
                <section className="workspace-members-card" aria-labelledby="members-title">
                  <div className="members-card-heading">
                    <div>
                      <h3 id="members-title">Workspace members</h3>
                      <p>Invite anyone with a PulseWorks account.</p>
                    </div>
                    <span>{currentWorkspace.members?.length ?? 0} people</span>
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
                    {(currentWorkspace.members ?? []).map((member) => (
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
                  key={editingTask?._id ?? `${currentWorkspace._id}-new`}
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
                {isWorkspaceLoading ? (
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
              <span className="empty-state-icon">!</span>
              <h2>Workspace unavailable</h2>
              <p>{error || "This workspace could not be found or you do not have access."}</p>
              <button type="button" onClick={() => navigate("/workspaces")}>Back to workspaces</button>
            </div>
          )}
      </section>
    </main>
  );
};

export default WorkspaceDetails;
