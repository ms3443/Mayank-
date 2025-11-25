import { FileType, UploadedFile } from '../types';
import * as XLSX from 'https://cdn.sheetjs.com/xlsx-0.20.1/package/xlsx.mjs';

export const generateId = (): string => Math.random().toString(36).substring(2, 9);

export const determineFileType = (file: File): FileType => {
  if (file.type === 'application/pdf') return FileType.PDF;
  if (file.type.startsWith('image/')) return FileType.IMAGE;
  if (
    file.type === 'text/csv' ||
    file.type === 'text/plain' ||
    file.type === 'application/json' ||
    file.name.endsWith('.md') ||
    file.name.endsWith('.txt') ||
    file.name.endsWith('.js') ||
    file.name.endsWith('.ts') ||
    file.name.endsWith('.tsx')
  ) {
    return FileType.TEXT;
  }
  if (
    file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    file.type === 'application/vnd.ms-excel' ||
    file.name.endsWith('.xlsx') ||
    file.name.endsWith('.xls')
  ) {
    return FileType.EXCEL;
  }
  return FileType.UNKNOWN;
};

const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove Data URL prefix (e.g., "data:application/pdf;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
};

const readExcelAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        let combinedText = '';
        
        workbook.SheetNames.forEach((sheetName: string) => {
          const sheet = workbook.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(sheet);
          combinedText += `--- Sheet: ${sheetName} ---\n${csv}\n\n`;
        });
        
        resolve(combinedText);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

export const processFile = async (file: File): Promise<UploadedFile> => {
  const fileType = determineFileType(file);
  let data = '';

  try {
    switch (fileType) {
      case FileType.PDF:
      case FileType.IMAGE:
        data = await readFileAsBase64(file);
        break;
      case FileType.TEXT:
        data = await readFileAsText(file);
        break;
      case FileType.EXCEL:
        data = await readExcelAsText(file);
        break;
      default:
        try {
            data = await readFileAsText(file);
        } catch {
            data = "Unsupported file format content.";
        }
    }
  } catch (err) {
    console.error("Error processing file", err);
    throw new Error(`Failed to process ${file.name}`);
  }

  return {
    id: generateId(),
    name: file.name,
    type: fileType,
    mimeType: file.type,
    data,
    size: file.size
  };
};

// Export Utilities

export const exportToCSV = (headers: string[], rows: string[][], filename: string = 'export.csv') => {
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

export const exportToExcel = (headers: string[], rows: string[][], filename: string = 'export.xlsx') => {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  XLSX.writeFile(workbook, filename);
};