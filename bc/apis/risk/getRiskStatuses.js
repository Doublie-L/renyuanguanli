/**
 * @swagger
 * /api/risk-statuses: 
 *   get:
 *     summary: 获取风险状态列表
 *     tags: [风险预警]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: 
 *         description: 成功获取风险状态列表
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/risk-statuses', verifyToken, (req, res) => {
    // 使用与数据库表结构匹配的字段名
    const query = 'SELECT code, name, description, color, sort_order as sortOrder FROM risk_statuses ORDER BY sort_order ASC';
    
    db.query(query, (err, results) => {
      if (err) {
        console.error('获取风险状态列表失败:', err);
        return errorResponse(res, 500, '获取风险状态列表失败', err);
      }
      
      // 直接返回结果，因为字段名已经正确
      const formattedResults = results.map(item => ({
        code: item.code,
        name: item.name,
        description: item.description,
        color: item.color,
        sortOrder: item.sortOrder
      }));
      
      successResponse(res, formattedResults, '获取风险状态列表成功');
    });
  });
};