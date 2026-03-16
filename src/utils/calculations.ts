import { differenceInDays, addDays, parseISO, format } from 'date-fns';
import { Project, Attendance, Material } from '../types';

export const calculateProjectMetrics = (
  project: Project,
  attendance: Attendance[],
  materials: Material[]
) => {
  const today = new Date();
  const plannedStart = parseISO(project.plannedStartDate);
  const plannedEnd = parseISO(project.plannedEndDate);
  
  // Attendance Metrics
  const totalPlannedWorkers = attendance.reduce((sum, a) => sum + (Number(a.plannedWorkers) || 0), 0);
  const totalActualWorkers = attendance.reduce((sum, a) => sum + (Number(a.actualWorkers) || 0), 0);
  
  let attendanceDiscipline = 100;
  if (totalPlannedWorkers > 0) {
    attendanceDiscipline = (totalActualWorkers / totalPlannedWorkers) * 100;
  }
  
  // Material Metrics
  const materialDelayDays = materials.reduce((sum, m) => {
    if (m.actualDeliveryDate && m.plannedDeliveryDate) {
      const delay = differenceInDays(parseISO(m.actualDeliveryDate), parseISO(m.plannedDeliveryDate));
      return sum + (delay > 0 ? delay : 0);
    }
    return sum;
  }, 0);

  // Delay Calculations
  const workerShortfallFactor = attendanceDiscipline < 100 ? (100 - attendanceDiscipline) / 100 : 0;
  const elapsedDays = differenceInDays(today > plannedEnd ? plannedEnd : today, plannedStart);
  const estimatedDelayDays = Math.max(0, Math.round(elapsedDays * workerShortfallFactor) + materialDelayDays);
  
  let delayPercentage = 0;
  if (totalPlannedWorkers > 0) {
    delayPercentage = ((totalPlannedWorkers - totalActualWorkers) / totalPlannedWorkers) * 100;
  }
  
  const forecastEndDate = addDays(plannedEnd, isNaN(estimatedDelayDays) ? 0 : estimatedDelayDays);

  return {
    attendanceDiscipline: isNaN(attendanceDiscipline) ? 100 : attendanceDiscipline,
    delayPercentage: Math.max(0, isNaN(delayPercentage) ? 0 : delayPercentage),
    delayDays: isNaN(estimatedDelayDays) ? 0 : estimatedDelayDays,
    forecastEndDate: format(forecastEndDate, 'yyyy-MM-dd'),
    punctualityScore: isNaN(attendanceDiscipline) ? 100 : attendanceDiscipline
  };
};

export const calculateVendorPerformance = (
  vendorId: string,
  projects: Project[],
  attendance: Attendance[],
  materials: Material[]
) => {
  const vendorProjects = projects.filter(p => p.vendorId === vendorId);
  const vendorAttendance = attendance.filter(a => a.vendorId === vendorId);
  
  if (vendorAttendance.length === 0) return 0;

  const avgAttendance = vendorAttendance.reduce((sum, a) => {
    const planned = Number(a.plannedWorkers) || 0;
    const actual = Number(a.actualWorkers) || 0;
    return sum + (planned > 0 ? (actual / planned) : 1);
  }, 0) / vendorAttendance.length;
  
  const completedProjects = vendorProjects.filter(p => p.status === 'Completed');
  const onTimeCompletion = completedProjects.length > 0 
    ? completedProjects.filter(p => !p.actualEndDate || p.actualEndDate <= p.plannedEndDate).length / completedProjects.length
    : 1;
  
  const score = (avgAttendance * 40) + (onTimeCompletion * 60);
  return isNaN(score) ? 0 : Math.min(100, Math.max(0, score));
};
