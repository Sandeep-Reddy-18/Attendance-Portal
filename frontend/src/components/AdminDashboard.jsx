import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
    ArrowLeft, Lock, Unlock, Activity, Users, Clock, Server, History,
    Terminal, Shield, Search, Filter, ChevronLeft, ChevronRight, AlertTriangle 
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const StatCard = ({ title, value, icon: Icon, colorClass }) => (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 flex items-center justify-between shadow-lg">
        <div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-2">{title}</p>
            <p className={`text-4xl font-black ${colorClass}`}>{value}</p>
        </div>
        <div className={`p-4 rounded-xl ${colorClass.replace('text-', 'bg-').replace('400', '500/10')}`}>
            <Icon className={colorClass} size={32} />
        </div>
    </div>
);

export default function AdminDashboard({ adminKey, goBack, theme }) {
    const [activeTab, setActiveTab] = useState('control'); 
    const [loading, setLoading] = useState(true);

    const [data, setData] = useState(null);
    const [logs, setLogs] = useState([]);
    const [aggregates, setAggregates] = useState({ totalMatching: 0, avgLatency: 0, currentPage: 1, totalPages: 1 });
    
    const [filters, setFilters] = useState({ 
        campus: 'ALL', status: 'ALL', timeframe: '24H', 
        startDate: '', endDate: '', search: '', page: 1 
    });
    
    const [isFetchingLogs, setIsFetchingLogs] = useState(false);
    const [auditLogs, setAuditLogs] = useState([]);

    const fetchDashboard = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/admin/dashboard`, { headers: { 'x-admin-key': adminKey } });
            setData(res.data);
            setLoading(false);
        } catch (err) {
            toast.error("Failed to load dashboard data");
            goBack();
        }
    };

    const fetchLogs = useCallback(async () => {
        setIsFetchingLogs(true);
        try {
            const params = new URLSearchParams(filters);
            const res = await axios.get(`${API_URL}/api/admin/logs?${params}`, { headers: { 'x-admin-key': adminKey } });
            setLogs(res.data.logs);
            setAggregates(res.data.aggregates);
        } catch (err) {
            toast.error("Failed to fetch logs");
        } finally {
            setIsFetchingLogs(false);
        }
    }, [filters, adminKey]);

    const fetchAuditLogs = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/admin/audit`, { headers: { 'x-admin-key': adminKey } });
            setAuditLogs(res.data);
        } catch (err) {
            toast.error("Failed to load audit logs");
        }
    };

    useEffect(() => {
        fetchDashboard();
        const interval = setInterval(fetchDashboard, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (activeTab === 'logs') fetchLogs();
        if (activeTab === 'audit') fetchAuditLogs();
    }, [activeTab, filters.page, filters.timeframe, filters.status, filters.campus, filters.search, filters.startDate, filters.endDate]);

    const toggleLock = async (campus, isLocked) => {
        try {
            await axios.post(`${API_URL}/api/admin/toggle`, 
                { campus: campus, isLocked: isLocked }, 
                { headers: { 'x-admin-key': adminKey } }
            );
            
            toast.success(`${campus} ${isLocked ? 'Unlocked' : 'Locked'} successfully!`);
            fetchDashboard(); 
        } catch (err) {
            console.error("Toggle failed:", err.response?.data);
            toast.error("Failed to toggle lock");
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="font-bold tracking-widest text-slate-400">INITIALIZING OVERSEER...</p>
                </div>
            </div>
        );
    }

    const COLORS = ['#818cf8', '#34d399', '#fbbf24', '#f87171'];

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-slate-300 font-sans selection:bg-indigo-500/30">
            {/* HEADER */}
            <div className="sticky top-0 z-50 bg-[#0a0a0a]/80 backdrop-blur-xl border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={goBack} className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white">
                            <ArrowLeft size={20} />
                        </button>
                        <h1 className="text-xl font-black tracking-widest text-white flex items-center gap-2">
                            <Shield className="text-indigo-500" /> AP <span className="text-slate-600 font-normal">ADMIN</span>
                        </h1>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        WORKING
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* TABS */}
                <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
                    <button onClick={() => setActiveTab('control')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold tracking-widest text-sm transition-all whitespace-nowrap ${activeTab === 'control' ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <Server size={18} /> CONTROL CENTER
                    </button>
                    <button onClick={() => setActiveTab('logs')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold tracking-widest text-sm transition-all whitespace-nowrap ${activeTab === 'logs' ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <Activity size={18} /> TRAFFIC LOGS
                    </button>
                    <button onClick={() => setActiveTab('audit')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold tracking-widest text-sm transition-all whitespace-nowrap ${activeTab === 'audit' ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <History size={18} /> AUDIT LOGS
                    </button>
                </div>

                {/* TAB CONTENT: CONTROL CENTER */}
                {activeTab === 'control' && (
                    <div className="space-y-8 animate-in fade-in">
                        {/* 1. REMOTE KILL SWITCHES */}
                        <div>
                            <h3 className="text-lg font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Shield size={20} className="text-indigo-400"/> Remote Campus Control
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {data?.configs?.map(conf => (
                                    <div key={conf.campusId} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 flex flex-col justify-between shadow-lg">
                                        <div className="flex justify-between items-start mb-4">
                                            <span className="text-2xl font-black text-slate-200">{conf.campusId}</span>
                                            <span className={`px-3 py-1 rounded text-xs font-black tracking-widest ${conf.isLocked ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                                                {conf.isLocked ? 'LOCKED' : 'ACTIVE'}
                                            </span>
                                        </div>
                                        <button 
                                            onClick={() => toggleLock(conf.campusId, conf.isLocked)}
                                            className={`w-full py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${conf.isLocked ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-red-600 hover:bg-red-500 text-white'}`}
                                        >
                                            {conf.isLocked ? <Unlock size={18} /> : <Lock size={18} />}
                                            {conf.isLocked ? 'UNLOCK SYSTEM' : 'ENGAGE LOCK'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <hr className="border-slate-800" />
                        
                        {/* 2. STATS: ALL TIME */}
                        <div>
                            <h3 className="text-lg font-black text-slate-300 uppercase tracking-widest mb-4">All-Time Global Stats</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <StatCard title="Unique Users" value={data?.stats?.allTime?.uniqueUsers || 0} icon={Users} colorClass="text-indigo-400" />
                                <StatCard title="Total Scrapes" value={data?.stats?.allTime?.totalRequests || 0} icon={Activity} colorClass="text-emerald-400" />
                                <StatCard title="Avg Latency" value={`${data?.stats?.allTime?.avgLatency || 0}ms`} icon={Clock} colorClass="text-orange-400" />
                            </div>
                        </div>

                        {/* 3. STATS: TODAY */}
                        <div>
                            <h3 className="text-lg font-black text-slate-400 uppercase tracking-widest mb-4">Today's Activity</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 opacity-90">
                                <StatCard title="Unique Users Today" value={data?.stats?.today?.uniqueUsers || 0} icon={Users} colorClass="text-indigo-400" />
                                <StatCard title="Scrapes Today" value={data?.stats?.today?.totalRequests || 0} icon={Activity} colorClass="text-emerald-400" />
                                <StatCard title="Latency Today" value={`${data?.stats?.today?.avgLatency || 0}ms`} icon={Clock} colorClass="text-orange-400" />
                            </div>
                        </div>

                        {/* 4. STATS: YESTERDAY */}
                        <div>
                            <h3 className="text-lg font-black text-slate-500 uppercase tracking-widest mb-4">Yesterday's Activity</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 opacity-75">
                                <StatCard title="Unique Users Yest." value={data?.stats?.yesterday?.uniqueUsers || 0} icon={Users} colorClass="text-indigo-400" />
                                <StatCard title="Scrapes Yest." value={data?.stats?.yesterday?.totalRequests || 0} icon={Activity} colorClass="text-emerald-400" />
                                <StatCard title="Latency Yest." value={`${data?.stats?.yesterday?.avgLatency || 0}ms`} icon={Clock} colorClass="text-orange-400" />
                            </div>
                        </div>

                        {/* 5. CHARTS */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 shadow-lg">
                                <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-6">Traffic by Campus</h3>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={data?.chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="requests">
                                                {data?.chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 shadow-lg">
                                <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-6">Latency by Campus</h3>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={data?.chartData}>
                                            <XAxis dataKey="name" stroke="#64748b" />
                                            <YAxis stroke="#64748b" />
                                            <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} cursor={{fill: '#334155'}} />
                                            <Bar dataKey="latency" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB CONTENT: TRAFFIC LOGS */}
                {activeTab === 'logs' && (
                    <div className="space-y-6 animate-in fade-in">
                        {/* FILTER BAR */}
                        <div className="flex flex-wrap gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                            
                            <div className="flex-1 min-w-[200px] relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                                <input 
                                    type="text" 
                                    placeholder="Search Roll No..." 
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
                                    value={filters.search}
                                    onChange={(e) => setFilters({...filters, search: e.target.value, page: 1})}
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <input 
                                    type="date" 
                                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                    value={filters.startDate}
                                    onChange={(e) => setFilters({...filters, startDate: e.target.value, timeframe: 'ALL', page: 1})}
                                />
                                <span className="text-slate-500 text-sm">to</span>
                                <input 
                                    type="date" 
                                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                    value={filters.endDate}
                                    onChange={(e) => setFilters({...filters, endDate: e.target.value, timeframe: 'ALL', page: 1})}
                                />
                            </div>

                            <select className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                value={filters.campus} onChange={(e) => setFilters({...filters, campus: e.target.value, page: 1})}>
                                <option value="ALL">All Campuses</option>
                                <option value="AEC">AEC</option>
                                <option value="ACET">ACET</option>
                                <option value="AUS">AUS</option>
                            </select>

                            <select className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                value={filters.status} onChange={(e) => setFilters({...filters, status: e.target.value, page: 1})}>
                                <option value="ALL">All Statuses</option>
                                <option value="SUCCESS">Success (200)</option>
                                <option value="ERROR">Errors</option>
                            </select>

                            <select className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                                value={filters.timeframe} onChange={(e) => setFilters({...filters, timeframe: e.target.value, startDate: '', endDate: '', page: 1})}>
                                <option value="ALL">All Time</option>
                                <option value="1H">Past 1 Hour</option>
                                <option value="24H">Past 24 Hours</option>
                                <option value="7D">Past 7 Days</option>
                            </select>
                        </div>

                        {/* AGGREGATES BAR */}
                        <div className="flex gap-4 mb-4">
                            <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                                <Activity size={16} /> {aggregates.totalMatching} Matches
                            </div>
                            <div className="bg-orange-500/10 border border-orange-500/20 text-orange-400 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                                <Clock size={16} /> {aggregates.avgLatency}ms Avg Latency
                            </div>
                        </div>

                        {/* TABLE */}
                        <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden shadow-lg">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-widest border-b border-slate-800">
                                        <tr>
                                            <th className="p-4">Date & Time</th>
                                            <th className="p-4">Roll No</th>
                                            <th className="p-4">Campus</th>
                                            <th className="p-4">Target</th>
                                            <th className="p-4">Status</th>
                                            <th className="p-4">Latency</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {logs.map((log) => {
                                            const d = new Date(log.timestamp);
                                            return (
                                                <tr key={log._id} className="hover:bg-slate-700/30 border-b border-slate-800/50 transition-colors">
                                                    <td className="p-4">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-200">{d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                                            <span className="text-xs font-mono text-slate-500 mt-0.5">{d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 font-black tracking-wider text-slate-300">{log.rollNumber}</td>
                                                    <td className="p-4"><span className="bg-slate-700/50 text-slate-300 px-2.5 py-1 rounded text-xs font-black tracking-widest">{log.campus}</span></td>
                                                    <td className="p-4 text-indigo-300 font-bold truncate max-w-[200px]">{log.endpoint.replace('/api/', '')}</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-1 rounded text-xs font-black tracking-widest ${log.statusCode === 200 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                                            {log.statusCode}
                                                        </span>
                                                    </td>
                                                    <td className="p-4"><span className={`font-mono font-bold ${log.latencyMs > 2000 ? 'text-orange-400' : 'text-slate-400'}`}>{log.latencyMs}ms</span></td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* PAGINATION */}
                            <div className="bg-slate-900/30 p-4 border-t border-slate-700/50 flex justify-between items-center">
                                <span className="text-sm text-slate-400 font-bold">Page {aggregates.currentPage} of {aggregates.totalPages || 1}</span>
                                <div className="flex gap-2">
                                    <button disabled={aggregates.currentPage === 1 || isFetchingLogs} onClick={() => setFilters({...filters, page: filters.page - 1})} className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50 transition-colors"><ChevronLeft size={18} /></button>
                                    <button disabled={aggregates.currentPage >= aggregates.totalPages || isFetchingLogs} onClick={() => setFilters({...filters, page: filters.page + 1})} className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50 transition-colors"><ChevronRight size={18} /></button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB CONTENT: AUDIT LOGS */}
                {activeTab === 'audit' && (
                    <div className="space-y-6 animate-in fade-in">
                        <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden shadow-lg">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-widest border-b border-slate-800">
                                        <tr>
                                            <th className="p-4">Date & Time</th>
                                            <th className="p-4">Action</th>
                                            <th className="p-4">Target Campus</th>
                                            <th className="p-4">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {auditLogs.map((log) => {
                                            const d = new Date(log.timestamp);
                                            return (
                                                <tr key={log._id} className="hover:bg-slate-700/30 border-b border-slate-800/50 transition-colors">
                                                    <td className="p-4">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-200">{d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                                            <span className="text-xs font-mono text-slate-500 mt-0.5">{d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 font-bold text-slate-300">{log.action}</td>
                                                    <td className="p-4 text-indigo-300 font-bold">{log.target}</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-1 rounded text-xs font-black tracking-widest ${log.statusCode === 'LOCKED' || log.action.includes('LOCK') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'}`}>
                                                            {log.action.includes('LOCK') && !log.action.includes('UNLOCK') ? 'LOCKED' : 'UNLOCKED'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}