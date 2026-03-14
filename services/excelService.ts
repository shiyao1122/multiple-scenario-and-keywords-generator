import * as XLSX from 'xlsx';
import { ExcelRow } from '../types';

export const readExcelFile = (file: File): Promise<ExcelRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Parse data to JSON
        const jsonData = XLSX.utils.sheet_to_json<ExcelRow>(sheet, { defval: "" });
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

export const exportToExcel = (data: ExcelRow[], fileName: string) => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Processed Data");
  
  // Basic column width adjustment
  const cols = Object.keys(data[0] || {}).map(() => ({ wch: 30 }));
  worksheet['!cols'] = cols;

  XLSX.writeFile(workbook, fileName);
};
