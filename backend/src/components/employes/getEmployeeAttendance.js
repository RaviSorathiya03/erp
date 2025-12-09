
exports.controller = async (req, res, next, db) => {
  try {

    const { id } = req.params;
    const { fromDate: rawFrom, toDate: rawTo } = req.query;

    const normalizeDate = (d) => {
      if (!d) return null;
      const x = new Date(d);
      return isNaN(x) ? null : x.toISOString().split("T")[0];
    };

    const fromDate = normalizeDate(rawFrom);
    const toDate = normalizeDate(rawTo);

    // Fetch employee
    const employee = await db.queryOne(
      `SELECT emp_code, name FROM employees WHERE id=$1`,
      [id]
    );

    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    /* USE ONLY THE REAL DB COLUMNS */
    let query = `
      SELECT
        id,
        date,
        TO_CHAR(check_in,  'HH24:MI') AS check_in,
        TO_CHAR(check_out, 'HH24:MI') AS check_out,
        working_hours,
        over_time,
        break_time,
        late_in,
        erl_out,
        status,
        in_time,
        out_time,
        remark
      FROM attendance
      WHERE employee_id = $1
    `;

    const params = [id];
    let i = 2;

    if (fromDate) {
      query += ` AND date >= $${i++}`;
      params.push(fromDate);
    }
    if (toDate) {
      query += ` AND date <= $${i++}`;
      params.push(toDate);
    }

    query += ` ORDER BY date DESC`;

    const rows = await db.queryAll(query, params);

    const formatDate = (input) => {
  if (!input) return "-";

  const d = new Date(input); // handles both ISO + plain dates

  if (isNaN(d.getTime())) return "-"; // invalid date → safe fallback

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};

    const formatTime = (t) => (t ? t.substring(0, 5) : null);

    const formatWorkTime = (minutes) => {
      if (!minutes && minutes !== 0) return null;
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    };

    /* FORMAT FOR FRONTEND */
    const formatted = rows.map((r) => (
     
      console.log(r.in_time),
      console.log(formatTime(r.out_time)),
      {
        Empcode: employee.emp_code,
        Name: employee.name,
        DateString: formatDate(r.date),

        INTime: r.in_time,
        OUTTime: r.out_time,

        WorkTime: formatWorkTime(r.working_hours),

        OverTime: formatTime(r.over_time),
        BreakTime: formatTime(r.break_time),
        Late_In: formatTime(r.late_in),
        Erl_Out: formatTime(r.erl_out),

        Status: r.status,
        Remark: r.remark,
      } 
));

    return res.status(200).json({
      items: formatted,
      meta: {
        employeeId: id,
        employeeName: employee.name,
        count: formatted.length,
        fromDate,
        toDate,
      },
    });

  } catch (err) {
    console.error("Error in getEmployeeAttendance:", err);
    next(err);
  }
};
