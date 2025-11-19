/**
 * @swagger
 * /api/tag-categories: 
 *   get:
 *     summary: 获取标签分类列表
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: 
 *         description: 成功获取标签分类列表
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/tag-categories', verifyToken, (req, res) => {
    const query = `
      SELECT id, name, description, sort_order as sortOrder, create_time as createTime, update_time as updateTime
      FROM tag_categories
      ORDER BY sort_order ASC, id ASC
    `;
    
    db.query(query, (err, results) => {
      if (err) {
        console.error('获取标签分类列表失败:', err);
        return errorResponse(res, 500, '获取标签分类列表失败', err);
      }
      
      return successResponse(res, results, '获取标签分类列表成功');
    });
  });
};