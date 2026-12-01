import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Sparkles,
  Copy,
  Check,
  Layers,
  Table,
} from 'lucide-react';
import { Workout, Exercise, PersonalRecord, UserSettings } from '../types/workout';
import { pdfReportService } from '../services/pdfReportService';
import { formatDate } from '../utils/formatters';
import { Button, SectionHeader } from '../components/ui';
import { BrandLogo } from '../components/BrandLogo';

interface PdfReportsPageProps {
  workouts: Workout[];
  exercises: Exercise[];
  prs: PersonalRecord[];
  settings: UserSettings;
}

export const PdfReportsPage: React.FC<PdfReportsPageProps> = ({
  workouts,
  exercises,
  prs,
  settings,
}) => {
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const sortedWorkouts = [...workouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const latestWorkout = sortedWorkouts[0] || null;

  const handleExportLatest = () => {
    if (!latestWorkout) {
      alert('No workouts recorded yet to export.');
      return;
    }
    setIsGenerating(true);
    setTimeout(() => {
      pdfReportService.generateSingleWorkoutPdf(latestWorkout, settings);
      setIsGenerating(false);
    }, 150);
  };

  const handleExportWeekly = () => {
    if (workouts.length === 0) {
      alert('No workouts recorded yet.');
      return;
    }
    const today = new Date();
    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(today.getDate() - 7);

    setIsGenerating(true);
    setTimeout(() => {
      pdfReportService.generateFullReportPdf(
        workouts,
        exercises,
        prs,
        settings,
        {
          from: oneWeekAgo.toISOString().split('T')[0],
          to: today.toISOString().split('T')[0],
        },
        'Weekly Fitness Performance & AI Analysis Report'
      );
      setIsGenerating(false);
    }, 150);
  };

  const handleExportMonthly = () => {
    if (workouts.length === 0) {
      alert('No workouts recorded yet.');
      return;
    }
    const today = new Date();
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setDate(today.getDate() - 30);

    setIsGenerating(true);
    setTimeout(() => {
      pdfReportService.generateFullReportPdf(
        workouts,
        exercises,
        prs,
        settings,
        {
          from: oneMonthAgo.toISOString().split('T')[0],
          to: today.toISOString().split('T')[0],
        },
        'Monthly Fitness Performance & Progression Report'
      );
      setIsGenerating(false);
    }, 150);
  };

  const handleExportCustom = () => {
    if (workouts.length === 0) {
      alert('No workouts recorded yet.');
      return;
    }
    setIsGenerating(true);
    setTimeout(() => {
      pdfReportService.generateFullReportPdf(
        workouts,
        exercises,
        prs,
        settings,
        { from: fromDate, to: toDate },
        `Custom Fitness Telemetry Report (${fromDate} to ${toDate})`
      );
      setIsGenerating(false);
    }, 150);
  };

  const aiPromptText = `I am attaching my official ApexFit workout performance PDF report containing complete structured telemetry.

Please perform a comprehensive physical trainer analysis:
1. Review my raw sets, weights, and repetitions on Page 6.
2. Evaluate my progressive overload consistency across my core compound exercises.
3. Analyze my muscle group balance on Page 4 and identify any neglected movements or biomechanical imbalances.
4. Assess my Rate of Perceived Exertion (RPE) and energy fatigue levels.
5. Prescribe an actionable training plan and target weights/reps for my next week of workouts.`;

  const handleCopyAiPrompt = () => {
    navigator.clipboard.writeText(aiPromptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  return (
    <div className="space-y-8 pb-24 lg:pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      {/* Header */}
      <div className="pb-6 border-b border-neutral-800/80">
        <SectionHeader
          title="PDF Reports & AI Telemetry"
          description="Generate structured vector PDF reports engineered for sports performance analysis and LLM evaluation."
        />
      </div>

      {/* 4 Quick Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Latest Workout */}
        <div className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/80 hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#121215] border border-neutral-800 flex items-center justify-center text-neutral-200">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Latest Workout</h3>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                {latestWorkout
                  ? `${latestWorkout.name} (${formatDate(latestWorkout.date)})`
                  : 'No session logged yet'}
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={handleExportLatest}
            disabled={!latestWorkout || isGenerating}
            icon={<Download className="w-4 h-4" />}
          >
            Export Workout PDF
          </Button>
        </div>

        {/* Weekly Report */}
        <div className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/80 hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#121215] border border-neutral-800 flex items-center justify-center text-neutral-200">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Weekly Report</h3>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                Past 7 days performance, volume progression & PRs.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleExportWeekly}
            disabled={workouts.length === 0 || isGenerating}
            icon={<Download className="w-4 h-4" />}
          >
            Generate Weekly PDF
          </Button>
        </div>

        {/* Monthly Report */}
        <div className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/80 hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#121215] border border-neutral-800 flex items-center justify-center text-neutral-200">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Monthly Report</h3>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                30-day macrocycle progression & biomechanical trends.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleExportMonthly}
            disabled={workouts.length === 0 || isGenerating}
            icon={<Download className="w-4 h-4" />}
          >
            Generate Monthly PDF
          </Button>
        </div>

        {/* Custom Date Range Card */}
        <div className="bg-[#0c0c0e] rounded-2xl p-5 border border-neutral-800/80 hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#121215] border border-neutral-800 flex items-center justify-center text-neutral-200">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Custom Range</h3>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div>
                  <span className="text-[10px] text-neutral-500 font-mono block mb-1">From:</span>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="w-full bg-[#121215] border border-neutral-800 rounded-lg px-2 py-1.5 text-xs text-neutral-200 focus:border-neutral-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-neutral-500 font-mono block mb-1">To:</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="w-full bg-[#121215] border border-neutral-800 rounded-lg px-2 py-1.5 text-xs text-neutral-200 focus:border-neutral-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleExportCustom}
            disabled={workouts.length === 0 || isGenerating}
            icon={<Download className="w-4 h-4" />}
          >
            Generate Custom PDF
          </Button>
        </div>
      </div>

      {/* 7-Page Architecture Blueprint Overview */}
      <div className="bg-[#0c0c0e] rounded-2xl p-6 sm:p-8 border border-neutral-800/80 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              7-Page PDF Report Specification
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Structured vector document rendered via jsPDF with machine-readable tables.
            </p>
          </div>
          <BrandLogo variant="badge" size="md" decorative className="border border-white/10 hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              page: 'Page 1',
              title: 'Executive Overview',
              desc: 'Athlete metrics, date bounds, total volume, sets, reps, average RPE & executive training summary.',
            },
            {
              page: 'Page 2',
              title: 'Workout History Log',
              desc: 'Tabular log: Date, Workout Name, Duration, Exercise count, Sets, Reps, Volume, and RPE rating.',
            },
            {
              page: 'Page 3',
              title: 'Exercise Progression',
              desc: 'First baseline vs latest session recorded, % change, and all-time personal records.',
            },
            {
              page: 'Page 4',
              title: 'Muscle Group Breakdown',
              desc: 'Chest, Back, Shoulders, Arms, Legs, Core, Cardio sets distribution, volume percentages & time under tension.',
            },
            {
              page: 'Page 5',
              title: 'Personal Records (PRs)',
              desc: 'Hall of Fame: Weight PR, Rep PR, Total Rep PR, and Duration PR with established dates.',
            },
            {
              page: 'Page 6',
              title: 'Complete Granular Raw Data',
              desc: 'Uncompressed raw telemetry log: Every single date, exercise, set #, weight, reps, duration, rest time & notes.',
            },
            {
              page: 'Page 7',
              title: 'Progress Summary & Plan',
              desc: 'Peak volume workout, neglected muscle warnings, and actionable recommendations for the next cycle.',
            },
          ].map(p => (
            <div
              key={p.page}
              className="p-4 rounded-xl bg-[#121215] border border-neutral-800/80 space-y-1.5"
            >
              <span className="text-[11px] font-mono font-medium text-neutral-400">{p.page}</span>
              <h4 className="font-semibold text-neutral-200 text-sm">{p.title}</h4>
              <p className="text-xs text-neutral-500 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI LLM Assistant Companion Box */}
      <div className="bg-[#0c0c0e] rounded-2xl p-6 sm:p-8 border border-neutral-800/80 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-neutral-300" />
            <h3 className="font-bold text-white text-base">AI Assistant Prompt Companion</h3>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyAiPrompt}
            icon={copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copiedPrompt ? 'Copied to Clipboard!' : 'Copy Prompt'}
          </Button>
        </div>

        <p className="text-xs text-neutral-400">
          Upload your exported PDF into Claude, ChatGPT, or Gemini alongside this pre-engineered
          prompt for an automated deep sports performance breakdown:
        </p>

        <pre className="p-4 rounded-xl bg-[#060608] border border-neutral-850 text-xs font-mono text-neutral-300 whitespace-pre-wrap leading-relaxed">
          {aiPromptText}
        </pre>
      </div>
    </div>
  );
};
