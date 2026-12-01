import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Workout, Exercise, PersonalRecord, UserSettings, PlannedWorkout, CalendarDayRecord, WeeklySchedule, BodyMetric } from '../types/workout';
import { formatDurationHuman, formatDate } from '../utils/formatters';
import { overloadEngine } from './overloadEngine';
import { prEngine } from './prEngine';
import { calendarEngine } from './calendarEngine';
import { storageService } from './storageService';
import { PDF_LOGO_DATA_URI } from '../assets/pdfLogo';

export class PDFReportService {
  // Brand styling colors
  private primaryColor = [16, 185, 129] as [number, number, number]; // Emerald #10b981
  private darkColor = [15, 23, 42] as [number, number, number]; // Slate-900 #0f172a
  private subtleColor = [100, 116, 139] as [number, number, number]; // Slate-500
  private lightBg = [248, 250, 252] as [number, number, number]; // Slate-50

  private addHeaderFooter(doc: jsPDF, pageNumber: number, totalPages: number, title: string, userName: string) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Top Header Banner
    doc.setFillColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.rect(0, 0, pageWidth, 18, 'F');

    // Accent line
    doc.setFillColor(this.primaryColor[0], this.primaryColor[1], this.primaryColor[2]);
    doc.rect(0, 18, pageWidth, 1.5, 'F');

    // Header brand logo + text
    try {
      doc.addImage(PDF_LOGO_DATA_URI, 'PNG', 12, 3.5, 11, 11);
    } catch {
      // Fallback gracefully if PDF image encoding is unavailable
    }
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('APEXFIT // PERSONAL WORKOUT PERFORMANCE REPORT', 26, 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`ATHLETE: ${userName.toUpperCase()}  |  DATE: ${new Date().toLocaleDateString('en-US')}`, pageWidth - 14, 11, { align: 'right' });

    // Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFontSize(8);
    doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
    doc.text(`${title} - Structured Data Export for Human & AI Assistant Analysis`, 14, pageHeight - 7);
    doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }

  // Generate the full multi-page comprehensive AI-friendly fitness report
  generateFullReportPdf(
    workouts: Workout[],
    exercises: Exercise[],
    prs: PersonalRecord[],
    settings: UserSettings,
    dateRange?: { from: string; to: string },
    reportTitle: string = 'Comprehensive Fitness Progress Report'
  ) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const unit = settings.preferredUnit || 'kg';
    const userName = settings.name || 'Athlete';

    // Retrieve calendar & body telemetry
    const plannedWorkouts = storageService.getPlannedWorkouts();
    const dayRecords = storageService.getDayRecords();
    const schedule = storageService.getWeeklySchedule();
    const bodyMetrics = storageService.getBodyMetrics();

    // Filter workouts by date range if provided
    let filtered = [...workouts];
    if (dateRange?.from) {
      filtered = filtered.filter(w => w.date >= dateRange.from);
    }
    if (dateRange?.to) {
      filtered = filtered.filter(w => w.date <= dateRange.to);
    }

    const chronologicalWorkouts = [...filtered].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Aggregate key metrics
    const totalWorkouts = chronologicalWorkouts.length;
    const totalDurationSeconds = chronologicalWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0);
    const totalReps = chronologicalWorkouts.reduce((sum, w) => sum + (w.totalReps || 0), 0);
    const totalVolume = chronologicalWorkouts.reduce((sum, w) => sum + (w.totalVolume || 0), 0);
    const totalSets = chronologicalWorkouts.reduce((sum, w) => sum + (w.totalSets || 0), 0);

    const rpeWorkouts = chronologicalWorkouts.filter(w => w.rpe !== undefined && w.rpe > 0);
    const avgRpe = rpeWorkouts.length > 0 ? (rpeWorkouts.reduce((sum, w) => sum + (w.rpe || 0), 0) / rpeWorkouts.length).toFixed(1) : 'N/A';

    const firstDate = chronologicalWorkouts[0]?.date || 'N/A';
    const lastDate = chronologicalWorkouts[chronologicalWorkouts.length - 1]?.date || 'N/A';
    const periodLabel = `${formatDate(firstDate)} to ${formatDate(lastDate)}`;

    const streakData = calendarEngine.calculateStreaks(chronologicalWorkouts, dayRecords, schedule);
    const calStats = calendarEngine.calculateStatistics(chronologicalWorkouts, plannedWorkouts, dayRecords, schedule);
    const missedReasons = calendarEngine.getMissedWorkoutReasons(plannedWorkouts, dayRecords);
    const muscleBalance = overloadEngine.analyzeMuscleBalance(chronologicalWorkouts);
    const latestPRs = prs.length > 0 ? prs : prEngine.calculateAllPRs(chronologicalWorkouts);

    // Body metric stats
    const sortedMetrics = [...bodyMetrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const startingWeight = sortedMetrics[0]?.weight || settings.weight || 0;
    const currentWeight = sortedMetrics[sortedMetrics.length - 1]?.weight || settings.weight || 0;
    const weightChange = currentWeight && startingWeight ? currentWeight - startingWeight : 0;

    // ==========================================
    // PAGE 1: EXECUTIVE OVERVIEW & CONSISTENCY
    // ==========================================
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text(reportTitle, 14, 30);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
    doc.text(`Performance telemetry, long-term calendar consistency, and body metrics for ${userName}`, 14, 35);

    // Profile metadata
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 39, 182, 17, 2, 2, 'F');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text('ATHLETE PROFILE:', 18, 46);
    doc.setFont('helvetica', 'normal');
    doc.text(`${userName} | Current Weight: ${currentWeight} ${unit} (Start: ${startingWeight} ${unit}, Δ ${weightChange >= 0 ? '+' : ''}${weightChange.toFixed(1)} ${unit}) | Height: ${settings.height || 'N/A'} cm`, 50, 46);

    doc.setFont('helvetica', 'bold');
    doc.text('ANALYSIS PERIOD:', 18, 52);
    doc.setFont('helvetica', 'normal');
    doc.text(`${periodLabel} (${totalWorkouts} sessions | Consistency: ${calStats.consistency}%)`, 50, 52);

    // 6 Key Stat Metric Cards
    const metrics = [
      { label: 'COMPLETED WORKOUTS', value: `${totalWorkouts}`, sub: `Streak: ${streakData.currentWorkoutStreak}d (Longest: ${streakData.longestWorkoutStreak}d)` },
      { label: 'CALENDAR CONSISTENCY', value: `${calStats.consistency}%`, sub: `${calStats.completed} / ${calStats.planned} planned sessions` },
      { label: 'TRAINING LOAD VOLUME', value: `${totalVolume.toLocaleString()} ${unit}`, sub: `${totalSets} total completed sets` },
      { label: 'TOTAL REPETITIONS', value: `${totalReps.toLocaleString()}`, sub: 'Across all movements' },
      { label: 'REST & RECOVERY', value: `${calStats.rest}R / ${calStats.recovery}Rec`, sub: `Missed: ${calStats.missed} sessions` },
      { label: 'PERSONAL RECORDS', value: `${latestPRs.length}`, sub: 'All-time verified PRs' },
    ];

    let startY = 60;
    const cardWidth = 57;
    const cardHeight = 22;
    const gap = 5;

    metrics.forEach((m, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 14 + col * (cardWidth + gap);
      const y = startY + row * (cardHeight + gap);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

      doc.setFillColor(this.primaryColor[0], this.primaryColor[1], this.primaryColor[2]);
      doc.rect(x + 3, y + 3, 2.5, cardHeight - 6, 'F');

      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
      doc.text(m.label, x + 8, y + 7);

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
      doc.text(m.value, x + 8, y + 14);

      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
      doc.text(m.sub, x + 8, y + 19);
    });

    // Calendar & Consistency Breakdown Table (Requirement 16)
    const calTableY = startY + 2 * (cardHeight + gap) + 4;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('LONG-TERM CALENDAR & CONSISTENCY TELEMETRY', 14, calTableY);

    const calRows = [
      ['Total Planned Sessions', `${calStats.planned}`, 'Planned Rest Days', `${calStats.rest}`],
      ['Completed Planned Sessions', `${calStats.completed}`, 'Active Recovery Days', `${calStats.recovery}`],
      ['Missed Planned Sessions', `${calStats.missed}`, 'Current Consistency Streak', `${streakData.currentConsistencyStreak} days`],
      ['Consistency Adherence Rate', `${calStats.consistency}%`, 'Longest Training Streak', `${streakData.longestWorkoutStreak} days`],
    ];

    autoTable(doc, {
      startY: calTableY + 4,
      head: [['Planning Metric', 'Benchmark', 'Recovery & Streak Metric', 'Benchmark']],
      body: calRows,
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 2.5 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // Missed Workout Reasons Table
    const missedEntries = Object.entries(missedReasons).filter(([_, count]) => count > 0);
    const missedTableY = (doc as any).lastAutoTable.finalY + 6;

    if (missedEntries.length > 0) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
      doc.text('MISSED WORKOUT ROOT-CAUSE ANALYSIS', 14, missedTableY);

      const missedRows = missedEntries.map(([reason, count]) => [
        reason,
        `${count} missed sessions`,
        `${Math.round((count / (calStats.missed || 1)) * 100)}% of total missed`,
      ]);

      autoTable(doc, {
        startY: missedTableY + 3,
        head: [['Reason Given', 'Occurrences', 'Proportion']],
        body: missedRows,
        theme: 'grid',
        headStyles: { fillColor: [225, 29, 72], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        styles: { fontSize: 8, textColor: 51, cellPadding: 2 },
        margin: { left: 14, right: 14 },
      });
    }

    // ==========================================
    // PAGE 2: WORKOUT HISTORY TABLE
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 2: WORKOUT LOG & SESSION HISTORY', 14, 30);

    const historyRows = chronologicalWorkouts.map(w => [
      formatDate(w.date),
      w.name || 'Workout Session',
      `${Math.round((w.duration || 0) / 60)} min`,
      w.exercises.length,
      w.totalSets,
      w.totalReps,
      `${(w.totalVolume || 0).toLocaleString()} ${unit}`,
      w.rpe ? `${w.rpe}/10` : '-',
      (w.notes || '').substring(0, 35) + ((w.notes || '').length > 35 ? '...' : ''),
    ]);

    autoTable(doc, {
      startY: 36,
      head: [['Date', 'Workout Name', 'Duration', 'Exercises', 'Sets', 'Reps', `Volume (${unit})`, 'RPE', 'Notes']],
      body: historyRows.length > 0 ? historyRows : [['No workout records found in this range.', '', '', '', '', '', '', '', '']],
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 2.5 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // ==========================================
    // PAGE 3: EXERCISE PROGRESSION ANALYSIS
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 3: EXERCISE PROGRESSION & PERFORMANCE DELTAS', 14, 30);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
    doc.text('Comparison of baseline performance vs latest session for all tracked movements.', 14, 35);

    const exerciseStatsMap = new Map<string, any>();
    chronologicalWorkouts.forEach(w => {
      w.exercises.forEach(e => {
        const completed = e.sets.filter(s => s.completed);
        if (completed.length === 0) return;

        let perfSummary = '';
        const f = completed[0];
        if (f.weight && f.weight > 0) {
          perfSummary = `${f.weight}kg × ${f.reps} (${completed.length} sets)`;
        } else if (f.duration && f.duration > 0) {
          perfSummary = `${f.duration}s hold (${completed.length} sets)`;
        } else {
          perfSummary = `${f.reps} reps (${completed.length} sets)`;
        }

        const existing = exerciseStatsMap.get(e.exerciseId);
        if (!existing) {
          exerciseStatsMap.set(e.exerciseId, {
            name: e.exerciseName,
            muscleGroup: e.muscleGroup,
            firstDate: w.date,
            firstPerf: perfSummary,
            latestDate: w.date,
            latestPerf: perfSummary,
            prNote: '-',
          });
        } else {
          existing.latestDate = w.date;
          existing.latestPerf = perfSummary;
        }
      });
    });

    latestPRs.forEach(pr => {
      const match = exerciseStatsMap.get(pr.exerciseId);
      if (match) match.prNote = `${pr.value} ${pr.unit} (${pr.type})`;
    });

    const progressRows = Array.from(exerciseStatsMap.values()).map(stat => [
      stat.name,
      stat.muscleGroup,
      `${stat.firstPerf}\n(${formatDate(stat.firstDate)})`,
      `${stat.latestPerf}\n(${formatDate(stat.latestDate)})`,
      stat.prNote,
    ]);

    autoTable(doc, {
      startY: 40,
      head: [['Exercise Movement', 'Muscle Group', 'First Baseline Recorded', 'Latest Session Recorded', 'Personal Record (PR)']],
      body: progressRows.length > 0 ? progressRows : [['No exercises logged yet.', '', '', '', '']],
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 3 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // ==========================================
    // PAGE 4: MUSCLE GROUP ANALYSIS
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 4: MUSCLE GROUP DISTRIBUTION & VOLUME ANALYSIS', 14, 30);

    const muscleStats: Record<string, { sets: number; volume: number; reps: number; duration: number; exercises: Set<string> }> = {
      Chest: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Back: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Shoulders: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Biceps: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Triceps: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Legs: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Core: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
      Cardio: { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() },
    };

    chronologicalWorkouts.forEach(w => {
      w.exercises.forEach(e => {
        const group = e.muscleGroup;
        if (!muscleStats[group]) {
          muscleStats[group] = { sets: 0, volume: 0, reps: 0, duration: 0, exercises: new Set() };
        }
        muscleStats[group].exercises.add(e.exerciseName);
        e.sets.forEach(s => {
          if (!s.completed) return;
          muscleStats[group].sets += 1;
          if (s.reps) muscleStats[group].reps += s.reps;
          if (s.weight && s.reps) muscleStats[group].volume += s.weight * s.reps;
          if (s.duration) muscleStats[group].duration += s.duration;
        });
      });
    });

    const muscleRows = Object.entries(muscleStats).map(([group, data]) => {
      const pct = totalSets > 0 ? ((data.sets / totalSets) * 100).toFixed(1) + '%' : '0%';
      return [
        group,
        data.sets,
        `${pct}`,
        `${data.volume.toLocaleString()} ${unit}`,
        `${data.reps.toLocaleString()}`,
        data.duration > 0 ? formatDurationHuman(data.duration) : '-',
        Array.from(data.exercises).slice(0, 3).join(', ') + (data.exercises.size > 3 ? ` (+${data.exercises.size - 3} more)` : ''),
      ];
    });

    autoTable(doc, {
      startY: 38,
      head: [['Muscle Group', 'Total Sets', 'Volume Share (%)', `Total Weight Volume`, 'Total Reps', 'Time Under Tension', 'Sample Exercises Logged']],
      body: muscleRows,
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 3 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // ==========================================
    // PAGE 5: PERSONAL RECORDS & BODY METRICS
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 5: PERSONAL RECORDS & BODY METRICS', 14, 30);

    const prRows = latestPRs.map(pr => [
      pr.exerciseName,
      pr.muscleGroup,
      pr.type === 'weight' ? 'Heaviest Weight' :
      pr.type === 'reps' ? 'Max Single Set Reps' :
      pr.type === 'total_reps' ? 'Max Workout Reps' :
      pr.type === 'duration' ? 'Longest Hold Duration' : 'Total Volume',
      `${pr.value} ${pr.unit}`,
      formatDate(pr.date),
    ]);

    autoTable(doc, {
      startY: 36,
      head: [['Exercise Movement', 'Muscle Group', 'Record Category', 'PR Benchmark Value', 'Date Established']],
      body: prRows.length > 0 ? prRows : [['No Personal Records established yet.', '', '', '', '']],
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 2.5 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // Body Metrics Table (Requirement 16)
    const bodyTableY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('BODY WEIGHT & ANTHROPOMETRIC TREND', 14, bodyTableY);

    const bmRows = sortedMetrics.map(m => [
      formatDate(m.date),
      `${m.weight} ${unit}`,
      m.waist ? `${m.waist} cm` : '-',
      m.chest ? `${m.chest} cm` : '-',
      m.arms ? `${m.arms} cm` : '-',
      m.thighs ? `${m.thighs} cm` : '-',
      m.notes || '-',
    ]);

    autoTable(doc, {
      startY: bodyTableY + 4,
      head: [['Date', `Weight (${unit})`, 'Waist', 'Chest', 'Arms', 'Thighs', 'Measurement Notes']],
      body: bmRows.length > 0 ? bmRows : [['No body measurements logged yet.', '', '', '', '', '', '']],
      theme: 'grid',
      headStyles: { fillColor: [13, 148, 136], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 7.5, textColor: 51, cellPadding: 2 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // ==========================================
    // PAGE 6: COMPLETE DETAILED RAW WORKOUT DATA
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 6: COMPLETE GRANULAR RAW WORKOUT DATA', 14, 30);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
    doc.text('Uncompressed raw telemetric data table for complete verification and AI LLM prompt analysis.', 14, 35);

    const rawRows: (string | number)[][] = [];
    chronologicalWorkouts.forEach(w => {
      w.exercises.forEach(e => {
        e.sets.forEach(s => {
          rawRows.push([
            w.date,
            w.name,
            e.exerciseName,
            e.muscleGroup,
            `Set ${s.setNumber}`,
            s.weight !== undefined && s.weight > 0 ? `${s.weight} ${unit}` : 'Bodyweight',
            s.reps !== undefined ? s.reps : '-',
            s.duration !== undefined ? `${s.duration}s` : '-',
            s.restDuration !== undefined ? `${s.restDuration}s` : '-',
            s.notes || e.notes || '-',
          ]);
        });
      });
    });

    autoTable(doc, {
      startY: 40,
      head: [['Date', 'Workout', 'Exercise', 'Muscle', 'Set', 'Weight', 'Reps', 'Duration', 'Rest', 'Notes']],
      body: rawRows.length > 0 ? rawRows : [['No raw sets logged yet.', '', '', '', '', '', '', '', '', '']],
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 7.5, fontStyle: 'bold' },
      styles: { fontSize: 7, textColor: 51, cellPadding: 2 },
      alternateRowStyles: { fillColor: this.lightBg },
      margin: { left: 14, right: 14 },
    });

    // ==========================================
    // PAGE 7: PROGRESS SUMMARY & ACTIONABLE PLAN
    // ==========================================
    doc.addPage();
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('PAGE 7: PROGRESS SUMMARY & ACTIONABLE RECOMMENDATIONS', 14, 30);

    const longestWorkout = [...chronologicalWorkouts].sort((a, b) => (b.duration || 0) - (a.duration || 0))[0];
    const highestVolWorkout = [...chronologicalWorkouts].sort((a, b) => (b.totalVolume || 0) - (a.totalVolume || 0))[0];

    const highlightsTable = [
      ['Total Training Sessions Completed', `${totalWorkouts} workouts`],
      ['Calendar Consistency Score', `${calStats.consistency}% (${calStats.completed} completed / ${calStats.planned} planned)`],
      ['Current Consistency Streak', `${streakData.currentConsistencyStreak} consecutive scheduled days adhered`],
      ['Total Cumulative Load Lifted', `${totalVolume.toLocaleString()} ${unit}`],
      ['Total Repetitions Completed', `${totalReps.toLocaleString()} reps`],
      ['Longest Single Session', longestWorkout ? `${longestWorkout.name} (${formatDate(longestWorkout.date)} - ${Math.round(longestWorkout.duration / 60)} min)` : 'N/A'],
      ['Highest Volume Workout', highestVolWorkout ? `${highestVolWorkout.name} (${formatDate(highestVolWorkout.date)} - ${highestVolWorkout.totalVolume.toLocaleString()} ${unit})` : 'N/A'],
      ['Body Composition Delta', `Start: ${startingWeight}${unit} → Current: ${currentWeight}${unit} (${weightChange >= 0 ? '+' : ''}${weightChange.toFixed(1)}${unit})`],
      ['Personal Records Established', `${latestPRs.length} all-time PRs`],
      ['Most Trained Muscle Group', `${muscleBalance.mostTrained}`],
      ['Under-Trained / Neglected Groups', muscleBalance.neglected.length > 0 ? muscleBalance.neglected.join(', ') : 'None (Balanced)'],
    ];

    autoTable(doc, {
      startY: 38,
      head: [['Key Performance Indicator', 'Benchmark Result']],
      body: highlightsTable,
      theme: 'grid',
      headStyles: { fillColor: this.darkColor, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
      styles: { fontSize: 8, textColor: 51, cellPadding: 2.8 },
      margin: { left: 14, right: 14 },
    });

    // Actionable Recommendations Block
    const finalY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.text('ACTIONABLE RECOMMENDATIONS FOR NEXT TRAINING CYCLE', 14, finalY);

    const recs = [
      `1. Progressive Overload Target: On your next session, prioritize progressive resistance on primary compound lifts (push-ups and bicep curls) by adding either +1 to +2 reps or bumping load by 1kg.`,
      `2. Structural Balance: ${muscleBalance.advice}`,
      `3. Consistency Strategy: Over this cycle, you adhered to ${calStats.consistency}% of planned sessions. Primary recorded disruption was "${Object.entries(missedReasons).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'Schedule conflicts'}". Protect your planned training windows.`,
      `4. Recovery Discipline: Maintain designated rest days (${calStats.rest} recorded) to ensure central nervous system recovery without breaking your consistency streak.`,
      `5. AI Assistance Instruction: You can paste the raw tables from Pages 2, 5, and 6 into any AI model to generate custom weekly microcycles and nutrition macros tailored to this exact volume load.`,
    ];

    let recY = finalY + 6;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    recs.forEach(r => {
      const lines = doc.splitTextToSize(r, 180);
      doc.text(lines, 14, recY);
      recY += lines.length * 4.1 + 1.8;
    });

    // Stamp headers and footers across all generated pages
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      this.addHeaderFooter(doc, i, totalPages, reportTitle, userName);
    }

    // Save and download
    const filename = `ApexFit_Report_${userName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
    return filename;
  }

  // Generate single workout PDF
  generateSingleWorkoutPdf(workout: Workout, settings: UserSettings) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const unit = settings.preferredUnit || 'kg';
    const userName = settings.name || 'Athlete';

    // Header
    doc.setFillColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.rect(0, 0, 210, 18, 'F');
    doc.setFillColor(this.primaryColor[0], this.primaryColor[1], this.primaryColor[2]);
    doc.rect(0, 18, 210, 1.5, 'F');

    try {
      doc.addImage(PDF_LOGO_DATA_URI, 'PNG', 12, 3.5, 11, 11);
    } catch {
      // Fallback gracefully if PDF image encoding is unavailable
    }
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('APEXFIT // INDIVIDUAL SESSION WORKOUT LOG', 26, 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`ATHLETE: ${userName.toUpperCase()} | DATE: ${formatDate(workout.date)}`, 196, 11, { align: 'right' });

    // Workout summary
    doc.setTextColor(this.darkColor[0], this.darkColor[1], this.darkColor[2]);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(workout.name || 'Workout Session', 14, 30);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(this.subtleColor[0], this.subtleColor[1], this.subtleColor[2]);
    doc.text(`Completed on ${formatDate(workout.date)} | Duration: ${Math.round((workout.duration || 0) / 60)} min | RPE: ${workout.rpe || 'N/A'}/10 | Energy: ${workout.energy || 'N/A'}/10`, 14, 36);

    const rows: (string | number)[][] = [];
    workout.exercises.forEach(e => {
      e.sets.forEach(s => {
        rows.push([
          e.exerciseName,
          e.muscleGroup,
          `Set ${s.setNumber}`,
          s.weight !== undefined && s.weight > 0 ? `${s.weight} ${unit}` : 'Bodyweight',
          s.reps !== undefined ? s.reps : '-',
          s.duration !== undefined ? `${s.duration}s` : '-',
          s.restDuration !== undefined ? `${s.restDuration}s` : '-',
          s.notes || e.notes || '-',
        ]);
      });
    });

    autoTable(doc, {
      startY: 42,
      head: [['Exercise Movement', 'Muscle Group', 'Set', 'Weight', 'Reps', 'Duration', 'Rest Time', 'Notes']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: this.darkColor,
        textColor: 255,
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: 51,
        cellPadding: 2.8,
      },
      alternateRowStyles: {
        fillColor: this.lightBg,
      },
      margin: { left: 14, right: 14 },
    });

    const filename = `ApexFit_Workout_${formatDate(workout.date).replace(/\s+/g, '_')}.pdf`;
    doc.save(filename);
    return filename;
  }
}

export const pdfReportService = new PDFReportService();
