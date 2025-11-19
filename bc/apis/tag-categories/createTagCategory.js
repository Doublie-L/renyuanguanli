/**
 * @swagger
 * /api/tag-categories: 
 *   post:
 *     summary: 创建标签分类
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
 *               name: {type: string, required: true, minLength: 1, maxLength: 100}
 *               description: {type: string, maxLength: 255}
 *               sortOrder: {type: number, default: 0}
 *     responses:
 *       201: 
 *         description: 创建成功
 *       400: 
 *         description: 参数错误或分类名称已存在
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 权限不足
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.post('/api/tag-categories', verifyToken, checkAdminRole, (req, res) => {
    const { name, description = '', sortOrder = 0 } = req.body;
    
    // 验证必填参数
    if (!name || name.trim().length === 0) {
      return errorResponse(res, 400, '分类名称不能为空');
    }
    
    if (name.length > 100) {
      return errorResponse(res, 400, '分类名称长度不能超过100个字符');
    }
    
    if (description.length > 255) {
      return errorResponse(res, 400, '分类描述长度不能超过255个字符');
    }
    
    // 检查分类名称是否已存在
    const checkQuery = 'SELECT COUNT(*) as count FROM tag_categories WHERE name = ?';
    db.query(checkQuery, [escapeSQL(name)], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('检查分类名称失败:', checkErr);
        return errorResponse(res, 500, '创建标签分类失败', checkErr);
      }
      
      if (checkResults[0].count > 0) {
        return errorResponse(res, 400, '分类名称已存在');
      }
      
      // 插入新分类
      const insertQuery = `
        INSERT INTO tag_categories 
        (name, description, sort_order, create_time, update_time) 
        VALUES (?, ?, ?, NOW(), NOW())
      `;
      
      const values = [
        escapeSQL(name),
        escapeSQL(description),
        sortOrder
      ];
      
      db.query(insertQuery, values, (insertErr, insertResult) => {
        if (insertErr) {
          console.error('创建标签分类失败:', insertErr);
          return errorResponse(res, 500, '创建标签分类失败', insertErr);
        }
        
        const newCategory = {
          id: insertResult.insertId,
          name,
          description,
          sortOrder,
          createTime: new Date(),
          updateTime: new Date()
        };
        
        return successResponse(res, newCategory, '创建标签分类成功');
      });
    });
  });
};