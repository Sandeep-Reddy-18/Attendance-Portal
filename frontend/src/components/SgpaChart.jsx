import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function SgpaChart({ grades, cgpa }) {
    if (!grades || grades.length === 0) return null;

    const chartData = grades.map(g => ({
        semester: g.semester.replace(' Semester', '').trim(), 
        sgpa: parseFloat(g.sgpa)
    }));

    // Calculate trend
    let trend = 0;
    if (chartData.length >= 2) {
        const last = chartData[chartData.length - 1].sgpa;
        const prev = chartData[chartData.length - 2].sgpa;
        trend = (last - prev).toFixed(2);
    }

    return (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 mb-6">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h3 className="text-lg font-black text-slate-200 tracking-widest uppercase">Performance Trend</h3>
                    <p className="text-sm text-slate-400 font-mono mt-1">Overall CGPA: <span className="text-indigo-400 font-bold">{cgpa}</span></p>
                </div>
                
                {/* Trend Badge */}
                {chartData.length >= 2 && (
                    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold font-mono border ${
                        trend > 0 ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                        trend < 0 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                        'bg-slate-700/50 text-slate-400 border-slate-600'
                    }`}>
                        {trend > 0 ? <TrendingUp size={14} /> : trend < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                        {trend > 0 ? '+' : ''}{trend} from last sem
                    </div>
                )}
            </div>

            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis 
                            dataKey="semester" 
                            stroke="#64748b" 
                            tick={{ fill: '#94a3b8', fontSize: 12, fontFamily: 'monospace' }} 
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis 
                            domain={['dataMin - 0.5', 10]} 
                            stroke="#64748b" 
                            tick={{ fill: '#94a3b8', fontSize: 12, fontFamily: 'monospace' }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '0.5rem', color: '#f8fafc', fontFamily: 'monospace' }}
                            itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                        />
                        <Line 
                            type="monotone" 
                            dataKey="sgpa" 
                            name="SGPA"
                            stroke="#818cf8" 
                            strokeWidth={3} 
                            dot={{ fill: '#1e293b', stroke: '#818cf8', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, fill: '#818cf8', stroke: '#1e293b', strokeWidth: 2 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}