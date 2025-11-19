/**
 * @swagger
 * /api/user/profile: 
 *   put:
 *     summary: 更新个人信息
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
 *               realName: {type: string}
 *               phone: {type: string}
 *               email: {type: string}
 *     responses:
 *       200: 
 *         description: 更新成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, validateParams, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.put('/user/profile', verifyToken, (req, res) => {
    const userId = req.user.userId;
    const { realName, phone, email } = req.body;
    
    // 验证参数
    const requiredFields = [];
    const validationErrors = validateParams(requiredFields, req.body);
    if (validationErrors) {
      return errorResponse(res, 400, '参数验证失败', validationErrors);
    }
    
    // 构建更新语句
    const updateFields = [];
    const updateValues = [];
    
    if (realName !== undefined) {
      updateFields.push('realName = ?');
      updateValues.push(escapeSQL(realName));
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(escapeSQL(phone));
    }
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(escapeSQL(email));
    }
    
    if (updateFields.length === 0) {
      return errorResponse(res, 400, '未提供更新内容');
    }
    
    updateValues.push(userId);
    const query = `UPDATE users SET ${updateFields.join(', ')}, updated_at = NOW() WHERE userId = ?`;
    
    db.query(query, updateValues, (err, result) => {
      if (err) {
        console.error('更新用户信息失败:', err);
        return errorResponse(res, 500, '更新用户信息失败', err);
      }
      
      if (result.affectedRows === 0) {
        return errorResponse(res, 404, '用户不存在');
      }
      
      successResponse(res, null, '更新个人信息成功');
    });
  });
};