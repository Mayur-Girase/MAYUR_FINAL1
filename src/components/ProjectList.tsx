import React, { useState, useMemo } from 'react';
import { Project, Attendance, Vendor, Material } from '../types';
import { PLANTS, DEPARTMENTS, STATUS_COLORS, MANAGERS, CATEGORIES, STATUSES } from '../constants';
import { calculateProjectMetrics } from '../utils/calculations';
import { Search, Filter, ChevronRight, Calendar, User, MapPin, CheckCircle2, Download } from 'lucide-react';
import { ProjectDetails } from './ProjectDetails';
import { exportProjectsToExcel } from '../utils/excelExport';

interface ProjectListProps {
  projects: Project[];
  attendance: Attendance[];
  vendors: Vendor[];
  materials: Material[];
  onEditProject: (project: Project) => void;
  statusFilter?: string | null;
  onClearFilter?: () => void;
  user: any;
}

export function ProjectList({ 
  projects, 
  attendance, 
  vendors, 
  materials, 
  onEditProject,
  statusFilter,
  onClearFilter,
  user
}: ProjectListProps) {
  const [search, setSearch] = useState('');
  const [filterPlant, setFilterPlant] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState(statusFilter || '');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  React.useEffect(() => {
    if (statusFilter !== undefined) {
      setFilterStatus(statusFilter || '');
    }
  }, [statusFilter]);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchesSearch = p.projectName.toLowerCase().includes(search.toLowerCase()) ||
                          p.responsibleManager.toLowerCase().includes(search.toLowerCase());
      const matchesPlant = !filterPlant || p.plantName === filterPlant;
      const matchesDept = !filterDept || p.department === filterDept;
      const matchesCategory = !filterCategory || p.category === filterCategory;
      const matchesStatus = !filterStatus || p.status === filterStatus;
      return matchesSearch && matchesPlant && matchesDept && matchesCategory && matchesStatus;
    });
  }, [projects, search, filterPlant, filterDept, filterCategory, filterStatus]);

  return (
    <div className="space-y-6">
      {statusFilter && (
        <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
              <Filter className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-emerald-800">Active Filter: <span className="font-bold">{statusFilter}</span></p>
              <p className="text-xs text-emerald-600">Showing only projects with this status</p>
            </div>
          </div>
          <button 
            onClick={onClearFilter}
            className="px-4 py-2 bg-white border border-emerald-200 text-emerald-700 text-sm font-bold rounded-lg hover:bg-emerald-50 transition-all shadow-sm"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search projects or managers..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => exportProjectsToExcel(filteredProjects, attendance, materials, vendors)}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-3 rounded-xl font-bold text-sm hover:bg-slate-50 hover:border-emerald-500/50 transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Export List
          </button>
        </div>
        <select 
          className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
          value={filterPlant}
          onChange={(e) => setFilterPlant(e.target.value)}
        >
          <option value="">All Plants</option>
          {PLANTS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select 
          className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select 
          className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select 
          className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Project Details</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Plant / Dept</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Manager</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Delay %</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Forecast End</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProjects.map((project) => {
              const pAttendance = attendance.filter(a => a.projectId === project.id);
              const pMaterials = materials.filter(m => m.projectId === project.id);
              const metrics = calculateProjectMetrics(project, pAttendance, pMaterials);
              
              return (
                <tr 
                  key={project.id} 
                  className="hover:bg-slate-50 transition-colors cursor-pointer group"
                  onClick={() => setSelectedProject(project)}
                >
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{project.projectName}</p>
                    <div className="text-xs text-slate-500 mt-1 flex flex-col gap-1">
                      <p className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Planned: {project.plannedStartDate} to {project.plannedEndDate}
                      </p>
                      {project.actualEndDate && (
                        <p className="flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Actual End: {project.actualEndDate}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium text-slate-700 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {project.plantName}
                      </span>
                      <span className="text-xs text-slate-500">{project.department}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-700 flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" /> {project.responsibleManager}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span 
                      className="px-3 py-1 rounded-full text-xs font-bold"
                      style={{ 
                        backgroundColor: `${STATUS_COLORS[project.status]}20`, 
                        color: STATUS_COLORS[project.status] 
                      }}
                    >
                      {project.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden min-w-[60px]">
                        <div 
                          className={`h-full rounded-full transition-all ${metrics.delayPercentage > 20 ? 'bg-red-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, metrics.delayPercentage)}%` }}
                        />
                      </div>
                      <span className={`text-xs font-bold ${metrics.delayPercentage > 20 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {Math.round(metrics.delayPercentage)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-slate-700">{metrics.forecastEndDate}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredProjects.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-slate-500">No projects found matching your criteria.</p>
          </div>
        )}
      </div>

      {selectedProject && (
        <ProjectDetails 
          project={selectedProject} 
          onClose={() => setSelectedProject(null)} 
          onEdit={(p) => {
            setSelectedProject(null);
            onEditProject(p);
          }}
          attendance={attendance.filter(a => a.projectId === selectedProject.id)}
          materials={materials.filter(m => m.projectId === selectedProject.id)}
          vendor={vendors.find(v => v.id === selectedProject.vendorId)}
          user={user}
        />
      )}
    </div>
  );
}
