import React, { useState } from "react";
import { 
  FolderKanban, 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  Copy, 
  CheckCircle2, 
  Clock, 
  Layers, 
  Check, 
  Edit3,
  X
} from "lucide-react";
import { Project, AppConfig } from "../types";

interface ProjectsManagerProps {
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, description?: string) => void;
  onToggleProjectStatus: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onUpdateProjectName: (id: string, name: string) => void;
}

export default function ProjectsManager({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onToggleProjectStatus,
  onDeleteProject,
  onDuplicateProject,
  onUpdateProjectName
}: ProjectsManagerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProject(newName.trim(), newDesc.trim());
    setNewName("");
    setNewDesc("");
    setIsCreating(false);
  };

  const handleEditSubmit = (id: string) => {
    if (editingName.trim()) {
      onUpdateProjectName(id, editingName.trim());
    }
    setEditingId(null);
  };

  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0];

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              1. Проекты
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Каждый проект хранит собственные источники, социальные сети и расписание.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Новый проект</span>
        </button>
      </div>

      {/* Inline Create Form */}
      {isCreating && (
        <form onSubmit={handleCreateSubmit} className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800">Создание нового проекта</span>
            <button type="button" onClick={() => setIsCreating(false)} className="text-neutral-400 hover:text-neutral-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                Название проекта *
              </label>
              <input
                type="text"
                required
                placeholder="Например: Арт-канал Telegram"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                Описание / Примечание
              </label>
              <input
                type="text"
                placeholder="Необязательно..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-3 py-1.5 bg-white border border-neutral-200 text-neutral-600 text-xs font-bold rounded-lg hover:bg-neutral-100"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs"
            >
              Сохранить проект
            </button>
          </div>
        </form>
      )}

      {/* Projects Grid / List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {projects.map((proj) => {
          const isActive = proj.id === activeProjectId;
          const isWorking = proj.status === 'active';

          return (
            <div
              key={proj.id}
              onClick={() => onSelectProject(proj.id)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between min-h-[115px] ${
                isActive
                  ? "bg-neutral-900 text-white border-neutral-900 shadow-md ring-2 ring-neutral-900 ring-offset-1"
                  : "bg-white text-neutral-800 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  {editingId === proj.id ? (
                    <div className="flex items-center gap-1 flex-1" onClick={e => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        className={`text-xs font-bold px-2 py-0.5 rounded border w-full ${
                          isActive ? "bg-neutral-800 text-white border-neutral-700" : "bg-white text-neutral-900 border-neutral-300"
                        }`}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleEditSubmit(proj.id)}
                        className="text-emerald-400 p-1 hover:bg-neutral-800 rounded"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-1 truncate">
                      <span className="font-bold text-xs truncate">{proj.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(proj.id);
                          setEditingName(proj.name);
                        }}
                        className={`p-0.5 rounded transition-colors ${
                          isActive ? "text-neutral-400 hover:text-white" : "text-neutral-400 hover:text-neutral-700"
                        }`}
                        title="Переименовать"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Status Pill */}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isWorking
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : isActive
                        ? "bg-neutral-800 text-neutral-300"
                        : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isWorking ? "bg-emerald-400 animate-pulse" : "bg-neutral-400"}`} />
                    {isWorking ? "Работает" : "Пауза"}
                  </span>
                </div>

                {proj.description && (
                  <p className={`text-[11px] truncate mb-2 ${isActive ? "text-neutral-300" : "text-neutral-500"}`}>
                    {proj.description}
                  </p>
                )}
              </div>

              {/* Bottom Actions & Metrics */}
              <div className="pt-2 border-t border-neutral-200/20 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2">
                  <span className={isActive ? "text-neutral-300" : "text-neutral-500"}>
                    Итог: <b>{proj.stats?.totalPublished || 0}</b>
                  </span>
                  <span className={isActive ? "text-neutral-400" : "text-neutral-400"}>•</span>
                  <span className={isActive ? "text-neutral-300" : "text-neutral-500"}>
                    Очередь: <b>{proj.stats?.queueCount || 0}</b>
                  </span>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onToggleProjectStatus(proj.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? "hover:bg-neutral-800 text-white"
                        : "hover:bg-neutral-200 text-neutral-700"
                    }`}
                    title={isWorking ? "Приостановить проект" : "Запустить проект"}
                  >
                    {isWorking ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateProject(proj.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? "hover:bg-neutral-800 text-neutral-300"
                        : "hover:bg-neutral-200 text-neutral-500"
                    }`}
                    title="Дублировать проект"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isActive
                          ? "hover:bg-rose-950/80 text-rose-300"
                          : "hover:bg-rose-50 text-rose-600"
                      }`}
                      title="Удалить проект"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
