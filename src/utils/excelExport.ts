import * as XLSX from 'xlsx';
import { Project, Attendance, Vendor, Material } from '../types';
import { calculateProjectMetrics } from './calculations';
import { differenceInDays, parseISO } from 'date-fns';

export const exportProjectsToExcel = (
  projects: Project[],
  attendance: Attendance[],
  materials: Material[],
  vendors: Vendor[]
) => {
  const data = projects.map(project => {
    const pAttendance = attendance.filter(a => a.projectId === project.id);
    const pMaterials = materials.filter(m => m.projectId === project.id);
    const vendor = vendors.find(v => v.id === project.vendorId);
    const metrics = calculateProjectMetrics(project, pAttendance, pMaterials);

    // Calculate progress similar to ProjectDetails
    const start = parseISO(project.plannedStartDate);
    const end = parseISO(project.plannedEndDate);
    const totalDays = differenceInDays(end, start) + 1;
    const totalPlannedManDays = project.plannedWorkers * totalDays;
    const totalActualManDays = pAttendance.reduce((sum, a) => sum + (Number(a.actualWorkers) || 0), 0);
    const actualProgress = totalPlannedManDays > 0 
      ? (totalActualManDays / totalPlannedManDays) * 100 
      : 0;

    return {
      'Project Name': project.projectName,
      'Plant': project.plantName,
      'Department': project.department,
      'Status': project.status,
      'Category': project.category,
      'Responsible Manager': project.responsibleManager,
      'Vendor': vendor?.name || 'N/A',
      'Planned Start Date': project.plannedStartDate,
      'Planned End Date': project.plannedEndDate,
      'Actual End Date': project.actualEndDate || 'N/A',
      'Planned Workers': project.plannedWorkers,
      'Total Planned Man-Days': totalPlannedManDays,
      'Total Actual Man-Days': totalActualManDays,
      'Progress %': Math.round(actualProgress),
      'Delay %': Math.round(metrics.delayPercentage),
      'Delay Days': metrics.delayDays,
      'Forecast End Date': metrics.forecastEndDate,
      'Punctuality Score': Math.round(metrics.punctualityScore),
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Projects');

  // Generate and download the file
  XLSX.writeFile(workbook, `Manpower_Dashboard_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
};
