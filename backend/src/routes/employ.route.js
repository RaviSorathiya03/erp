const express = require('express');
const withDatabase = require('@/utils/withDatabase');
const getAllEmploy = require('@/components/employes/getAllEmploys');
const saveData = require('@/components/cycle data/getData');
const getEmployeeAttendance = require('@/components/employes/getEmployeeAttendance');
const salaryController = require('@/components/salary/Salary');

const router = express.Router();

router.route('/')
  .get(withDatabase(getAllEmploy.controller));

router.route('/fetchData')
  .get(withDatabase(saveData.controller));

router.route('/:id/attendance')
  .get(withDatabase(getEmployeeAttendance.controller));

router.route('/salary/init')
  .post(withDatabase(salaryController.initializeRates));

router.route('/salary/calculate')
  .post(withDatabase(salaryController.calculateMonthlySalary));

router.route('/salary/:id/calculate')
  .post(withDatabase(salaryController.calculateEmployeeSalary));

router.route('/salary/:id/status')
  .patch(withDatabase(salaryController.updateSalaryStatus));

router.route('/salary/:id/details')
  .patch(withDatabase(salaryController.updateSalaryDetails));

router.route('/salary')
  .get(withDatabase(salaryController.getSalaryRecords));

// Grant loan endpoint
router.route('/salary/:id/grant-loan')
  .post(withDatabase(salaryController.grantLoan));

// Loan transaction endpoints
router.route('/loan-transactions')
  .get(withDatabase(salaryController.getAllLoanTransactions));

router.route('/loan-transactions/:employeeId')
  .get(withDatabase(salaryController.getLoanTransactions));

// Grant loan directly to employee (without salary record)
router.route('/employee/:employeeId/grant-loan')
  .post(withDatabase(salaryController.grantLoanByEmployee));

module.exports = router;
