/**
 * @swagger
 * /api/police-personnel/departments:
 *   get:
 *     summary: 获取部门列表
 *     tags: [部门管理]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: 成功获取部门列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   department_id: {type: string}
 *                   department_name: {type: string}
 *       401:
 *         description: 未授权
 *       500:
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (router, pool) => {
  router.get('/police-personnel/departments', verifyToken, (req, res) => {
    try {
      const query = 'SELECT department_id, department_name FROM departments ORDER BY department_name';
      
      pool.query(query, (err, results) => {
        if (err) {
          console.error('获取部门列表失败:', err);
          return errorResponse(res, 500, '获取部门列表失败', err);
        }
        
        successResponse(res, results, '获取部门列表成功');
      });
    } catch (error) {
      console.error('获取部门列表异常:', error);
      return errorResponse(res, 500, '获取部门列表失败', error);
    }
  });
};