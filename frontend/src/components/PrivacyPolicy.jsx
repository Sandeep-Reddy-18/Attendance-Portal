import React from 'react';
import { ArrowLeft, ShieldCheck, Mail, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 p-6 md:p-12 font-sans transition-colors duration-300">
            <div className="max-w-3xl mx-auto pt-10">
                <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500 hover:text-indigo-500 transition-colors mb-10">
                    <ArrowLeft size={18} /> Back to Login
                </Link>

                <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-4 text-slate-900 dark:text-white">Privacy Policy.</h1>
                <p className="text-sm font-bold tracking-widest uppercase text-slate-400 dark:text-zinc-500 mb-8">
                    Last updated: 28 May 2026 - 00:57
                </p>
                
                <div className="space-y-8 text-slate-600 dark:text-zinc-400 text-sm md:text-base leading-relaxed">
                    
                    <div className="flex items-start gap-4 p-6 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl">
                        <ShieldCheck className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" size={28} />
                        <div>
                            <h2 className="text-xl font-bold text-emerald-900 dark:text-emerald-300 mb-2">Zero Server Storage</h2>
                            <p className="text-emerald-800 dark:text-emerald-400/90 leading-relaxed">
                                I do <strong>not</strong> store any of your personal information, account credentials, or passwords on my server.
                            </p>
                        </div>
                    </div>

                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">How Your Data is Handled</h2>
                        <ul className="list-none space-y-4">
                            <li className="flex items-start gap-3">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0"></span>
                                <p><strong>Local Encryption Only:</strong> When you use the "Quick Access" to save your account, your roll number and password are encrypted and stored strictly <strong>locally on your device</strong> (inside your browser's local storage).</p>
                            </li>
                            <li className="flex items-start gap-3">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0"></span>
                                <p><strong>Passthrough Requests:</strong> The backend server acts solely as a real-time proxy. It securely forwards your encrypted credentials directly to the university's servers, retrieves the attendance/marks data, and instantly sends it back to your screen. The server does not log or retain this data.</p>
                            </li>
                            <li className="flex items-start gap-3">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0"></span>
                                <p><strong>Third-Party Services:</strong> I have completely removed all third-party tracking, ad networks, and analytics that compromise your privacy. The only external service utilized is Cloudflare Turnstile for captcha.</p>
                            </li>
                        </ul>
                    </div>

                    <div className="pt-8 border-t border-slate-200 dark:border-zinc-800">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Contact</h2>
                        <p className="mb-4 text-sm md:text-base">If you have any questions or concerns regarding this Privacy Policy, please contact me:</p>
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