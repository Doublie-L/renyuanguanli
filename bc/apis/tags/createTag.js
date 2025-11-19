/**
 * @swagger
 * /api/tags: 
 *   post:
 *     summary: 创建标签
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
 *               color: {type: string, required: true, pattern: '^#[0-9A-Fa-f]{6}$'}
 *               description: {type: string}
 *               categoryId: {type: integer, required: true}
 *               sortOrder: {type: number, default: 0}
 *     responses:
 *       201: 
 *         description: 创建成功
 *       400: 
 *         description: 参数错误或标签名称已存在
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
  app.post('/tags', verifyToken, checkAdminRole, (req, res) => {
    const { name, color, description = '', categoryId, sortOrder = 0 } = req.body;
    
    // 验证必填参数
    if (!name || name.trim().length === 0) {
      return errorResponse(res, 400, '标签名称不能为空');
    }
    
    if (name.length > 100) {
      return errorResponse(res, 400, '标签名称长度不能超过100个字符');
    }
    
    if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
      return errorResponse(res, 400, '无效的颜色格式，请使用#开头的6位十六进制颜色');
    }
    
    if (!categoryId || isNaN(parseInt(categoryId))) {
      return errorResponse(res, 400, '无效的分类ID');
    }
    
    // 检查分类是否存在
    const checkCategoryQuery = 'SELECT * FROM tag_categories WHERE id = ?';
    db.query(checkCategoryQuery, [parseInt(categoryId)], (categoryErr, categoryResults) => {
      if (categoryErr) {
        console.error('检查分类失败:', categoryErr);
        return errorResponse(res, 500, '创建标签失败', categoryErr);
      }
      
      if (categoryResults.length === 0) {
        return errorResponse(res, 404, '标签分类不存在');
      }
      
      // 检查标签名称是否已存在
      const checkQuery = 'SELECT COUNT(*) as count FROM tags WHERE name = ?';
      db.query(checkQuery, [escapeSQL(name)], (checkErr, checkResults) => {
        if (checkErr) {
          console.error('检查标签名称失败:', checkErr);
          return errorResponse(res, 500, '创建标签失败', checkErr);
        }
        
        if (checkResults[0].count > 0) {
          return errorResponse(res, 400, '标签名称已存在');
        }
        
        // 插入新标签
        const insertQuery = `
          INSERT INTO tags 
          (name, color, description, category_id, sort_order, create_time, update_time) 
          VALUES (?, ?, ?, ?, ?, NOW(), NOW())
        `;
        
        const values = [
          escapeSQL(name),
          color,
          escapeSQL(description),
          parseInt(categoryId),
          sortOrder
        ];
        
        db.query(insertQuery, values, (insertErr, insertResult) => {
          if (insertErr) {
            console.error('创建标签失败:', insertErr);
            return errorResponse(res, 500, '创建标签失败', insertErr);
          }
          
          const newTag = {
            id: insertResult.insertId,
            name,
            color,
            description,
            categoryId: parseInt(categoryId),
            categoryName: categoryResults[0].name,
            sortOrder,
            createTime: new Date(),
            updateTime: new Date()
          };
          
          return successResponse(res, newTag, '创建标签成功');
        });
      });
    });
  });
};