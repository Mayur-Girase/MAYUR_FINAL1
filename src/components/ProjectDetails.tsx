import React, { useMemo, useState } from 'react';
import { Project, Attendance, Vendor, Material } from '../types';
import { calculateProjectMetrics } from '../utils/calculations';
import { STATUS_COLORS } from '../constants';
import { 
  X, Calendar, User, MapPin, Building2, AlertTriangle, 
  Clock, CheckCircle2, Image as ImageIcon, TrendingUp, Plus,
  Edit2, Trash2, Upload, Loader2
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  ReferenceDot, ReferenceLine
} from 'recharts';
import { format, parseISO, eachDayOfInterval, isBefore, isAfter, differenceInDays } from 'date-fns';

interface ProjectDetailsProps {
  project: Project;
  onClose: () => void;
  onEdit: (project: Project) => void;
  attendance: Attendance[];
  materials: Material[];
  vendor?: Vendor;
  user: any;
}

export function ProjectDetails({ project, onClose, onEdit, attendance, materials, vendor, user }: ProjectDetailsProps) {
  const [uploading, setUploading] = useState<'before' | 'after' | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteDate, setNoteDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [noteType, setNoteType] = useState<'delay' | 'on-hold'>('delay');
  const metrics = calculateProjectMetrics(project, attendance, materials);

  const isAdmin = user?.email === 'girase966@gmail.com';

  const timelineData = useMemo(() => {
    const start = parseISO(project.plannedStartDate);
    const end = parseISO(project.plannedEndDate);
    const totalDays = differenceInDays(end, start) + 1;
    const days = eachDayOfInterval({ start, end });
    
    let cumulativeActualManDays = 0;
    const totalPlannedManDays = project.plannedWorkers * totalDays;

    return days.map((day, index) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const expectedProgress = ((index + 1) / totalDays) * 100;
      
      const dayAttendance = attendance.find(a => a.date === dateStr);
      if (dayAttendance) {
        cumulativeActualManDays += Number(dayAttendance.actualWorkers) || 0;
      } else if (isBefore(day, new Date())) {
        // If no record but day has passed, assume 0 workers for progress calculation
        cumulativeActualManDays += 0;
      }

      const actualProgress = totalPlannedManDays > 0 
        ? (cumulativeActualManDays / totalPlannedManDays) * 100 
        : 0;

      const dayNotes = project.statusNotes?.filter(n => n.date === dateStr);

      return {
        date: format(day, 'MMM dd'),
        planned: Math.round(expectedProgress),
        actual: Math.round(actualProgress),
        notes: dayNotes?.map(n => n.text).join(', ')
      };
    });
  }, [project, attendance]);

  const handlePhotoUpload = async (type: 'before' | 'after', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(type);
    try {
      // Create a canvas to resize the image
      const img = new Image();
      const reader = new FileReader();
      
      reader.onload = (event) => {
        img.src = event.target?.result as string;
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Convert to base64 with reduced quality (0.7)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          
          const currentPhotos = project.photos || [{}];
          const updatedPhotos = [...currentPhotos];
          if (!updatedPhotos[0]) updatedPhotos[0] = {};
          updatedPhotos[0][type] = compressedBase64;
          
          try {
            await updateDoc(doc(db, 'projects', project.id!), { 
              photos: updatedPhotos,
              updatedAt: new Date().toISOString(),
              updatedBy: user.uid,
              updatedByName: user.displayName || user.email
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `projects/${project.id}`);
          }
          setUploading(null);
        };
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Upload failed", error);
      setUploading(null);
    }
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      try {
        await deleteDoc(doc(db, 'projects', project.id!));
        onClose();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `projects/${project.id}`);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-5xl h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-4">
              <div 
                className="w-4 h-4 rounded-full" 
                style={{ backgroundColor: STATUS_COLORS[project.status] }} 
              />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{project.projectName}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-slate-500 text-sm">Status:</p>
                  <select 
                    className="text-sm font-bold bg-transparent border-none focus:ring-0 p-0 cursor-pointer hover:text-emerald-600 transition-colors"
                    style={{ color: STATUS_COLORS[project.status] }}
                    value={project.status}
                    onChange={async (e) => {
                      const newStatus = e.target.value;
                      try {
                        await updateDoc(doc(db, 'projects', project.id!), { 
                          status: newStatus,
                          updatedAt: new Date().toISOString(),
                          updatedBy: user.uid,
                          updatedByName: user.displayName || user.email
                        });
                      } catch (err) {
                        handleFirestoreError(err, OperationType.UPDATE, `projects/${project.id}`);
                      }
                    }}
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onEdit(project)}
              className="p-2 hover:bg-blue-50 text-blue-600 rounded-xl transition-all flex items-center gap-2 font-bold text-sm"
            >
              <Edit2 className="w-4 h-4" /> Edit
            </button>
            <button 
              onClick={handleDelete}
              className="p-2 hover:bg-red-50 text-red-600 rounded-xl transition-all flex items-center gap-2 font-bold text-sm"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
            <div className="w-px h-8 bg-slate-200 mx-2" />
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Info Column */}
            <div className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-2xl space-y-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-emerald-600" /> Plant & Dept
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Plant</span>
                    <span className="font-semibold text-slate-900">{project.plantName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Department</span>
                    <span className="font-semibold text-slate-900">{project.department}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Planned End</span>
                    <span className="font-semibold text-slate-900">{project.plannedEndDate}</span>
                  </div>
                  {project.actualEndDate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Actual End</span>
                      <span className="font-semibold text-emerald-600">{project.actualEndDate}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Category</span>
                    <span className="font-semibold text-emerald-600">{project.category}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl space-y-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-600" /> Responsibility
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Manager</span>
                    <span className="font-semibold text-slate-900">{project.responsibleManager}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Vendor</span>
                    <span className="font-semibold text-slate-900">{vendor?.name || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {(project.delayReasons?.length || project.statusNotes?.length) ? (
                <div className="bg-red-50 p-6 rounded-2xl space-y-4 border border-red-100">
                  <h3 className="font-bold text-red-900 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> Status Notes & Delays
                  </h3>
                  <ul className="space-y-3">
                    {project.delayReasons?.map((reason, i) => (
                      <li key={`delay-${i}`} className="text-sm text-red-700 flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                        {reason}
                      </li>
                    ))}
                    {project.statusNotes?.map((note, i) => (
                      <li key={`note-${i}`} className="text-sm text-red-700 flex flex-col gap-1">
                        <div className="flex items-start gap-2">
                          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${note.type === 'on-hold' ? 'bg-red-500' : 'bg-amber-500'}`} />
                          <span className="font-bold text-xs uppercase tracking-wider opacity-60">{note.date} - {note.type}</span>
                        </div>
                        <p className="pl-3.5 text-slate-700">{note.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="bg-white p-6 rounded-2xl space-y-4 border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-600" /> Add Status Note (Delay/Hold)
                </h3>
                <div className="space-y-3">
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                    value={noteDate}
                    onChange={(e) => setNoteDate(e.target.value)}
                  />
                  <select 
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                    value={noteType}
                    onChange={(e) => setNoteType(e.target.value as any)}
                  >
                    <option value="delay">Delay Reason</option>
                    <option value="on-hold">On Hold Reason</option>
                  </select>
                  <textarea 
                    placeholder="Enter reason or note..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm min-h-[80px]"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                  <button 
                    onClick={async () => {
                      if (noteText && noteDate) {
                        const newNote = { 
                          date: noteDate, 
                          text: noteText, 
                          type: noteType,
                          createdBy: user.uid,
                          createdByName: user.displayName || user.email
                        };
                        const newNotes = [...(project.statusNotes || []), newNote];
                        try {
                          await updateDoc(doc(db, 'projects', project.id!), { 
                            statusNotes: newNotes,
                            updatedAt: new Date().toISOString(),
                            updatedBy: user.uid,
                            updatedByName: user.displayName || user.email
                          });
                          setNoteText('');
                        } catch (err) {
                          handleFirestoreError(err, OperationType.UPDATE, `projects/${project.id}`);
                        }
                      }
                    }}
                    className="w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors"
                  >
                    Add to Graph
                  </button>
                </div>
              </div>

              {isAdmin && (
                <div className="bg-slate-900 text-slate-300 p-6 rounded-2xl space-y-4 shadow-xl border border-slate-800">
                  <h3 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-widest">
                    <Clock className="w-4 h-4 text-emerald-400" /> Audit Trail (Admin Only)
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-500">Created By:</span>
                      <span className="font-medium text-slate-200">{project.createdByName || 'N/A'}</span>
                      <span className="text-[10px] opacity-50">{project.createdAt ? format(parseISO(project.createdAt), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                    </div>
                    <div className="h-px bg-slate-800" />
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-500">Last Modified By:</span>
                      <span className="font-medium text-slate-200">{project.updatedByName || 'N/A'}</span>
                      <span className="text-[10px] opacity-50">{project.updatedAt ? format(parseISO(project.updatedAt), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Main Column */}
            <div className="lg:col-span-2 space-y-8">
              {/* Timeline Chart */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" /> Manpower-Driven Progress vs Planned
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timelineData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip 
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 rounded-lg shadow-xl border border-slate-100">
                                <p className="text-sm font-bold text-slate-900 mb-1">{label}</p>
                                <p className="text-xs text-slate-500">Planned: {data.planned}%</p>
                                <p className="text-xs text-emerald-600 font-bold">Actual: {data.actual}%</p>
                                {data.notes && (
                                  <div className="mt-2 pt-2 border-t border-slate-100">
                                    <p className="text-[10px] font-bold text-amber-600 uppercase">Status Notes:</p>
                                    <p className="text-xs text-slate-700 italic">{data.notes}</p>
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="planned" stroke="#94a3b8" strokeDasharray="5 5" name="Expected Progress %" />
                      <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={3} name="Actual Progress %" />
                      
                      {project.statusNotes?.map((note, idx) => {
                        const noteDateObj = parseISO(note.date);
                        const xValue = format(noteDateObj, 'MMM dd');
                        // Find the actual progress value for that day to place the dot on the line
                        const dayData = timelineData.find(d => d.date === xValue);
                        const yValue = dayData ? dayData.actual : 0;

                        return (
                          <ReferenceDot 
                            key={idx}
                            x={xValue} 
                            y={yValue} 
                            r={6} 
                            fill={note.type === 'on-hold' ? '#ef4444' : '#f59e0b'} 
                            stroke="#fff"
                            strokeWidth={2}
                          />
                        );
                      })}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-4 text-xs text-slate-500 italic">
                  * Actual progress is calculated based on cumulative manpower attendance relative to total planned man-days.
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricBox label="Delay %" value={`${Math.round(metrics.delayPercentage)}%`} icon={Clock} color="text-red-600" />
                <MetricBox label="Delay Days" value={metrics.delayDays} icon={AlertTriangle} color="text-orange-600" />
                <MetricBox label="Forecast End" value={metrics.forecastEndDate} icon={Calendar} color="text-blue-600" />
                <MetricBox label="Punctuality" value={`${Math.round(metrics.punctualityScore)}%`} icon={CheckCircle2} color="text-emerald-600" />
              </div>

              {/* Photos */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-emerald-600" /> Progress Photos
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Before</p>
                      <label className="cursor-pointer text-emerald-600 hover:text-emerald-700 flex items-center gap-1 text-xs font-bold">
                        <Upload className="w-3 h-3" />
                        {uploading === 'before' ? 'Uploading...' : 'Upload'}
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handlePhotoUpload('before', e)} />
                      </label>
                    </div>
                    <div className="aspect-video bg-slate-100 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                      {project.photos?.[0]?.before ? (
                        <img src={project.photos[0].before} alt="Before" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300" />
                      )}
                      {uploading === 'before' && (
                        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">After</p>
                      <label className="cursor-pointer text-emerald-600 hover:text-emerald-700 flex items-center gap-1 text-xs font-bold">
                        <Upload className="w-3 h-3" />
                        {uploading === 'after' ? 'Uploading...' : 'Upload'}
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handlePhotoUpload('after', e)} />
                      </label>
                    </div>
                    <div className="aspect-video bg-slate-100 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                      {project.photos?.[0]?.after ? (
                        <img src={project.photos[0].after} alt="After" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300" />
                      )}
                      {uploading === 'after' && (
                        <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricBox({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
      <Icon className={`w-5 h-5 mx-auto mb-2 ${color}`} />
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      <p className="text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}
