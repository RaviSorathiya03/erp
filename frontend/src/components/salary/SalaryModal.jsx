import React, { useState, useEffect } from 'react';
import { updateSalaryDetails, fetchSalaryRecords, calculateEmployeeSalary } from '../../api/salary';

const formatCurrency = (v) => `₹${Number(v || 0).toFixed(2)}`;

export function SalaryModal({ isOpen, onClose, employeeId, employeeName }) {
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [salaryRecord, setSalaryRecord] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const [formData, setFormData] = useState({
        gross_amount: 0,
        // removed generic 'deductions' — replaced with loan_deduction (admin-controlled)
        loan_deduction: 0,
        pf_deduction: 0,
        taxes: 0,
        note: '',
        hourly_rate: 0,
        total_hours: 0,
        overtime_hours: 0,
        overtime_rate_multiplier: 1.5,
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);

    // Apply outstanding loan amount into the loan_deduction field when admin chooses to
    const applyLoanToDeductions = () => {
        if (!salaryRecord) return;
        const outstanding = Number(salaryRecord.employee_loan ?? salaryRecord.employeeLoan ?? 0);
        // Set exact amount (admin can still edit after applying)
        setFormData(prev => ({ ...prev, loan_deduction: parseFloat((outstanding).toFixed(2)) }));
    };

    // Fetch record when month/year/employeeId changes
    useEffect(() => {
        if (isOpen && employeeId) {
            loadSalaryRecord();
        }
    }, [isOpen, employeeId, month, year]);

    const loadSalaryRecord = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // 1. Try to calculate/refresh the salary record for this employee
            try {
                // call dedicated endpoint to calculate a single employee salary
                await calculateEmployeeSalary(employeeId, month, year);
            } catch (calcErr) {
                // ignore calculation errors here (record may not exist yet)
                console.log('Calculation skipped or failed (record might not exist yet):', calcErr);
            }

            // 2. Fetch the updated record
            const records = await fetchSalaryRecords(month, year);
            const record = records.find(r => String(r.employee_id) === String(employeeId));

            setSalaryRecord(record || null);

            if (record) {
                setFormData({
                    gross_amount: record.gross_amount || 0,
                    loan_deduction: record.loan_deduction || 0,
                    pf_deduction: record.pf_deduction || 0,
                    taxes: record.taxes || 0,
                    note: record.note || '',
                    hourly_rate: record.hourly_rate || 0,
                    total_hours: record.total_hours || 0,
                    overtime_hours: record.overtime_hours || 0,
                    overtime_rate_multiplier: record.overtime_rate_multiplier || 1.5,
                });
            } else {
                setFormData({
                    gross_amount: 0,
                    loan_deduction: 0,
                    pf_deduction: 0,
                    taxes: 0,
                    note: '',
                    hourly_rate: 0,
                    total_hours: 0,
                    overtime_hours: 0,
                    overtime_rate_multiplier: 1.5,
                });
            }
        } catch (err) {
            setError('Failed to load salary record');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        const numValue = name === 'note' ? value : parseFloat(value) || 0;

        setFormData((prev) => {
            const next = { ...prev, [name]: numValue };

            // If changing rates or hours, recalculate Gross automatically
            if (['hourly_rate', 'total_hours', 'overtime_hours', 'overtime_rate_multiplier'].includes(name)) {
                const base = next.hourly_rate * next.total_hours;
                const ot = next.hourly_rate * next.overtime_hours * next.overtime_rate_multiplier;
                next.gross_amount = parseFloat((base + ot).toFixed(2));
            }

            return next;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!salaryRecord) return;

        setIsSubmitting(true);
        setError(null);
        try {
            // send loan_deduction as part of update (backend handles loan reduction)
            await updateSalaryDetails(salaryRecord.id, formData);
            // reload the record to reflect updated employee loan/outstanding values
            await loadSalaryRecord();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update salary');
            console.error('updateSalaryDetails failed', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    // NOTE: outstanding loan is NOT auto-deducted — admin must include loan deduction via loan_deduction field if desired.
    const outstandingLoan = Number(salaryRecord?.employee_loan ?? salaryRecord?.employeeLoan ?? 0);
    const latePenalty = Number(salaryRecord?.late_penalty ?? 0);
    const netPayValue = salaryRecord
        ? (formData.gross_amount || 0)
        - (formData.loan_deduction || 0)
        - (formData.pf_deduction || 0)
        - (formData.taxes || 0)
        - latePenalty
        : 0;
    const netPay = Number(netPayValue).toFixed(2);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[80vh]">

                {/* Header */}
                <div className="px-6 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">
                            Salary Details
                        </h3>
                        <p className="text-xs text-slate-500">{employeeName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-500 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Controls (Month/Year) */}
                <div className="px-6 py-2 border-b border-slate-100 flex gap-3 bg-white shrink-0">
                    <select
                        value={month}
                        onChange={(e) => setMonth(parseInt(e.target.value))}
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {Array.from({ length: 12 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>
                                {new Date(0, i).toLocaleString('default', { month: 'long' })}
                            </option>
                        ))}
                    </select>
                    <select
                        value={year}
                        onChange={(e) => setYear(parseInt(e.target.value))}
                        className="w-24 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {Array.from({ length: 5 }, (_, i) => (
                            <option key={i} value={new Date().getFullYear() - 2 + i}>
                                {new Date().getFullYear() - 2 + i}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Content */}
                <div className="overflow-y-auto p-5">
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        </div>
                    ) : !salaryRecord ? (
                        <div className="text-center py-8 text-slate-500">
                            <p>No salary record found for this month.</p>
                            <p className="text-xs mt-1">Please initialize salary rates first.</p>
                        </div>
                    ) : (
                        <form id="salary-form" onSubmit={handleSubmit} className="space-y-4">
                            {error && (
                                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-4">

                                {/* Rates & Hours Section */}
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-4">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
                                        Rate & Hours Configuration
                                    </h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                                Hourly Rate
                                            </label>
                                            <input
                                                type="number"
                                                name="hourly_rate"
                                                value={formData.hourly_rate}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                                OT Multiplier
                                            </label>
                                            <input
                                                type="number"
                                                name="overtime_rate_multiplier"
                                                value={formData.overtime_rate_multiplier}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                                Regular Hours
                                            </label>
                                            <input
                                                type="number"
                                                name="total_hours"
                                                value={formData.total_hours}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                                OT Hours
                                            </label>
                                            <input
                                                type="number"
                                                name="overtime_hours"
                                                value={formData.overtime_hours}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                        </div>
                                    </div>

                                    {/* Leaves Display */}
                                    <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Leaves Count</span>
                                        <span className="text-sm font-bold text-amber-500">{salaryRecord.leaves_count || 0} Days</span>
                                    </div>

                                    {/* Outstanding Loan (pending) */}
                                    <div className="flex flex-col gap-2 pt-2">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loan Amount</div>
                                                <div className="text-sm font-bold text-rose-600">{formatCurrency(salaryRecord.employee_loan || salaryRecord.employeeLoan || 0)}</div>

                                            </div>

                                            <div className="flex flex-col items-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={applyLoanToDeductions}
                                                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                                                >
                                                    Apply Outstanding as Loan Deduction
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                        Gross Amount (Auto-calc)
                                    </label>
                                    <input
                                        type="number"
                                        name="gross_amount"
                                        value={formData.gross_amount}
                                        onChange={handleChange}
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none font-bold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                            Loan Deduction
                                        </label>
                                        <input
                                            type="number"
                                            name="loan_deduction"
                                            value={formData.loan_deduction}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                            Taxes
                                        </label>
                                        <input
                                            type="number"
                                            name="taxes"
                                            value={formData.taxes}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                        PF Deduction
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="number"
                                            name="pf_deduction"
                                            value={formData.pf_deduction}
                                            onChange={handleChange}
                                            className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, pf_deduction: 0 }))}
                                            className="px-3 py-2 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-slate-100">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm text-slate-500">Late Penalty (Auto)</span>
                                        <span className="text-sm font-mono text-red-500">-{salaryRecord.late_penalty || 0}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm font-bold text-slate-900">Net Pay</span>
                                        <span className="text-xl font-bold font-mono text-emerald-600">
                                            {formatCurrency(netPay)}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                        Note
                                    </label>
                                    <textarea
                                        name="note"
                                        value={formData.note}
                                        onChange={handleChange}
                                        rows="2"
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                                    />
                                </div>
                            </div>
                        </form>
                    )}
                </div>

                {/* Footer */}
                {salaryRecord && (
                    <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0 flex justify-between items-center gap-3">
                        <p className="text-xs text-slate-500">Last updated: {new Date(salaryRecord.updated_at).toLocaleString()}</p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="salary-form"
                                disabled={isSubmitting}
                                className="px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {isSubmitting ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default SalaryModal;
