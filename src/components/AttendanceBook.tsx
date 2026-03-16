import React, { useState } from 'react';
import { Project, Attendance, Vendor } from '../types';
import { format, startOfToday } from 'date-fns';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { Calendar, Save, Users, Search, Loader2 } from 'lucide-react';

interface AttendanceBookProps {
  projects: Project[];
  attendance: Attendance[];
  vendors: Vendor[];
  user: any;
}

export function AttendanceBook({ projects, attendance, vendors, user }: AttendanceBookProps) {
  const [selectedDate, setSelectedDate] = useState(format(startOfToday(), 'yyyy-MM-dd'));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState<string | null>(null);

  const filteredProjects = projects.filter(p => 
    p.status === 'In Progress' && 
    p.projectName.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async (projectId: string, vendorId: string, planned: number, actual: number) => {
    setSaving(projectId);
    try {
      const existing = attendance.find(a => a.date === selectedDate && a.projectId === projectId);
      
      if (existing) {
        try {
          await updateDoc(doc(db, 'attendance', existing.id!), {
            actualWorkers: actual,
            punctualityScore: (actual / planned) * 100,
            updatedBy: user.uid,
            updatedByName: user.displayName || user.email,
            updatedAt: new Date().toISOString()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `attendance/${existing.id}`);
        }
      } else {
        try {
          await addDoc(collection(db, 'attendance'), {
            date: selectedDate,
            projectId,
            vendorId,
            plannedWorkers: planned,
            actualWorkers: actual,
            punctualityScore: (actual / planned) * 100,
            createdBy: user.uid,
            createdByName: user.displayName || user.email,
            createdAt: new Date().toISOString()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'attendance');
        }
      }
    } catch (error) {
      console.error("Failed to save attendance", error);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="date" 
              className="pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
          <div className="relative min-w-[300px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search active projects..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">Managing attendance for</p>
          <p className="text-lg font-bold text-slate-900">{format(new Date(selectedDate), 'MMMM dd, yyyy')}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Project & Vendor</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Plant</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Planned Workers</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Actual Present</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Variance</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProjects.map((project) => {
              const record = attendance.find(a => a.date === selectedDate && a.projectId === project.id);
              const vendor = vendors.find(v => v.id === project.vendorId);
              const [inputValue, setInputValue] = useState(record?.actualWorkers.toString() || '');

              return (
                <tr key={project.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-900">{project.projectName}</p>
                    <p className="text-xs text-emerald-600 font-medium">{vendor?.name || 'Unknown Vendor'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">{project.plantName}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="font-mono font-bold text-slate-900">{project.plannedWorkers}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <input 
                      type="number" 
                      className="w-20 px-3 py-2 text-center rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono font-bold"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                    />
                  </td>
                  <td className="px-6 py-4 text-center">
                    {inputValue && (
                      <span className={`text-sm font-bold ${parseInt(inputValue) < project.plannedWorkers ? 'text-red-500' : 'text-emerald-500'}`}>
                        {parseInt(inputValue) - project.plannedWorkers}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleSave(project.id!, project.vendorId, project.plannedWorkers, parseInt(inputValue))}
                      disabled={saving !== null || !inputValue}
                      className="p-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg transition-all shadow-sm"
                    >
                      {saving === project.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredProjects.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-slate-500">No active projects found for attendance recording.</p>
          </div>
        )}
      </div>
    </div>
  );
}
