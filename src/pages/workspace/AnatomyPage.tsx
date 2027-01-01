import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Dumbbell } from 'lucide-react';
import { SectionStage, KineticTile } from '../../components/kinetic';
import { MonochromeAnatomyDiagram } from '../../components/anatomy/MonochromeAnatomyDiagram';
import { getDetailVariantForMuscles } from '../../components/anatomy/anatomyAssets';
import { useKineticRouter } from '../../router/KineticRouter';
import { useKineticStore } from '../../store';
import { calculatePeriodAnatomy, calculateWorkoutAnatomy, ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { getExerciseHistory } from '../../domain/engines/exerciseEngine';
import { AnatomicalMuscle, MuscleActivationLevel, Workout } from '../../domain/models/workout';
import { getTodayDateString } from '../../utils/formatters';

type WindowDays = 7 | 30 | 90;
const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export const AnatomyPage: React.FC = () => {
  const { state } = useKineticStore();
  const { navigate } = useKineticRouter();
  const [view, setView] = useState<'front' | 'back'>('front');
  const [displayMode, setDisplayMode] = useState<'full' | 'detail'>('full');
  const [windowDays, setWindowDays] = useState<WindowDays>(7);
  const [selected, setSelected] = useState<AnatomicalMuscle>('chest');
  const today = getTodayDateString();
  const workouts = useMemo(() => state.workouts
    .filter((w) => w.status === 'completed')
    .map((workout) => ({ ...workout, exercises: workout.exercises
      .map((exercise) => ({ ...exercise, sets: exercise.sets.filter((set) => set.completed) }))
      .filter((exercise) => exercise.sets.length > 0) })), [state.workouts]);
  const period = useMemo(() => calculatePeriodAnatomy(workouts, {
    catalog: state.exercises, referenceDate: today, windowDays, targetUnit: state.settings.preferredUnit,
  }), [workouts, state.exercises, state.settings.preferredUnit, today, windowDays]);
  const muscle = ANATOMICAL_MUSCLES[selected];
  const relevant = useMemo(() => workouts
    .filter((w) => w.date <= today && w.exercises.some((ex) => {
      const map = resolveExerciseAnatomy(ex.exerciseId, ex.exerciseName, ex.muscleGroup, state.exercises);
      return [...map.primaryMuscles, ...map.secondaryMuscles].includes(selected) && ex.sets.some((s) => s.completed);
    }))
    .sort((a, b) => b.date.localeCompare(a.date)), [workouts, state.exercises, today, selected]);
  const rangeWorkouts = useMemo(() => relevant.filter((w) => {
    const age = (Date.parse(`${today}T12:00:00`) - Date.parse(`${w.date}T12:00:00`)) / 86400000;
    return age >= 0 && age < windowDays;
  }), [relevant, today, windowDays]);
  const activated = useMemo(() => {
    const out: Partial<Record<AnatomicalMuscle, MuscleActivationLevel>> = {};
    for (const w of workouts) {
      const age = (Date.parse(`${today}T12:00:00`) - Date.parse(`${w.date}T12:00:00`)) / 86400000;
      if (age < 0 || age >= windowDays) continue;
      const summary = calculateWorkoutAnatomy(w, { catalog: state.exercises, targetUnit: state.settings.preferredUnit });
      for (const [id, activity] of Object.entries(summary.activationMap)) {
        if (activity.score <= 0) continue;
        const prev = out[id as AnatomicalMuscle];
        const score = activity.score;
        out[id as AnatomicalMuscle] = {
          muscle: id as AnatomicalMuscle, label: activity.label, view: activity.view,
          level: Math.max(score, prev?.score || 0) >= 60 ? 'high' : Math.max(score, prev?.score || 0) >= 25 ? 'medium' : 'low',
          score: Math.max(score, prev?.score || 0), setsCount: (prev?.setsCount || 0) + activity.setsCount,
          volumeLoad: (prev?.volumeLoad || 0) + activity.volumeLoad, isPrimary: Boolean(prev?.isPrimary || activity.isPrimary),
        };
      }
    }
    return out;
  }, [workouts, today, windowDays, state.exercises, state.settings.preferredUnit]);
  const exerciseRows = useMemo(() => {
    const ids = new Set(rangeWorkouts.flatMap((w) => w.exercises.filter((ex) => {
      const map = resolveExerciseAnatomy(ex.exerciseId, ex.exerciseName, ex.muscleGroup, state.exercises);
      return [...map.primaryMuscles, ...map.secondaryMuscles].includes(selected) && ex.sets.some((s) => s.completed);
    }).map((ex) => ex.exerciseId)));
    return state.exercises.filter((ex) => ids.has(ex.id)).map((ex) => ({ exercise: ex, history: getExerciseHistory(ex.id, rangeWorkouts) })).filter((item) => item.history.length > 0);
  }, [rangeWorkouts, selected, state.exercises]);

  const activeVariant = useMemo(() => {
    if (displayMode === 'full') return view === 'front' ? 'body-front' : 'body-back';
    return getDetailVariantForMuscles([selected], view);
  }, [displayMode, view, selected]);

  const regionButtons = (Object.values(ANATOMICAL_MUSCLES)).filter((m) => m.view === view);

  return <SectionStage stageId="stage.exercises" eyebrow="BIOMECHANICS / ANATOMY 05" title={<span className="md:whitespace-nowrap">The Human Instrument.</span>} subtitle="Training history mapped to the anatomy behind every movement." actionSlot={<button onClick={() => navigate('/app/exercise-library')} className="k-anatomy-action">Exercise library <ArrowUpRight size={15}/></button>} className="k-anatomy-stage">
    <div className="k-anatomy-grid">
      <KineticTile tileId="anatomy-map" slotRole="primary" surface="obsidian" elevation="front" rim="bright" className="k-anatomy-map" contentClassName="k-anatomy-map-inner">
        <div className="k-anatomy-top">
          <div>
            <span className="k-anatomy-eyebrow">MUSCULAR MAP · {displayMode === 'full' ? 'FULL BODY' : 'REGION FOCUS'}</span>
            <h2>Activation field</h2>
          </div>
          <div className="k-anatomy-controls">
            <div className="k-anatomy-tabs" role="group" aria-label="Anatomy framing">
              <button type="button" aria-pressed={displayMode === 'full'} className={displayMode === 'full' ? 'active' : ''} onClick={() => setDisplayMode('full')}>Full</button>
              <button type="button" aria-pressed={displayMode === 'detail'} className={displayMode === 'detail' ? 'active' : ''} onClick={() => setDisplayMode('detail')}>Detail</button>
            </div>
            <div className="k-anatomy-tabs" role="group" aria-label="Body view">
              <button type="button" aria-pressed={view === 'front'} className={view === 'front' ? 'active' : ''} onClick={() => { setView('front'); if (ANATOMICAL_MUSCLES[selected].view !== 'front') setSelected('chest'); }}>Front</button>
              <button type="button" aria-pressed={view === 'back'} className={view === 'back' ? 'active' : ''} onClick={() => { setView('back'); if (ANATOMICAL_MUSCLES[selected].view !== 'back') setSelected('traps'); }}>Back</button>
            </div>
          </div>
        </div>
        <div className="k-anatomy-figure">
          <MonochromeAnatomyDiagram
            view={view}
            variant={activeVariant}
            activationMap={activated}
            selectedMuscle={selected}
            onSelectMuscle={(id) => { setSelected(id); setView(ANATOMICAL_MUSCLES[id].view); }}
            className="k-anatomy-canvas"
          />
        </div>
        <div className="k-anatomy-regions" role="group" aria-label={`Inspect ${view} regions`}>
          {regionButtons.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected === item.id}
              className={selected === item.id ? 'active' : ''}
              onClick={() => { setSelected(item.id); setView(item.view); }}
            >
              {item.label}
            </button>
          ))}
        </div>
        {displayMode === 'detail' && selected === 'glutes' && (
          <div className="k-anatomy-note">Full posterior view shown for glutes.</div>
        )}
        <div className="k-anatomy-legend">
          <i className="primary"/> Primary
          <i className="secondary"/> Secondary
          <span>Tap or select a region</span>
        </div>
      </KineticTile>
      <div className="k-anatomy-side">
        <KineticTile tileId="anatomy-history" slotRole="secondary" surface="graphite" elevation="workspace" rim="default" className="k-anatomy-detail" contentClassName="k-anatomy-detail-inner">
          <div className="k-anatomy-top"><div><span className="k-anatomy-eyebrow">SELECTED REGION · {muscle.view.toUpperCase()}</span><h2>{muscle.label}</h2><p>{muscle.latinName}</p></div><div className="k-anatomy-tabs k-window-tabs" role="group" aria-label="Time window">{([7,30,90] as WindowDays[]).map((days) => <button key={days} type="button" aria-pressed={windowDays === days} className={windowDays === days ? 'active' : ''} onClick={() => setWindowDays(days)}>{days}D</button>)}</div></div>
          <div className="k-anatomy-metrics"><div><b>{period[selected].weeklySets}</b><small>Sets · {windowDays} days</small></div><div><b>{period[selected].weeklyVolume.toLocaleString()} <small>{state.settings.preferredUnit}</small></b><small>Volume load</small></div><div><b>{period[selected].frequencySessions}</b><small>Sessions this period</small></div><div><b>{period[selected].daysSinceLastTrained === null ? '—' : period[selected].daysSinceLastTrained === 0 ? 'Today' : `${period[selected].daysSinceLastTrained}d`}</b><small>Since trained</small></div></div>
          <div className="k-anatomy-subhead">MOVEMENTS IN THIS PERIOD <span>{exerciseRows.length}</span></div>
          <div className="k-anatomy-exercises">{exerciseRows.length ? exerciseRows.map(({exercise, history}) => <div className="k-anatomy-row" key={exercise.id}><div><b>{exercise.name}</b><small>{history.reduce((sum,h)=>sum+h.completedSets,0)} completed sets · {exercise.equipment}</small></div><span>{history.length} sessions</span></div>) : <div className="k-anatomy-empty">No completed sets recorded for this region in the selected period.</div>}</div>
        </KineticTile>
        <KineticTile tileId="anatomy-sessions" slotRole="secondary" surface="obsidian" elevation="workspace" rim="default" className="k-anatomy-sessions" contentClassName="k-anatomy-sessions-inner">
          <div className="k-anatomy-top"><div><span className="k-anatomy-eyebrow">RECENT ACTIVITY</span><h2>Session history</h2></div><Dumbbell size={18}/></div>
          {rangeWorkouts.length ? rangeWorkouts.slice(0,4).map((w: Workout) => <div className="k-anatomy-row" key={w.id}><div><b>{w.name}</b><small>{w.date ? dateLabel(w.date) : 'Session'} · {w.exercises.filter((ex)=>resolveExerciseAnatomy(ex.exerciseId,ex.exerciseName,ex.muscleGroup,state.exercises).primaryMuscles.includes(selected)).length} primary movements</small></div><span>{w.exercises.flatMap(e=>e.sets).filter(s=>s.completed).length} sets</span></div>) : <div className="k-anatomy-empty">Your completed sessions will appear here.</div>}
        </KineticTile>
      </div>
    </div>
    <style>{ANATOMY_CSS}</style>
  </SectionStage>;
};

