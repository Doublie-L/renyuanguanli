/**
 * @swagger
 * /api/police-personnel/units:
 *   get:
 *     summary: 获取单位列表
 *     tags: [部门管理]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: 成功获取单位列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: {type: string}
 *                   name: {type: string}
 *       401:
 *         description: 未授权
 *       500:
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (router, pool) => {
  router.get('/police-personnel/units', verifyToken, (req, res) => {
    try {
      // 假设单位信息存储在departments表中，这里查询所有部门作为单位列表
      // 如果有专门的units表，可以修改查询
      const query = 'SELECT department_id as id, department_name as name FROM departments ORDER BY department_name';
      
      pool.query(query, (err, results) => {
        if (err) {
          console.error('获取单位列表失败:', err);
          return errorResponse(res, 500, '获取单位列表失败', err);
        }
        
        successResponse(res, results, '获取单位列表成功');
      });
    } catch (error) {
      console.error('获取单位列表异常:', error);
      return errorResponse(res, 500, '获取单位列表失败', error);
    }
  });
};