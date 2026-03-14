import React, { useState, useCallback } from 'react';
import { ExcelRow, ProcessingState } from './types';
import { readExcelFile, exportToExcel } from './services/excelService';
import { generateRowContent } from './services/geminiService';
import { Table } from './components/Table';
import { Upload, FileSpreadsheet, Download, Play, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [data, setData] = useState<ExcelRow[]>([]);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    status: 'idle',
    progress: 0,
    total: 0
  });
  const [processingIndices, setProcessingIndices] = useState<Set<number>>(new Set());
  const [fileName, setFileName] = useState<string>("");

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const rows = await readExcelFile(file);
      setData(rows);
      setFileName(file.name);
      setProcessingState({ status: 'idle', progress: 0, total: 0 });
      setProcessingIndices(new Set());
    } catch (error) {
      console.error("Error reading file:", error);
      alert("Failed to read Excel file. Please ensure it is a valid .xlsx file.");
    }
  };

  const getReferenceRowInfo = useCallback(() => {
    // Find first row with Scenarios, Sub-scenarios and Keywords filled
    const index = data.findIndex(row => row.Scenarios && row["Sub-scenarios"] && row.Keywords);
    return { index, row: index !== -1 ? data[index] : null };
  }, [data]);

  const handleGenerateRow = async (index: number) => {
    const { row: referenceRow } = getReferenceRowInfo();
    
    if (!referenceRow) {
      alert("Could not find a valid reference row. At least one row must have Scenarios, Sub-scenarios, and Keywords filled.");
      return;
    }

    setProcessingIndices(prev => {
        const next = new Set(prev);
        next.add(index);
        return next;
    });

    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key is missing");

        const result = await generateRowContent(data[index], referenceRow, apiKey);
        
        setData(prevData => {
            const newData = [...prevData];
            newData[index] = { ...newData[index], ...result };
            return newData;
        });
    } catch (error) {
        console.error(`Error generating row ${index}:`, error);
        alert(`Failed to generate content for this row. Check console for details.`);
    } finally {
        setProcessingIndices(prev => {
            const next = new Set(prev);
            next.delete(index);
            return next;
        });
    }
  };

  const handleProcessRemaining = useCallback(async () => {
    if (data.length === 0) return;

    const { index: refIndex, row: referenceRow } = getReferenceRowInfo();
    
    if (!referenceRow) {
      alert("Could not find a valid reference row.");
      return;
    }

    // Identify target rows (rows with Topic but missing Scenarios)
    // Exclude reference row
    const targetIndices = data.map((row, index) => {
        if (index === refIndex) return -1;
        if (row.Topic && (!row.Scenarios || !row["Sub-scenarios"])) return index;
        return -1;
    }).filter(idx => idx !== -1);

    if (targetIndices.length === 0) {
      alert("No empty rows found to process. Use the individual 'Regenerate' buttons if you wish to overwrite existing content.");
      return;
    }

    setProcessingState({
      status: 'processing',
      progress: 0,
      total: targetIndices.length,
      message: 'Initializing AI...'
    });

    const apiKey = process.env.API_KEY || '';
    let completed = 0;

    for (const index of targetIndices) {
      // Update global progress
      setProcessingState(prev => ({
        ...prev,
        progress: completed,
        message: `Processing row ${index + 1} (${completed + 1}/${targetIndices.length})...`
      }));

      // Mark individual row as processing
      setProcessingIndices(prev => {
         const next = new Set(prev);
         next.add(index);
         return next;
      });

      try {
        const result = await generateRowContent(data[index], referenceRow, apiKey);
        
        setData(prevData => {
          const newData = [...prevData];
          newData[index] = { ...newData[index], ...result };
          return newData;
        });

      } catch (error) {
        console.error(`Error processing row ${index}:`, error);
      } finally {
        // Unmark row
        setProcessingIndices(prev => {
           const next = new Set(prev);
           next.delete(index);
           return next;
        });
        
        completed++;
        
        // Delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    setProcessingState({
      status: 'completed',
      progress: targetIndices.length,
      total: targetIndices.length,
      message: 'Batch processing completed!'
    });

  }, [data, getReferenceRowInfo]);

  const handleExport = () => {
    if (data.length === 0) return;
    const exportFileName = fileName ? `processed_${fileName}` : 'processed_data.xlsx';
    exportToExcel(data, exportFileName);
  };

  const handleReset = () => {
    setData([]);
    setFileName("");
    setProcessingState({ status: 'idle', progress: 0, total: 0 });
    setProcessingIndices(new Set());
  };

  const { index: referenceRowIndex } = getReferenceRowInfo();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-brand-600 p-2 rounded-lg">
              <FileSpreadsheet className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Excel Content Planner AI</h1>
          </div>
          <div className="flex items-center space-x-4">
             {processingState.status === 'processing' && (
                <div className="flex items-center text-sm text-brand-600 bg-brand-50 px-3 py-1 rounded-full animate-pulse">
                  <span className="w-2 h-2 bg-brand-600 rounded-full mr-2"></span>
                  {processingState.message}
                </div>
             )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        {/* Actions Bar */}
        <div className="mb-8 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col space-y-1">
             <h2 className="text-lg font-semibold text-slate-800">Dataset Management</h2>
             <p className="text-sm text-slate-500">Upload Excel file. First filled row is used as the style reference.</p>
          </div>
          
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            {data.length === 0 ? (
              <label className="cursor-pointer bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-lg font-medium flex items-center transition-colors shadow-sm ring-1 ring-brand-700/10">
                <Upload className="w-4 h-4 mr-2" />
                Upload Excel
                <input 
                  type="file" 
                  accept=".xlsx, .xls" 
                  className="hidden" 
                  onChange={handleFileUpload}
                />
              </label>
            ) : (
              <>
                <button 
                  onClick={handleReset}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium flex items-center transition-colors border border-slate-200"
                  disabled={processingState.status === 'processing'}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reset
                </button>
                
                <button 
                  onClick={handleProcessRemaining}
                  disabled={processingState.status === 'processing'}
                  className={`px-5 py-2.5 rounded-lg font-medium flex items-center transition-colors shadow-sm
                    ${processingState.status === 'processing'
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-brand-600 hover:bg-brand-700 text-white'
                    }`}
                >
                  {processingState.status === 'processing' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2 fill-current" />}
                  Generate Remaining
                </button>

                <button 
                  onClick={handleExport}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-medium flex items-center transition-colors shadow-sm disabled:opacity-50"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </button>
              </>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {processingState.status === 'processing' && (
          <div className="mb-6 bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
             <div className="flex justify-between mb-2 text-sm font-medium text-slate-600">
               <span>Processing...</span>
               <span>{Math.round((processingState.progress / processingState.total) * 100)}%</span>
             </div>
             <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
               <div 
                  className="bg-brand-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
                  style={{ width: `${(processingState.progress / processingState.total) * 100}%` }}
               ></div>
             </div>
          </div>
        )}

        {/* Error Message */}
        {processingState.status === 'error' && (
           <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
             <AlertCircle className="w-5 h-5 mr-2" />
             {processingState.message}
           </div>
        )}

        {/* Table View */}
        {data.length > 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-300px)]">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
               <h3 className="font-semibold text-slate-700">
                 {fileName} <span className="text-slate-400 font-normal text-sm ml-2">({data.length} rows)</span>
               </h3>
               <div className="text-xs text-slate-500">
                 Reference Row: {referenceRowIndex !== -1 ? `#${referenceRowIndex + 1}` : 'None'}
               </div>
            </div>
            <div className="flex-1 overflow-auto">
              <Table 
                data={data} 
                processingIndices={processingIndices}
                referenceRowIndex={referenceRowIndex}
                onGenerateRow={handleGenerateRow}
              />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 border-dashed border-2 h-96 flex flex-col items-center justify-center text-slate-400">
             <div className="bg-slate-50 p-4 rounded-full mb-4">
               <Upload className="w-8 h-8 text-slate-300" />
             </div>
             <p className="text-lg font-medium text-slate-500">No data loaded</p>
             <p className="text-sm mt-1">Upload an Excel file to get started</p>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;
