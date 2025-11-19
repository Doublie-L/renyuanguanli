/**
 * @swagger
 * /api/attachments/{attachmentId}: 
 *   delete:
 *     summary: 删除附件
 *     tags: [附件管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: attachmentId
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
 *       404: 
 *         description: 附件不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkRiskPermission = require('../../middleware/permission').checkRiskPermission;
const fs = require('fs');
const path = require('path');

module.exports = (app, db) => {
  app.delete('/attachments/:attachmentId', verifyToken, checkRiskPermission, (req, res) => {
    const attachmentId = parseInt(req.params.attachmentId);
    
    // 验证参数
    if (isNaN(attachmentId)) {
      return errorResponse(res, 400, '无效的附件ID');
    }
    
    // 查询附件信息
    const query = `
      SELECT a.*
      FROM risk_attachments a
      JOIN risk_warnings rw ON a.warning_id = rw.id
      WHERE a.id = ?
    `;
    
    db.query(query, [attachmentId], (err, results) => {
      if (err) {
        console.error('查询附件失败:', err);
        return errorResponse(res, 500, '删除附件失败', err);
      }
      
      if (results.length === 0) {
        return errorResponse(res, 404, '附件不存在');
      }
      
      const attachment = results[0];
      const fullPath = path.join(__dirname, '../../../uploads', attachment.file_path);
      
      // 开始事务
      db.beginTransaction((beginErr) => {
        if (beginErr) {
          console.error('开始事务失败:', beginErr);
          return errorResponse(res, 500, '删除附件失败', beginErr);
        }
        
        // 1. 从数据库删除记录
        const deleteQuery = 'DELETE FROM risk_attachments WHERE id = ?';
        db.query(deleteQuery, [attachmentId], (deleteErr, deleteResult) => {
          if (deleteErr) {
            return db.rollback(() => {
              console.error('删除附件记录失败:', deleteErr);
              return errorResponse(res, 500, '删除附件失败', deleteErr);
            });
          }
          
          if (deleteResult.affectedRows === 0) {
            return db.rollback(() => {
              return errorResponse(res, 404, '附件不存在');
            });
          }
          
          // 2. 删除文件
          fs.unlink(fullPath, (unlinkErr) => {
            // 文件删除失败不回滚数据库操作，记录日志即可
            if (unlinkErr) {
              console.error('删除文件失败:', unlinkErr);
            }
            
            // 提交事务
            db.commit((commitErr) => {
              if (commitErr) {
                console.error('提交事务失败:', commitErr);
                return errorResponse(res, 500, '删除附件失败', commitErr);
              }
              
              successResponse(res, null, '删除附件成功');
            });
          });
        });
      });
    });
  });
};