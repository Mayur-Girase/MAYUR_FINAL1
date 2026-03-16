export interface Project {
  id?: string;
  plantName: string;
  department: string;
  responsibleManager: string;
  vendorId: string;
  projectName: string;
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  plannedWorkers: number;
  status: 'Not Started' | 'In Progress' | 'On Hold' | 'Completed';
  category: 'Minor' | 'Major' | 'Critical';
  delayReasons?: string[];
  photos?: { before?: string; after?: string }[];
  statusNotes?: StatusNote[];
  createdBy?: string;
  createdByName?: string;
  updatedBy?: string;
  updatedByName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StatusNote {
  date: string;
  text: string;
  type: 'delay' | 'on-hold';
  createdBy?: string;
  createdByName?: string;
}

export interface Attendance {
  id?: string;
  date: string;
  projectId: string;
  vendorId: string;
  plannedWorkers: number;
  actualWorkers: number;
  punctualityScore: number;
  createdBy?: string;
  createdByName?: string;
  createdAt?: string;
}

export interface Vendor {
  id?: string;
  name: string;
  category: string;
  createdBy?: string;
  createdByName?: string;
  createdAt?: string;
}

export interface Material {
  id?: string;
  projectId: string;
  item: string;
  plannedDeliveryDate: string;
  actualDeliveryDate?: string;
  status: 'On Time' | 'Delayed';
  createdBy?: string;
  createdByName?: string;
  createdAt?: string;
}

export interface User {
  uid: string;
  email: string;
  role: 'admin' | 'manager';
  displayName: string;
}
