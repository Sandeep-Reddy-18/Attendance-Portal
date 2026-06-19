import React, { useState, useEffect } from 'react';
import { ArrowLeft, Sun, Moon } from 'lucide-react';
import { getHistoryTrend, saveHistory } from '../utils/vault';
import NumberFlow from '@number-flow/react';
import SplitText from './SplitText';
import SgpaChart from './SgpaChart';

const TIME_SLOTS = [
        { label: "09:30 - 10:20", start: 9.5, end: 10.33 },
        { label: "10:20 - 11:10", start: 10.33, end: 11.16 },
        { label: "11:10 - 12:00", start: 11.16, end: 12.0 },
        { label: "12:00 - 01:00", start: 12.0, end: 13.0 }, // Lunch
        { label: "01:00 - 01:50", start: 13.0, end: 13.83 },
        { label: "01:50 - 02:40", start: 13.83, end: 14.66 },
        { label: "02:40 - 03:30", start: 14.66, end: 15.5 },
        { label: "03:30 - 04:20", start: 15.5, end: 16.33 },
        { label: "04:20 - 08:00", start: 16.33, end: 20.0 }, // Break
        { label: "08:00 - 09:00", start: 20.0, end: 21.0 },
    ];

const TargetCalculator = ({ totalAttended, totalHeld }) => {
    const [targetStr, setTargetStr] = useState("75");
    const [cpdStr, setCpdStr] = useState("7");

    const target = parseInt(targetStr) || 1;
    const cpd = parseInt(cpdStr) || 3;

    const handleBlurTarget = () => {
        let t = parseInt(targetStr);
        if (isNaN(t) || t < 1) setTargetStr("1");
        else if (t > 100) setTargetStr("100");
        else setTargetStr(t.toString());
    };

    const handleBlurCpd = () => {
        let c = parseInt(cpdStr);
        if (isNaN(c) || c < 3) setCpdStr("3");
        else if (c > 9) setCpdStr("9");
        else setCpdStr(c.toString());
    };

    const handleChangeTarget = (e) => setTargetStr(e.target.value.replace(/\D/g, ''));
    const handleChangeCpd = (e) => setCpdStr(e.target.value.replace(/\D/g, ''));

    const adjustTarget = (delta) => {
        let t = target + delta;
        if (t < 1) t = 1; if (t > 100) t = 100;
        setTargetStr(t.toString());
    };

    const adjustCpd = (delta) => {
        let c = cpd + delta;
        if (c < 3) c = 3; if (c > 9) c = 9;
        setCpdStr(c.toString());
    };

    const P = totalHeld === 0 ? 0 : (totalAttended / totalHeld) * 100;
    
    let message = "";
    if (totalHeld === 0) {
        message = "No classes have been held yet.";
    } else if (P >= target) {
        const M = Math.floor((totalAttended * 100 / target) - totalHeld);
        const days = (M / cpd).toFixed(1);
        message = `You can be absent for ${M} classes (~${days} days).`;
    } else {
        const N = Math.ceil(((target / 100) * totalHeld - totalAttended) / (1 - (target / 100)));
        const days = (N / cpd).toFixed(1);
        message = `You need to attend ${N} classes (~${days} days).`;
    }

    return (
        <div className="mt-8 p-5 bg-slate-100 dark:bg-zinc-900/50 rounded-xl border border-slate-200 dark:border-zinc-800 pointer-events-auto">
            <h4 className="text-m font-black uppercase tracking-widest text-slate-500 dark:text-zinc-500 mb-4">Target Calculator</h4>
            
            <div className="flex flex-col gap-4 mb-5">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-600 dark:text-zinc-400 uppercase">Target %</span>
                    <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">
                        <button onClick={() => adjustTarget(-1)} className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer select-none">-</button>
                        <input type="text" value={targetStr} onChange={handleChangeTarget} onBlur={handleBlurTarget} className="w-10 text-center bg-transparent text-sm font-bold text-slate-900 dark:text-white outline-none" />
                        <button onClick={() => adjustTarget(1)} className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer select-none">+</button>
                    </div>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-600 dark:text-zinc-400 uppercase">Classes / Day</span>
                    <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">
                        <button onClick={() => adjustCpd(-1)} className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer select-none">-</button>
                        <input type="text" value={cpdStr} onChange={handleChangeCpd} onBlur={handleBlurCpd} className="w-10 text-center bg-transparent text-sm font-bold text-slate-900 dark:text-white outline-none" />
                        <button onClick={() => adjustCpd(1)} className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer select-none">+</button>
                    </div>
                </div>
            </div>
            
            <p className={`text-xs md:text-sm font-bold leading-relaxed ${P >= target ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {message}
            </p>
        </div>
    );
};

function useDragScroll() {
  const scrollRef = React.useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = React.useCallback((e) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
    document.body.style.userSelect = 'none';
  }, []);
  const handleMouseLeave = React.useCallback(() => { setIsDragging(false); document.body.style.userSelect = ''; }, []);
  const handleMouseUp = React.useCallback(() => { setIsDragging(false); document.body.style.userSelect = ''; }, []);
  const handleMouseMove = React.useCallback((e) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 2.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  }, [isDragging, startX, scrollLeft]);

  React.useEffect(() => { return () => { document.body.style.userSelect = ''; }; }, []);
  return { scrollRef, isDragging, events: { onMouseDown: handleMouseDown, onMouseLeave: handleMouseLeave, onMouseUp: handleMouseUp, onMouseMove: handleMouseMove } };
}

function DraggableRow({ periods, isToday, activeIndex }) {
    const dragScroll = useDragScroll();
    return (
        <div ref={dragScroll.scrollRef} {...dragScroll.events} className={`flex overflow-x-auto gap-3 pb-3 scrollbar-hide ${dragScroll.isDragging ? 'cursor-grabbing' : 'cursor-grab'}`} style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
            {periods.map((p, j) => {
                const isFree = !p || p === '--' || p.trim() === '';
                const isActivePeriod = isToday && activeIndex === j;
                if (isFree) return (
                    <div key={j} className="shrink-0 min-w-[120px] p-4 border border-slate-200 dark:border-zinc-800/50 bg-slate-50 dark:bg-transparent rounded-lg flex flex-col items-center justify-center opacity-40 pointer-events-none select-none">
                        <span className="text-xs font-bold text-slate-400 dark:text-zinc-600 uppercase tracking-widest">Free</span>
                    </div>
                );
                return (
                    <div key={j} className={`shrink-0 min-w-[160px] max-w-[200px] p-4 border rounded-lg flex flex-col justify-between transition-colors pointer-events-none select-none ${isActivePeriod ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 shadow-sm' : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30'}`}>
                        <span className={`text-xs font-black font-mono mb-3 ${isActivePeriod ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-zinc-500'}`}>P{j+1}</span>
                        <span className={`text-sm md:text-base font-bold leading-snug whitespace-normal break-words ${isActivePeriod ? 'text-indigo-900 dark:text-white' : 'text-slate-700 dark:text-zinc-300'}`}>{p}</span>
                    </div>
                )
            })}
        </div>
    );
}

