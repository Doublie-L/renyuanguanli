/**
 * @swagger
 * /api/police-tags/{policeId}: 
 *   get:
 *     summary: 获取民警的标签列表
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: policeId
 *         in: path
 *         type: integer
 *         required: true
 *     responses:
 *       200: 
 *         description: 成功获取民警标签列表
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       404: 
 *         description: 民警不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/police-tags/:policeId', verifyToken, (req, res) => {
    const { policeId } = req.params;
    
    // 验证ID
    if (!policeId || isNaN(parseInt(policeId))) {
      return errorResponse(res, 400, '无效的民警ID');
    }
    
    const policeIdInt = parseInt(policeId);
    
    // 检查民警是否存在
    const checkPoliceQuery = 'SELECT * FROM police_officers WHERE id = ?';
    db.query(checkPoliceQuery, [policeIdInt], (policeErr, policeResults) => {
      if (policeErr) {
        console.error('检查民警失败:', policeErr);
        return errorResponse(res, 500, '获取民警标签失败', policeErr);
      }
      
      if (policeResults.length === 0) {
        return errorResponse(res, 404, '民警不存在');
      }
      
      // 获取民警的标签列表
      const query = `
        SELECT pt.id as relationId, t.id, t.name, t.color, t.description, t.category_id as categoryId,
               tc.name as categoryName, pt.create_by as createBy, pt.create_time as createTime, pt.remark
        FROM police_tags pt
        JOIN tags t ON pt.tag_id = t.id
        LEFT JOIN tag_categories tc ON t.category_id = tc.id
        WHERE pt.police_id = ?
        ORDER BY tc.sort_order ASC, t.sort_order ASC, t.id ASC
      `;
      
      db.query(query, [policeIdInt], (err, results) => {
        if (err) {
          console.error('获取民警标签列表失败:', err);
          return errorResponse(res, 500, '获取民警标签列表失败', err);
        }
        
        return successResponse(res, results, '获取民警标签列表成功');
      });
    });
  });
};