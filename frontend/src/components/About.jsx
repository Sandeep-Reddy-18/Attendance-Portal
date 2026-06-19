import React from 'react';
import { ArrowLeft, ExternalLink, Mail, Code } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function About() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 p-6 md:p-12 font-sans transition-colors duration-300">
            <div className="max-w-3xl mx-auto pt-10">
                <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500 hover:text-indigo-500 transition-colors mb-10">
                    <ArrowLeft size={18} /> Back to Login
                </Link>

                <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-8 text-slate-900 dark:text-white">About Attendance Portal.</h1>
                
                <div className="space-y-6 text-base md:text-lg text-slate-600 dark:text-zinc-400 leading-relaxed">
                    <p>
                        This is an attendance portal for students of Aditya University. This project was created by me, <a href="https://sandyy.in" target="_blank" rel="noopener noreferrer" className="font-black text-indigo-500 dark:text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors inline-flex items-center gap-1 border-b-2 border-indigo-500/30 hover:border-indigo-500">Sandeep Reddy</a>, to provide a simple and efficient way to monitor your attendance data.
                    </p>
                    <p>
                        The main goal of this tool is to help you maintain your attendance percentage. I know how important it is to meet the 75% requirement, and this site offers features like the Target Attendance Calculator to help you plan your schedule and avoid any last-minute issues.
                    </p>
                    
                    <div className="p-6 my-8 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                            <Code size={20} className="text-indigo-500" />
                            Server Infrastructure
                        </h3>
                        <p className="text-sm md:text-base">
                            This application is built as a full-stack MERN (MongoDB, Express, React, Node.js) project, designed for high performance and strict data privacy. It operates on independent, self-hosted infrastructure to ensure fast and real-time responses.
                        </p>
                    </div>

                    <div className="p-4 mt-8 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-lg">
                        <p className="text-sm font-bold text-indigo-800 dark:text-indigo-300">
                            Disclaimer: This site is not affiliated with Aditya University in any way. It is an independent tool built to serve the student community.
                        </p>
                    </div>

                    <div className="mt-12 pt-8 border-t border-slate-200 dark:border-zinc-800">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Contact & Support</h2>
                        <p className="mb-4 text-sm md:text-base">If you encounter any issues, have feature requests, or just want to connect, feel free to reach out:</p>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <a href="mailto:mandasandeepreddy18@gmail.com" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg text-sm font-bold hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                                <Mail size={16} />
                                mandasandeepreddy18@gmail.com
                            </a>
                            <a href="https://sandyy.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg text-sm font-bold hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                                <ExternalLink size={16} />
                                sandyy.in
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}