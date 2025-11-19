/**
 * @swagger
 * /api/user/profile: 
 *   get:
 *     summary: 获取用户个人信息
 *     tags: [用户管理]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: 
 *         description: 成功获取用户信息
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: 
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId: {type: integer}
 *                     username: {type: string}
 *                     realName: {type: string}
 *                     phone: {type: string}
 *                     email: {type: string}
 *                     role: {type: string}
 *                     department: {type: object}
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/user/profile', verifyToken, (req, res) => {
    const userId = req.user.user_id;
    
    // 查询用户信息，包括部门信息
    const query = `
      SELECT u.id as userId, u.username, p.name as realName, u.role, 
             d.department_id as departmentId, d.department_name as departmentName,
             CAST(p.personnel_type AS SIGNED) as personnelType 
      FROM users u
      LEFT JOIN police_officers p ON u.police_id = p.id
      LEFT JOIN departments d ON p.department = d.department_id
      WHERE u.id = ?
    `;
    
    db.query(query, [userId], (err, results) => {
      if (err) {
        console.error('获取用户信息失败:', err);
        return errorResponse(res, 500, '获取用户信息失败', err);
      }
      
      if (results.length === 0) {
        return errorResponse(res, 404, '用户不存在');
      }
      
      const user = results[0];
      const responseData = {
        userId: user.userId,
        username: user.username,
        realName: user.realName,
        role: user.role,
        personnelType: user.personnelType,
        department: user.departmentId ? {
          departmentId: user.departmentId,
          departmentName: user.departmentName
        } : null
      };
      
      successResponse(res, responseData, '获取用户信息成功');
    });
  });
};