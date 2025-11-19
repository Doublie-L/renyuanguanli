/**
 * @swagger
 * /api/users: 
 *   post:
 *     summary: 新增用户
 *     tags: [用户管理]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username: {type: string, required: true}
 *               password: {type: string, required: true, minLength: 6}
 *               realName: {type: string, required: true}
 *               phone: {type: string}
 *               email: {type: string}
 *               role: {type: string, required: true, enum: ['admin', 'user']}
 *               departmentId: {type: integer}
 *               status: {type: string, default: 'active', enum: ['active', 'inactive']}
 *     responses:
 *       201: 
 *         description: 创建成功
 *       400: 
 *         description: 参数错误或用户名已存在
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, validateParams, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;


module.exports = (app, db) => {
  app.post('/users', verifyToken, checkAdminRole, (req, res) => {
    const { username, password, realName, phone, email, role, departmentId, status = 'active' } = req.body;
    
    // 验证必填参数
    const requiredFields = ['username', 'password', 'realName', 'role'];
    const validationErrors = validateParams(requiredFields, req.body);
    if (validationErrors) {
      return errorResponse(res, 400, '参数验证失败', validationErrors);
    }
    
    if (password.length < 6) {
      return errorResponse(res, 400, '密码长度至少为6位');
    }
    
    // 检查用户名是否已存在
    const checkQuery = 'SELECT COUNT(*) as count FROM users WHERE username = ?';
    db.query(checkQuery, [escapeSQL(username)], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('检查用户名失败:', checkErr);
        return errorResponse(res, 500, '创建用户失败', checkErr);
      }
      
      if (checkResults[0].count > 0) {
        return errorResponse(res, 400, '用户名已存在');
      }
      
      // 直接使用明文密码
        
        // 插入新用户
        const insertQuery = `
          INSERT INTO users 
          (username, password, realName, phone, email, role, departmentId, status, created_at, updated_at) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        `;
        
        const values = [
          escapeSQL(username),
          password,
          escapeSQL(realName),
          phone ? escapeSQL(phone) : null,
          email ? escapeSQL(email) : null,
          role,
          departmentId || null,
          status
        ];
        
        db.query(insertQuery, values, (insertErr, insertResult) => {
          if (insertErr) {
            console.error('创建用户失败:', insertErr);
            return errorResponse(res, 500, '创建用户失败', insertErr);
          }
          
          const newUser = {
            userId: insertResult.insertId,
            username,
            realName,
            phone,
            email,
            role,
            departmentId,
            status
          };
          
          successResponse(res, newUser, '创建用户成功', 201);
        });
    });
  });
};