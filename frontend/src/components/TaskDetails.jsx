import { useEffect, useState } from "react";
import api from "../api";
import { Link, useParams } from "react-router";

const API_URL = "import.meta.env.Vite_API_URL/api/tasks";

const statusClass = {
  "To do": "bg-[#5d6970]",
  "In progress": "bg-[#2d527c]",
  Done: "bg-[#2f865c]",
};

const TaskDescriptionSummary = ({ taskId, description }) => {
  const [summary, setSummary] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = () => {
    setSummary("");
    setAnalysisError("");
    setIsAnalyzing(true);

    api
      .post(`/api/ai/analyse/${taskId}`)
      .then(({ data }) => setSummary(data.result))
      .catch((requestError) => {
        setAnalysisError(
          requestError.response?.data?.message ??
            "Unable to analyze the task description. Check that the API server is running."
        );
      })
      .finally(() => setIsAnalyzing(false));
  };

  return (
    <section className="mt-7 border-t border-[#d6dce5] pt-6">
      <h2 className="mb-3 text-lg font-semibold text-[#203b5e]">
        AI description summary
      </h2>
      <div className="grid gap-3">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={!description.trim() || isAnalyzing}
          className="w-fit rounded-md bg-[#203b5e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#182f4d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isAnalyzing ? "Analyzing..." : "Analyze description"}
        </button>
      </div>

      {analysisError && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          {analysisError}
        </p>
      )}
      {summary && (
        <div
          className="mt-4 rounded-lg border border-[#d6dce5] bg-[#f7f9fc] p-4"
          aria-live="polite"
          aria-label="AI-generated summary"
        >
          <h3 className="mb-2 text-sm font-semibold text-[#203b5e]">
            Summary
          </h3>
          <p className="whitespace-pre-wrap text-sm leading-6 text-[#46566d]">
            {summary}
          </p>
        </div>
      )}
    </section>
  );
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const [request, setRequest] = useState({
    taskId: null,
    task: null,
    error: "",
  });
  useEffect(() => {
    let isCurrentRequest = true;

    api
      .get(`${API_URL}/${taskId}`)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ taskId, task: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId]);

  const isCurrentTask = request.taskId === taskId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = !isCurrentTask;

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">
      <Link
        to="/tasks"
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#315477] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
      >
        Back to tasks
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">Loading task...</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : task ? (
        <article className="mt-5 rounded-[10px] border-2 border-[#929db0] bg-white p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold text-[#203b5e]">
              {task.title}
            </h1>
            <span
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                statusClass[task.status] ?? "bg-[#5d6970]"
              }`}
            >
              {task.status}
            </span>
          </div>

          <dl className="grid gap-6 border-t border-[#d6dce5] pt-5">
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Description
              </dt>
              <dd className="whitespace-pre-wrap text-sm leading-6 text-[#46566d]">
                {task.description || "No description provided."}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Owner
              </dt>
              <dd className="text-sm text-[#46566d]">
                {task.owner || "Unassigned"}
              </dd>
            </div>
            {task.image?.url && (
              <div>
                <dt className="mb-2 text-sm font-semibold text-[#203b5e]">Image</dt>
                <dd>
                  <a href={task.image.url} target="_blank" rel="noreferrer">
                    <img
                      src={task.image.url}
                      alt={`Attachment for ${task.title}`}
                      className="max-h-96 w-full rounded-md object-contain border border-[#929db0]"
                    />
                  </a>
                </dd>
              </div>
            )}
          </dl>

          <TaskDescriptionSummary
            key={taskId}
            taskId={taskId}
            description={task.description ?? ""}
          />
        </article>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">Task not found.</p>
      )}
    </main>
  );
};

export default TaskDetails;



































