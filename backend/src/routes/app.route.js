const express = require('express');
const EmployRouter = require('./employ.route');
const fileRoutes = require('./file.route');
const AuthRouter = require('./auth.route');

const router = express.Router();

router.use('/files', fileRoutes);
router.use('/employ', EmployRouter);
router.use('/auth', AuthRouter);

module.exports = router;
