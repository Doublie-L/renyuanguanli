/**
 * @swagger
 * /api/tags: 
 *   get:
 *     summary: 获取标签列表
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: categoryId
 *         in: query
 *         type: integer
 *         description: 按分类筛选
 *     responses:
 *       200: 
 *         description: 成功获取标签列表
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/tags', verifyToken, (req, res) => {
    const { categoryId } = req.query;
    
    // 构建查询条件
    const conditions = [];
    const params = [];
    
    if (categoryId && !isNaN(parseInt(categoryId))) {
      conditions.push('t.category_id = ?');
      params.push(parseInt(categoryId));
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT t.id, t.name, t.color, t.description, t.category_id as categoryId, 
             t.sort_order as sortOrder, t.create_time as createTime, t.update_time as updateTime,
             tc.name as categoryName
      FROM tags t
      LEFT JOIN tag_categories tc ON t.category_id = tc.id
      ${whereClause}
      ORDER BY tc.sort_order ASC, t.sort_order ASC, t.id ASC
    `;
    
    db.query(query, params, (err, results) => {
      if (err) {
        console.error('获取标签列表失败:', err);
        return errorResponse(res, 500, '获取标签列表失败', err);
      }
      
      return successResponse(res, results, '获取标签列表成功');
    });
  });
};