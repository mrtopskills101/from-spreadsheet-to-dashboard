import React from 'react';
import { DatasetStats, ColumnStats } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  Table, Hash, Type, FileText, Activity, 
  Maximize2, Minimize2, Sigma, AlignJustify 
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  stats: DatasetStats;
  onReset: () => void;
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316'];

export function Dashboard({ stats, onReset }: DashboardProps) {
  return (
    <div className="w-full max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Overview</h1>
          <p className="text-slate-500">Analysis of {stats.rowCount.toLocaleString()} rows and {stats.columnCount} columns</p>
        </div>
        <button
          onClick={onReset}
          className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
        >
          Upload New File
        </button>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          label="Total Rows" 
          value={stats.rowCount.toLocaleString()} 
          icon={<Hash className="w-5 h-5 text-indigo-500" />} 
        />
        <MetricCard 
          label="Columns" 
          value={stats.columnCount.toString()} 
          icon={<Table className="w-5 h-5 text-purple-500" />} 
        />
        <MetricCard 
          label="Numeric Columns" 
          value={stats.columns.filter(c => c.type === 'number').length.toString()} 
          icon={<Activity className="w-5 h-5 text-emerald-500" />} 
        />
        <MetricCard 
          label="Categorical Columns" 
          value={stats.columns.filter(c => c.type === 'string').length.toString()} 
          icon={<Type className="w-5 h-5 text-orange-500" />} 
        />
      </div>

      {/* Column Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {stats.columns.map((col) => (
          <ColumnCard key={col.name} column={col} />
        ))}
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-slate-500 text-sm font-medium">{label}</span>
        <div className="p-2 bg-slate-50 rounded-lg">{icon}</div>
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
    </motion.div>
  );
}

const ColumnCard: React.FC<{ column: ColumnStats }> = ({ column }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col h-full"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 rounded-lg">
            {column.type === 'number' ? <Hash className="w-4 h-4 text-slate-600" /> : <Type className="w-4 h-4 text-slate-600" />}
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">{column.name}</h3>
            <span className="text-xs font-mono text-slate-500 uppercase">{column.type}</span>
          </div>
        </div>
        <div className="text-xs text-slate-400 font-mono">
          {column.nullCount > 0 ? `${column.nullCount} nulls` : 'No nulls'}
        </div>
      </div>

      <div className="flex-1">
        {column.type === 'number' && column.distribution && (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={column.distribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="range" 
                  tick={{ fontSize: 10, fill: '#64748b' }} 
                  interval={0}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {column.type === 'string' && column.topValues && (
          <div className="space-y-3">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Top Values</h4>
            {column.topValues.map((val, idx) => (
              <div key={val.value} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="w-5 h-5 flex items-center justify-center bg-slate-100 rounded text-xs font-medium text-slate-600">
                    {idx + 1}
                  </span>
                  <span className="truncate text-slate-700" title={val.value}>{val.value}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 rounded-full" 
                      style={{ width: `${(val.count / column.count) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500 w-8 text-right">
                    {Math.round((val.count / column.count) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {column.type === 'number' && (
           <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-100">
             <div>
               <span className="text-xs text-slate-400 block mb-1">Min</span>
               <span className="text-sm font-mono font-medium text-slate-700">{column.min?.toLocaleString()}</span>
             </div>
             <div>
               <span className="text-xs text-slate-400 block mb-1">Max</span>
               <span className="text-sm font-mono font-medium text-slate-700">{column.max?.toLocaleString()}</span>
             </div>
             <div>
               <span className="text-xs text-slate-400 block mb-1">Mean</span>
               <span className="text-sm font-mono font-medium text-slate-700">{column.mean?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
             </div>
             <div>
               <span className="text-xs text-slate-400 block mb-1">Sum</span>
               <span className="text-sm font-mono font-medium text-slate-700">{column.sum?.toLocaleString(undefined, { notation: 'compact' })}</span>
             </div>
           </div>
        )}
      </div>
    </motion.div>
  );
};
