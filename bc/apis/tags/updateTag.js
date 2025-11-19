/**
 * @swagger
 * /api/tags/{id}: 
 *   put:
 *     summary: 更新标签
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
 *               color: {type: string, pattern: '^#[0-9A-Fa-f]{6}$'}
 *               description: {type: string}
 *               categoryId: {type: integer}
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
 *         description: 标签不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.put('/tags/:id', verifyToken, checkAdminRole, (req, res) => {
    const { id } = req.params;
    const { name, color, description, categoryId, sortOrder } = req.body;
    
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
        return errorResponse(res, 500, '更新标签失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '标签不存在');
      }
      
      // 如果更新分类，检查分类是否存在
      if (categoryId !== undefined) {
        if (isNaN(parseInt(categoryId))) {
          return errorResponse(res, 400, '无效的分类ID');
        }
        
        const checkCategoryQuery = 'SELECT * FROM tag_categories WHERE id = ?';
        db.query(checkCategoryQuery, [parseInt(categoryId)], (categoryErr, categoryResults) => {
          if (categoryErr) {
            console.error('检查分类失败:', categoryErr);
            return errorResponse(res, 500, '更新标签失败', categoryErr);
          }
          
          if (categoryResults.length === 0) {
            return errorResponse(res, 404, '标签分类不存在');
          }
          
          proceedWithUpdate();
        });
        return;
      }
      
      // 如果更新名称，检查名称是否重复
      if (name !== undefined) {
        const nameCheckQuery = 'SELECT COUNT(*) as count FROM tags WHERE name = ? AND id != ?';
        db.query(nameCheckQuery, [escapeSQL(name), tagId], (nameCheckErr, nameCheckResults) => {
          if (nameCheckErr) {
            console.error('检查标签名称失败:', nameCheckErr);
            return errorResponse(res, 500, '更新标签失败', nameCheckErr);
          }
          
          if (nameCheckResults[0].count > 0) {
            return errorResponse(res, 400, '标签名称已存在');
          }
          
          proceedWithUpdate();
        });
        return;
      }
      
      proceedWithUpdate();
      
      function proceedWithUpdate() {
        // 构建更新字段
        const updateFields = [];
        const values = [];
        
        if (name !== undefined) {
          if (name.trim().length === 0) {
            return errorResponse(res, 400, '标签名称不能为空');
          }
          if (name.length > 100) {
            return errorResponse(res, 400, '标签名称长度不能超过100个字符');
          }
          updateFields.push('name = ?');
          values.push(escapeSQL(name));
        }
        
        if (color !== undefined) {
          if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
            return errorResponse(res, 400, '无效的颜色格式，请使用#开头的6位十六进制颜色');
          }
          updateFields.push('color = ?');
          values.push(color);
        }
        
        if (description !== undefined) {
          updateFields.push('description = ?');
          values.push(escapeSQL(description));
        }
        
        if (categoryId !== undefined) {
          updateFields.push('category_id = ?');
          values.push(parseInt(categoryId));
        }
        
        if (sortOrder !== undefined) {
          updateFields.push('sort_order = ?');
          values.push(parseInt(sortOrder));
        }
        
        // 如果没有要更新的字段
        if (updateFields.length === 0) {
          // 获取完整的标签信息
          const fullTagQuery = `
            SELECT t.id, t.name, t.color, t.description, t.category_id as categoryId, 
                   t.sort_order as sortOrder, t.create_time as createTime, t.update_time as updateTime,
                   tc.name as categoryName
            FROM tags t
            LEFT JOIN tag_categories tc ON t.category_id = tc.id
            WHERE t.id = ?
          `;
          db.query(fullTagQuery, [tagId], (fullErr, fullResults) => {
            if (fullErr) {
              console.error('获取标签信息失败:', fullErr);
              return errorResponse(res, 500, '获取标签信息失败', fullErr);
            }
            return successResponse(res, fullResults[0], '标签未变更');
          });
          return;
        }
        
        updateFields.push('update_time = NOW()');
        values.push(tagId);
        
        const updateQuery = `
          UPDATE tags 
          SET ${updateFields.join(', ')}
          WHERE id = ?
        `;
        
        db.query(updateQuery, values, (updateErr, updateResult) => {
          if (updateErr) {
            console.error('更新标签失败:', updateErr);
            return errorResponse(res, 500, '更新标签失败', updateErr);
          }
          
          // 获取更新后的标签信息
          const fullTagQuery = `
            SELECT t.id, t.name, t.color, t.description, t.category_id as categoryId, 
                   t.sort_order as sortOrder, t.create_time as createTime, t.update_time as updateTime,
                   tc.name as categoryName
            FROM tags t
            LEFT JOIN tag_categories tc ON t.category_id = tc.id
            WHERE t.id = ?
          `;
          db.query(fullTagQuery, [tagId], (fullErr, fullResults) => {
            if (fullErr) {
              console.error('获取更新后标签失败:', fullErr);
              return errorResponse(res, 500, '获取更新后标签失败', fullErr);
            }
            
            return successResponse(res, fullResults[0], '更新标签成功');
          });
        });
      }
    });
  });
};