import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, CalendarDays, ChevronLeft, ChevronRight, Footprints, MapPin, Navigation, Pause, Play, Square, Timer, WifiOff } from 'lucide-react';
import { ActivityRecord, ActivityType, Workout } from '../types/workout';
import { activityDataProvider, formatPace, haversineDistanceMeters, summarizeRecordedWorkoutTime } from '../services/activityDataProvider';
import { storageService } from '../services/storageService';

const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const clock = (seconds: number) => `${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
const prettyDay = (date: Date) => date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
type LiveState = 'ready' | 'active' | 'paused';

interface Props { workouts: Workout[]; }
export const DailyActivityPage: React.FC<Props> = ({ workouts }) => {
  const [selectedDate,setSelectedDate]=useState(()=>new Date());
  const [activities,setActivities]=useState<ActivityRecord[]>(()=>storageService.getActivities());
  const [savedLive]=useState(()=>storageService.getActivities().find(item=>item.id==='live-walk-run'));
  const [type,setType]=useState<ActivityType>(savedLive?.type||'walking');
  const [live,setLive]=useState<LiveState>(savedLive?'paused':'ready');
  const [elapsed,setElapsed]=useState(savedLive?.duration||0);
  const [route,setRoute]=useState<ActivityRecord['route']>(savedLive?.route||[]);
  const [error,setError]=useState('');
  const [started,setStarted]=useState(savedLive?.startTime||'');
  const elapsedRef=useRef(elapsed);
  useEffect(()=>{elapsedRef.current=elapsed;},[elapsed]);
  const [finishConfirm,setFinishConfirm]=useState(false);
  useEffect(()=>{ if(live!=='active') return; const id=window.setInterval(()=>setElapsed(v=>v+1),1000); return ()=>clearInterval(id); },[live]);
  useEffect(()=>{
    if(live!=='active') return;
    if(!navigator.geolocation){setError('Location is unavailable in this browser. Open ApexFit on a device with GPS to record a route.');setLive('paused');return;}
    const watch=navigator.geolocation.watchPosition(position=>{
      const point={latitude:position.coords.latitude,longitude:position.coords.longitude,timestamp:new Date(position.timestamp).toISOString(),accuracy:position.coords.accuracy};
      setRoute(previous=>{const last=previous[previous.length-1]; if(last&&haversineDistanceMeters(last,point)<4)return previous; const next=[...previous,point];storageService.saveActivity({id:'live-walk-run',date:dayKey(new Date(started)),type,startTime:started,endTime:'',duration:elapsedRef.current,distance:next.slice(1).reduce((sum,item,index)=>sum+haversineDistanceMeters(next[index],item),0),route:next,source:'web'});return next;});
      setError('');
    },reason=>{setError(reason.code===1?'Location permission is blocked. Allow location access in your browser settings and resume.':'Could not get a GPS fix. Move outdoors or check location services, then resume.');setLive('paused');},{enableHighAccuracy:true,maximumAge:2000,timeout:15000});
    return ()=>navigator.geolocation.clearWatch(watch);
  },[live,type,started]);
  const distance=useMemo(()=>route.slice(1).reduce((sum,item,index)=>sum+haversineDistanceMeters(route[index],item),0),[route]);
  const lastPoint=route.at(-1), previousPoint=route.at(-2);
  const recentDistance=lastPoint&&previousPoint?haversineDistanceMeters(previousPoint,lastPoint):0;
  const recentSeconds=lastPoint&&previousPoint?(new Date(lastPoint.timestamp).getTime()-new Date(previousPoint.timestamp).getTime())/1000:0;
  const currentPace=recentDistance>=4&&recentSeconds>0?formatPace(recentDistance,recentSeconds):'—';
  const averagePace=formatPace(distance,elapsed);
  const averageSpeed=elapsed>0?(distance/elapsed*3.6).toFixed(1):'0.0';
  useEffect(()=>{if(live==='ready'||!started)return;storageService.saveActivity({id:'live-walk-run',date:dayKey(new Date(started)),type,startTime:started,endTime:'',duration:elapsed,distance,route,source:'web'});},[live,started,type,elapsed,distance,route]);
  const dateKey=dayKey(selectedDate);
  const dayWorkouts=workouts.filter(item=>item.date===dateKey);
  const dayActivities=activities.filter(item=>item.date===dateKey&&item.id!=='live-walk-run');
  const workoutSeconds=summarizeRecordedWorkoutTime(dateKey,workouts);
  const health=activityDataProvider.getDay(dateKey,workouts,activities);
  const shift=(by:number)=>setSelectedDate(current=>{const next=new Date(current);next.setDate(next.getDate()+by);return next;});
  const begin=()=>{if(!navigator.geolocation){setError('This browser does not provide location. Use a GPS enabled phone to start a tracked activity.');return;}storageService.deleteActivity('live-walk-run');setActivities(storageService.getActivities());setRoute([]);setElapsed(0);setStarted(new Date().toISOString());setError('');setLive('active');};
  const finish=()=>{if(!finishConfirm){setFinishConfirm(true);return;}const ended=new Date();const activity:ActivityRecord={id:`activity-${Date.now()}`,date:dayKey(new Date(started)),type,startTime:started,endTime:ended.toISOString(),duration:elapsed,distance,averagePace:distance>0?elapsed/(distance/1000):undefined,averageSpeed:elapsed>0?distance/elapsed*3.6:undefined,route,source:'web'};storageService.deleteActivity('live-walk-run');storageService.saveActivity(activity);setActivities(storageService.getActivities());setLive('ready');setFinishConfirm(false);setElapsed(0);setRoute([]);setStarted('');};
  const mapCenter=route.at(-1);
  const routeBounds=route.length?{minLat:Math.min(...route.map(p=>p.latitude)),maxLat:Math.max(...route.map(p=>p.latitude)),minLon:Math.min(...route.map(p=>p.longitude)),maxLon:Math.max(...route.map(p=>p.longitude))}:undefined;
  const padLat=Math.max(.001,((routeBounds?.maxLat||0)-(routeBounds?.minLat||0))*.25);
  const padLon=Math.max(.001,((routeBounds?.maxLon||0)-(routeBounds?.minLon||0))*.25);
  const routePath=routeBounds?route.map((p,i)=>`${i?'L':'M'} ${((p.longitude-routeBounds.minLon+padLon)/(routeBounds.maxLon-routeBounds.minLon+2*padLon))*100} ${100-((p.latitude-routeBounds.minLat+padLat)/(routeBounds.maxLat-routeBounds.minLat+2*padLat))*100}`).join(' '):'';
  return <section className="activity-page mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Daily activity</h1><p className="mt-2 text-sm text-neutral-400">Movement and training, recorded separately and honestly.</p></div><div className="flex items-center gap-2 rounded-full border border-neutral-800 px-3 py-2 text-xs text-neutral-300"><WifiOff size={14}/><span>Health data not connected</span></div></div>
    <div className="mb-6 flex items-center justify-between border-y border-neutral-800 py-3"><button aria-label="Previous day" onClick={()=>shift(-1)} className="activity-control"><ChevronLeft size={18}/></button><div className="text-center"><p className="text-base font-medium text-white">{dayKey(selectedDate)===dayKey(new Date())?'Today':dayKey(selectedDate)===dayKey(new Date(Date.now()-86400000))?'Yesterday':prettyDay(selectedDate)}</p><p className="mt-0.5 text-xs text-neutral-500">{prettyDay(selectedDate)}</p></div><button aria-label="Next day" disabled={dayKey(selectedDate)>=dayKey(new Date())} onClick={()=>shift(1)} className="activity-control disabled:opacity-30"><ChevronRight size={18}/></button></div>
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-[.16em] text-neutral-400"><Activity size={15}/> Today at a glance</div>
        <div className="divide-y divide-neutral-800 border-y border-neutral-800">
          {[{name:'Steps',unit:'steps',value:health.steps,goal:10000},{name:'Active time',unit:'min',value:health.activeMinutes,goal:80},{name:'Activity calories',unit:'kcal',value:health.activeCalories,goal:400}].map(metric=><div className="py-4" key={metric.name}><div className="flex items-baseline justify-between gap-2"><div><p className="text-sm font-medium text-white">{metric.name}</p><p className="mt-1 text-sm text-neutral-400">{metric.value===undefined?'Data unavailable':`${metric.value.toLocaleString()} ${metric.unit}`} <span className="text-neutral-600">/ {metric.goal.toLocaleString()} {metric.unit}</span></p></div><span className="text-sm text-neutral-500">{metric.value===undefined?'—':`${Math.min(100,Math.round(metric.value/metric.goal*100))}%`}</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-900" role="progressbar" aria-label={`${metric.name} goal progress`} aria-valuenow={metric.value===undefined?0:Math.min(100,metric.value/metric.goal*100)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-emerald-400 origin-left transition-transform duration-200" style={{transform:`scaleX(${metric.value===undefined?0:Math.min(100,metric.value/metric.goal*100)/100})`}}/></div></div>)}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-neutral-800 py-5"><Metric label="Total calories" value={health.totalCalories===undefined?'Data unavailable':`${health.totalCalories.toLocaleString()} kcal`}/><Metric label="Distance" value={health.distance===undefined?'Data unavailable':`${(health.distance/1000).toFixed(2)} km`}/><Metric label="Workout time" value={`${Math.floor(workoutSeconds/60)} min`} detail="From completed ApexFit sessions"/><Metric label="Sessions" value={`${dayWorkouts.length}`} detail={dayWorkouts.length?dayWorkouts.map(w=>w.name).join(', '):'No workouts recorded'}/></div>
        <div className="mt-5 flex items-start gap-3 text-sm text-neutral-500"><WifiOff size={16} className="mt-0.5 shrink-0"/><p>Steps, calories and everyday distance need a connected health source. ApexFit does not estimate or invent them. Workout time comes only from your recorded sessions.</p></div>
        {dayActivities.length>0&&<div className="mt-7"><h2 className="mb-3 text-sm font-medium text-white">Recorded activities</h2><div className="divide-y divide-neutral-800 border-y border-neutral-800">{dayActivities.map(item=><div key={item.id} className="flex justify-between py-3 text-sm"><span className="capitalize text-neutral-200">{item.type}</span><span className="text-neutral-400">{(item.distance/1000).toFixed(2)} km · {Math.round(item.duration/60)} min · {formatPace(item.distance,item.duration)}</span></div>)}</div></div>}
      </div>
      <div className="activity-tracker">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-medium text-white">Walking &amp; running</h2><div className="flex rounded-lg border border-neutral-800 p-1">{(['walking','running'] as const).map(option=><button key={option} disabled={live!=='ready'} onClick={()=>setType(option)} className={`rounded-md px-3 py-1.5 text-xs capitalize ${type===option?'bg-neutral-800 text-white':'text-neutral-500 hover:text-neutral-300'}`}>{option}</button>)}</div></div>
        <div className="overflow-hidden rounded-xl border border-neutral-800 bg-[#0a0a0b]"><div className="relative aspect-[4/3] min-h-56 bg-[#0e1110]">
          {mapCenter?<><svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Locally rendered GPS route trace"><path d="M 0 25 H 100 M 0 50 H 100 M 0 75 H 100 M 25 0 V 100 M 50 0 V 100 M 75 0 V 100" fill="none" stroke="#252a28" strokeWidth=".3" vectorEffect="non-scaling-stroke"/><path d={routePath} fill="none" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>{route.length>1&&<circle cx={((mapCenter.longitude-routeBounds!.minLon+padLon)/(routeBounds!.maxLon-routeBounds!.minLon+2*padLon))*100} cy={100-((mapCenter.latitude-routeBounds!.minLat+padLat)/(routeBounds!.maxLat-routeBounds!.minLat+2*padLat))*100} r="2.4" fill="#f4f4f5" stroke="#34d399" strokeWidth=".8" vectorEffect="non-scaling-stroke"/>}</svg><span className="absolute bottom-3 left-3 rounded bg-black/80 px-2 py-1 text-[10px] text-neutral-400">Route stays on this device</span></>:<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-neutral-600"><MapPin size={24}/><p className="text-sm text-neutral-400">Your route appears when GPS connects</p><p className="max-w-xs px-5 text-center text-xs">Location is requested only when you start a walk or run.</p></div>}
          <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full border border-neutral-800 bg-black/80 px-3 py-1.5 text-xs text-white"><span className={`h-2 w-2 rounded-full ${live==='active'?'bg-emerald-400 animate-pulse':'bg-neutral-600'}`}/>{live==='active'?'Recording GPS':live==='paused'?'Paused':'GPS ready'}</span>
        </div><div className="grid grid-cols-2 gap-4 border-t border-neutral-800 p-4 sm:grid-cols-3"><Metric label="Elapsed time" value={clock(elapsed)}/><Metric label="Distance" value={`${(distance/1000).toFixed(2)} km`}/><Metric label="Current pace" value={currentPace}/><Metric label="Average pace" value={averagePace}/><Metric label="Average speed" value={`${averageSpeed} km/h`}/><Metric label="Steps" value="Unavailable"/></div>
        <div className="border-t border-neutral-800 p-4"><p className="mb-3 text-xs text-neutral-500">GPS pace is based on recorded distance. Calories and steps require a connected device.</p>{error&&<p role="alert" className="mb-3 rounded-lg border border-amber-900/60 bg-amber-950/20 p-3 text-sm text-amber-200">{error}</p>}
          {live==='ready'?<button onClick={begin} className="activity-primary w-full"><Play size={16} fill="currentColor"/>{type==='walking'?'Start walking':'Start running'}</button>:<div className="grid grid-cols-2 gap-3"><button onClick={()=>setLive(live==='active'?'paused':'active')} className="activity-control h-12 w-full justify-center rounded-lg border border-neutral-700 text-white">{live==='active'?<Pause size={16}/>:<Play size={16}/>} {live==='active'?'Pause':'Resume'}</button><button onClick={finish} className="activity-control h-12 w-full justify-center rounded-lg border border-neutral-700 text-white">{finishConfirm?<><Square size={15}/> Confirm finish</>:<><Square size={15}/> Finish</>}</button></div>}
          {finishConfirm&&live!=='ready'&&<button className="mt-3 w-full text-xs text-neutral-500" onClick={()=>setFinishConfirm(false)}>Keep recording</button>}
        </div></div>
      </div>
    </div>
    <div className="mt-10 border-t border-neutral-800 pt-5"><div className="mb-4 flex items-center gap-2 text-sm font-medium text-white"><CalendarDays size={16}/> Recent activity</div>{activities.filter(item=>item.id!=='live-walk-run').length===0?<p className="py-6 text-sm text-neutral-500">Walking and running sessions will appear here after you finish recording.</p>:<div className="divide-y divide-neutral-800 border-y border-neutral-800">{activities.filter(item=>item.id!=='live-walk-run').map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div className="flex items-center gap-3"><Footprints size={16} className="text-neutral-400"/><span className="capitalize text-white">{item.type}</span><span className="text-neutral-500">{new Date(item.startTime).toLocaleString()}</span></div><span className="text-neutral-300">{(item.distance/1000).toFixed(2)} km · {Math.round(item.duration/60)} min · {formatPace(item.distance,item.duration)}</span></div>)}</div>}</div>
  </section>;
};

const Metric: React.FC<{label:string;value:string;detail?:string}> = ({label,value,detail})=><div><p className="text-xs text-neutral-500">{label}</p><p className="mt-1 text-base font-medium tabular-nums text-white">{value}</p>{detail&&<p className="mt-1 text-xs text-neutral-600">{detail}</p>}</div>;
