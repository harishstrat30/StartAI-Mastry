
import React from 'react';
import { PowerData } from '../types';

interface PowerBarProps {
  data: PowerData;
  size?: 'sm' | 'lg';
}

export const PowerBar: React.FC<PowerBarProps> = ({ data, size = 'lg' }) => {
  const isLarge = size === 'lg';

  return (
    <div className={`glass-card rounded-2xl p-6 relative overflow-hidden group`}>
      {/* Decorative background pulse */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-600/10 blur-3xl group-hover:bg-indigo-600/20 transition-all"></div>
      
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-400 text-xs uppercase tracking-[0.2em]">Mastery Power</h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-white text-glow leading-none">{data.total}</span>
            <span className="text-indigo-400 font-bold">%</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center animate-pulse-slow">
           <svg className="w-6 h-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
           </svg>
        </div>
      </div>

      <div className="relative h-3 w-full bg-slate-800/50 rounded-full overflow-hidden mb-8 border border-white/5">
        <div 
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(99,102,241,0.5)]"
          style={{ width: `${data.total}%` }}
        />
        {/* Animated scanline */}
        <div className="absolute top-0 left-0 h-full w-20 bg-white/20 skew-x-12 -translate-x-full animate-[scan_3s_linear_infinite]" style={{ animationName: 'scan' }}></div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Metric label="Complete" value={data.completion} color="text-indigo-400" barColor="bg-indigo-500" />
        <Metric label="Perform" value={data.performance} color="text-purple-400" barColor="bg-purple-500" />
        <Metric label="Active" value={data.consistency} color="text-cyan-400" barColor="bg-cyan-500" />
      </div>

      <style>{`
        @keyframes scan {
          0% { transform: translateX(-100%) skewX(-12deg); }
          100% { transform: translateX(400%) skewX(-12deg); }
        }
      `}</style>
    </div>
  );
};

const Metric = ({ label, value, color, barColor }: { label: string; value: number; color: string; barColor: string }) => (
  <div className="bg-white/5 border border-white/5 rounded-xl p-3 hover:bg-white/10 transition-colors">
    <div className="text-[9px] uppercase font-black tracking-widest text-slate-500 mb-2">{label}</div>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-bold ${color}`}>{value}%</span>
    </div>
    <div className="mt-2 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
      <div className={`h-full ${barColor} transition-all duration-700`} style={{ width: `${value}%` }}></div>
    </div>
  </div>
);
