import React from 'react';
import { ExcelRow } from '../types';
import { Sparkles, RefreshCw, Loader2, BadgeCheck } from 'lucide-react';

interface TableProps {
  data: ExcelRow[];
  processingIndices: Set<number>;
  referenceRowIndex: number;
  onGenerateRow: (index: number) => void;
}

export const Table: React.FC<TableProps> = ({ 
  data, 
  processingIndices, 
  referenceRowIndex,
  onGenerateRow 
}) => {
  if (!data || data.length === 0) return null;

  const allKeys = Object.keys(data[0]);
  
  // Preferred order of columns, Actions will be added at the end
  const preferredOrder = ['number', 'Scenarios', 'Sub-scenarios', 'Topic', 'Keywords', 'Outline', 'Contents examples'];
  
  const headers = [
    ...preferredOrder.filter(key => allKeys.includes(key)),
    ...allKeys.filter(key => !preferredOrder.includes(key))
  ];

  return (
    <table className="min-w-full divide-y divide-slate-200">
      <thead className="bg-slate-50 sticky top-0 z-10">
        <tr>
          {/* Action Column Header */}
          <th 
            scope="col" 
            className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50 border-b border-slate-200 shadow-sm sticky left-0 z-20 w-[120px] min-w-[120px]"
          >
            Actions
          </th>
          
          {headers.map((header) => (
            <th
              key={header}
              scope="col"
              className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50 border-b border-slate-200 shadow-sm"
              style={{ minWidth: header === 'number' ? '60px' : '200px' }}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-slate-200">
        {data.map((row, idx) => {
            const isProcessing = processingIndices.has(idx);
            const isReference = idx === referenceRowIndex;
            const hasData = row.Scenarios && row["Sub-scenarios"];

            return (
              <tr key={idx} className={`hover:bg-slate-50 transition-colors ${isReference ? 'bg-amber-50/30' : ''}`}>
                {/* Action Column Cell */}
                <td className="px-4 py-4 text-sm align-top sticky left-0 bg-white hover:bg-slate-50 transition-colors border-r border-slate-100 z-10">
                  {isReference ? (
                    <div className="flex items-center text-amber-600 font-medium text-xs px-2 py-1 bg-amber-100 rounded-full w-fit">
                        <BadgeCheck className="w-3 h-3 mr-1" />
                        Reference
                    </div>
                  ) : isProcessing ? (
                     <div className="flex items-center text-brand-600">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="ml-2 text-xs">Gen...</span>
                     </div>
                  ) : (
                    <button
                        onClick={() => onGenerateRow(idx)}
                        className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all shadow-sm border
                            ${hasData 
                                ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300' 
                                : 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100 hover:border-brand-300'
                            }`}
                        title={hasData ? "Regenerate Content" : "Generate Content"}
                    >
                        {hasData ? (
                            <>
                                <RefreshCw className="w-3 h-3 mr-1.5" />
                                Retry
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-3 h-3 mr-1.5" />
                                Generate
                            </>
                        )}
                    </button>
                  )}
                </td>

                {headers.map((header) => (
                  <td
                    key={`${idx}-${header}`}
                    className="px-6 py-4 text-sm text-slate-600 align-top whitespace-pre-wrap"
                  >
                    {row[header] ? (
                      <div className="max-h-48 overflow-y-auto custom-scrollbar">
                        {String(row[header])}
                      </div>
                    ) : (
                      <span className="text-slate-300 italic">--</span>
                    )}
                  </td>
                ))}
              </tr>
            );
        })}
      </tbody>
    </table>
  );
};
