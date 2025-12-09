const bcrypt = require('bcryptjs');
const jwtToken = require('@/utils/jwtToken');
const constant = require('@/config/constant');
const ServerError = require('@/utils/serverError');

/**
 * Signup / register controller for Admin
 * Body: { name, email, password }
 *
 * Uses the new `admins` table defined in the migration:
 *   id, name, email (unique), password_hash, created_at, updated_at
 */
exports.controller = async (req, res, next, db) => {
  try {
    const {
      name,
      email,
      password,
    } = req.body;

    // Check if admin already exists by email
    const existingAdmin = await db.queryOne(
      `
        SELECT *
        FROM admins
        WHERE email = $1
      `,
      [email],
    );

    if (existingAdmin) {
      throw new ServerError('ALREADY_EXISTS', 'Admin with same email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await db.queryOne(
      `
        INSERT INTO admins (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, name, email
      `,
      [name, email, hashedPassword],
    );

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


