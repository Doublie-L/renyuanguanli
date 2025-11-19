/**
 * @swagger
 * /api/tags/{id}: 
 *   delete:
 *     summary: 删除标签
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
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
 *         description: 权限不足
 *       404: 
 *         description: 标签不存在
 *       409: 
 *         description: 标签已被使用，无法删除
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.delete('/tags/:id', verifyToken, checkAdminRole, (req, res) => {
    const { id } = req.params;
    
    // 验证ID
    if (!id || isNaN(parseInt(id))) {
      return errorResponse(res, 400, '无效的标签ID');
    }
    
    const tagId = parseInt(id);
    
    // 检查标签是否存在
    const checkTagQuery = 'SELECT * FROM tags WHERE id = ?';
    db.query(checkTagQuery, [tagId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('检查标签失败:', checkErr);
        return errorResponse(res, 500, '删除标签失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '标签不存在');
      }
      
      // 检查标签是否已被使用（是否在police_tags表中存在关联）
      const checkUsageQuery = 'SELECT COUNT(*) as count FROM police_tags WHERE tag_id = ?';
      db.query(checkUsageQuery, [tagId], (usageErr, usageResults) => {
        if (usageErr) {
          console.error('检查标签使用情况失败:', usageErr);
          return errorResponse(res, 500, '删除标签失败', usageErr);
        }
        
        if (usageResults[0].count > 0) {
          return errorResponse(res, 409, '标签已被使用，无法删除');
        }
        
        // 删除标签
        const deleteQuery = 'DELETE FROM tags WHERE id = ?';
        db.query(deleteQuery, [tagId], (deleteErr, deleteResult) => {
          if (deleteErr) {
            console.error('删除标签失败:', deleteErr);
            return errorResponse(res, 500, '删除标签失败', deleteErr);
          }
          
          return successResponse(res, null, '删除标签成功');
        });
      });
    });
  });
};