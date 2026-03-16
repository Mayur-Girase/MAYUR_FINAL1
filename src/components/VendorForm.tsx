import React, { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Save, UserPlus, AlertCircle, Loader2 } from 'lucide-react';

export function VendorForm({ user }: { user: any }) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'Manpower Supply'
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
      if (!formData.name) throw new Error("Vendor name is required");

      try {
        await addDoc(collection(db, 'vendors'), {
          ...formData,
          createdAt: new Date().toISOString(),
          createdBy: user.uid,
          createdByName: user.displayName || user.email
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'vendors');
      }
      
      setSuccess(true);
      setFormData({ name: '', category: 'Manpower Supply' });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      <div className="px-8 py-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Register New Vendor</h2>
          <p className="text-slate-500">Add a new contractor to the system</p>
        </div>
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
          <UserPlus className="w-6 h-6" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center gap-3">
            <Save className="w-5 h-5" />
            Vendor registered successfully!
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700">Vendor / Contractor Name *</label>
          <input 
            type="text" 
            required
            placeholder="e.g. ABC Engineering Services"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700">Category</label>
          <select 
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          >
            <option value="Manpower Supply">Manpower Supply</option>
            <option value="Civil Contractor">Civil Contractor</option>
            <option value="Electrical Services">Electrical Services</option>
            <option value="Mechanical Fabrication">Mechanical Fabrication</option>
            <option value="HVAC Specialist">HVAC Specialist</option>
          </select>
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
          <button 
            type="submit"
            disabled={loading}
            className="w-full px-8 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Registering...
              </>
            ) : (
              <>
                Register Vendor
                <Save className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
