import React, { useState } from 'react';
import {
  Scale,
  Plus,
  TrendingUp,
  Calendar,
  Trash2,
} from 'lucide-react';
import { BodyMetric, UserSettings } from '../types/workout';
import { storageService } from '../services/storageService';
import { formatDate } from '../utils/formatters';
import { Button, Badge, Modal, Input, MetricCallout, EmptyState } from '../components/ui';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

interface BodyMetricsPageProps {
  metrics: BodyMetric[];
  settings: UserSettings;
  onRefreshMetrics: () => void;
}

export const BodyMetricsPage: React.FC<BodyMetricsPageProps> = ({
  metrics,
  settings,
  onRefreshMetrics,
}) => {
  const unit = settings.preferredUnit || 'kg';
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState<string>('');
  const [waist, setWaist] = useState<string>('');
  const [chest, setChest] = useState<string>('');
  const [arms, setArms] = useState<string>('');
  const [thighs, setThighs] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Sorted chronological metrics
  const sorted = [...metrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const startingWeight = sorted[0]?.weight || 0;
  const currentWeight = sorted[sorted.length - 1]?.weight || 0;
  const weightChange = currentWeight && startingWeight ? currentWeight - startingWeight : 0;

  const weightsList = sorted.map(m => m.weight);
  const lowestWeight = weightsList.length > 0 ? Math.min(...weightsList) : 0;
  const highestWeight = weightsList.length > 0 ? Math.max(...weightsList) : 0;

  const chartData = sorted.map(m => ({
    date: formatDate(m.date),
    weight: m.weight,
    waist: m.waist,
    chest: m.chest,
  }));

  const handleSaveMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weight);
    if (isNaN(w) || w <= 0) {
      alert('Please enter a valid body weight.');
      return;
    }

    const newMetric: BodyMetric = {
      id: `bm-${Date.now()}`,
      date,
      weight: w,
      waist: waist ? parseFloat(waist) : undefined,
      chest: chest ? parseFloat(chest) : undefined,
      arms: arms ? parseFloat(arms) : undefined,
      thighs: thighs ? parseFloat(thighs) : undefined,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    storageService.saveBodyMetric(newMetric);
    onRefreshMetrics();
    setIsModalOpen(false);
    setWeight('');
    setWaist('');
    setChest('');
    setArms('');
    setThighs('');
    setNotes('');
  };

  const handleDelete = (id: string, d: string) => {
    if (confirm(`Delete body metric entry for ${formatDate(d)}?`)) {
      storageService.deleteBodyMetric(id);
      onRefreshMetrics();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* 1. Header & Log CTA */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-900">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
            Anthropometrics
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Body Composition & Weight
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
            Track body weight trajectories, waist circumference, and limb measurements over time.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4 text-black" />}
          onClick={() => setIsModalOpen(true)}
        >
          Log Measurement
        </Button>
      </section>

      {/* 2. Weight Trend Telemetry Row */}
      <section className="space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
          Weight Trends
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 p-5 rounded-xl border border-neutral-800 bg-[#0c0c0e]">
          <MetricCallout
            label="Starting"
            value={startingWeight > 0 ? startingWeight : '—'}
            unit={unit}
            subtext="Baseline weight"
          />
          <MetricCallout
            label="Current"
            value={currentWeight > 0 ? currentWeight : '—'}
            unit={unit}
            subtext="Most recent entry"
          />
          <MetricCallout
            label="Net Delta"
            value={weightChange !== 0 ? (weightChange >= 0 ? `+${weightChange.toFixed(1)}` : weightChange.toFixed(1)) : '0.0'}
            unit={unit}
            subtext="Total change"
          />
          <MetricCallout
            label="Lowest"
            value={lowestWeight > 0 ? lowestWeight : '—'}
            unit={unit}
            subtext="Historical low"
          />
          <MetricCallout
            label="Highest"
            value={highestWeight > 0 ? highestWeight : '—'}
            unit={unit}
            subtext="Historical peak"
          />
        </div>
      </section>

      {/* 3. Weight Trajectory Chart */}
      {chartData.length > 0 && (
        <section className="p-6 rounded-xl border border-neutral-800 bg-[#0c0c0e] space-y-4">
          <div className="pb-3 border-b border-neutral-900">
            <h2 className="text-sm font-semibold text-white">Weight Progression Trajectory</h2>
            <p className="text-xs text-neutral-500">Historical trend curve ({unit}) across entries</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ffffff" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#ffffff" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#52525b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#000000',
                    borderColor: '#27272a',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="#ffffff"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#weightAreaGrad)"
                  name={`Weight (${unit})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* 4. Measurement History Ledger */}
      <section className="space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
          Historical Measurement Ledger
        </div>

        {metrics.length > 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-[#0c0c0e] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-neutral-800/80 text-[10px] uppercase tracking-wider text-neutral-500 bg-neutral-950/40">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Weight ({unit})</th>
                    <th className="py-3 px-4">Waist (cm)</th>
                    <th className="py-3 px-4">Chest (cm)</th>
                    <th className="py-3 px-4">Arms (cm)</th>
                    <th className="py-3 px-4">Thighs (cm)</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900">
                  {[...metrics]
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(m => (
                      <tr key={m.id} className="hover:bg-neutral-900/40 transition-colors">
                        <td className="py-3 px-4 text-white font-medium">{formatDate(m.date)}</td>
                        <td className="py-3 px-4 text-white font-bold">{m.weight}</td>
                        <td className="py-3 px-4 text-neutral-400">{m.waist || '—'}</td>
                        <td className="py-3 px-4 text-neutral-400">{m.chest || '—'}</td>
                        <td className="py-3 px-4 text-neutral-400">{m.arms || '—'}</td>
                        <td className="py-3 px-4 text-neutral-400">{m.thighs || '—'}</td>
                        <td className="py-3 px-4 text-neutral-500 truncate max-w-xs">{m.notes || '—'}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleDelete(m.id, m.date)}
                            className="text-neutral-600 hover:text-rose-400 transition-colors p-1"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No Body Metrics Recorded"
            description="Log your starting body weight to track progressive body composition changes."
            actionText="Log First Metric"
            onAction={() => setIsModalOpen(true)}
          />
        )}
      </section>

      {/* Log Measurement Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Log Body Metrics"
        description="Record weight and optional circumference measurements"
        maxWidth="md"
      >
        <form onSubmit={handleSaveMetric} className="space-y-4 pt-2">
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
          />

          <Input
            label={`Body Weight (${unit})`}
            type="number"
            step="0.1"
            min="10"
            max="300"
            value={weight}
            onChange={e => setWeight(e.target.value)}
            placeholder="e.g. 68.5"
            required
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Waist (cm, optional)"
              type="number"
              step="0.5"
              value={waist}
              onChange={e => setWaist(e.target.value)}
              placeholder="e.g. 78"
            />
            <Input
              label="Chest (cm, optional)"
              type="number"
              step="0.5"
              value={chest}
              onChange={e => setChest(e.target.value)}
              placeholder="e.g. 96"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Arms (cm, optional)"
              type="number"
              step="0.5"
              value={arms}
              onChange={e => setArms(e.target.value)}
              placeholder="e.g. 34"
            />
            <Input
              label="Thighs (cm, optional)"
              type="number"
              step="0.5"
              value={thighs}
              onChange={e => setThighs(e.target.value)}
              placeholder="e.g. 54"
            />
          </div>

          <Input
            label="Context Notes (Optional)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="e.g. Measured fasted in morning"
          />

          <Button type="submit" variant="primary" size="md" className="w-full">
            Save Measurement
          </Button>
        </form>
      </Modal>
    </div>
  );
};
