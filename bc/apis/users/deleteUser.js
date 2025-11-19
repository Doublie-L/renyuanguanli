/**
 * @swagger
 * /api/users/{userId}: 
 *   delete:
 *     summary: 删除用户
 *     tags: [用户管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: userId
 *         in: path
 *         type: integer
 *         required: true
 *     responses:
 *       200: 
 *         description: 删除成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 不能删除自己
 *       404: 
 *         description: 用户不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.delete('/users/:userId', verifyToken, checkAdminRole, (req, res) => {
    const targetUserId = parseInt(req.params.userId);
    const currentUserId = req.user.userId;
    
    // 验证参数
    if (isNaN(targetUserId)) {
      return errorResponse(res, 400, '无效的用户ID');
    }
    
    // 不能删除自己
    if (targetUserId === currentUserId) {
      return errorResponse(res, 403, '不能删除自己的账号');
    }
    
    // 执行删除
    const query = 'DELETE FROM users WHERE userId = ?';
    db.query(query, [targetUserId], (err, result) => {
      if (err) {
        console.error('删除用户失败:', err);
        return errorResponse(res, 500, '删除用户失败', err);
      }
      
      if (result.affectedRows === 0) {
        return errorResponse(res, 404, '用户不存在');
      }
      
      successResponse(res, null, '用户删除成功');
    });
  });
};