import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import api from "../api.js";

const Workspaces = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [workspaces, setWorkspaces] = useState([]);
  const [workspaceName, setWorkspaceName] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    api.get("/api/workspace")
      .then(({ data }) => {
        if (isCurrent) setWorkspaces(data);
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
        }
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const closeCreateForm = () => {
    setIsCreateOpen(false);
    setWorkspaceName("");
    setError("");
  };

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");
    setIsCreating(true);
    try {
      const { data } = await api.post("/api/workspace", { name: workspaceName });
      setWorkspaces((current) => [data, ...current]);
      closeCreateForm();
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to create the workspace.");
    } finally {
      setIsCreating(false);
    }
  };

  const filteredWorkspaces = workspaces.filter((workspace) =>
    workspace.name.toLowerCase().includes(searchQuery)
  );

  return (
    <main className="workspace-directory-page">
      <header className="workspace-directory-heading">
        <div>
          <p className="dashboard-eyebrow">TEAM COLLABORATION</p>
          <h1>Workspaces</h1>
          <p>Choose a workspace to see its members and shared tasks.</p>
        </div>
        <button
          type="button"
          className="dashboard-primary-button"
          onClick={() => { setError(""); setIsCreateOpen(true); }}
        >
          + Create workspace
        </button>
      </header>

      {error && !isCreateOpen && <p className="workspace-alert error" role="alert">{error}</p>}

      {loading ? (
        <p className="workspace-directory-empty">Loading workspaces...</p>
      ) : filteredWorkspaces.length ? (
        <div className="workspace-directory-grid">
          {filteredWorkspaces.map((workspace) => (
            <article className="workspace-directory-card" key={workspace._id}>
              <span className="workspace-avatar">{workspace.name.slice(0, 1).toUpperCase()}</span>
              <div className="workspace-directory-copy">
                <h2>{workspace.name}</h2>
                <p>{workspace.role} · {workspace.memberCount ?? 1} {workspace.memberCount === 1 ? "member" : "members"}</p>
              </div>
              <button
                type="button"
                className="workspace-open-button"
                onClick={() => navigate(`/workspaces/${workspace._id}`)}
              >
                Open workspace
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="workspace-directory-empty">
          <span className="empty-state-icon">✳</span>
          <h2>{searchQuery ? "No matching workspaces" : "No workspaces yet"}</h2>
          <p>{searchQuery ? "Try another search." : "Create a workspace to start collaborating with your team."}</p>
          {!searchQuery && (
            <button type="button" className="workspace-open-button" onClick={() => setIsCreateOpen(true)}>
              Create your first workspace
            </button>
          )}
        </div>
      )}

      {isCreateOpen && (
        <div className="workspace-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isCreating) closeCreateForm();
        }}>
          <section
            className="workspace-create-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-workspace-title"
          >
            <div className="workspace-dialog-heading">
              <div>
                <p className="dashboard-eyebrow">GET YOUR TEAM TOGETHER</p>
                <h2 id="create-workspace-title">Create a workspace</h2>
              </div>
              <button type="button" onClick={closeCreateForm} aria-label="Close dialog" disabled={isCreating}>
                ×
              </button>
            </div>
            <p className="workspace-dialog-description">
              Give your team a shared place for members and tasks.
            </p>
            {error && <p className="workspace-alert error" role="alert">{error}</p>}
            <form onSubmit={handleCreateWorkspace}>
              <label htmlFor="workspace-name">Workspace name</label>
              <input
                id="workspace-name"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                placeholder="e.g. Product team"
                minLength={3}
                maxLength={120}
                required
                autoFocus
              />
              <div className="workspace-dialog-actions">
                <button type="button" className="workspace-cancel-button" onClick={closeCreateForm} disabled={isCreating}>
                  Cancel
                </button>
                <button type="submit" className="workspace-open-button" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create workspace"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
};

export default Workspaces;