// --- CIRCULAR PROGRESS BAR ---
const RadialProgress = ({ percentage, isDanger }) => {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const [offset, setOffset] = useState(circumference);
  
  useEffect(() => { setTimeout(() => setOffset(circumference - (percentage / 100) * circumference), 150); }, [percentage, circumference]);

  return (
    <div className="relative flex items-center justify-center w-14 h-14 md:w-16 md:h-16 shrink-0">
      <svg className="w-full h-full transform -rotate-90">
        <circle cx="50%" cy="50%" r={radius} className="stroke-slate-200 dark:stroke-zinc-800" strokeWidth="4" fill="none" />
        <circle cx="50%" cy="50%" r={radius} stroke={isDanger ? '#ef4444' : '#6366f1'} strokeWidth="4" fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-[1500ms] ease-out" />
      </svg>
      <span className={`absolute text-sm md:text-base font-black ${isDanger ? 'text-red-500 dark:text-red-400' : 'text-slate-900 dark:text-zinc-200'}`}>
        {Math.round(percentage)}
      </span>
    </div>
  );
};

// --- MAIN DASHBOARD ---
export default function Dashboard({ data, goBack, theme, toggleTheme }) {
    useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  }, []);
  const { 
      name = "Student", 
      cgpa = "N/A", 
      grades = [], 
      overall = { held: 0, att: 0, per: 0 }, 
      subjects = [], 
      schedule = [], 
      exams = [], 
      attendance = { overall: { subjects: [], overall: {} }, today: { subjects: [] }, yesterday: { subjects: [] } }, 
      rollNumber = "", 
      campus = "", 
      features = [],
      academicStats = { passed: 0, failed: 0 } 
  } = data || {};
  
  const hasExamsData = (grades && grades.length > 0) || (exams && exams.length > 0);
  const activeFeatures = features.filter(f => f !== 'exams' || hasExamsData);

  const [activeTab, setActiveTab] = useState(activeFeatures[0] || 'attendance');
  const [attSubTab, setAttSubTab] = useState('today'); 

  const [trend, setTrend] = useState(null);
  const [displayPer, setDisplayPer] = useState(0);

  const sortedSubjects = [...(subjects || [])].sort((a, b) => a.subject.localeCompare(b.subject));

  useEffect(() => {
    if ((campus === 'AEC' || campus === 'ACET') && attendance?.today?.overall?.held === 0) setAttSubTab('overall');

    let activePer = 0;
    if (campus === 'AUS' && overall?.per !== undefined) activePer = overall.per;
    if ((campus === 'AEC' || campus === 'ACET') && attendance?.overall?.overall?.per !== undefined) activePer = attendance.overall.overall.per;

    if (rollNumber && activePer) {
        setTimeout(() => setDisplayPer(activePer), 100);
        const pastTrend = getHistoryTrend(campus, rollNumber); 
        if (pastTrend) setTrend(pastTrend);
        saveHistory(campus, rollNumber, activePer);
    }
  }, [campus, rollNumber, overall, attendance?.overall]);


  const getCurrentAndNextClass = () => {
    if (!schedule || schedule.length === 0) {
        return { current: null, next: null };
    }

    const now = new Date();
    const currentHours = now.getHours() + (now.getMinutes() / 60);
    
    const dayMap = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDay = dayMap[now.getDay()];

    const todaySchedule = schedule.find(d => d.day === currentDay);

    if (!todaySchedule || !todaySchedule.classes) {
        return { current: null, next: null };
    }

    const activeSlotIndex = TIME_SLOTS.findIndex(slot => currentHours >= slot.start && currentHours < slot.end);
    
    if (activeSlotIndex === -1) {
        return { current: null, next: null };
    }

    const currentClass = todaySchedule.classes[activeSlotIndex] || null;
    const nextClass = activeSlotIndex + 1 < todaySchedule.classes.length 
        ? todaySchedule.classes[activeSlotIndex + 1] 
        : null;

    return {
        current: currentClass,
        next: nextClass
    };
  };

  const getPredictionText = (sub) => {
    if (!schedule || schedule.length === 0) return null;
    
    let h = parseInt(sub.held), a = parseInt(sub.attended);
    if (h === 0) return null;
    
    const currentPer = (a/h)*100;
    
    if (currentPer >= 75) {
        let miss = 0;
        while ((a / (h + miss + 1)) * 100 >= 75) miss++;
        return `${miss == 0 ? '⚠️' : '✅'} Can skip ${miss} class${miss == 0 || miss > 1 ? 'es' : ''}`;
    } else {
        let needed = 0;
        let tempA = a;
        while ((tempA / (h + needed)) * 100 < 75) { tempA++; needed++; }
        
        let weeklyCount = 0;
        schedule.forEach(day => {
            if (day.classes) {
                day.classes.forEach(p => { 
                    if (p && p.includes(sub.subject)) weeklyCount++; 
                });
            }
        });
        
        if (weeklyCount === 0) return `Requires ${needed} more classes`;
        
        let classesFound = 0;
        const targetDate = new Date();
        const dayMap = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        let loopGuard = 0;

        while (classesFound < needed && loopGuard < 365) {
            targetDate.setDate(targetDate.getDate() + 1);
            
            const dayName = dayMap[targetDate.getDay()];
            const daySchedule = schedule.find(d => d.day === dayName);
            
            if (daySchedule && daySchedule.classes) {
                daySchedule.classes.forEach(p => {
                    if (p && p.includes(sub.subject)) {
                        classesFound++;
                    }
                });
            }
            loopGuard++;
        }
        
        return `${needed} more classes for 75%. (${targetDate.toLocaleDateString('en-IN', {  day: 'numeric', month: 'short' })})`;
    }
  };

  const classInfo = getCurrentAndNextClass();
  const formattedName = name.split(' ').slice(0, 4).join(' ') + (name.split(' ').length > 4 ? '...' : '');


  const getCurrentSlotIndex = () => {
        const now = new Date();
        const currentHours = now.getHours() + (now.getMinutes() / 60);
        const dayMap = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        
        return {
            currentDay: dayMap[now.getDay()],
            activeSlotIndex: TIME_SLOTS.findIndex(slot => currentHours >= slot.start && currentHours < slot.end)
        };
  };

  const { currentDay, activeSlotIndex } = getCurrentSlotIndex();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 font-sans selection:bg-indigo-500/30 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row min-h-screen">
        
        {/* --- LEFT COLUMN --- */}
        <div className="w-full lg:w-2/5 p-5 lg:p-10 lg:sticky lg:top-0 lg:h-screen flex flex-col">
            
            {/* Header*/}
            <div className="flex items-center justify-between mb-8 w-full">
                <div className="flex items-center gap-4 shrink-0">
                    <button onClick={goBack} className="text-slate-500 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200 flex items-center gap-2 text-sm md:text-base font-bold uppercase tracking-widest transition-colors z-50 relative pointer-events-auto">
                        <ArrowLeft size={18} /> Exit
                    </button>
                    <button onClick={toggleTheme} className="text-slate-500 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200 flex items-center justify-center transition-colors z-50 relative pointer-events-auto">
                        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                </div>
                <div className="text-right truncate ml-4">
                    <SplitText text={formattedName} className="text-[10px] md:text-xs text-indigo-600 dark:text-indigo-500 font-black uppercase tracking-widest truncate block" delay={30} />
                </div>
            </div>

            <div className="mt-auto mb-auto lg:mb-32">
                <SplitText text="Total Attendance" className="text-base md:text-lg font-mono text-slate-500 dark:text-zinc-500 uppercase tracking-widest mb-3" delay={30} />
                
                <h1 className="text-[5rem] lg:text-[8rem] font-black tracking-tighter text-slate-900 dark:text-white leading-none mb-4 flex items-baseline">
                    <NumberFlow value={displayPer} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />
                    <span className="text-3xl lg:text-5xl text-slate-400 dark:text-zinc-600 ml-2">%</span>
                </h1>

                {trend && (
                    <div className="flex flex-col gap-1 mb-8 animate-in fade-in">
                        <SplitText text={trend.text} delay={50} className={`text-base md:text-lg font-black font-mono tracking-wider ${trend.diff > 0 ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`} />
                        <span className="text-[10px] md:text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-bold">Since {trend.lastSeen}</span>
                    </div>
                )}
                {!trend && <div className="mb-10"></div>}

                {activeFeatures.includes('Time Table') && (
                    <div className="space-y-4 font-mono text-sm md:text-base border-t border-slate-200 dark:border-zinc-800/50 pt-5 mt-5">
                        <div className="flex items-center gap-4 text-slate-600 dark:text-zinc-400">
                            <span className="w-2.5 h-2.5 bg-indigo-500" />
                            <span className="w-20 uppercase tracking-widest font-bold">Now</span>
                            <span className="font-bold text-slate-900 dark:text-white truncate">{classInfo.current}</span>
                        </div>
                        <div className="flex items-center gap-4 text-slate-500 dark:text-zinc-600">
                            <span className="w-2.5 h-2.5 border-2 border-slate-400 dark:border-zinc-700" />
                            <span className="w-20 uppercase tracking-widest font-bold">Next</span>
                            <span className="font-bold truncate">{classInfo.next}</span>
                        </div>
                    </div>
                )}
                
                {/* For AUS, Target Text and for AEC/ACET, Logged Ratio */}
                <div className={`mt-4 ${activeFeatures.includes('Time Table') ? 'pt-5 border-t border-slate-200 dark:border-zinc-800/50' : ''}`}>
                    {campus === 'AUS' ? (
                        <div className="flex flex-col gap-2 text-slate-500 dark:text-zinc-600 text-sm md:text-base font-mono">
                            <div className="flex items-center gap-4">
                                <span className="w-20 uppercase tracking-widest font-bold">ATTENDED</span>
                                <span className="font-bold">{overall?.att || 0} / {overall?.held || 0} Classes</span>
                            </div>
                            <div className="flex items-center gap-4 mt-2">
                                <span className="w-20 uppercase tracking-widest font-bold text-indigo-500">Target</span>
                                <span className="font-bold text-indigo-600 dark:text-indigo-400">75% PER SUBJECT</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-4 text-slate-500 dark:text-zinc-600 text-sm md:text-base font-mono">
                            <span className="w-20 uppercase tracking-wide font-bold">Attended</span>
                            <span className="font-bold">{attendance?.overall?.overall?.att || 0} / {attendance?.overall?.overall?.held || 0} Classes</span>
                        </div>
                    )}
                </div>

                {/* THE TARGET CALCULATOR */}
                {(campus === 'AEC' || campus === 'ACET') && (
                    <div className="mt-8 border-t border-slate-200 dark:border-zinc-800/50 pt-6">
                        <TargetCalculator totalAttended={attendance?.overall?.overall?.att || 0} totalHeld={attendance?.overall?.overall?.held || 0} />
                    </div>
                )}
            </div>
        </div>

        {/* --- RIGHT COLUMN --- */}
        <div className="w-full lg:w-3/5 lg:border-l border-slate-200 dark:border-zinc-800/50 p-5 lg:p-10 pb-20">
            
            {activeFeatures.length > 0 && (
            <div className="flex gap-6 border-b border-slate-200 dark:border-zinc-800 mb-6 overflow-x-auto scrollbar-hide" style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                {activeFeatures.map(tab => (
                    <button 
                        key={tab} onClick={() => setActiveTab(tab)}
                        className={`pb-3 text-sm md:text-base font-black uppercase tracking-[0.05em] whitespace-nowrap transition-colors relative z-50 pointer-events-auto ${activeTab === tab ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-zinc-600 hover:text-slate-700 dark:hover:text-zinc-400'}`}
                    >
                        {tab}
                        {activeTab === tab && <span className="absolute bottom-0 left-0 w-full h-[3px] bg-indigo-500 animate-in slide-in-from-left-2" />}
                    </button>
                ))}
            </div>
            )}

            {activeTab === 'attendance' && activeFeatures.includes('attendance') && (
                <div className="space-y-0 animate-in fade-in duration-500 relative z-50">
                    
                    {campus === 'AUS' && sortedSubjects.map((sub, i) => {
                        const isDanger = parseFloat(sub.percentage) < 75;
                        const prediction = getPredictionText(sub);
                        return (
                            <div key={i} className="py-3.5 border-b border-slate-200 dark:border-zinc-800/50 flex items-center justify-between group hover:bg-slate-100 dark:hover:bg-zinc-900/20 -mx-5 px-5 transition-colors">
                                <div className="pr-4 flex-1">
                                    <h3 className="text-base md:text-lg font-black text-slate-900 dark:text-zinc-200 tracking-wide mb-1 leading-snug">{sub.subject}</h3>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <p className="text-xs md:text-sm font-mono text-slate-500 dark:text-zinc-500 font-bold">{sub.attended}/{sub.held} -</p>
                                        {prediction && <span className={`text-[10px] md:text-xs font-bold tracking-widest uppercase px-1.5 py-0.5 rounded border ${isDanger ? 'text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20' : 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-500/10 border-green-200 dark:border-green-500/20'}`}>{prediction}</span>}
                                    </div>
                                </div>
                                <RadialProgress percentage={parseFloat(sub.percentage)} isDanger={isDanger} />
                            </div>
                        );
                    })}

                    {(campus === 'AEC' || campus === 'ACET') && (
                        <>
                            <div className="flex bg-slate-200/50 dark:bg-zinc-800/50 p-1.5 rounded-lg mb-6 max-w-sm">
                                {['today', 'overall', 'yesterday'].map(tab => (
                                    <button key={tab} onClick={() => setAttSubTab(tab)} className={`flex-1 py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-md transition-all ${attSubTab === tab ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'}`}>
                                        {tab}
                                    </button>
                                ))}
                            </div>

                            {attendance?.[attSubTab]?.subjects.map((sub, i) => {
                                const isDanger = parseFloat(sub.percentage) < 75;
                                return (
                                    <div key={i} className="py-3.5 border-b border-slate-200 dark:border-zinc-800/50 flex items-center justify-between group hover:bg-slate-100 dark:hover:bg-zinc-900/20 -mx-5 px-5 transition-colors">
                                        <div className="pr-4 flex-1">
                                            <h3 className="text-base md:text-lg font-black text-slate-900 dark:text-zinc-200 tracking-wide mb-1 leading-snug">{sub.subject}</h3>
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <p className="text-xs md:text-sm font-mono text-slate-500 dark:text-zinc-500 font-bold">{sub.attended}/{sub.held}</p>
                                            </div>
                                        </div>
                                        <RadialProgress percentage={parseFloat(sub.percentage)} isDanger={isDanger} />
                                    </div>
                                );
                            })}
                            
                            {attendance?.[attSubTab]?.subjects.length === 0 && (
                                <p className="text-base text-slate-500 dark:text-zinc-600 font-mono font-bold py-4">No classes recorded for {attSubTab}.</p>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === 'Time Table' && (
                <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-zinc-800 rounded-xl p-4 md:p-6 shadow-sm">
                    <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white mb-6 uppercase tracking-tight">Weekly Schedule</h2>
                    
                    {schedule.length === 0 ? (
                        <p className="text-slate-500 text-sm">No schedule available.</p>
                    ) : (
                        <div className="overflow-x-auto pb-4">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr>
                                        <th className="p-3 text-xs font-black uppercase text-slate-400 dark:text-zinc-500 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#18181b] sticky left-0 z-10">Day</th>
                                        {TIME_SLOTS.map((slot, i) => (
                                            <th key={i} className="p-3 text-[10px] md:text-xs font-black uppercase text-slate-400 dark:text-zinc-500 border-b border-slate-200 dark:border-zinc-800 min-w-[100px] whitespace-nowrap">
                                                Period {i + 1} <br/> <span className="font-mono text-slate-300 dark:text-zinc-700">{slot.label}</span>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedule.map((dayData) => {
                                        const isToday = currentDay === dayData.day;

                                        return (
                                            <tr key={dayData.day} className={`border-b border-slate-100 dark:border-zinc-800/50 hover:bg-slate-50 dark:hover:bg-zinc-900/50 transition-colors ${isToday ? 'bg-indigo-50/30 dark:bg-indigo-500/5' : ''}`}>
                                                <td className={`p-3 text-sm font-black uppercase sticky left-0 z-10 ${isToday ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-[#1a1a24] shadow-[4px_0_12px_rgba(0,0,0,0.05)]' : 'text-slate-900 dark:text-zinc-300 bg-white dark:bg-[#121214]'}`}>
                                                    {dayData.day}
                                                </td>
                                                
                                                {TIME_SLOTS.map((slot, j) => {
                                                    const subject = dayData.classes[j] !== undefined ? dayData.classes[j] : "";
                                                    const isCurrentClass = isToday && activeSlotIndex === j;
                                                    
                                                    return (
                                                        <td key={j} className="p-2">
                                                            <div className={`flex items-center justify-center h-12 px-2 rounded-md text-xs md:text-sm font-bold text-center transition-all ${
                                                                isCurrentClass 
                                                                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 scale-105 ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-[#121214]' 
                                                                : subject === 'Lunch' 
                                                                ? 'bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600 dark:text-yellow-500'
                                                                : subject === '' 
                                                                ? 'bg-slate-50 dark:bg-zinc-900/50' 
                                                                : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                                                            }`}>
                                                                {subject || '-'}
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'exams' && activeFeatures.includes('exams') && (
                <div className="space-y-10 animate-in fade-in duration-500 relative z-50">
                    
                    {/* --- 1. OVERALL STATS & SGPAs --- */}
                    <div>
                        <h3 className="text-sm md:text-base font-black text-slate-500 dark:text-zinc-500 tracking-[0.05em] mb-4 border-b border-slate-200 dark:border-zinc-800 pb-2 uppercase">Overall Performance</h3>
                        
                        <div className="flex flex-col md:flex-row md:items-end gap-4 mb-8">
                            <div className="flex items-end gap-3">
                                <h2 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 dark:text-white leading-none">{cgpa}</h2>
                                <span className="text-base font-mono font-bold text-slate-500 dark:text-zinc-500 mb-1">CGPA</span>
                            </div>
                            
                            {academicStats && (
                                <div className="md:ml-auto flex items-center bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 shadow-sm">
                                    <div className="text-center px-4 border-r border-slate-100 dark:border-zinc-800">
                                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Total</p>
                                        <p className="text-lg font-black text-slate-800 dark:text-zinc-200">{academicStats.total || 0}</p>
                                    </div>
                                    <div className="text-center px-4 border-r border-slate-100 dark:border-zinc-800">
                                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Passed</p>
                                        <p className="text-lg font-black text-green-600 dark:text-green-500">{academicStats.passed || 0}</p>
                                    </div>
                                    <div className="text-center px-4">
                                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Failed</p>
                                        <p className="text-lg font-black text-red-600 dark:text-red-500">{academicStats.failed || 0}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <SgpaChart grades={grades} cgpa={cgpa} />
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                            {grades.map((g, i) => (
                                <div key={i} className="bg-white dark:bg-zinc-900/50 p-4 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-sm flex flex-col justify-center transition-all hover:-translate-y-1 hover:shadow-md">
                                    <p className="text-[10px] md:text-xs text-slate-500 dark:text-zinc-500 font-black uppercase tracking-[0.05em] mb-1 truncate">{g.semester}</p>
                                    <p className="text-2xl md:text-3xl font-black text-slate-900 dark:text-zinc-200">{g.sgpa}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* --- 2. DETAILED SEMESTER TABLES --- */}
                    {grades.length > 0 && (
                        <div>
                            <h3 className="text-sm md:text-base font-black text-slate-500 dark:text-zinc-500 tracking-[0.05em] mb-6 border-b border-slate-200 dark:border-zinc-800 pb-2 uppercase">Detailed Information</h3>
                            <div className="space-y-8">
                                {grades.map((g, i) => (
                                    <div key={i} className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
                                        
                                        {/* Table Header */}
                                        <div className="bg-slate-50 dark:bg-[#18181b] border-b border-slate-200 dark:border-zinc-800 px-4 py-3 flex justify-between items-center">
                                            <h4 className="font-black text-slate-800 dark:text-zinc-200 uppercase tracking-wide text-sm">{g.semester}</h4>
                                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 px-2.5 py-1 rounded text-xs">{g.sgpa} SGPA</span>
                                        </div>
                                        
                                        {/* Table Body */}
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse text-xs md:text-sm">
                                                <thead>
                                                    <tr className="border-b border-slate-100 dark:border-zinc-800/50 text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold bg-white dark:bg-[#121214]">
                                                        <th className="p-3 w-12 text-center">#</th>
                                                        <th className="p-3 min-w-[200px]">Course Name</th>
                                                        <th className="p-3 text-center w-20">Grade</th>
                                                        <th className="p-3 text-center w-24">Result</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {g.subjects?.map((sub, j) => {
                                                        const rawRes = sub.result?.trim().toUpperCase();
                                                        const isFail = rawRes && rawRes !== 'P' && rawRes !== '-';

                                                        return (
                                                            <tr key={j} className={`border-b border-slate-50 dark:border-zinc-800/20 last:border-0 transition-colors ${isFail ? 'bg-red-50/50 dark:bg-red-500/10' : 'hover:bg-slate-50 dark:hover:bg-zinc-900/30'}`}>
                                                                <td className="p-3 text-center font-mono text-slate-400 dark:text-zinc-600">{sub.sNo}</td>
                                                                <td className="p-3 font-bold text-slate-700 dark:text-zinc-300">
                                                                    <div className="flex flex-col">
                                                                        <span className="leading-snug">{sub.courseName}</span>
                                                                        <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 font-normal mt-0.5">{sub.courseCode}</span>
                                                                    </div>
                                                                </td>
                                                                <td className={`p-3 text-center font-black text-lg ${isFail ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                                                                    {sub.grade || '-'}
                                                                </td>
                                                                <td className="p-3 text-center">
                                                                    <span className={`px-2 py-1 rounded text-[10px] font-black tracking-widest uppercase ${isFail ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400' : rawRes === 'P' ? 'bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400' : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                                                                        {rawRes || '-'}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
}