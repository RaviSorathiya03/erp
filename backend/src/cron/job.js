const cron = require('node-cron');
const Logger = require('../service/logger');
const flushGps = require('./jobs/flushPgs');
const flushAccounts = require('./jobs/flushAccounts');
const Database = require('../service/database');
const savePunchData = require('../components/cycle data/getData');
const salaryController = require('../components/salary/Salary');

// ┌────────────── second (optional)
// │ ┌──────────── minute
// │ │ ┌────────── hour
// │ │ │ ┌──────── day of month
// │ │ │ │ ┌────── month
// │ │ │ │ │ ┌──── day of week
// │ │ │ │ │ │
// │ │ │ │ │ │
// * * * * * *

exports.flushPgCron = cron.schedule(
  '0 0 */2 * *',
  async () => {
    Logger.info('Flushing PGs...');
    await flushGps();
    Logger.info('PGs flushed');
  },
  { scheduled: false },
);

exports.flushAccountCron = cron.schedule(
  '0 1 */2 * *',
  async () => {
    Logger.info('Flushing Accounts...');
    await flushAccounts();
    Logger.info('Accounts flushed');
  },
  { scheduled: false },
);

// Fetch latest punch data every 5 minutes to keep employees/attendance fresh
exports.fetchPunchDataCron = cron.schedule(
  '*/10 * * * *',
  async () => {
    Logger.info('Running punch data sync (cron)...');

    const db = await Database.getConnection();
    try {
      // Call the same controller logic used by the API route
      await savePunchData.controller(
        {}, // req
        {   // minimal res stub
          status: () => ({
            json: () => null,
          }),
        },
        (err) => {
          if (err) Logger.error(`Punch data cron error: ${err.message || err}`);
        },
        db,
      );
      Logger.info('Punch data sync completed.');
    } catch (error) {
      Logger.error(`Punch data cron failed: ${error.message}`, { stack: error.stack });
    } finally {
      db.release();
    }
  },
  { scheduled: true },
);

// Generate salaries automatically on the FIRST day of each month (runs at 00:05)
exports.generateMonthlySalariesCron = cron.schedule(
  '5 0 1 * *',
  async () => {
    Logger.info('Running monthly salary generation cron (first day)...');

    // Use previous month (the month that just ended)
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1);
    const month = prev.getMonth() + 1; // 1-12
    const year = prev.getFullYear();
    const defaultRate = process.env.DEFAULT_HOURLY_RATE ? Number(process.env.DEFAULT_HOURLY_RATE) : 150;

    const db = await Database.getConnection();
    try {
      // initialize rates (upsert)
      await salaryController.initializeRates(
        { body: { month, year, default_rate: defaultRate } },
        { status: () => ({ json: () => null }) },
        (err) => {
          if (err) Logger.error(`initializeRates cron error: ${err.message || err}`);
        },
        db
      );

      // calculate salaries for the same month
      await salaryController.calculateMonthlySalary(
        { body: { month, year } },
        { status: () => ({ json: () => null }) },
        (err) => {
          if (err) Logger.error(`calculateMonthlySalary cron error: ${err.message || err}`);
        },
        db
      );

      Logger.info(`Monthly salary generation completed for ${year}-${String(month).padStart(2, '0')}`);
    } catch (error) {
      Logger.error(`Monthly salary generation failed: ${error.message}`, { stack: error.stack });
    } finally {
      try { db.release(); } catch (e) { /* ignore */ }
    }
  },
  { scheduled: true },
);
