import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { ProjectList } from './components/ProjectList';
import { AttendanceBook } from './components/AttendanceBook';
import { VendorPerformance } from './components/VendorPerformance';
import { ProjectForm } from './components/ProjectForm';
import { VendorForm } from './components/VendorForm';
import { Project, Attendance, Vendor, Material } from './types';
import { LogIn, Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubProjects = onSnapshot(query(collection(db, 'projects'), orderBy('plannedStartDate', 'desc')), (snap) => {
      setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    });

    const unsubAttendance = onSnapshot(collection(db, 'attendance'), (snap) => {
      setAttendance(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    });

    const unsubVendors = onSnapshot(collection(db, 'vendors'), (snap) => {
      setVendors(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vendor)));
    });

    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snap) => {
      setMaterials(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    });

    return () => {
      unsubProjects();
      unsubAttendance();
      unsubVendors();
      unsubMaterials();
    };
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center border border-slate-100">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Manpower Dashboard</h1>
          <p className="text-slate-500 mb-8">Sun Pharmaceutical Industries Limited, Toansa</p>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg"
          >
            <LogIn className="w-5 h-5" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const handleTabChange = (tab: string) => {
    if (tab !== 'new-project') {
      setProjectToEdit(null);
    }
    setActiveTab(tab);
  };

  const filteredProjects = statusFilter 
    ? projects.filter(p => p.status === statusFilter)
    : projects;

  return (
    <Layout activeTab={activeTab} setActiveTab={handleTabChange} user={user}>
      {activeTab === 'dashboard' && (
        <Dashboard 
          projects={projects} 
          attendance={attendance} 
          vendors={vendors} 
          materials={materials} 
          onFilterChange={(status) => {
            setStatusFilter(status);
            setActiveTab('projects');
          }}
        />
      )}
      {activeTab === 'projects' && (
        <ProjectList 
          projects={filteredProjects} 
          attendance={attendance} 
          materials={materials} 
          vendors={vendors}
          statusFilter={statusFilter}
          user={user}
          onClearFilter={() => setStatusFilter(null)}
          onEditProject={(p) => {
            setProjectToEdit(p);
            setActiveTab('new-project');
          }}
        />
      )}
      {activeTab === 'attendance' && (
        <AttendanceBook 
          projects={projects} 
          attendance={attendance} 
          vendors={vendors} 
          user={user}
        />
      )}
      {activeTab === 'vendors' && (
        <VendorPerformance 
          projects={projects} 
          attendance={attendance} 
          vendors={vendors} 
          materials={materials}
        />
      )}
      {activeTab === 'new-project' && (
        <ProjectForm 
          vendors={vendors} 
          projectToEdit={projectToEdit}
          user={user}
          onComplete={() => {
            setProjectToEdit(null);
            setActiveTab('projects');
          }}
        />
      )}
      {activeTab === 'new-vendor' && <VendorForm user={user} />}
    </Layout>
  );
}
