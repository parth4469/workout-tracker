import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Dumbbell, Heart, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { SectionStage, KineticTile } from '../../components/kinetic';
import { MonochromeAnatomyDiagram } from '../../components/anatomy/MonochromeAnatomyDiagram';
import {
  buildActivationMapFromMapping,
  getDetailVariantForMuscles,
  getDualSideInfo,
  getPreferredViewForMapping,
} from '../../components/anatomy/anatomyAssets';
import { useKineticRouter } from '../../router/KineticRouter';
import { useKineticStore } from '../../store';
import { ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { CreateCustomExerciseInput, ExerciseSortBy, getExerciseHistory, getSubstitutionsForExercise, searchAndFilterExercises } from '../../domain/engines/exerciseEngine';
import { AnatomicalMuscle, DifficultyLevel, Exercise, MovementPattern, MuscleGroup } from '../../domain/models/workout';
import { queuePreparedExercise } from '../../services/workoutPreparationIntent';

const GROUPS: Array<MuscleGroup | 'All'> = ['All','Chest','Back','Shoulders','Biceps','Triceps','Legs','Core','Cardio','Full Body'];
const PATTERNS: Array<MovementPattern | 'All'> = ['All','push','pull','squat','hinge','lunge','carry','isolation','cardio'];
const DIFFICULTIES: Array<DifficultyLevel | 'All'> = ['All','beginner','intermediate','advanced'];

export const ExerciseLibraryPage: React.FC = () => {
  const { state, addCustomExercise, toggleFavoriteExercise } = useKineticStore();
  const { navigate } = useKineticRouter();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'All'>('All');
  const [equipment, setEquipment] = useState('All');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'All'>('All');
  const [pattern, setPattern] = useState<MovementPattern | 'All'>('All');
  const [sortBy, setSortBy] = useState<ExerciseSortBy>('popular');
  const [category, setCategory] = useState<'All'|'Strength'|'Conditioning'|'Bodyweight'|'Custom'>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [anatomySideOverride, setAnatomySideOverride] = useState<{ id: string; view: 'front' | 'back' } | null>(null);
  const [creating, setCreating] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Chest');
  const [customPrimaryMuscle, setCustomPrimaryMuscle] = useState<AnatomicalMuscle>('chest');
  const [customEquipment, setCustomEquipment] = useState('Bodyweight');
  const [message, setMessage] = useState('');
  const favorites = state.favoriteExerciseIds || [];

  const equipmentOptions = useMemo(() => ['All', ...Array.from(new Set(state.exercises.map((ex) => ex.equipment).filter(Boolean))).sort()], [state.exercises]);
  const filtered = useMemo(() => searchAndFilterExercises(state.exercises, { search, muscleGroup: group, equipment, difficulty, movementPattern: pattern }, sortBy), [state.exercises, search, group, equipment, difficulty, pattern, sortBy]);
  const visible = filtered.filter((ex) => (!favoritesOnly || favorites.includes(ex.id)) && (category === 'All' || (category === 'Strength' ? ex.movementPattern !== 'cardio' : category === 'Conditioning' ? ex.movementPattern === 'cardio' : category === 'Bodyweight' ? ex.type === 'bodyweight' : Boolean(ex.isCustom))));
  const selected = visible.find((ex) => ex.id === selectedId) || state.exercises.find((ex) => ex.id === selectedId) || visible[0] || null;
  const anatomy = selected ? resolveExerciseAnatomy(selected.id, selected.name, selected.muscleGroup, state.exercises) : null;
  const anatomyActivation = useMemo(() => (anatomy ? buildActivationMapFromMapping(anatomy) : {}), [anatomy]);
  const dualSide = useMemo(() => (anatomy ? getDualSideInfo(anatomy) : { hasFront: true, hasBack: false, isDual: false }), [anatomy]);
  const activeAnatomyView: 'front' | 'back' =
    selected && anatomySideOverride?.id === selected.id
      ? anatomySideOverride.view
      : anatomy
        ? getPreferredViewForMapping(anatomy)
        : 'front';
  const detailVariant = useMemo(
    () =>
      anatomy
        ? getDetailVariantForMuscles([...anatomy.primaryMuscles, ...anatomy.secondaryMuscles], activeAnatomyView)
        : activeAnatomyView === 'front'
          ? 'torso-front'
          : 'torso-back',
    [anatomy, activeAnatomyView]
  );
  const history = selected ? getExerciseHistory(selected.id, state.workouts) : [];
  const substitutions = selected ? getSubstitutionsForExercise(selected.id, state.exercises, 4) : [];

  const toggleFavorite = (id: string) => {
    toggleFavoriteExercise(id);
  };
  const queueForWorkout = (exercise: Exercise) => {
    queuePreparedExercise(exercise.id, state.sessionMode);
    navigate('/app/workout');
  };
  const createExercise = () => {
    const input: CreateCustomExerciseInput = {
      name: customName, description: '', muscleGroup: customGroup, type: 'bodyweight', trackingMethod: 'reps', equipment: customEquipment,
      difficulty: 'beginner', movementPattern: 'isolation', primaryMuscles: [customPrimaryMuscle], secondaryMuscles: [], instructions: [], defaultRestSeconds: 60,
      requiresWeight: false, requiresReps: true, requiresDuration: false, hasTimer: false,
    };
    const created = addCustomExercise(input);
    setSelectedId(created.id); setCreating(false); setCustomName(''); setMessage('Custom movement added to your catalog.');
  };

  return <SectionStage stageId="stage.exercise-library" eyebrow="MOVEMENT / CATALOG 08" title={<>Exercise<br className="hidden md:inline" /> Library.</>} subtitle="A working catalog connected to your training history and preparation flow." actionSlot={<button onClick={() => navigate('/app/exercises')} className="k-lib-back"><ArrowLeft size={15}/> Anatomy</button>}>
    <div className="k-lib-layout">
      <KineticTile tileId="exercise-catalog" slotRole="primary" surface="obsidian" elevation="front" rim="bright" className="k-lib-catalog">
        <div className="k-lib-heading"><div><span className="k-lib-eyebrow">MOVEMENT INDEX · {state.exercises.length} CANONICAL RECORDS</span><h2>Find your movement</h2></div><button className="k-lib-create" onClick={() => setCreating((value) => !value)}><Plus size={15}/> Create</button></div>
        <label className="k-lib-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search movements, muscles or equipment"/><span>⌘ K</span></label>
        <div className="k-lib-filters"><SlidersHorizontal size={15}/><select aria-label="Muscle group" value={group} onChange={(e)=>setGroup(e.target.value as MuscleGroup|'All')}>{GROUPS.map((v)=><option key={v}>{v}</option>)}</select><select aria-label="Equipment" value={equipment} onChange={(e)=>setEquipment(e.target.value)}>{equipmentOptions.map((v)=><option key={v}>{v}</option>)}</select><select aria-label="Difficulty" value={difficulty} onChange={(e)=>setDifficulty(e.target.value as DifficultyLevel|'All')}>{DIFFICULTIES.map((v)=><option key={v} value={v}>{v === 'All' ? v : v[0].toUpperCase()+v.slice(1)}</option>)}</select><select aria-label="Movement pattern" value={pattern} onChange={(e)=>setPattern(e.target.value as MovementPattern|'All')}>{PATTERNS.map((v)=><option key={v} value={v}>{v === 'All' ? v : v[0].toUpperCase()+v.slice(1)}</option>)}</select><select aria-label="Sort exercises" value={sortBy} onChange={(e)=>setSortBy(e.target.value as ExerciseSortBy)}><option value="popular">Popular</option><option value="name">Name (A–Z)</option><option value="muscleGroup">Muscle</option><option value="difficulty">Difficulty</option></select></div>
        <div className="k-lib-tags"><div>{(['All','Strength','Conditioning','Bodyweight','Custom'] as const).map((value)=><button key={value} className={category===value?'active':''} onClick={()=>setCategory(value)}>{value}</button>)}</div><button className={`k-lib-fav-filter ${favoritesOnly?'active':''}`} onClick={()=>setFavoritesOnly((v)=>!v)}><Heart size={13} fill={favoritesOnly?'currentColor':'none'}/> Favorites</button></div>
        {creating && <div className="k-lib-create-form"><div><input aria-label="Custom exercise name" placeholder="Movement name" value={customName} onChange={(e)=>setCustomName(e.target.value)}/><select aria-label="Custom muscle group" value={customGroup} onChange={(e)=>setCustomGroup(e.target.value as MuscleGroup)}>{GROUPS.filter((v):v is MuscleGroup=>v!=='All').map((v)=><option key={v}>{v}</option>)}</select><select aria-label="Primary anatomical muscle" value={customPrimaryMuscle} onChange={(e)=>setCustomPrimaryMuscle(e.target.value as AnatomicalMuscle)}>{Object.values(ANATOMICAL_MUSCLES).map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}</select><input aria-label="Custom equipment" value={customEquipment} onChange={(e)=>setCustomEquipment(e.target.value)} placeholder="Equipment"/></div><button disabled={!customName.trim()} onClick={createExercise}>Save custom movement</button></div>}
        {message && <div className="k-lib-message" role="status">{message}<button onClick={()=>setMessage('')}>Dismiss</button></div>}
        <div className="k-lib-results"><div className="k-lib-results-header"><span>{visible.length} MOVEMENTS</span><span>SELECT TO INSPECT</span></div>{visible.length ? visible.map((ex)=><div key={ex.id} role="button" tabIndex={0} className={`k-lib-item ${selected?.id===ex.id?'selected':''}`} onClick={()=>setSelectedId(ex.id)} onKeyDown={(event)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelectedId(ex.id)}}}><span className="k-lib-glyph"><Dumbbell size={18}/></span><span className="k-lib-item-copy"><b>{ex.name}{ex.isCustom&&<i>Custom</i>}</b><small>{ex.muscleGroup} · {ex.equipment} · {ex.difficulty || 'beginner'}</small></span><button aria-label={`${favorites.includes(ex.id)?'Remove':'Add'} ${ex.name} ${favorites.includes(ex.id)?'from':'to'} favorites`} onClick={(event)=>{event.stopPropagation();toggleFavorite(ex.id)}} className="k-lib-heart"><Heart size={16} fill={favorites.includes(ex.id)?'currentColor':'none'}/></button><ArrowUpRight className="k-lib-arrow" size={15}/></div>) : <div className="k-lib-empty">No movements match those filters.</div>}</div>
      </KineticTile>
      <KineticTile tileId="exercise-detail" slotRole="secondary" surface="graphite" elevation="workspace" rim="default" className="k-lib-detail">
        {selected && anatomy ? <><div className="k-lib-detail-top"><span className="k-lib-eyebrow">MOVEMENT PROFILE · {selected.isCustom?'CUSTOM':'CANONICAL'}</span><button className="k-lib-heart detail-heart" aria-label="Toggle favorite" onClick={()=>toggleFavorite(selected.id)}><Heart size={17} fill={favorites.includes(selected.id)?'currentColor':'none'}/></button></div><h2>{selected.name}</h2><p className="k-lib-description">{selected.description || `${selected.name} is a ${selected.movementPattern || 'strength'} movement tracked by ${selected.trackingMethod.replace('_',' + ')}.`}</p><div className="k-lib-cta-row"><button className="k-lib-add" onClick={()=>queueForWorkout(selected)}><Plus size={15}/> Add to workout preparation</button><button className="k-lib-sub-link" onClick={()=>navigate('/app/workout')}>Open prep <ArrowUpRight size={14}/></button></div><div className="k-lib-anatomy-preview"><div className="k-lib-anatomy-head"><span className="k-lib-eyebrow">TARGET ANATOMY · {activeAnatomyView.toUpperCase()}</span>{dualSide.isDual && <div className="k-lib-side-tabs" role="group" aria-label="Anatomy side"><button type="button" aria-pressed={activeAnatomyView === 'front'} className={activeAnatomyView === 'front' ? 'active' : ''} onClick={() => setAnatomySideOverride({ id: selected.id, view: 'front' })}>Front</button><button type="button" aria-pressed={activeAnatomyView === 'back'} className={activeAnatomyView === 'back' ? 'active' : ''} onClick={() => setAnatomySideOverride({ id: selected.id, view: 'back' })}>Back</button></div>}</div><div className="k-lib-anatomy-stage"><MonochromeAnatomyDiagram variant={detailVariant} view={activeAnatomyView} activationMap={anatomyActivation} className="k-lib-anatomy-canvas" /></div></div><div className="k-lib-facts"><div><small>PRIMARY MUSCLES</small><b>{anatomy.primaryMuscles.map((id)=>ANATOMICAL_MUSCLES[id as AnatomicalMuscle]?.label || id).join(' · ') || selected.muscleGroup}</b></div><div><small>SECONDARY MUSCLES</small><b>{anatomy.secondaryMuscles.map((id)=>ANATOMICAL_MUSCLES[id as AnatomicalMuscle]?.label || id).join(' · ') || '—'}</b></div><div><small>EQUIPMENT / LEVEL</small><b>{selected.equipment} · {selected.difficulty || 'beginner'}</b></div><div><small>TRACKING</small><b>{selected.trackingMethod.replace('_',' + ')}</b></div></div>{selected.instructions?.length ? <div className="k-lib-section"><span className="k-lib-eyebrow">TECHNIQUE / INSTRUCTIONS</span><ol>{selected.instructions.map((line,index)=><li key={index}>{line}</li>)}</ol></div> : <div className="k-lib-section"><span className="k-lib-eyebrow">TECHNIQUE</span><p>Instructions have not been added to this catalog record.</p></div>}<div className="k-lib-section"><span className="k-lib-eyebrow">PREVIOUS PERFORMANCE · {history.length} SESSIONS</span>{history.slice(0,3).length ? history.slice(0,3).map((entry)=><div className="k-lib-history" key={entry.workoutId}><span>{entry.date} · {entry.workoutName}</span><b>{entry.completedSets} sets{entry.maxWeight>0?` · ${entry.maxWeight} ${state.settings.preferredUnit}`:''}{entry.totalReps>0?` · ${entry.totalReps} reps`:''}</b></div>) : <p>No completed performance logged yet.</p>}</div><div className="k-lib-section"><span className="k-lib-eyebrow">RELATED ALTERNATIVES</span>{substitutions.length ? substitutions.slice(0,3).map((alternative)=><div className="k-lib-alternative" key={alternative.id}><div><b>{alternative.name}</b><small>{alternative.equipment} · {alternative.muscleGroup}</small></div><button onClick={()=>queueForWorkout(alternative)}>Prepare</button></div>) : <p>No alternatives found in the catalog.</p>}</div></> : <div className="k-lib-empty">Choose a movement to view its details.</div>}
      </KineticTile>
    </div>
    <style>{LIBRARY_CSS}</style>
  </SectionStage>;
};

