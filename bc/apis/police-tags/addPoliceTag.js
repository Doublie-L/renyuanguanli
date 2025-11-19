/**
 * @swagger
 * /api/police-tags: 
 *   post:
 *     summary: 为民警添加标签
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
 *               remark: {type: string}
 *     responses:
 *       201: 
 *         description: 添加成功
 *       400: 
 *         description: 参数错误或标签已存在
 *       401: 
 *         description: 未授权
 *       403: 
 *         description: 权限不足
 *       404: 
 *         description: 民警或标签不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.post('/police-tags', verifyToken, checkAdminRole, (req, res) => {
    const { policeId, tagId, remark = '' } = req.body;
    const createBy = req.user.id;
    
    // 验证必填参数
    if (!policeId || isNaN(parseInt(policeId))) {
      return errorResponse(res, 400, '无效的民警ID');
    }
    
    if (!tagId || isNaN(parseInt(tagId))) {
      return errorResponse(res, 400, '无效的标签ID');
    }
    
    const policeIdInt = parseInt(policeId);
    const tagIdInt = parseInt(tagId);
    
    // 检查民警是否存在
    const checkPoliceQuery = 'SELECT * FROM police_officers WHERE id = ?';
    db.query(checkPoliceQuery, [policeIdInt], (policeErr, policeResults) => {
      if (policeErr) {
        console.error('检查民警失败:', policeErr);
        return errorResponse(res, 500, '添加标签失败', policeErr);
      }
      
      if (policeResults.length === 0) {
        return errorResponse(res, 404, '民警不存在');
      }
      
      // 检查标签是否存在
      const checkTagQuery = 'SELECT * FROM tags WHERE id = ?';
      db.query(checkTagQuery, [tagIdInt], (tagErr, tagResults) => {
        if (tagErr) {
          console.error('检查标签失败:', tagErr);
          return errorResponse(res, 500, '添加标签失败', tagErr);
        }
        
        if (tagResults.length === 0) {
          return errorResponse(res, 404, '标签不存在');
        }
        
        // 检查是否已存在关联
        const checkRelationQuery = 'SELECT COUNT(*) as count FROM police_tags WHERE police_id = ? AND tag_id = ?';
        db.query(checkRelationQuery, [policeIdInt, tagIdInt], (relationErr, relationResults) => {
          if (relationErr) {
            console.error('检查关联失败:', relationErr);
            return errorResponse(res, 500, '添加标签失败', relationErr);
          }
          
          if (relationResults[0].count > 0) {
            return errorResponse(res, 400, '该标签已添加给此民警');
          }
          
          // 创建关联
          const insertQuery = `
            INSERT INTO police_tags 
            (police_id, tag_id, create_by, create_time, remark) 
            VALUES (?, ?, ?, NOW(), ?)
          `;
          
          const values = [
            policeIdInt,
            tagIdInt,
            createBy,
            escapeSQL(remark)
          ];
          
          db.query(insertQuery, values, (insertErr, insertResult) => {
            if (insertErr) {
              console.error('添加标签失败:', insertErr);
              return errorResponse(res, 500, '添加标签失败', insertErr);
            }
            
            const newRelation = {
              id: insertResult.insertId,
              policeId: policeIdInt,
              tagId: tagIdInt,
              createBy,
              createTime: new Date(),
              remark
            };
            
            return successResponse(res, newRelation, '为民警添加标签成功');
          });
        });
      });
    });
  });
};