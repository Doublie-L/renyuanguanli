/**
 * @swagger
 * /api/police-tags: 
 *   delete:
 *     summary: 移除民警的标签
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: 
 *           schema:
 *             type: object
 *             properties:
 *               policeId: {type: integer, required: true}
 *               tagId: {type: integer, required: true}
 *     responses:
 *       200: 
 *         description: 移除成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 权限不足
 *       404: 
 *         description: 关联不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.delete('/police-tags', verifyToken, checkAdminRole, (req, res) => {
    const { policeId, tagId } = req.body;
    
    // 验证必填参数
    if (!policeId || isNaN(parseInt(policeId))) {
      return errorResponse(res, 400, '无效的民警ID');
    }
    
    if (!tagId || isNaN(parseInt(tagId))) {
      return errorResponse(res, 400, '无效的标签ID');
    }
    
    const policeIdInt = parseInt(policeId);
    const tagIdInt = parseInt(tagId);
    
    // 检查关联是否存在
    const checkRelationQuery = 'SELECT * FROM police_tags WHERE police_id = ? AND tag_id = ?';
    db.query(checkRelationQuery, [policeIdInt, tagIdInt], (relationErr, relationResults) => {
      if (relationErr) {
        console.error('检查关联失败:', relationErr);
        return errorResponse(res, 500, '移除标签失败', relationErr);
      }
      
      if (relationResults.length === 0) {
        return errorResponse(res, 404, '标签关联不存在');
      }
      
      // 删除关联
      const deleteQuery = 'DELETE FROM police_tags WHERE police_id = ? AND tag_id = ?';
      db.query(deleteQuery, [policeIdInt, tagIdInt], (deleteErr, deleteResult) => {
        if (deleteErr) {
          console.error('移除标签失败:', deleteErr);
          return errorResponse(res, 500, '移除标签失败', deleteErr);
        }
        
        return successResponse(res, null, '移除民警标签成功');
      });
    });
  });
};