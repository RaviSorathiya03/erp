const axios = require("axios");

/* ---------------------------------------------------
   HELPERS
--------------------------------------------------- */

/** Convert DD/MM/YYYY → YYYY-MM-DD */
function toIsoDate(dateString) {
  if (!dateString || !dateString.includes("/")) return null;
  const [d, m, y] = dateString.split("/").map(Number);
  if (!d || !m || !y) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Convert YYYY-MM-DD → DD/MM/YYYY (API FORMAT) */
function toApiDate(dateString) {
  if (!dateString) return null;

  if (dateString.includes("/")) return dateString; // Already OK

  const [y, m, d] = dateString.split("-");
  return `${d}/${m}/${y}`;
}

/** Convert "HH:MM" or "HH:MM:SS" → "HH:MM" */
function normalizeTime(t) {
  if (!t || typeof t !== "string") return null;

  t = t.trim();

  if (t === "--:--") return null;

  const parts = t.split(":");

  if (parts.length < 2) return null;

  const hour = parts[0].padStart(2, "0");
  const minute = parts[1].padStart(2, "0");

  return `${hour}:${minute}`;
}


/** WorkTime "HH:MM" → minutes (int) */
function timeToMinutes(timeStr) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(":").map(Number);
  return isNaN(h) || isNaN(m) ? null : h * 60 + m;
}

/* ---------------------------------------------------
   MAIN CONTROLLER
--------------------------------------------------- */

exports.controller = async (req, res, next, db) => {
  try {
    /* ---------- SAFE QUERY ACCESS (cron safe) ---------- */
    const query = req?.query || {};

    const rawFrom = query.fromDate || "2025-01-01";
    const rawTo = query.toDate || "2025-12-31";
    const empcode = query.empcode || "ALL";

    // Convert frontend format → API format
    const apiFrom = toApiDate(rawFrom);
    const apiTo = toApiDate(rawTo);

    const url = `https://api.etimeoffice.com/api/DownloadInOutPunchData?Empcode=${empcode}&FromDate=${apiFrom}&ToDate=${apiTo}`;
    const authString = "VKIND:VKIND:admin@123:true";

    /* --------------------- API CALL --------------------- */
    const response = await axios.get(url, {
      headers: {
        Authorization: "Basic " + Buffer.from(authString).toString("base64"),
        Accept: "application/json",
      },
      timeout: 30000,
    });

    /* ------------------ PARSE API RESULT ------------------ */
    let punchData = [];

    if (Array.isArray(response.data)) punchData = response.data;
    else if (Array.isArray(response.data?.data)) punchData = response.data.data;
    else if (Array.isArray(response.data?.PunchData)) punchData = response.data.PunchData;
    else if (Array.isArray(response.data?.InOutPunchData))
      punchData = response.data.InOutPunchData; // NEW FORMAT

    if (!punchData.length) {
      return res.status(200).json({ message: "No punch data returned" });
    }

    /* -------- Ensure admin exists -------- */
    let admin = await db.queryOne(`SELECT id FROM admins WHERE id = 1`);
    if (!admin) {
      admin = await db.queryOne(`
        INSERT INTO admins (id, name, email, password_hash)
        VALUES (1, 'Default Admin', 'admin@example.com', 'temp-hash')
        RETURNING id
      `);
    }
    const ADMIN_ID = admin.id;

    /* ---------------- PROCESS EACH RECORD ---------------- */
    let processed = 0;
    let skipped = 0;

    for (const entry of punchData) {
      const {
        Empcode,
        INTime,
        OUTTime,
        WorkTime,
        OverTime,
        BreakTime,
        Status,
        DateString,
        Remark,
        Erl_Out,
        Late_In,
        Name,
      } = entry;

      // Basic validation
      if (!Empcode || !DateString) {
        skipped++;
        continue;
      }

      const isoDate = toIsoDate(DateString);
      if (!isoDate) {
        skipped++;
        continue;
      }

      /* --------- Find or create employee ---------- */
      let employee = await db.queryOne(
        `SELECT id, name FROM employees WHERE emp_code = $1`,
        [Empcode]
      );

      let employeeId;

      if (!employee) {
        const newEmp = await db.queryOne(
          `
            INSERT INTO employees (admin_id, emp_code, name, phone)
            VALUES ($1, $2, $3, $4)
            RETURNING id
          `,
          [ADMIN_ID, Empcode, Name || "Unknown", Empcode]
        );
        employeeId = newEmp.id;
      } else {
        employeeId = employee.id;

        // Update name if changed
        if (Name && Name !== employee.name) {
          await db.queryAll(
            `UPDATE employees SET name = $1 WHERE id = $2`,
            [Name, employeeId]
          );
        }
      }

      /* --------- Normalize time fields ---------- */
      const inTime = normalizeTime(INTime);
      const outTime = normalizeTime(OUTTime);
      const workTime = normalizeTime(WorkTime);
      const overTime = normalizeTime(OverTime);
      const breakTime = normalizeTime(BreakTime);
      const erlOut = normalizeTime(Erl_Out);
      const lateIn = normalizeTime(Late_In);

      const workingMinutes = timeToMinutes(WorkTime);

      /* --------- Insert or update attendance ---------- */
      await db.queryAll(
        `
        INSERT INTO attendance (
          employee_id, date, in_time, out_time, work_time,
          over_time, break_time, status, remark,
          erl_out, late_in, working_hours
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (employee_id, date)
        DO UPDATE SET
          in_time = EXCLUDED.in_time,
          out_time = EXCLUDED.out_time,
          work_time = EXCLUDED.work_time,
          over_time = EXCLUDED.over_time,
          break_time = EXCLUDED.break_time,
          status = EXCLUDED.status,
          remark = EXCLUDED.remark,
          erl_out = EXCLUDED.erl_out,
          late_in = EXCLUDED.late_in,
          working_hours = EXCLUDED.working_hours
      `,
        [
          employeeId,
          isoDate,
          inTime,
          outTime,
          workTime,
          overTime,
          breakTime,
          Status || "P",
          Remark || "",
          erlOut,
          lateIn,
          workingMinutes,
        ]
      );

      processed++;
    }

    /* ------------------ FINAL OUTPUT ------------------ */
    return res.status(200).json({
      message: "Attendance data stored successfully!",
      apiFrom,
      apiTo,
      processed,
      skipped,
      total: punchData.length,
    });
  } catch (err) {
    console.error("❌ ERROR:", err);
    return next(err);
  }
};