const ANATOMY_CSS = `
.k-anatomy-stage>header{margin-bottom:16px}
.k-anatomy-grid{display:grid;grid-template-columns:minmax(0,1.03fr) minmax(360px,.97fr);gap:18px;align-items:stretch}
.k-anatomy-grid [data-tile-id]{border-radius:18px}
.k-anatomy-map{min-height:clamp(680px,80vh,880px)}
.k-anatomy-map-inner{height:100%;display:flex;flex-direction:column;padding:20px 22px 16px;gap:10px}
.k-anatomy-side{display:grid;grid-template-rows:minmax(0,1fr) minmax(190px,.55fr);gap:18px}
.k-anatomy-detail,.k-anatomy-sessions{min-width:0}
.k-anatomy-detail-inner,.k-anatomy-sessions-inner{padding:22px;height:100%;display:flex;flex-direction:column}
.k-anatomy-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.k-anatomy-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.k-anatomy-eyebrow{font-size:9px;letter-spacing:.22em;color:var(--text-muted)}
.k-anatomy-top h2{font-size:21px;font-weight:300;margin:5px 0 0;color:var(--text-primary)}
.k-anatomy-top p{font-size:12px;color:var(--text-muted);margin-top:4px}
.k-anatomy-tabs{display:flex;border:1px solid rgba(255,255,255,.13);border-radius:99px;padding:3px;gap:2px;flex-shrink:0}
.k-anatomy-tabs button{font-size:11px;color:var(--text-muted);padding:6px 11px;border-radius:99px;transition:background-color .18s ease,color .18s ease}
.k-anatomy-tabs button.active{background:#eae8e1;color:#111}
.k-anatomy-tabs button:focus-visible{outline:1.5px solid rgba(242,241,237,.8);outline-offset:1px}
.k-window-tabs button{padding:6px 9px;font-size:10px}
.k-anatomy-figure{flex:1;min-height:0;display:flex;justify-content:center;align-items:center;padding:12px 8px 10px}
.k-anatomy-canvas{height:clamp(540px,66vh,720px);max-width:100%}
.k-anatomy-regions{display:flex;flex-wrap:wrap;gap:5px;justify-content:center}
.k-anatomy-regions button{font-size:10px;padding:4px 9px;border-radius:99px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.02);color:var(--text-muted);transition:border-color .18s ease,color .18s ease,background-color .18s ease}
.k-anatomy-regions button.active{border-color:rgba(242,241,237,.55);background:rgba(242,241,237,.12);color:#f3f2ee}
.k-anatomy-regions button:focus-visible{outline:1.5px solid rgba(242,241,237,.8);outline-offset:1px}
.k-anatomy-note{font-size:10px;color:var(--text-muted);text-align:center}
.k-anatomy-legend{border-top:1px solid rgba(255,255,255,.1);padding-top:10px;font-size:11px;color:var(--text-muted);display:flex;align-items:center;gap:8px}
.k-anatomy-legend i{width:8px;height:8px;border-radius:50%;display:inline-block}
.k-anatomy-legend i.primary{background:#ebeae4;box-shadow:0 0 10px rgba(240,239,235,.55)}
.k-anatomy-legend i.secondary{background:rgba(218,217,212,.42);margin-left:6px}
.k-anatomy-legend span{margin-left:auto}
.k-anatomy-action{display:flex;align-items:center;gap:9px;padding:11px 16px;border:1px solid rgba(255,255,255,.22);border-radius:99px;font-size:12px;color:var(--text-primary);background:rgba(255,255,255,.03)}
.k-anatomy-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:16px 0;border-bottom:1px solid rgba(255,255,255,.1);margin-top:10px}
.k-anatomy-metrics b{font-size:21px;font-weight:300;color:#eee;display:block;white-space:nowrap}
.k-anatomy-metrics b small{font-size:10px;color:#aaa}
.k-anatomy-metrics small{font-size:9px;color:var(--text-muted);display:block;margin-top:5px}
.k-anatomy-subhead{font-size:9px;letter-spacing:.16em;color:var(--text-muted);margin:14px 0 8px;display:flex;justify-content:space-between}
.k-anatomy-row{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(255,255,255,.075);padding:9px 0}
.k-anatomy-row b{font-size:12px;font-weight:400;color:#eee;display:block}
.k-anatomy-row small,.k-anatomy-row span{font-size:10px;color:var(--text-muted);display:block;margin-top:4px}
.k-anatomy-row span{white-space:nowrap}
.k-anatomy-empty{padding:16px 0;color:var(--text-muted);font-size:12px;line-height:1.6}
.k-anatomy-sessions>.k-anatomy-top{margin-bottom:6px}
@media(max-width:900px){.k-anatomy-grid{grid-template-columns:1fr}.k-anatomy-map{min-height:540px}.k-anatomy-side{grid-template-rows:auto auto}.k-anatomy-canvas{height:440px}}
@media(max-width:560px){.k-anatomy-map{min-height:480px}.k-anatomy-map-inner{padding:16px}.k-anatomy-detail-inner,.k-anatomy-sessions-inner{padding:16px}.k-anatomy-top{flex-direction:column}.k-anatomy-controls{justify-content:flex-start}.k-anatomy-top h2{font-size:19px}.k-anatomy-tabs button{padding:8px 11px;min-height:40px}.k-window-tabs{gap:0}.k-window-tabs button{padding:8px 9px;min-height:40px}.k-anatomy-regions button{padding:7px 11px;min-height:36px}.k-anatomy-metrics{grid-template-columns:repeat(2,1fr);row-gap:17px}.k-anatomy-canvas{height:380px}.k-anatomy-legend{font-size:10px}}
@media(prefers-reduced-motion:reduce){.k-anatomy-tabs button,.k-anatomy-regions button{transition:none}}
`;
