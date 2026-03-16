import React, { useMemo } from 'react';
import { Project, Attendance, Vendor, Material } from '../types';
import { calculateVendorPerformance, calculateProjectMetrics } from '../utils/calculations';
import { Trophy, AlertCircle, Users, Clock, TrendingUp, TrendingDown } from 'lucide-react';

interface VendorPerformanceProps {
  projects: Project[];
  attendance: Attendance[];
  vendors: Vendor[];
  materials: Material[];
}

export function VendorPerformance({ projects, attendance, vendors, materials }: VendorPerformanceProps) {
  const vendorStats = useMemo(() => {
    return vendors.map(vendor => {
      const vProjects = projects.filter(p => p.vendorId === vendor.id);
      const vAttendance = attendance.filter(a => a.vendorId === vendor.id);
      
      const performance = calculateVendorPerformance(vendor.id!, projects, attendance, materials);
      
      const totalPlanned = vAttendance.reduce((sum, a) => sum + a.plannedWorkers, 0);
      const totalActual = vAttendance.reduce((sum, a) => sum + a.actualWorkers, 0);
      const punctuality = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;
      
      const delayStats = vProjects.map(p => {
        const pAttendance = attendance.filter(a => a.projectId === p.id);
        const pMaterials = materials.filter(m => m.projectId === p.id);
        return calculateProjectMetrics(p, pAttendance, pMaterials);
      });
      
      const avgDelay = delayStats.length > 0 ? delayStats.reduce((sum, s) => sum + (isNaN(s.delayPercentage) ? 0 : s.delayPercentage), 0) / delayStats.length : 0;

      return {
        ...vendor,
        performance: Math.round(isNaN(performance) ? 0 : performance),
        punctuality: Math.round(isNaN(punctuality) ? 0 : punctuality),
        delay: Math.round(isNaN(avgDelay) ? 0 : avgDelay),
        activeProjects: vProjects.filter(p => p.status === 'In Progress').length
      };
    }).sort((a, b) => b.performance - a.performance);
  }, [projects, attendance, vendors, materials]);

  const bestPerformer = vendorStats[0];
  const leastPerformer = vendorStats[vendorStats.length - 1];

  return (
    <div className="space-y-8">
      {/* Top Performers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {bestPerformer && (
          <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-3xl flex items-center gap-6 shadow-sm">
            <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-emerald-600 font-bold uppercase tracking-wider text-xs">Best Performer of the Month</p>
              <h3 className="text-2xl font-bold text-slate-900">{bestPerformer.name}</h3>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-sm font-bold text-emerald-700 bg-emerald-200/50 px-3 py-1 rounded-full">
                  Score: {bestPerformer.performance}%
                </span>
                <span className="text-sm text-emerald-600 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" /> Top Tier
                </span>
              </div>
            </div>
          </div>
        )}

        {leastPerformer && leastPerformer !== bestPerformer && (
          <div className="bg-red-50 border border-red-100 p-8 rounded-3xl flex items-center gap-6 shadow-sm">
            <div className="w-16 h-16 bg-red-500 rounded-2xl flex items-center justify-center text-white shadow-lg">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div>
              <p className="text-red-600 font-bold uppercase tracking-wider text-xs">Requires Improvement</p>
              <h3 className="text-2xl font-bold text-slate-900">{leastPerformer.name}</h3>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-sm font-bold text-red-700 bg-red-200/50 px-3 py-1 rounded-full">
                  Score: {leastPerformer.performance}%
                </span>
                <span className="text-sm text-red-600 flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" /> Action Needed
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Vendor Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Vendor Name</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Active Projects</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Punctuality Score</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Avg. Delay %</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Overall Performance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {vendorStats.map((vendor) => (
              <tr key={vendor.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-900">{vendor.name}</p>
                  <p className="text-xs text-slate-500">{vendor.category}</p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">{vendor.activeProjects}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={`text-sm font-bold ${vendor.punctuality > 90 ? 'text-emerald-600' : 'text-orange-600'}`}>
                    {vendor.punctuality}%
                  </span>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={`text-sm font-bold ${vendor.delay > 20 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {vendor.delay}%
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-center gap-3">
                    <div className="flex-1 max-w-[100px] h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${vendor.performance > 80 ? 'bg-emerald-500' : vendor.performance > 50 ? 'bg-orange-500' : 'bg-red-500'}`}
                        style={{ width: `${vendor.performance}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-slate-900">{vendor.performance}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { Briefcase } from 'lucide-react';
