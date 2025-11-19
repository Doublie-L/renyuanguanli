/**
 * @swagger
 * /api/user/change-password: 
 *   put:
 *     summary: 修改密码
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
 *               oldPassword: {type: string, required: true}
 *               newPassword: {type: string, required: true, minLength: 6}
 *     responses:
 *       200: 
 *         description: 修改成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 原密码错误或未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, validateParams } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;


module.exports = (app, db) => {
  app.put('/user/change-password', verifyToken, (req, res) => {
    const userId = req.user.userId;
    const { oldPassword, newPassword } = req.body;
    
    // 验证参数
    const requiredFields = ['oldPassword', 'newPassword'];
    const validationErrors = validateParams(requiredFields, req.body);
    if (validationErrors) {
      return errorResponse(res, 400, '参数验证失败', validationErrors);
    }
    
    if (newPassword.length < 6) {
      return errorResponse(res, 400, '新密码长度至少为6位');
    }
    
    // 先查询用户当前密码
    const query = 'SELECT password FROM users WHERE userId = ?';
    db.query(query, [userId], (err, results) => {
      if (err) {
        console.error('查询用户密码失败:', err);
        return errorResponse(res, 500, '查询用户信息失败', err);
      }
      
      if (results.length === 0) {
        return errorResponse(res, 404, '用户不存在');
      }
      
      const user = results[0];
      
      // 直接验证旧密码
      if (oldPassword !== user.password) {
        return errorResponse(res, 401, '原密码错误');
      }
      
      // 直接使用明文密码更新
      const updateQuery = 'UPDATE users SET password = ?, updated_at = NOW() WHERE userId = ?';
      db.query(updateQuery, [newPassword, userId], (updateErr, updateResult) => {
            if (updateErr) {
              console.error('更新密码失败:', updateErr);
              return errorResponse(res, 500, '更新密码失败', updateErr);
            }
            
            successResponse(res, null, '密码修改成功');
          });
    });
  });
};