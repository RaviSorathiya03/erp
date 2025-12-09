import React from 'react';
import { useTheme } from '../../context/ThemeContext';

const formatCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

export function LoanTransactionsTable({ transactions = [], showEmployee = true, isLoading = false }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    if (isLoading) {
        return (
            <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    if (!transactions || transactions.length === 0) {
        return (
            <div className={`text-center py-12 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
                <p className="font-medium">No loan transactions yet</p>
                <p className="text-sm opacity-60 mt-1">Transactions will appear here after loans are disbursed or repaid</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr className={`text-xs font-bold uppercase tracking-wider border-b ${isDark
                        ? 'border-slate-700 text-slate-400 bg-slate-800/50'
                        : 'border-slate-200 text-slate-500 bg-slate-50'
                        }`}>
                        <th className="px-4 py-3 text-left">Date</th>
                        {showEmployee && <th className="px-4 py-3 text-left">Employee</th>}
                        <th className="px-4 py-3 text-center">Type</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-right">Balance Before</th>
                        <th className="px-4 py-3 text-right">Balance After</th>
                        <th className="px-4 py-3 text-left">Note</th>
                    </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-700' : 'divide-slate-100'}`}>
                    {transactions.map((tx) => (
                        <tr
                            key={tx.id}
                            className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}
                        >
                            {/* Date */}
                            <td className={`px-4 py-3 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                {formatDate(tx.created_at)}
                            </td>

                            {/* Employee Name */}
                            {showEmployee && (
                                <td className={`px-4 py-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                    <div className="font-medium text-sm">{tx.employee_name || 'Unknown'}</div>
                                    {tx.emp_code && (
                                        <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                            #{tx.emp_code}
                                        </div>
                                    )}
                                </td>
                            )}

                            {/* Transaction Type */}
                            <td className="px-4 py-3 text-center">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase ${tx.transaction_type === 'disbursement'
                                        ? isDark
                                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                            : 'bg-amber-50 text-amber-600 border border-amber-200'
                                        : isDark
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                    }`}>
                                    {tx.transaction_type === 'disbursement' ? (
                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l-4 4m4-4l4 4" />
                                        </svg>
                                    ) : (
                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 20V4m0 16l4-4m-4 4l-4-4" />
                                        </svg>
                                    )}
                                    {tx.transaction_type === 'disbursement' ? 'Given' : 'Repaid'}
                                </span>
                            </td>

                            {/* Amount */}
                            <td className={`px-4 py-3 text-right font-mono font-bold ${tx.transaction_type === 'disbursement'
                                    ? isDark ? 'text-amber-400' : 'text-amber-600'
                                    : isDark ? 'text-emerald-400' : 'text-emerald-600'
                                }`}>
                                {tx.transaction_type === 'disbursement' ? '+' : '-'}{formatCurrency(tx.amount)}
                            </td>

                            {/* Balance Before */}
                            <td className={`px-4 py-3 text-right font-mono text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {formatCurrency(tx.balance_before)}
                            </td>

                            {/* Balance After */}
                            <td className={`px-4 py-3 text-right font-mono text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                {formatCurrency(tx.balance_after)}
                            </td>

                            {/* Note */}
                            <td className={`px-4 py-3 text-sm max-w-[200px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {tx.note || '-'}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default LoanTransactionsTable;
