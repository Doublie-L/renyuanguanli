/**
 * @swagger
 * /api/users/{userId}: 
 *   put:
 *     summary: 管理员更新用户信息
 *     tags: [用户管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: userId
 *         in: path
 *         type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               realName: {type: string}
 *               phone: {type: string}
 *               email: {type: string}
 *               role: {type: string, enum: ['admin', 'user']}
 *               departmentId: {type: integer}
 *               status: {type: string, enum: ['active', 'inactive']}
 *               password: {type: string, minLength: 6}
 *     responses:
 *       200: 
 *         description: 更新成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 不能修改自己的角色
 *       404: 
 *         description: 用户不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;


module.exports = (app, db) => {
  app.put('/users/:userId', verifyToken, checkAdminRole, async (req, res) => {
    const targetUserId = parseInt(req.params.userId);
    const currentUserId = req.user.userId;
    const updateData = req.body;
    
    // 验证参数
    if (isNaN(targetUserId)) {
      return errorResponse(res, 400, '无效的用户ID');
    }
    
    // 检查用户是否存在
    const checkQuery = 'SELECT * FROM users WHERE userId = ?';
    db.query(checkQuery, [targetUserId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询用户失败:', checkErr);
        return errorResponse(res, 500, '更新用户信息失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '用户不存在');
      }
      
      // 不能修改自己的角色为非管理员
      if (targetUserId === currentUserId && updateData.role && updateData.role !== 'admin') {
        return errorResponse(res, 403, '不能修改自己的管理员角色');
      }
      
      // 构建更新语句
      const updateFields = [];
      const updateValues = [];
      
      if (updateData.realName !== undefined) {
        updateFields.push('realName = ?');
        updateValues.push(escapeSQL(updateData.realName));
      }
      if (updateData.phone !== undefined) {
        updateFields.push('phone = ?');
        updateValues.push(escapeSQL(updateData.phone));
      }
      if (updateData.email !== undefined) {
        updateFields.push('email = ?');
        updateValues.push(escapeSQL(updateData.email));
      }
      if (updateData.role !== undefined) {
        updateFields.push('role = ?');
        updateValues.push(updateData.role);
      }
      if (updateData.departmentId !== undefined) {
        updateFields.push('departmentId = ?');
        updateValues.push(updateData.departmentId || null);
      }
      if (updateData.status !== undefined) {
        updateFields.push('status = ?');
        updateValues.push(updateData.status);
      }
      
      updateFields.push('updated_at = NOW()');
      updateValues.push(targetUserId);
      
      // 如果要更新密码
      if (updateData.password) {
        if (updateData.password.length < 6) {
          return errorResponse(res, 400, '密码长度至少为6位');
        }
        
        updateFields.push('password = ?');
        updateValues.splice(updateValues.length - 1, 0, updateData.password);
        
        const query = `UPDATE users SET ${updateFields.join(', ')} WHERE userId = ?`;
        executeUpdate(query, updateValues);
      } else {
        const query = `UPDATE users SET ${updateFields.join(', ')} WHERE userId = ?`;
        executeUpdate(query, updateValues);
      }
      
      // 执行更新的内部函数
      function executeUpdate(query, values) {
        db.query(query, values, (updateErr, updateResult) => {
          if (updateErr) {
            console.error('更新用户信息失败:', updateErr);
            return errorResponse(res, 500, '更新用户信息失败', updateErr);
          }
          
          successResponse(res, null, '更新用户信息成功');
        });
      }
    });
  });
};