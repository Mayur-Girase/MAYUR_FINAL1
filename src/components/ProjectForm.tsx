import React, { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { PLANTS, DEPARTMENTS, MANAGERS, CATEGORIES } from '../constants';
import { Vendor, Project } from '../types';
import { Save, X, Plus, AlertCircle, Edit2, Loader2 } from 'lucide-react';

interface ProjectFormProps {
  vendors: Vendor[];
  projectToEdit?: Project | null;
  onComplete?: () => void;
  user: any;
}

export function ProjectForm({ vendors, projectToEdit, onComplete, user }: ProjectFormProps) {
  const [formData, setFormData] = useState({
    plantName: projectToEdit?.plantName || PLANTS[0],
    department: projectToEdit?.department || DEPARTMENTS[0],
    responsibleManager: projectToEdit?.responsibleManager || MANAGERS[0],
    vendorId: projectToEdit?.vendorId || vendors[0]?.id || '',
    projectName: projectToEdit?.projectName || '',
    plannedStartDate: projectToEdit?.plannedStartDate || '',
    plannedEndDate: projectToEdit?.plannedEndDate || '',
    actualEndDate: projectToEdit?.actualEndDate || '',
    plannedWorkers: projectToEdit?.plannedWorkers || 0,
    category: projectToEdit?.category || 'Minor' as any,
    status: projectToEdit?.status || 'Not Started' as any
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      if (!formData.projectName || !formData.plannedStartDate || !formData.plannedEndDate || !formData.vendorId) {
        throw new Error("Please fill all required fields");
      }

      if (projectToEdit?.id) {
        try {
          await updateDoc(doc(db, 'projects', projectToEdit.id), {
            ...formData,
            plannedWorkers: Number(formData.plannedWorkers),
            updatedAt: new Date().toISOString(),
            updatedBy: user.uid,
            updatedByName: user.displayName || user.email
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `projects/${projectToEdit.id}`);
        }
      } else {
        try {
          await addDoc(collection(db, 'projects'), {
            ...formData,
            plannedWorkers: Number(formData.plannedWorkers),
            createdAt: new Date().toISOString(),
            createdBy: user.uid,
            createdByName: user.displayName || user.email,
            updatedAt: new Date().toISOString(),
            updatedBy: user.uid,
            updatedByName: user.displayName || user.email
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'projects');
        }
      }
      
      setSuccess(true);
      if (onComplete) {
        setTimeout(onComplete, 1500);
      }
      if (!projectToEdit) {
        setFormData({
          ...formData,
          projectName: '',
          plannedStartDate: '',
          plannedEndDate: '',
          plannedWorkers: 0
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      <div className="px-8 py-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{projectToEdit ? 'Edit Project' : 'Create New Project'}</h2>
          <p className="text-slate-500">{projectToEdit ? 'Update project details' : 'Enter project details to start tracking'}</p>
        </div>
        <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
          {projectToEdit ? <Edit2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center gap-3">
            <Save className="w-5 h-5" />
            Project created successfully!
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Project Name *</label>
            <input 
              type="text" 
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={formData.projectName}
              onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Plant Name *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.plantName}
              onChange={(e) => setFormData({ ...formData, plantName: e.target.value })}
            >
              {PLANTS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Department *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            >
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Responsible Manager *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.responsibleManager}
              onChange={(e) => setFormData({ ...formData, responsibleManager: e.target.value })}
            >
              {MANAGERS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Vendor / Contractor *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.vendorId}
              onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
            >
              <option value="">Select Vendor</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Project Category *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Planned Start Date *</label>
            <input 
              type="date" 
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={formData.plannedStartDate}
              onChange={(e) => setFormData({ ...formData, plannedStartDate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Planned End Date *</label>
            <input 
              type="date" 
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={formData.plannedEndDate}
              onChange={(e) => setFormData({ ...formData, plannedEndDate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Actual End Date (Optional)</label>
            <input 
              type="date" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={formData.actualEndDate}
              onChange={(e) => setFormData({ ...formData, actualEndDate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Planned Workers *</label>
            <input 
              type="number" 
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              value={formData.plannedWorkers}
              onChange={(e) => setFormData({ ...formData, plannedWorkers: parseInt(e.target.value) })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Project Status *</label>
            <select 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
            >
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
          <button 
            type="button"
            className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all"
          >
            Cancel
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="px-8 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {projectToEdit ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              <>
                {projectToEdit ? 'Update Project' : 'Create Project'}
                <Save className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
