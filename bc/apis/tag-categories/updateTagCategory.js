/**
 * @swagger
 * /api/tag-categories/{id}: 
 *   put:
 *     summary: 更新标签分类
 *     tags: [标签管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: 
 *           schema:
 *             type: object
 *             properties:
 *               name: {type: string, minLength: 1, maxLength: 100}
 *               description: {type: string, maxLength: 255}
 *               sortOrder: {type: number}
 *     responses:
 *       200: 
 *         description: 更新成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 权限不足
 *       404: 
 *         description: 分类不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.put('/tag-categories/:id', verifyToken, checkAdminRole, (req, res) => {
    const { id } = req.params;
    const { name, description, sortOrder } = req.body;
    
    // 验证ID
    if (!id || isNaN(parseInt(id))) {
      return errorResponse(res, 400, '无效的分类ID');
    }
    
    // 检查分类是否存在
    const checkQuery = 'SELECT * FROM tag_categories WHERE id = ?';
    db.query(checkQuery, [parseInt(id)], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('检查分类失败:', checkErr);
        return errorResponse(res, 500, '更新标签分类失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '标签分类不存在');
      }
      
      // 构建更新字段
      const updateFields = [];
      const values = [];
      
      if (name !== undefined) {
        if (name.trim().length === 0) {
          return errorResponse(res, 400, '分类名称不能为空');
        }
        if (name.length > 100) {
          return errorResponse(res, 400, '分类名称长度不能超过100个字符');
        }
        // 检查新名称是否与其他分类重复
        const nameCheckQuery = 'SELECT COUNT(*) as count FROM tag_categories WHERE name = ? AND id != ?';
        db.query(nameCheckQuery, [escapeSQL(name), parseInt(id)], (nameCheckErr, nameCheckResults) => {
          if (nameCheckErr) {
            console.error('检查分类名称失败:', nameCheckErr);
            return errorResponse(res, 500, '更新标签分类失败', nameCheckErr);
          }
          
          if (nameCheckResults[0].count > 0) {
            return errorResponse(res, 400, '分类名称已存在');
          }
          
          proceedWithUpdate();
        });
        return;
      }
      
      proceedWithUpdate();
      
      function proceedWithUpdate() {
        if (name !== undefined) {
          updateFields.push('name = ?');
          values.push(escapeSQL(name));
        }
        
        if (description !== undefined) {
          if (description.length > 255) {
            return errorResponse(res, 400, '分类描述长度不能超过255个字符');
          }
          updateFields.push('description = ?');
          values.push(escapeSQL(description));
        }
        
        if (sortOrder !== undefined) {
          updateFields.push('sort_order = ?');
          values.push(parseInt(sortOrder));
        }
        
        // 如果没有要更新的字段
        if (updateFields.length === 0) {
          return successResponse(res, checkResults[0], '标签分类未变更');
        }
        
        updateFields.push('update_time = NOW()');
        values.push(parseInt(id));
        
        const updateQuery = `
          UPDATE tag_categories 
          SET ${updateFields.join(', ')}
          WHERE id = ?
        `;
        
        db.query(updateQuery, values, (updateErr, updateResult) => {
          if (updateErr) {
            console.error('更新标签分类失败:', updateErr);
            return errorResponse(res, 500, '更新标签分类失败', updateErr);
          }
          
          // 获取更新后的数据
          db.query(checkQuery, [parseInt(id)], (getErr, getResults) => {
            if (getErr) {
              console.error('获取更新后分类失败:', getErr);
              return errorResponse(res, 500, '获取更新后分类失败', getErr);
            }
            
            return successResponse(res, getResults[0], '更新标签分类成功');
          });
        });
      }
    });
  });
};