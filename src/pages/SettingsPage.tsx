import React, { useState, useRef } from 'react';
import {
  User,
  Download,
  Upload,
  Trash2,
  Database,
  Volume2,
  VolumeX,
  FileSpreadsheet,
  Check,
  RotateCcw,
} from 'lucide-react';
import { UserSettings } from '../types/workout';
import { storageService } from '../services/storageService';
import { Button, SectionHeader } from '../components/ui';
import { BrandLogo } from '../components/BrandLogo';

interface SettingsPageProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  onLoadDemoData: () => void;
  onClearAllData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onLoadDemoData,
  onClearAllData,
}) => {
  const [formData, setFormData] = useState<UserSettings>(settings);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.saveSettings(formData);
    onUpdateSettings(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleExportJson = () => {
    const jsonStr = storageService.exportToJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ApexFit_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csvStr = storageService.exportToCsv();
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ApexFit_Workouts_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (content) {
        const res = storageService.importFromJson(content);
        setImportMessage(res.message);
        if (res.success) {
          onUpdateSettings(storageService.getSettings());
        }
        setTimeout(() => setImportMessage(null), 5000);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-8 pb-24 lg:pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      {/* Header */}
      <div className="pb-6 border-b border-neutral-800/80">
        <SectionHeader
          title="Settings"
          description="Athlete parameters, default timers, unit standards, and complete JSON/CSV data backup."
        />
      </div>

      {/* Profile & Workout Defaults Form */}
      <form onSubmit={handleSave} className="bg-[#0c0c0e] rounded-2xl p-6 sm:p-8 border border-neutral-800/80 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800/80">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-neutral-400" />
            <h3 className="text-base font-bold text-white tracking-tight">Athlete Profile</h3>
          </div>
          {saveSuccess && (
            <span className="text-xs text-neutral-200 font-medium flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" /> Saved Successfully
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-300 block mb-1.5">Your Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-300 block mb-1.5">Age (Years)</label>
            <input
              type="number"
              min="10"
              max="120"
              value={formData.age || ''}
              onChange={e => setFormData({ ...formData, age: parseInt(e.target.value, 10) || undefined })}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none transition-colors"
              placeholder="e.g. 28"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-300 block mb-1.5">Height (cm)</label>
            <input
              type="number"
              min="50"
              max="250"
              value={formData.height || ''}
              onChange={e => setFormData({ ...formData, height: parseInt(e.target.value, 10) || undefined })}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none transition-colors"
              placeholder="e.g. 178"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-neutral-300 block mb-1.5">Bodyweight (kg)</label>
            <input
              type="number"
              min="20"
              max="300"
              step="0.5"
              value={formData.weight || ''}
              onChange={e => setFormData({ ...formData, weight: parseFloat(e.target.value) || undefined })}
              className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none transition-colors"
              placeholder="e.g. 74.5"
            />
          </div>
        </div>

        {/* Workout Defaults */}
        <div className="pt-4 border-t border-neutral-800/80 space-y-4">
          <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider font-mono">
            Workout & Timer Preferences
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1.5">Preferred Unit</label>
              <select
                value={formData.preferredUnit}
                onChange={e => setFormData({ ...formData, preferredUnit: e.target.value as 'kg' | 'lb' })}
                className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-3 py-2.5 text-xs text-white focus:border-neutral-500 focus:outline-none transition-colors"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="lb">Pounds (lb)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1.5">Default Rest Timer</label>
              <select
                value={formData.defaultRestTime}
                onChange={e => setFormData({ ...formData, defaultRestTime: parseInt(e.target.value, 10) })}
                className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-3 py-2.5 text-xs text-white focus:border-neutral-500 focus:outline-none transition-colors"
              >
                <option value={30}>30 Seconds</option>
                <option value={45}>45 Seconds</option>
                <option value={60}>60 Seconds (1 Min)</option>
                <option value={90}>90 Seconds (1.5 Min)</option>
                <option value={120}>120 Seconds (2 Min)</option>
                <option value={180}>180 Seconds (3 Min)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1.5">Target Duration (min)</label>
              <input
                type="number"
                min="10"
                max="180"
                value={formData.defaultWorkoutDuration}
                onChange={e => setFormData({ ...formData, defaultWorkoutDuration: parseInt(e.target.value, 10) || 45 })}
                className="w-full bg-[#121215] border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-white focus:border-neutral-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.soundEnabled}
                onChange={e => setFormData({ ...formData, soundEnabled: e.target.checked })}
                className="rounded border-neutral-700 bg-neutral-900 text-neutral-100 focus:ring-0 focus:ring-offset-0"
              />
              <span className="text-xs text-neutral-300 font-medium flex items-center gap-2">
                {formData.soundEnabled ? <Volume2 className="w-4 h-4 text-neutral-300" /> : <VolumeX className="w-4 h-4 text-neutral-600" />}
                Audio Chimes & Rest Alarms (Web Audio API)
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" size="md">
            Save Settings
          </Button>
        </div>
      </form>

      {/* Data Backup & Storage */}
      <div className="bg-[#0c0c0e] rounded-2xl p-6 sm:p-8 border border-neutral-800/80 space-y-5">
        <div className="flex items-center gap-2 pb-4 border-b border-neutral-800/80">
          <Database className="w-4 h-4 text-neutral-400" />
          <h3 className="text-base font-bold text-white tracking-tight">Data Persistence & Backup</h3>
        </div>

        <p className="text-xs text-neutral-400 leading-relaxed">
          All your workout sessions, sets, body metrics, and personal records are stored locally in your browser storage.
          You can back them up or transfer them anytime.
        </p>

        {importMessage && (
          <div className="p-3 rounded-xl bg-[#121215] border border-neutral-700 text-xs text-neutral-200">
            {importMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={handleExportJson}
            className="p-4 rounded-xl bg-[#121215] hover:bg-[#16161a] border border-neutral-800 hover:border-neutral-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-semibold text-xs text-neutral-200 group-hover:text-white">Export to JSON</div>
              <div className="text-[10px] text-neutral-500 mt-0.5">Complete database snapshot</div>
            </div>
            <Download className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" />
          </button>

          <button
            onClick={handleExportCsv}
            className="p-4 rounded-xl bg-[#121215] hover:bg-[#16161a] border border-neutral-800 hover:border-neutral-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-semibold text-xs text-neutral-200 group-hover:text-white">Export to CSV</div>
              <div className="text-[10px] text-neutral-500 mt-0.5">Spreadsheet table of sets</div>
            </div>
            <FileSpreadsheet className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" />
          </button>

          <label className="p-4 rounded-xl bg-[#121215] hover:bg-[#16161a] border border-neutral-800 hover:border-neutral-700 text-left transition-colors flex items-center justify-between group cursor-pointer">
            <div>
              <div className="font-semibold text-xs text-neutral-200 group-hover:text-white">Import from JSON</div>
              <div className="text-[10px] text-neutral-500 mt-0.5">Restore or load workout history</div>
            </div>
            <Upload className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" />
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        {/* Demo Data & Danger Zone */}
        <div className="pt-4 border-t border-neutral-800/80 flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (confirm('Load 3 sample workouts into your history? This is great for previewing charts and PDF generator.')) {
                onLoadDemoData();
              }
            }}
            icon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Load Demo Data (3 Sessions)
          </Button>

          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirm('WARNING: Are you sure you want to delete ALL workout history and reset to an empty state? This cannot be undone.')) {
                onClearAllData();
              }
            }}
            icon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Wipe All Workout Data
          </Button>
        </div>
      </div>

      {/* System Brand Footer */}
      <div className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/70 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo variant="badge" size="lg" decorative className="border border-white/10" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-white tracking-tight">ApexFit</span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-900/50">
                PRO
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              Local-First Performance Telemetry &amp; Progressive Overload System
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-neutral-500 shrink-0">v2.0</span>
      </div>
    </div>
  );
};
