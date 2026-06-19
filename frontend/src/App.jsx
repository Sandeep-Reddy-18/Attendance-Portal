import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import { Loader2, Trash2, Star, Sun, Moon, Info } from 'lucide-react';
import Dashboard from './components/Dashboard';
import { getAccounts, saveAccount, removeAccount, setDefaultAccount } from './utils/vault';
import Preloader from './components/Preloader';
import CustomCursor from './components/CustomCursor';
import AdminDashboard from './components/AdminDashboard';
import { Routes, Route, Link } from 'react-router-dom';
import About from './components/About';
import PrivacyPolicy from './components/PrivacyPolicy';
import { Turnstile } from '@marsidev/react-turnstile';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CAMPUSES = ['AUS', 'AEC', 'ACET']; 

export default function App() {
  const [accounts, setAccounts] = useState([]);
  const [loadingRoll, setLoadingRoll] = useState(null); 
  const [data, setData] = useState(null);

  const [isPreloading, setIsPreloading] = useState(true);
  const [theme, setTheme] = useState(localStorage.getItem('aap_theme') || 'dark');
  const autoLoginAttempted = useRef(false);
  const pendingAusAutoLogin = useRef(false);

  const [quickForm, setQuickForm] = useState({ roll: '', pass: '', campus: localStorage.getItem('aap_last_campus') || 'AUS' });
  const [showQuickPass, setShowQuickPass] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState('');

  useEffect(() => {
    localStorage.setItem('aap_theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    
    if (theme === 'dark') {
      root.style.backgroundColor = '#09090b';
      root.classList.add('dark');
    } else {
      root.style.backgroundColor = '#f8fafc';
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    const saved = getAccounts();
    const sorted = saved.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));
    setAccounts(sorted);

    if (!autoLoginAttempted.current && sorted.length > 0 && sorted[0].isDefault) {
        autoLoginAttempted.current = true;
        
        if (sorted[0].campus === 'AUS') {
            setQuickForm(prev => ({ ...prev, campus: 'AUS', roll: sorted[0].roll, pass: sorted[0].pass }));
            toast("Waiting for the CAPTCHA to complete.", { icon: '🛡️', duration: 4000 });
            pendingAusAutoLogin.current = true;
        } else {
            handleLogin(sorted[0].campus, sorted[0].roll, sorted[0].pass, false);
        }
    }
  }, []);

  const loadAccounts = () => {
    const saved = getAccounts();
    setAccounts(saved.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0)));
  };

  const handleLogin = async (campus, roll, pass, save = false, directToken = null) => {
    const cleanRoll = roll.trim().toUpperCase();
    if (!cleanRoll || !pass) return toast.error("Missing credentials");

    if (cleanRoll === 'ADMIN') {
        try {
            setLoadingRoll('ADMIN_CHECK');
            await axios.get(`${API_URL}/api/admin/dashboard`, { headers: { 'x-admin-key': pass } });
            setData({ isAdmin: true, adminKey: pass }); 
            toast.success("Command Center Access Granted");
            return;
        } catch (e) {
            setLoadingRoll(null);
            return toast.error("Access Denied.");
        }
    }
    
    const activeToken = directToken || turnstileToken;

    if (campus === 'AUS' && !activeToken) {
        setQuickForm(prev => ({ ...prev, campus: 'AUS', roll: cleanRoll, pass: pass }));
        toast.error(`Please complete the Captcha.`);
        return;
    }
    
    setLoadingRoll(`${campus}_${cleanRoll}`); 
    try {
      const res = await axios.post(`${API_URL}/api/verify`, { rollNumber: cleanRoll, password: pass, campus, turnstileToken: activeToken });

      if (save && !accounts.some(a => a.campus === campus && a.roll === cleanRoll)) {
          saveAccount(campus, cleanRoll, pass, res.data.name);
          loadAccounts();
      }
      
      setData({ ...res.data, rollNumber: cleanRoll, campus }); 
      localStorage.setItem('aap_last_campus', campus);
      toast.success(`Welcome back, ${res.data.name.trim().split(" ").pop()}`);
      setQuickForm(prev => ({ ...prev, pass: '' })); 
    } catch (e) {
      toast.error(e.response?.data?.error || "Authentication failed.");
    } finally {
      setLoadingRoll(null);
      setTurnstileToken(''); 
    }
  };

  return (
    <div className={`${theme}`}>
      {isPreloading && <Preloader onComplete={() => setIsPreloading(false)} />}
      <Toaster position="top-center" toastOptions={{ style: { background: theme === 'dark' ? '#18181b' : '#fff', color: theme === 'dark' ? '#fff' : '#000', border: theme === 'dark' ? '1px solid #27272a' : '1px solid #e2e8f0', borderRadius: '4px' } }} />
      <CustomCursor />

      <Routes>
        {/* --- MAIN APP ROUTE (Login, Admin, or Dashboard) --- */}
        <Route path="/" element={
          data?.isAdmin ? (
            <AdminDashboard adminKey={data.adminKey} goBack={() => setData(null)} theme={theme} />
          ) : data ? (
            <Dashboard data={data} goBack={() => setData(null)} theme={theme} toggleTheme={toggleTheme} />
          ) : (
            <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 font-sans selection:bg-indigo-500/30 transition-colors duration-300 relative">
              
              <button onClick={toggleTheme} className="absolute top-5 right-5 md:top-6 md:right-6 p-2 text-slate-500 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors z-50">
                  {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <div className="max-w-6xl mx-auto flex flex-col md:flex-row min-h-screen">
                <div className="w-full md:w-1/2 p-6 pt-24 pb-8 md:p-12 flex flex-col justify-start md:justify-center md:border-r border-slate-200 dark:border-zinc-800 md:sticky md:top-0 md:h-screen shrink-0">
                    <p className="text-indigo-600 dark:text-indigo-500 font-mono text-xs md:text-sm mb-3 tracking-[0.2em] uppercase font-bold mt-1 md:mt-0">Attendance Portal</p>
                    <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-4 text-slate-900 dark:text-white">AP</h1>
                    
                    {/* 👇 INTERACTIVE ROUTER LINKS */}
                    <div className="text-slate-600 dark:text-zinc-400 text-sm max-w-sm flex items-center gap-2 mt-2 font-bold uppercase tracking-widest">
                        <Link to="/about" className="hover:text-indigo-500 transition-colors">
                        About
                        <span className="ml-2 px-1.5 py-[2px] rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[8px] font-black border border-indigo-200 dark:border-indigo-500/30 animate-pulse">
                            NEW
                        </span>
                        </Link>
                        <span className="text-slate-300 dark:text-zinc-700">|</span>
                        <Link to="/privacy-policy" className="hover:text-indigo-500 transition-colors">
                        Privacy Policy
                        <span className="ml-2 px-1.5 py-[2px] rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[8px] font-black border border-indigo-200 dark:border-indigo-500/30 animate-pulse">
                            NEW
                        </span>
                        </Link>
                    </div>
                </div>

                <div className="w-full md:w-1/2 p-6 pt-0 md:pt-12 md:p-12 flex flex-col">
                    <div className="mb-10">
                        <h2 className="text-sm md:text-base font-black tracking-widest uppercase text-slate-500 dark:text-zinc-500 mb-5 border-b border-slate-200 dark:border-zinc-800 pb-2">Quick Access</h2>
                        
                        <div className="flex bg-slate-200/50 dark:bg-zinc-800/50 p-1.5 rounded-lg mb-5">
                            {CAMPUSES.map(c => (
                                <button
                                    key={c}
                                    onClick={() => {
                                        setQuickForm(prev => ({ ...prev, campus: c }));
                                        localStorage.setItem('aap_last_campus', c);
                                        if (c !== 'AUS') setTurnstileToken(''); 
                                    }}
                                    className={`flex-1 py-2 text-xs md:text-sm font-bold uppercase tracking-widest rounded-md transition-all ${quickForm.campus === c ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'}`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <input 
                                autoFocus
                                value={quickForm.roll} onChange={e => setQuickForm({...quickForm, roll: e.target.value.toUpperCase()})}
                                placeholder="Roll Number" 
                                className="flex-1 bg-transparent border-b border-slate-300 dark:border-zinc-700 py-2.5 focus:border-indigo-500 outline-none font-mono text-base transition-colors placeholder:text-slate-400 dark:placeholder:text-zinc-600" 
                            />
                            <div className="flex-1 relative">
                                <input
                                    type={showQuickPass ? "text" : "password"}
                                    placeholder="Password"
                                    value={quickForm.pass}
                                    onChange={(e) => setQuickForm({ ...quickForm, pass: e.target.value })}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleLogin(quickForm.campus, quickForm.roll, quickForm.pass, true); 
                                        }
                                    }}
                                    className="w-full bg-transparent border-b border-slate-300 dark:border-zinc-700 py-2.5 focus:border-indigo-500 outline-none font-mono text-base transition-colors placeholder:text-slate-400 dark:placeholder:text-zinc-600 pr-8"
                                />
                                <button onClick={() => setShowQuickPass(!showQuickPass)} className="absolute right-0 bottom-2.5 text-lg opacity-80 hover:opacity-100 transition-opacity">
                                    {showQuickPass ? '🙈' : '👀'}
                                </button>
                            </div>
                        </div>
                        {/* Captcha for AUS */}
                        {quickForm.campus === 'AUS' && (
                            <div className="flex justify-center my-4">
                                <Turnstile
                                    siteKey="0x4AAAAAADWaG-6M0glAe8fI"
                                    onSuccess={(token) => {
                                            setTurnstileToken(token);
                                            if (pendingAusAutoLogin.current) {
                                                pendingAusAutoLogin.current = false; 
                                                handleLogin('AUS', quickForm.roll, quickForm.pass, false, token);
                                            }
                                        }}
                                    options={{
                                        theme: theme === 'dark' ? 'dark' : 'light',
                                        size: 'normal'
                                    }}
                                />
                            </div>
                        )}
                        <div className="flex gap-3 mt-5">
                            <button disabled={loadingRoll !== null} onClick={() => handleLogin(quickForm.campus, quickForm.roll, quickForm.pass, false)} className="flex-1 py-2.5 text-xs md:text-sm font-black uppercase tracking-widest text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors disabled:opacity-50 rounded-sm">
                                {loadingRoll === `${quickForm.campus}_${quickForm.roll.toUpperCase()}` ? 'Connecting...' : 'Temp Login'}
                            </button>
                            <button disabled={loadingRoll !== null} onClick={() => handleLogin(quickForm.campus, quickForm.roll, quickForm.pass, true)} className="flex-1 bg-indigo-600 hover:bg-indigo-500 py-2.5 text-xs md:text-sm font-black uppercase tracking-widest text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2 rounded-sm">
                                Save & Connect
                            </button>
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-end mb-3 border-b border-slate-200 dark:border-zinc-800 pb-2">
                            <h2 className="text-sm md:text-base font-black tracking-widest uppercase text-slate-500 dark:text-zinc-500">Saved Accounts</h2>
                            <button onClick={() => toast("Credentials are encrypted and saved locally on your device.", { icon: '🔒', duration: 4000 })} className="flex items-center p-1 cursor-pointer">
                                <Info size={16} className="text-slate-400 dark:text-zinc-500 hover:text-indigo-500 transition-colors" />
                            </button>
                        </div>

                        <div className="space-y-0">
                            {accounts.length === 0 && <p className="text-slate-500 dark:text-zinc-600 text-sm py-4 italic">No credentials saved.</p>}
                            
                            {accounts.map(acc => (
                            <div key={`${acc.campus}_${acc.roll}`} className="group flex items-center py-4 border-b border-slate-200 dark:border-zinc-800/50 hover:bg-slate-100 dark:hover:bg-zinc-900/50 transition-colors -mx-2 md:-mx-4 px-2 md:px-4">
                                <button disabled={loadingRoll !== null} onClick={() => {
                                    setQuickForm({ ...quickForm, campus: acc.campus });
                                    handleLogin(acc.campus, acc.roll, acc.pass, false);
                                }} className="flex-1 text-left flex items-center justify-between disabled:opacity-50">
                                    <div>
                                        <div className="flex items-center gap-2 md:gap-3">
                                            <p className="font-bold text-slate-900 dark:text-zinc-200 text-sm md:text-base tracking-wide truncate max-w-[160px] md:max-w-xs">{acc.name}</p>
                                            <span className="text-[9px] font-black uppercase text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded-sm shrink-0">{acc.campus}</span>
                                            {acc.isDefault && <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded-sm shrink-0">Default</span>}
                                        </div>
                                        <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-500 font-mono mt-0.5">{acc.roll}</p>
                                    </div>
                                    {loadingRoll === `${acc.campus}_${acc.roll}` ? <Loader2 className="animate-spin text-indigo-500 mr-2 md:mr-3 shrink-0" size={18} /> : null}
                                </button>

                                <div className="flex items-center gap-1 md:gap-2 ml-2 md:ml-3 shrink-0">
                                    <button onClick={() => { setDefaultAccount(acc.campus, acc.roll); loadAccounts(); }} className={`p-2 transition-colors ${acc.isDefault ? 'text-yellow-500' : 'text-slate-400 hover:text-yellow-500'}`}>
                                        <Star size={18} fill={acc.isDefault ? "currentColor" : "none"} strokeWidth={acc.isDefault ? 1 : 2} />
                                    </button>
                                    <button onClick={() => { removeAccount(acc.campus, acc.roll); loadAccounts(); }} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                            ))}
                        </div>
                    </div>
                </div>
              </div>
            </div>
          )
        } /> 

        
        <Route path="/about" element={<About />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        
      </Routes>
    </div>
  );
}