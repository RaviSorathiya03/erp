exports.controller = async (req, res, next, db) => {
  try {
    // prevent 304 (Not Modified)
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    // Check schema version (attendance.in_time presence)
    const newSchema = await db.queryOne(
      `
      SELECT 1
      FROM information_schema.columns
      WHERE table_name='attendance'
        AND column_name='in_time'
      LIMIT 1
      `
    );

    const hasNewColumns = !!newSchema;

    // Build query based on schema version
    const query = hasNewColumns
      ? `
        SELECT 
          e.id, e.emp_code, e.name, e.email, e.phone, e.position, 
          e.is_active, e.created_at, e.updated_at,
          a.date       AS last_date,
          a.status     AS last_status,
          a.in_time    AS last_in,
          a.out_time   AS last_out,
          a.work_time  AS last_work
        FROM employees e
        LEFT JOIN LATERAL (
          SELECT *
          FROM attendance
          WHERE employee_id = e.id
          ORDER BY date DESC
          LIMIT 1
        ) a ON TRUE
        ORDER BY e.name ASC
      `
      : `
        SELECT 
          e.id, e.emp_code, e.name, e.email, e.phone, e.position, 
          e.is_active, e.created_at, e.updated_at,
          a.date AS last_date,
          a.status AS last_status,
          TO_CHAR(a.check_in, 'HH24:MI') AS last_in,
          TO_CHAR(a.check_out, 'HH24:MI') AS last_out,
          CASE 
            WHEN a.working_hours IS NOT NULL THEN
              LPAD(FLOOR(a.working_hours / 60)::TEXT, 2, '0') || ':' ||
              LPAD((a.working_hours % 60)::TEXT, 2, '0')
            ELSE NULL
          END AS last_work
        FROM employees e
        LEFT JOIN LATERAL (
          SELECT *
          FROM attendance
          WHERE employee_id = e.id
          ORDER BY date DESC
          LIMIT 1
        ) a ON TRUE
        ORDER BY e.name ASC
      `;

    // Pass params (none here) but ensure queryAll called with params signature
    const employees = await db.queryAll(query, []);
   

    // Normalize/format response items
    const formatted = (employees || []).map((emp) => ({
      id: emp.id,
      emp_code: emp.emp_code || emp.phone || "",
      name: emp.name || "",
      email: emp.email || "",
      phone: emp.phone || "",
      position: emp.position || "",
      is_active: emp.is_active !== false,
      created_at: emp.created_at,
      updated_at: emp.updated_at,
      last_attendance: emp.last_date
        ? {
            // ensure a stable YYYY-MM-DD string
            date:
              emp.last_date instanceof Date
                ? emp.last_date.toISOString().split("T")[0]
                : String(emp.last_date).slice(0, 10),
            status: emp.last_status,
            in_time: emp.last_in ? String(emp.last_in).substring(0, 5) : null,
            out_time: emp.last_out ? String(emp.last_out).substring(0, 5) : null,
            work_time: emp.last_work || null,
          }
        : null,
    }));

    // Log and return a stable JSON shape
    console.info(`getAllEmploys: returning ${formatted.length} employees`);
    return res.status(200).json({ items: formatted, count: formatted.length });
  } catch (err) {
    return next(err);
  }
};
