/**
 * @swagger
 * /api/tag-categories/{id}: 
 *   delete:
 *     summary: 删除标签分类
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
 *         description: 分类不存在
 *       409: 
 *         description: 分类下存在标签，无法删除
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.delete('/tag-categories/:id', verifyToken, checkAdminRole, (req, res) => {
    const { id } = req.params;
    
    // 验证ID
    if (!id || isNaN(parseInt(id))) {
      return errorResponse(res, 400, '无效的分类ID');
    }
    
    const categoryId = parseInt(id);
    
    // 检查分类是否存在
    const checkCategoryQuery = 'SELECT * FROM tag_categories WHERE id = ?';
    db.query(checkCategoryQuery, [categoryId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('检查分类失败:', checkErr);
        return errorResponse(res, 500, '删除标签分类失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '标签分类不存在');
      }
      
      // 检查分类下是否存在标签
      const checkTagsQuery = 'SELECT COUNT(*) as count FROM tags WHERE category_id = ?';
      db.query(checkTagsQuery, [categoryId], (tagsErr, tagsResults) => {
        if (tagsErr) {
          console.error('检查分类下标签失败:', tagsErr);
          return errorResponse(res, 500, '删除标签分类失败', tagsErr);
        }
        
        if (tagsResults[0].count > 0) {
          return errorResponse(res, 409, '分类下存在标签，无法删除');
        }
        
        // 删除分类
        const deleteQuery = 'DELETE FROM tag_categories WHERE id = ?';
        db.query(deleteQuery, [categoryId], (deleteErr, deleteResult) => {
          if (deleteErr) {
            console.error('删除标签分类失败:', deleteErr);
            return errorResponse(res, 500, '删除标签分类失败', deleteErr);
          }
          
          return successResponse(res, null, '删除标签分类成功');
        });
      });
    });
  });
};