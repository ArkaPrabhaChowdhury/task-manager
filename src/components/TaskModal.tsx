"use client";

import { useState, useEffect } from "react";
import { fetchAPI, API_URL } from "@/lib/api";

type Attachment = { id: number; file_name: string; file_url: string; };
type ActivityLog = { id: number; user_id: number; action: string; details: string; created_at: string; };
type Task = {
  id: number; title: string; description: string; status: string;
  priority: string; due_date: string | null; created_at: string;
  attachments?: Attachment[];
};

type TaskModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  task?: Task | null;
};

const inputClass = "w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm input-glow transition-all duration-200";
const selectClass = "w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm input-glow transition-all duration-200 appearance-none cursor-pointer";

function getInitialTaskState(task?: Task | null) {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "pending",
    priority: task?.priority ?? "medium",
    dueDate: task?.due_date ? new Date(task.due_date).toISOString().split("T")[0] : "",
    attachments: task?.attachments ?? [],
  };
}

export default function TaskModal({ isOpen, onClose, onSave, task }: TaskModalProps) {
  const initialTaskState = getInitialTaskState(task);
  const [title, setTitle] = useState(initialTaskState.title);
  const [description, setDescription] = useState(initialTaskState.description);
  const [status, setStatus] = useState(initialTaskState.status);
  const [priority, setPriority] = useState(initialTaskState.priority);
  const [dueDate, setDueDate] = useState(initialTaskState.dueDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [uploading, setUploading] = useState(false);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>(initialTaskState.attachments);
  const [activeTab, setActiveTab] = useState<"edit" | "activity">("edit");

  const getErrorMessage = (error: unknown, fallback: string) =>
    error instanceof Error ? error.message : fallback;

  useEffect(() => {
    if (!task) {
      return;
    }

    fetchAPI(`/tasks/${task.id}/activities`)
      .then(setActivities)
      .catch(console.error);
  }, [task]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const payload = { title, description, status, priority, due_date: dueDate ? new Date(dueDate).toISOString() : null };
    try {
      if (task) {
        await fetchAPI(`/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await fetchAPI("/tasks", { method: "POST", body: JSON.stringify(payload) });
      }
      onSave();
      onClose();
    } catch (error: unknown) {
      setError(getErrorMessage(error, "Failed to save task"));
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !task) return;
    const file = e.target.files[0];
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_URL}/tasks/${task.id}/attachments`, { method: "POST", body: formData, credentials: "include" });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setAttachments([...attachments, data]);
      onSave();
    } catch {
      alert("Failed to upload file");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const actionIcon: Record<string, string> = {
    created: "🟢", updated: "🔵", deleted: "🔴", attachment_added: "📎",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-slate-900 w-full sm:rounded-2xl sm:max-w-lg shadow-2xl shadow-black/30 flex flex-col max-h-[92vh] sm:max-h-[85vh] overflow-hidden border border-slate-200 dark:border-slate-700/60">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {task ? "Edit Task" : "Create New Task"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {task ? "Update the details below" : "Fill in the details to create a task"}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-300 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Tabs (only for editing) */}
        {task && (
          <div className="flex border-b border-slate-100 dark:border-slate-800 shrink-0 px-6">
            {(["edit", "activity"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 pr-6 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  activeTab === tab
                    ? "brand-tab-active"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
                }`}
              >
                {tab === "edit" ? "Details" : "Activity Log"}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {error && (
            <div className="mb-4 flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm">
              <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {error}
            </div>
          )}

          {activeTab === "edit" ? (
            <form id="task-form" onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title <span className="text-red-500">*</span></label>
                <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Design the landing page" className={inputClass} />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Add more context..." className={inputClass + " resize-none"} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className={selectClass}>
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Due Date</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
              </div>

              {/* Attachments section */}
              {task && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Attachments</label>
                  <div className="space-y-2 mb-3">
                    {attachments.length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-slate-500">No files attached yet.</p>
                    ) : (
                      attachments.map((att) => (
                        <div key={att.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl text-sm gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                            <span className="truncate text-slate-700 dark:text-slate-200">{att.file_name}</span>
                          </div>
                          <a href={`${API_URL.replace("/api", "")}${att.file_url}`} target="_blank" rel="noreferrer" className="brand-link text-xs font-medium hover:underline shrink-0">View</a>
                        </div>
                      ))
                    )}
                  </div>
                  <label className={`brand-control-hover inline-flex items-center gap-2 cursor-pointer px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300 transition-all ${uploading ? "opacity-60 cursor-not-allowed" : ""}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    {uploading ? "Uploading..." : "Upload file"}
                    <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                  </label>
                </div>
              )}
            </form>
          ) : (
            <div>
              {activities.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">No activity recorded yet.</p>
                </div>
              ) : (
                <div className="flow-root">
                  <ul className="-mb-6 space-y-0">
                    {activities.map((act, idx) => (
                      <li key={act.id} className="relative flex gap-3 pb-6">
                        {idx !== activities.length - 1 && (
                          <div className="absolute left-3.5 top-7 w-px h-full bg-slate-100 dark:bg-slate-800" />
                        )}
                        <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm flex-shrink-0 mt-0.5 z-10">
                          {actionIcon[act.action] || "📝"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">{act.details}</p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {new Date(act.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {activeTab === "edit" && (
          <div className="shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
            <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              Cancel
            </button>
            <button type="submit" form="task-form" disabled={loading}
              className="brand-button px-5 py-2.5 text-sm font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Saving...</>
              ) : (
                <>{task ? "Save Changes" : "Create Task"}</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
