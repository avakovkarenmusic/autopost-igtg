import React from "react";
import ProjectsManager from "./ProjectsManager";
import ContentSourceSection from "./ContentSourceSection";
import TextSourceSection from "./TextSourceSection";
import FileManagerSection from "./FileManagerSection";
import PlatformsSection from "./PlatformsSection";
import ApiSettingsSection from "./ApiSettingsSection";
import OperatingModeSection from "./OperatingModeSection";
import SchedulerSection from "./SchedulerSection";
import MonitoringSection from "./MonitoringSection";
import HistorySection from "./HistorySection";
import { AppConfig, StatusInfo, LogEntry, Project, PlatformId } from "../types";

interface StepsPanelProps {
  // Multi-project props
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, description?: string) => void;
  onToggleProjectStatus: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onUpdateProjectName: (id: string, name: string) => void;

  // App Config & Status
  config: AppConfig;
  status: StatusInfo;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  handleToggleActive: () => void;

  // Platform state
  activeDestination: PlatformId;
  setActiveDestination: (dest: PlatformId) => void;

  // Operating Mode State
  serviceMode: "single" | "semi_approval" | "auto";
  setServiceMode: (mode: "single" | "semi_approval" | "auto") => void;

  // Single post time mode & scheduling
  singlePostTimeMode: "now" | "schedule";
  setSinglePostTimeMode: (mode: "now" | "schedule") => void;
  manualScheduledTime: string;
  setManualScheduledTime: (val: string) => void;

  // Action Flags & Files
  isPostingManual: boolean;
  isSchedulingAll: boolean;
  isLoadingFiles: boolean;
  files: { id: string; name: string }[];
  logs: LogEntry[];
  selectedFile: { id: string; name: string } | null;
  setSelectedFile: (file: { id: string; name: string } | null) => void;
  dragActive: boolean;
  setDragActive: (active: boolean) => void;

  // Actions
  processFiles: (files: FileList) => void;
  handleResetPublishHistory: () => void;
  handleClearFiles: () => void;
  handleResetPublishStatus: (fileName: string) => void;
  handleDeleteFile: (fileName: string) => void;
  handleScheduleAll: (targetTime: string) => void;
  handlePostNow: () => void;
  handleTestConnection: () => void;

  // Custom Emoji Helpers
  newEmojiLabel: string;
  setNewEmojiLabel: (val: string) => void;
  newEmojiId: string;
  setNewEmojiId: (val: string) => void;
  handleInsertEmojiToPrompt: (emojiId: string, emojiSymbol: string) => void;
  handleRemoveEmoji: (index: number) => void;
  handleAddEmoji: () => void;

  // History Actions
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  statusFilter: "all" | "success" | "failed";
  setStatusFilter: (val: "all" | "success" | "failed") => void;
  destinationFilter: "all" | PlatformId;
  setDestinationFilter: (val: "all" | PlatformId) => void;
  handleExportHistory: (format: "json" | "csv") => void;
  handleImportHistory: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleClearHistory: () => void;
  handleDeleteLog: (id: string, fileName?: string) => void;
  isImporting: boolean;
  importMessage: { type: "success" | "error"; text: string } | null;
  getPostUrl: (log: LogEntry) => string | undefined;
  manualPostResult: { type: "success" | "error"; text: string } | null;
}

export default function StepsPanel(props: StepsPanelProps) {
  return (
    <div className="space-y-8">
      {/* 1. Проекты (Projects) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <ProjectsManager
          projects={props.projects}
          activeProjectId={props.activeProjectId}
          onSelectProject={props.onSelectProject}
          onCreateProject={props.onCreateProject}
          onToggleProjectStatus={props.onToggleProjectStatus}
          onDeleteProject={props.onDeleteProject}
          onDuplicateProject={props.onDuplicateProject}
          onUpdateProjectName={props.onUpdateProjectName}
        />
      </div>

      {/* 2. Источник контента (Content Source) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <ContentSourceSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          files={props.files}
          isLoadingFiles={props.isLoadingFiles}
          onRefreshFiles={props.handleTestConnection}
          dragActive={props.dragActive}
          setDragActive={props.setDragActive}
          processFiles={props.processFiles}
          handleResetPublishHistory={props.handleResetPublishHistory}
          handleClearFiles={props.handleClearFiles}
        />
      </div>

      {/* 3. Источник текста (Text Source) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <TextSourceSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          newEmojiLabel={props.newEmojiLabel}
          setNewEmojiLabel={props.setNewEmojiLabel}
          newEmojiId={props.newEmojiId}
          setNewEmojiId={props.setNewEmojiId}
          handleInsertEmojiToPrompt={props.handleInsertEmojiToPrompt}
          handleRemoveEmoji={props.handleRemoveEmoji}
          handleAddEmoji={props.handleAddEmoji}
        />
      </div>

      {/* 4. Файловый менеджер (File Manager & Sequence) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <FileManagerSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          files={props.files}
          logs={props.logs}
          selectedFile={props.selectedFile}
          setSelectedFile={props.setSelectedFile}
          dragActive={props.dragActive}
          setDragActive={props.setDragActive}
          processFiles={props.processFiles}
          handleClearFiles={props.handleClearFiles}
          handleResetPublishStatus={props.handleResetPublishStatus}
          handleDeleteFile={props.handleDeleteFile}
        />
      </div>

      {/* 5. Платформы (Platforms) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <PlatformsSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          activeDestination={props.activeDestination}
          setActiveDestination={props.setActiveDestination}
        />
      </div>

      {/* 6. Настройка API (API Settings) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <ApiSettingsSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          activeDestination={props.activeDestination}
          setActiveDestination={props.setActiveDestination}
          handleTestConnection={props.handleTestConnection}
          isLoadingFiles={props.isLoadingFiles}
        />
      </div>

      {/* 7. Режим работы (Operating Mode) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <OperatingModeSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          serviceMode={props.serviceMode}
          setServiceMode={props.setServiceMode}
        />
      </div>

      {/* 8. Планировщик (Scheduler) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <SchedulerSection
          config={props.config}
          handleConfigChange={props.handleConfigChange}
          serviceMode={props.serviceMode}
          singlePostTimeMode={props.singlePostTimeMode}
          setSinglePostTimeMode={props.setSinglePostTimeMode}
          manualScheduledTime={props.manualScheduledTime}
          setManualScheduledTime={props.setManualScheduledTime}
        />
      </div>

      {/* 9. Мониторинг (Monitoring) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <MonitoringSection
          config={props.config}
          status={props.status}
          handleToggleActive={props.handleToggleActive}
          handlePostNow={props.handlePostNow}
          handleScheduleAll={props.handleScheduleAll}
          isPostingManual={props.isPostingManual}
          isSchedulingAll={props.isSchedulingAll}
          filesCount={props.files.length}
          logs={props.logs}
          manualPostResult={props.manualPostResult}
        />
      </div>

      {/* 10. История (History) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-2xs">
        <HistorySection
          logs={props.logs}
          searchQuery={props.searchQuery}
          setSearchQuery={props.setSearchQuery}
          statusFilter={props.statusFilter}
          setStatusFilter={props.setStatusFilter}
          destinationFilter={props.destinationFilter}
          setDestinationFilter={props.setDestinationFilter}
          handleExportHistory={props.handleExportHistory}
          handleImportHistory={props.handleImportHistory}
          handleClearHistory={props.handleClearHistory}
          handleDeleteLog={props.handleDeleteLog}
          isImporting={props.isImporting}
          importMessage={props.importMessage}
          getPostUrl={props.getPostUrl}
        />
      </div>
    </div>
  );
}
