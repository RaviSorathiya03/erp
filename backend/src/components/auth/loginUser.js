const bcrypt = require('bcryptjs');
const jwtToken = require('@/utils/jwtToken');
const constant = require('@/config/constant');
const ServerError = require('@/utils/serverError');

/**
 * Login controller for Admin
 * Body: { email, password }
 *
 * Uses the new `admins` table defined in the migration.
 */
exports.controller = async (req, res, next, db) => {
  try {
    const { email, password } = req.body;

    const admin = await db.queryOne(
      `
        SELECT *
        FROM admins
        WHERE email = $1
      `,
      [email],
    );

    if (!admin) {
      throw new ServerError('INVALID_DATA', 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      throw new ServerError('INVALID_DATA', 'Invalid email or password');
    }

    const expiryInSeconds = constant.user.token.expiryInSeconds;

    const token = jwtToken.encode(
      { id: admin.id, email: admin.email },
      { expiresIn: expiryInSeconds },
    );

    return res.status(200).json({
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
      },
      expiryInSeconds,
    });
  } catch (error) {
    return next(error);
  }
};


