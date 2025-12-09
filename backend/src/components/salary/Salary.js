/* ---------------------------------------------------
   SALARY CONTROLLER
   Handles initialization, calculation, retrieval, and status updates.
--------------------------------------------------- */

// --- HELPER FUNCTIONS ---

const toNumber = (v, fallback = 0) => {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const parseHHMMToMinutes = (val) => {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return Math.round(val);

  const s = String(val).trim();
  if (!s) return 0;

  // If it's just a number string like "90"
  if (/^\d+$/.test(s)) return parseInt(s, 10);

  // If it's "HH:MM" or "HH:MM:SS"
  const parts = s.split(':');
  if (parts.length >= 2) {
    const hh = parseInt(parts[0], 10) || 0;
    const mm = parseInt(parts[1], 10) || 0;
    return (hh * 60) + mm;
  }
  return 0;
};

/**
 * HELPER: Log loan transaction
 * Records all loan disbursements and repayments for audit trail
 */
const logLoanTransaction = async (db, {
  employee_id,
  salary_id,
  transaction_type, // 'disbursement' or 'repayment'
  amount,
  balance_before,
  balance_after,
  note,
  created_by
}) => {
  try {
    await db.queryOne(
      `INSERT INTO loan_transactions 
       (employee_id, salary_id, transaction_type, amount, balance_before, balance_after, note, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [employee_id, salary_id || null, transaction_type, amount, balance_before, balance_after, note || null, created_by || null]
    );
  } catch (err) {
    console.error('Failed to log loan transaction:', err);
    // Don't throw - transaction logging failure shouldn't break the main operation
  }
};

/**
 * 1. INITIALIZE RATES
 * Fetches all ACTIVE employees and creates/updates a salary record 
 * for a specific month with a default hourly rate and config settings.
 */
exports.initializeRates = async (req, res, next, db) => {
  try {
    const {
      month,
      year,
      default_rate,
      created_by,
      overtime_rate_multiplier,
      late_penalty_per_minute,
      grace_period_minutes
    } = req.body;

    // 1. Basic Validation
    if (!month || !year || default_rate == null) {
      return res.status(400).json({
        message: "Please provide month, year, and default_rate"
      });
    }

    const otMult = toNumber(overtime_rate_multiplier, 1.5);
    const latePenalty = toNumber(late_penalty_per_minute, 0);
    const grace = parseInt(grace_period_minutes ?? 0, 10) || 0;
    const rate = parseFloat(default_rate);

    // 2. Fetch all ACTIVE employees
    const employees = await db.queryAll(
      `SELECT id FROM employees WHERE is_active = TRUE`
    );

    if (!employees || employees.length === 0) {
      return res.status(404).json({ message: "No active employees found" });
    }

    let processed = 0;

    // 3. Upsert Logic
    const upsertQuery = `
      INSERT INTO salary (
        employee_id, month, year, hourly_rate, status, created_by, 
        overtime_rate_multiplier, late_penalty_per_minute, grace_period_minutes
      )
      VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7, $8)
      ON CONFLICT (employee_id, month, year)
      DO UPDATE SET 
          hourly_rate = EXCLUDED.hourly_rate,
          overtime_rate_multiplier = EXCLUDED.overtime_rate_multiplier,
          late_penalty_per_minute = EXCLUDED.late_penalty_per_minute,
          grace_period_minutes = EXCLUDED.grace_period_minutes,
          updated_at = NOW()
      RETURNING id
    `;

    // Use transaction if DB helper supports it
    if (db.transaction) {
      await db.transaction(async (tx) => {
        for (const emp of employees) {
          await tx.queryOne(upsertQuery, [
            emp.id, month, year, rate, created_by || null, otMult, latePenalty, grace
          ]);
          processed++;
        }
      });
    } else {
      // Fallback loop without explicit transaction wrapper
      for (const emp of employees) {
        await db.queryOne(upsertQuery, [
          emp.id, month, year, rate, created_by || null, otMult, latePenalty, grace
        ]);
        processed++;
      }
    }

    return res.status(200).json({
      message: "Salary rates initialized successfully",
      month,
      year,
      default_rate: rate,
      processed,
      overtime_rate_multiplier: otMult,
      late_penalty_per_minute: latePenalty,
      grace_period_minutes: grace,
    });

  } catch (err) {
    console.error("❌ ERROR initializeRates:", err);
    return next(err);
  }
};

// --- HELPER: Process Single Salary Calculation ---
const processSalaryCalculation = async (db, r, startDate, endDate) => {
  const logs = [];
  logs.push(`Processing Employee ${r.employee_id} from ${startDate} to ${endDate}`);

  // A. Get Total Working Minutes
  const totalMinutesRow = await db.queryOne(
    `SELECT COALESCE(SUM(working_hours), 0) as total_minutes 
     FROM attendance 
     WHERE employee_id = $1 AND date >= $2 AND date <= $3`,
    [r.employee_id, startDate, endDate]
  );

  const totalMinutes = parseInt(totalMinutesRow?.total_minutes ?? 0, 10);
  const totalHours = parseFloat((totalMinutes / 60).toFixed(2));

  // B. Get Daily OT and Late details
  const attendanceRows = await db.queryAll(
    `SELECT date, status, late_in, in_time, out_time, over_time 
     FROM attendance 
     WHERE employee_id = $1 AND date >= $2 AND date <= $3`,
    [r.employee_id, startDate, endDate]
  );

  // C. Calculate Totals
  const otPerMin = (attendanceRows || []).reduce((acc, x) => acc + parseHHMMToMinutes(x?.over_time), 0);
  const lateMinutesTotal = (attendanceRows || []).reduce((acc, x) => acc + parseHHMMToMinutes(x?.late_in), 0);
  const overtimeHours = parseFloat((otPerMin / 60).toFixed(2));

  const grace = toNumber(r.grace_period_minutes, 0);
  const latePenaltyPerMin = toNumber(r.late_penalty_per_minute, 0);

  // D. Calculate Penalizable Late Minutes & Leaves
  let totalPenalizableLate = 0;
  let leavesCount = 0;
  const now = new Date();
  logs.push(`Current Time: ${now.toISOString()}`);

  if (Array.isArray(attendanceRows)) {
    for (const row of attendanceRows) {
      // Skip future dates
      const rowDate = new Date(row.date);
      if (rowDate > now) {
        logs.push(`Skipping future date: ${row.date}`);
        continue;
      }

      const lm = parseHHMMToMinutes(row?.late_in);
      const penalizable = Math.max(0, lm - grace);
      totalPenalizableLate += penalizable;

      const inTimeMin = parseHHMMToMinutes(row.in_time);
      const outTimeMin = parseHHMMToMinutes(row.out_time);

      logs.push(`Date: ${row.date}, Status: ${row.status}, In: ${row.in_time}, Out: ${row.out_time}`);

      // Count as leave if status is Absent/Leave OR if both in_time and out_time are 0 (meaning missing or 00:00)
      if (['A', 'L', 'Absent', 'Leave'].includes(row.status) || (inTimeMin === 0 && outTimeMin === 0)) {
        logs.push(`  -> LEAVE COUNTED`);
        leavesCount++;
      }
    }
  }
  logs.push(`Total Leaves: ${leavesCount}`);

  // E. Financial Calculations
  const hourlyRate = toNumber(r.hourly_rate, 0);
  const otMultiplier = toNumber(r.overtime_rate_multiplier, 1.5);

  const basePay = parseFloat((totalHours * hourlyRate).toFixed(2));
  const overtimePay = parseFloat(((otPerMin / 60) * hourlyRate * otMultiplier).toFixed(2));
  const totalLatePenalty = parseFloat((totalPenalizableLate * latePenaltyPerMin).toFixed(2));

  const gross = parseFloat((basePay + overtimePay).toFixed(2));
  const deductions = 0; // Future extensibility
  const taxes = 0;      // Future extensibility
  const net = parseFloat((gross - deductions - taxes - totalLatePenalty).toFixed(2));

  // F. Update Database
  await db.queryOne(
    `UPDATE salary SET
       total_hours = $1,
       total_salary = $2,
       gross_amount = $3,
       overtime_hours = $4,
       overtime_pay = $5,
       late_minutes = $6,
       late_penalty = $7,
       deductions = $8,
       taxes = $9,
       net_pay = $10,
       leaves_count = $11,
       updated_at = NOW()
     WHERE id = $12`,
    [
      totalHours,
      basePay,
      gross,
      overtimeHours,
      overtimePay,
      lateMinutesTotal,
      totalLatePenalty,
      deductions,
      taxes,
      net,
      leavesCount,
      r.id
    ]
  );

  return logs;
};

/**
 * 2. CALCULATE MONTHLY SALARY
 * Sums up 'working_hours' from attendance, calculates OT and penalties,
 * and updates the salary record.
 */
exports.calculateMonthlySalary = async (req, res, next, db) => {
  try {
    const { month, year } = req.body;

    if (!month || !year) {
      return res.status(400).json({ message: "Please provide month and year" });
    }

    // 1. Fetch salary records (Must be initialized first)
    const records = await db.queryAll(
      `SELECT id, employee_id, hourly_rate, overtime_rate_multiplier, late_penalty_per_minute, grace_period_minutes
       FROM salary WHERE month = $1 AND year = $2`,
      [month, year]
    );

    if (!records || records.length === 0) {
      return res.status(404).json({
        message: "No salary records found for this month. Please run initializeRates first."
      });
    }

    // 2. Define Date Ranges
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDayObj = new Date(year, month, 0); // Day 0 of next month = last day of current
    const endDate = lastDayObj.toISOString().split('T')[0];

    let processed = 0;

    // 3. Process Calculation Loop
    for (const r of records) {
      await processSalaryCalculation(db, r, startDate, endDate);
      processed++;
    }

    return res.status(200).json({
      message: "Calculations complete",
      month,
      year,
      processed_records: processed,
      date_range: { start: startDate, end: endDate }
    });

  } catch (err) {
    console.error("❌ ERROR calculateMonthlySalary:", err);
    return next(err);
  }
};

/**
 * 2b. CALCULATE SINGLE EMPLOYEE SALARY
 */
exports.calculateEmployeeSalary = async (req, res, next, db) => {
  try {
    const { id } = req.params;
    const { month, year } = req.body;

    if (!id || !month || !year) {
      return res.status(400).json({ message: "ID, month, and year are required" });
    }

    // 1. Fetch salary record
    const record = await db.queryOne(
      `SELECT id, employee_id, hourly_rate, overtime_rate_multiplier, late_penalty_per_minute, grace_period_minutes
       FROM salary WHERE employee_id = $1 AND month = $2 AND year = $3`,
      [id, month, year]
    );

    if (!record) {
      return res.status(404).json({
        message: "Salary record not found. Please initialize rates first."
      });
    }

    // 2. Define Date Ranges
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDayObj = new Date(year, month, 0);
    const endDate = lastDayObj.toISOString().split('T')[0];

    // 3. Calculate
    const logs = await processSalaryCalculation(db, record, startDate, endDate);

    // 4. Fetch updated record
    const updated = await db.queryOne(
      `SELECT * FROM salary WHERE id = $1`,
      [record.id]
    );

    return res.status(200).json({
      message: "Calculation complete",
      record: updated,
      debug_logs: logs
    });

  } catch (err) {
    console.error("❌ ERROR calculateEmployeeSalary:", err);
    return next(err);
  }
};

/**
 * 3. GET SALARY RECORDS
 * Fetches salary slips with joined employee details.
 * Supports filtering by month/year via query params.
 */
exports.getSalaryRecords = async (req, res, next, db) => {
  try {
    const { month, year } = req.query;
    const params = [];
    const where = [];

    if (month) { params.push(month); where.push(`s.month = $${params.length}`); }
    if (year) { params.push(year); where.push(`s.year = $${params.length}`); }

    let sql = `SELECT s.*, e.name AS employee_name, e.emp_code, e.position, e.loan AS employee_loan
               FROM salary s
               LEFT JOIN employees e ON e.id = s.employee_id`;
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY e.name NULLS LAST, s.employee_id';

    const rows = await db.queryAll(sql, params);
    const normalized = (rows || []).map(r => ({
      ...r,
      total_hours: toNumber(r.total_hours, 0),
      total_salary: toNumber(r.total_salary, 0),
      hourly_rate: toNumber(r.hourly_rate, 0),
      gross_amount: toNumber(r.gross_amount, 0),
      deductions: toNumber(r.deductions, 0),
      taxes: toNumber(r.taxes, 0),
      // loan_deduction persisted per-salary (admin-controlled)
      loan_deduction: toNumber(r.loan_deduction, 0),
      net_pay: toNumber(r.net_pay, 0),
      overtime_hours: toNumber(r.overtime_hours, 0),
      overtime_pay: toNumber(r.overtime_pay, 0),
      late_minutes: toNumber(r.late_minutes, 0),
      late_penalty: toNumber(r.late_penalty, 0),
      overtime_rate_multiplier: toNumber(r.overtime_rate_multiplier, 1.5),
      late_penalty_per_minute: toNumber(r.late_penalty_per_minute, 0),
      grace_period_minutes: toNumber(r.grace_period_minutes, 0),
      // return employee outstanding loan (default 0)
      employee_loan: toNumber(r.employee_loan, 0),
    }));

    return res.status(200).json(normalized);
  } catch (err) {
    console.error('getSalaryRecords error', err);
    return next(err);
  }
};

/**
 * 4. UPDATE SALARY STATUS
 * Updates status (paid/pending) and payment metadata.
 */
exports.updateSalaryStatus = async (req, res, next, db) => {
  try {
    const id = req.params?.id;
    let { status, paid_at, payment_method, payment_reference } = req.body;

    if (!id) {
      return res.status(400).json({ message: 'Salary ID required' });
    }

    if (!status || !['paid', 'pending'].includes(String(status).toLowerCase())) {
      return res.status(400).json({ message: "Status must be 'paid' or 'pending'" });
    }

    // If status is paid, ensure we have a date
    const paidAtValue = status === 'paid' ? (paid_at ? paid_at : new Date().toISOString()) : null;

    const result = await db.queryOne(
      `UPDATE salary 
       SET status = $1, 
           paid_at = $2, 
           payment_method = $3, 
           payment_reference = $4, 
           updated_at = NOW() 
       WHERE id = $5
       RETURNING id, employee_id, month, year, status, net_pay, paid_at`,
      [
        String(status).toLowerCase(),
        paidAtValue,
        payment_method || null,
        payment_reference || null,
        id
      ]
    );

    if (!result) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    return res.status(200).json({ message: 'Status updated successfully', record: result });

  } catch (err) {
    console.error('❌ ERROR updateSalaryStatus:', err);
    return next(err);
  }
};

/**
 * 5. UPDATE SALARY DETAILS (Manual Override)
 * Updates rates, hours, gross, deductions, pf, taxes, note and recalculates net_pay.
 */
exports.updateSalaryDetails = async (req, res, next, db) => {
  try {
    const id = req.params?.id;
    let {
      gross_amount,
      // legacy `deductions` ignored in favor of loan_deduction (admin-controlled)
      loan_deduction,
      pf_deduction,
      taxes,
      note,
      hourly_rate,
      total_hours,
      overtime_hours,
      overtime_rate_multiplier
    } = req.body;

    if (!id) {
      return res.status(400).json({ message: 'Salary ID required' });
    }

    // Fetch current record + employee outstanding loan
    const current = await db.queryOne(
      `SELECT s.id, s.late_penalty, s.loan_given, s.loan_deduction AS current_loan_deduction, s.employee_id, e.loan AS employee_loan
       FROM salary s
       LEFT JOIN employees e ON e.id = s.employee_id
       WHERE s.id = $1`, [id]
    );
    if (!current) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    // Parse Inputs
    const hRate = toNumber(hourly_rate, 0);
    const tHours = toNumber(total_hours, 0);
    const otHours = toNumber(overtime_hours, 0);
    const otMult = toNumber(overtime_rate_multiplier, 1.5);

    // Recalculate Components
    const basePay = parseFloat((tHours * hRate).toFixed(2));
    const otPay = parseFloat((otHours * hRate * otMult).toFixed(2));

    // If rates/hours provided, prefer recalculated gross; otherwise use provided gross_amount
    let gross = toNumber(gross_amount, 0);
    if (req.body.hourly_rate !== undefined || req.body.total_hours !== undefined || req.body.overtime_hours !== undefined) {
      gross = parseFloat((basePay + otPay).toFixed(2));
    }

    // loan_deduction is the admin-controlled amount to deduct from this salary toward loan outstanding
    const loanDed = toNumber(loan_deduction, 0);
    const ded = loanDed; // kept for compatibility with `deductions` column if you want both
    const pf = toNumber(pf_deduction, 0);
    const tax = toNumber(taxes, 0);
    const latePenalty = toNumber(current.late_penalty, 0);

    // Recalculate Net Pay (loan deduction included in deductions)
    const net = parseFloat((gross - ded - pf - tax - latePenalty).toFixed(2));

    // Perform DB update inside transaction: update salary row and reduce employee.loan by applied loan deduction (cap to outstanding)
    const appliedLoanReduction = Math.min(loanDed, toNumber(current.employee_loan, 0));

    if (db.transaction) {
      await db.transaction(async (tx) => {
        await tx.queryOne(
          `UPDATE salary 
           SET gross_amount = $1, 
               deductions = $2, 
               loan_deduction = $3,
               pf_deduction = $4, 
               taxes = $5, 
               net_pay = $6, 
               note = $7,
               hourly_rate = $8,
               total_hours = $9,
               overtime_hours = $10,
               overtime_rate_multiplier = $11,
               total_salary = $12,
               overtime_pay = $13,
               updated_at = NOW() 
           WHERE id = $14
           RETURNING *`,
          [
            gross,
            ded,
            loanDed,
            pf,
            tax,
            net,
            note || null,
            hRate,
            tHours,
            otHours,
            otMult,
            basePay,
            otPay,
            id
          ]
        );

        if (appliedLoanReduction > 0) {
          await tx.queryOne(
            `UPDATE employees SET loan = GREATEST(COALESCE(loan,0) - $1, 0) WHERE id = $2`,
            [appliedLoanReduction, current.employee_id]
          );
        }
      });
    } else {
      await db.queryOne(
        `UPDATE salary 
         SET gross_amount = $1, 
             deductions = $2, 
             loan_deduction = $3,
             pf_deduction = $4, 
             taxes = $5, 
             net_pay = $6, 
             note = $7,
             hourly_rate = $8,
             total_hours = $9,
             overtime_hours = $10,
             overtime_rate_multiplier = $11,
             total_salary = $12,
             overtime_pay = $13,
             updated_at = NOW() 
         WHERE id = $14
         RETURNING *`,
        [
          gross,
          ded,
          loanDed,
          pf,
          tax,
          net,
          note || null,
          hRate,
          tHours,
          otHours,
          otMult,
          basePay,
          otPay,
          id
        ]
      );

      if (appliedLoanReduction > 0) {
        await db.queryOne(
          `UPDATE employees SET loan = GREATEST(COALESCE(loan,0) - $1, 0) WHERE id = $2`,
          [appliedLoanReduction, current.employee_id]
        );
      }
    }

    // Log the loan repayment transaction if there was a loan deduction
    if (appliedLoanReduction > 0) {
      const balanceBefore = toNumber(current.employee_loan, 0);
      const balanceAfter = Math.max(0, balanceBefore - appliedLoanReduction);

      await logLoanTransaction(db, {
        employee_id: current.employee_id,
        salary_id: id,
        transaction_type: 'repayment',
        amount: appliedLoanReduction,
        balance_before: balanceBefore,
        balance_after: balanceAfter,
        note: note || 'Loan deduction from salary'
      });
    }

    // Fetch updated salary for response
    const result = await db.queryOne(`SELECT s.*, e.loan AS employee_loan FROM salary s LEFT JOIN employees e ON e.id = s.employee_id WHERE s.id = $1`, [id]);

    return res.status(200).json({ message: 'Salary details updated successfully', record: result });

  } catch (err) {
    console.error('❌ ERROR updateSalaryDetails:', err);
    return next(err);
  }
};

/**
 * GRANT LOAN (endpoint)
 * - Adds loan amount to salary.loan_given
 * - Increases employee.loan (outstanding) by the same amount
 * - Logs the transaction for audit trail
 * - Uses a transaction where available
 */
exports.grantLoan = async (req, res, next, db) => {
  try {
    const salaryId = req.params?.id;
    const { amount, note } = req.body;
    const amt = toNumber(amount, 0);

    if (!salaryId) return res.status(400).json({ message: 'Salary ID required' });
    if (amt <= 0) return res.status(400).json({ message: 'Amount must be greater than 0' });

    // Fetch salary to get employee_id and current loan balance
    const salary = await db.queryOne(`SELECT id, employee_id, loan_given FROM salary WHERE id = $1`, [salaryId]);
    if (!salary) return res.status(404).json({ message: 'Salary record not found' });

    // Get current employee loan balance for transaction logging
    const employee = await db.queryOne(`SELECT loan FROM employees WHERE id = $1`, [salary.employee_id]);
    const balanceBefore = toNumber(employee?.loan, 0);
    const balanceAfter = balanceBefore + amt;

    // Use transaction if available
    if (db.transaction) {
      await db.transaction(async (tx) => {
        // update salary.loan_given (increment)
        await tx.queryOne(
          `UPDATE salary SET loan_given = COALESCE(loan_given,0) + $1, updated_at = NOW() WHERE id = $2`,
          [amt, salaryId]
        );

        // update employees.loan (outstanding) (increment)
        await tx.queryOne(
          `UPDATE employees SET loan = COALESCE(loan,0) + $1 WHERE id = $2`,
          [amt, salary.employee_id]
        );
      });
    } else {
      await db.queryOne(
        `UPDATE salary SET loan_given = COALESCE(loan_given,0) + $1, updated_at = NOW() WHERE id = $2`,
        [amt, salaryId]
      );
      await db.queryOne(
        `UPDATE employees SET loan = COALESCE(loan,0) + $1 WHERE id = $2`,
        [amt, salary.employee_id]
      );
    }

    // Log the loan disbursement transaction
    await logLoanTransaction(db, {
      employee_id: salary.employee_id,
      salary_id: salaryId,
      transaction_type: 'disbursement',
      amount: amt,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      note: note || 'Loan disbursed'
    });

    // Return updated salary record
    const updated = await db.queryOne(`SELECT s.*, e.loan AS employee_loan FROM salary s LEFT JOIN employees e ON e.id = s.employee_id WHERE s.id = $1`, [salaryId]);

    return res.status(200).json({ message: 'Loan granted', record: updated });
  } catch (err) {
    console.error('❌ ERROR grantLoan:', err);
    return next(err);
  }
};

/**
 * GET LOAN TRANSACTIONS
 * Returns loan transaction history for an employee
 */
exports.getLoanTransactions = async (req, res, next, db) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ message: 'Employee ID required' });
    }

    const transactions = await db.queryAll(
      `SELECT lt.*, e.name as employee_name, s.month, s.year
       FROM loan_transactions lt
       LEFT JOIN employees e ON e.id = lt.employee_id
       LEFT JOIN salary s ON s.id = lt.salary_id
       WHERE lt.employee_id = $1
       ORDER BY lt.created_at DESC`,
      [employeeId]
    );

    return res.status(200).json(transactions || []);
  } catch (err) {
    console.error('❌ ERROR getLoanTransactions:', err);
    return next(err);
  }
};

/**
 * GET ALL LOAN TRANSACTIONS
 * Returns all loan transactions, optionally filtered by month/year
 */
exports.getAllLoanTransactions = async (req, res, next, db) => {
  try {
    const { month, year, limit = 50 } = req.query;
    const params = [];
    let whereClause = '';

    if (month && year) {
      params.push(month, year);
      whereClause = `WHERE s.month = $1 AND s.year = $2`;
    }

    const sql = `
      SELECT lt.*, e.name as employee_name, e.emp_code, s.month, s.year
      FROM loan_transactions lt
      LEFT JOIN employees e ON e.id = lt.employee_id
      LEFT JOIN salary s ON s.id = lt.salary_id
      ${whereClause}
      ORDER BY lt.created_at DESC
      LIMIT ${parseInt(limit)}
    `;

    const transactions = await db.queryAll(sql, params);

    // Calculate summary stats
    const stats = {
      total_disbursed: 0,
      total_repaid: 0,
      transaction_count: transactions?.length || 0
    };

    (transactions || []).forEach(t => {
      if (t.transaction_type === 'disbursement') {
        stats.total_disbursed += toNumber(t.amount, 0);
      } else if (t.transaction_type === 'repayment') {
        stats.total_repaid += toNumber(t.amount, 0);
      }
    });

    return res.status(200).json({ transactions: transactions || [], stats });
  } catch (err) {
    console.error('❌ ERROR getAllLoanTransactions:', err);
    return next(err);
  }
};

/**
 * GRANT LOAN BY EMPLOYEE (endpoint)
 * - Directly adds loan amount to employee.loan (outstanding)
 * - Logs the transaction for audit trail
 * - Does NOT require a salary record
 */
exports.grantLoanByEmployee = async (req, res, next, db) => {
  try {
    const employeeId = req.params?.employeeId;
    const { amount, note } = req.body;
    const amt = toNumber(amount, 0);

    if (!employeeId) return res.status(400).json({ message: 'Employee ID required' });
    if (amt <= 0) return res.status(400).json({ message: 'Amount must be greater than 0' });

    // Get current employee loan balance for transaction logging
    const employee = await db.queryOne(`SELECT id, name, loan FROM employees WHERE id = $1`, [employeeId]);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const balanceBefore = toNumber(employee.loan, 0);
    const balanceAfter = balanceBefore + amt;

    // Update employee loan balance
    await db.queryOne(
      `UPDATE employees SET loan = COALESCE(loan,0) + $1 WHERE id = $2`,
      [amt, employeeId]
    );

    // Log the loan disbursement transaction
    await logLoanTransaction(db, {
      employee_id: employeeId,
      salary_id: null, // No salary record associated
      transaction_type: 'disbursement',
      amount: amt,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      note: note || 'Loan disbursed'
    });

    // Return updated employee info
    const updated = await db.queryOne(`SELECT id, name, loan FROM employees WHERE id = $1`, [employeeId]);

    return res.status(200).json({
      message: 'Loan granted successfully',
      employee: updated,
      transaction: {
        amount: amt,
        balance_before: balanceBefore,
        balance_after: balanceAfter
      }
    });
  } catch (err) {
    console.error('❌ ERROR grantLoanByEmployee:', err);
    return next(err);
  }
};