const LIBRARY_CSS=`
.k-lib-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(350px,.85fr);gap:18px;align-items:start}.k-lib-layout [data-tile-id]{border-radius:18px;overflow:hidden}.k-lib-catalog{padding:23px;min-height:620px}.k-lib-detail{padding:23px;position:sticky;top:18px}.k-lib-heading,.k-lib-detail-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.k-lib-eyebrow{font-size:9px;letter-spacing:.2em;color:var(--text-muted)}.k-lib-heading h2,.k-lib-detail h2{font-size:22px;font-weight:300;color:var(--text-primary);margin-top:7px}.k-lib-create,.k-lib-back{border:1px solid rgba(255,255,255,.2);border-radius:99px;background:rgba(255,255,255,.035);padding:10px 14px;display:flex;align-items:center;gap:8px;color:#eee;font-size:11px}.k-lib-search{margin-top:20px;display:flex;align-items:center;gap:10px;padding:13px 14px;border:1px solid rgba(255,255,255,.14);border-radius:11px;background:rgba(0,0,0,.25);color:#aaa}.k-lib-search input{min-width:0;flex:1;outline:0;background:transparent;color:#eee;font-size:12px}.k-lib-search span{font-size:9px;border:1px solid #444;padding:3px 6px;border-radius:4px;color:#777}.k-lib-filters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-items:center;margin-top:12px}.k-lib-filters svg{display:none}.k-lib-filters select,.k-lib-create-form select,.k-lib-create-form input{min-width:0;width:100%;border:1px solid rgba(255,255,255,.12);background:#111;color:#c7c6c0;border-radius:8px;padding:10px;font-size:10px;outline:0}.k-lib-tags{margin:14px 0;display:flex;align-items:center;justify-content:space-between;gap:12px}.k-lib-tags>div{display:flex;gap:5px;flex-wrap:wrap}.k-lib-tags button{font-size:10px;color:#8f8e89;padding:7px 10px;border-radius:99px}.k-lib-tags button.active{color:#f0efeb;background:rgba(255,255,255,.1)}.k-lib-fav-filter{display:flex;align-items:center;gap:6px;white-space:nowrap}.k-lib-results{border-top:1px solid rgba(255,255,255,.1)}.k-lib-results-header{display:flex;justify-content:space-between;padding:13px 5px 8px;color:#777;font-size:8px;letter-spacing:.16em}.k-lib-item{width:100%;display:flex;align-items:center;text-align:left;gap:12px;border-bottom:1px solid rgba(255,255,255,.07);padding:11px 7px;color:#eee;transition:background .2s}.k-lib-item.selected,.k-lib-item:hover{background:rgba(255,255,255,.055)}.k-lib-glyph{width:35px;height:35px;border:1px solid rgba(255,255,255,.12);display:grid;place-items:center;border-radius:9px;color:#b9b8b2;flex-shrink:0}.k-lib-item-copy{min-width:0;flex:1}.k-lib-item-copy b{display:flex;align-items:center;gap:8px;font-weight:400;font-size:12px}.k-lib-item-copy b i{font-style:normal;text-transform:uppercase;letter-spacing:.1em;font-size:8px;color:#aaa}.k-lib-item-copy small{display:block;font-size:9px;color:#888;margin-top:4px}.k-lib-heart{color:#9f9e98;padding:7px;flex-shrink:0}.k-lib-heart:hover,.k-lib-fav-filter.active{color:#e6e4dd}.k-lib-arrow{color:#777;flex-shrink:0}.k-lib-detail h2{font-size:28px;margin-top:13px}.k-lib-description{font-size:12px;line-height:1.65;color:#aaa;margin-top:9px}.k-lib-cta-row{display:flex;gap:8px;align-items:center;margin:19px 0}.k-lib-add{display:flex;align-items:center;justify-content:center;gap:8px;background:#eae8e1;color:#131312;border-radius:99px;padding:12px 14px;font-size:10px;font-weight:500}.k-lib-sub-link{display:flex;align-items:center;gap:5px;color:#bbb;font-size:10px;padding:9px}.k-lib-facts{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1)}.k-lib-facts>div{padding:13px 0}.k-lib-facts small{font-size:8px;letter-spacing:.13em;color:#85847f;display:block}.k-lib-facts b{font-size:10px;color:#e3e2dd;font-weight:400;display:block;margin-top:6px;line-height:1.45}.k-lib-section{margin-top:17px}.k-lib-section ol{padding-left:19px;margin-top:9px;color:#bbb;font-size:10px;line-height:1.7}.k-lib-section li{padding:2px 0 2px 4px}.k-lib-section>p{font-size:10px;color:#888;margin-top:9px}.k-lib-history,.k-lib-alternative{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:9px;color:#aaa}.k-lib-history b{font-weight:400;color:#e0dfda;text-align:right}.k-lib-alternative b{font-size:10px;font-weight:400;color:#eee;display:block}.k-lib-alternative small{display:block;color:#888;margin-top:3px}.k-lib-alternative button{border:1px solid rgba(255,255,255,.17);border-radius:99px;color:#ddd;padding:6px 10px;font-size:9px}.k-lib-empty{padding:35px 8px;color:#888;font-size:12px;text-align:center}.k-lib-create-form{border:1px solid rgba(255,255,255,.12);padding:12px;border-radius:10px;margin:13px 0;display:flex;align-items:center;justify-content:space-between;gap:10px}.k-lib-create-form>div{display:flex;gap:8px;flex:1}.k-lib-create-form button{background:#ddd;color:#111;padding:9px 11px;border-radius:99px;font-size:9px;white-space:nowrap}.k-lib-create-form button:disabled{opacity:.4}.k-lib-message{font-size:10px;color:#deddd7;padding:9px;border:1px solid #444;margin:9px 0;display:flex;justify-content:space-between}.k-lib-message button{color:#aaa}.k-lib-anatomy-preview{border:1px solid rgba(255,255,255,.09);background:rgba(0,0,0,.28);border-radius:12px;padding:12px 14px;margin-bottom:16px}.k-lib-anatomy-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.k-lib-side-tabs{display:flex;border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:2px;gap:2px}.k-lib-side-tabs button{font-size:10px;color:#8f8e89;padding:4px 9px;border-radius:99px}.k-lib-side-tabs button.active{background:#eae8e1;color:#111}.k-lib-side-tabs button:focus-visible{outline:1.5px solid rgba(242,241,237,.8);outline-offset:1px}.k-lib-anatomy-stage{display:flex;justify-content:center;align-items:center}.k-lib-anatomy-canvas{height:220px;max-width:100%}@media(max-width:920px){.k-lib-layout{grid-template-columns:1fr}.k-lib-detail{position:static}.k-lib-catalog{min-height:0}}@media(max-width:600px){.k-lib-catalog,.k-lib-detail{padding:16px}.k-lib-filters{grid-template-columns:1fr 1fr}.k-lib-filters select{min-height:44px}.k-lib-create,.k-lib-back,.k-lib-add,.k-lib-sub-link,.k-lib-tags button{min-height:42px}.k-lib-create-form{align-items:stretch;flex-direction:column}.k-lib-create-form>div{flex-direction:column}.k-lib-cta-row{align-items:stretch;flex-direction:column}.k-lib-add{width:100%}.k-lib-tags{align-items:flex-start;flex-wrap:wrap}.k-lib-heading h2{font-size:19px}.k-lib-detail h2{font-size:24px}}
`;
