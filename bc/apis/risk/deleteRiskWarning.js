/**
 * @swagger
 * /api/risk-warnings/{id}: 
 *   delete:
 *     summary: 删除风险预警
 *     tags: [风险预警]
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
 *         description: 无权限删除
 *       404: 
 *         description: 预警不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkRiskPermission = require('../../middleware/permission').checkRiskPermission;

module.exports = (app, db) => {
  app.delete('/risk-warnings/:id', verifyToken, checkRiskPermission, (req, res) => {
    const warningId = parseInt(req.params.id);
    
    // 验证参数
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 检查预警是否存在
    const checkQuery = 'SELECT * FROM risk_warnings WHERE warningId = ?';
    db.query(checkQuery, [warningId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询预警失败:', checkErr);
        return errorResponse(res, 500, '删除预警失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 开始事务
      db.beginTransaction((beginErr) => {
        if (beginErr) {
          console.error('开始事务失败:', beginErr);
          return errorResponse(res, 500, '删除预警失败', beginErr);
        }
        
        // 1. 删除相关附件
        const deleteAttachmentsQuery = 'DELETE FROM attachments WHERE warningId = ?';
        db.query(deleteAttachmentsQuery, [warningId], (attachmentErr) => {
          if (attachmentErr) {
            return db.rollback(() => {
              console.error('删除附件失败:', attachmentErr);
              return errorResponse(res, 500, '删除预警失败', attachmentErr);
            });
          }
          
          // 2. 删除状态历史记录
          const deleteHistoryQuery = 'DELETE FROM risk_status_history WHERE warningId = ?';
          db.query(deleteHistoryQuery, [warningId], (historyErr) => {
            if (historyErr) {
              return db.rollback(() => {
                console.error('删除状态历史失败:', historyErr);
                return errorResponse(res, 500, '删除预警失败', historyErr);
              });
            }
            
            // 3. 删除预警
            const deleteWarningQuery = 'DELETE FROM risk_warnings WHERE warningId = ?';
            db.query(deleteWarningQuery, [warningId], (warningErr, warningResult) => {
              if (warningErr) {
                return db.rollback(() => {
                  console.error('删除预警失败:', warningErr);
                  return errorResponse(res, 500, '删除预警失败', warningErr);
                });
              }
              
              if (warningResult.affectedRows === 0) {
                return db.rollback(() => {
                  return errorResponse(res, 404, '预警不存在');
                });
              }
              
              // 提交事务
              db.commit((commitErr) => {
                if (commitErr) {
                  return db.rollback(() => {
                    console.error('提交事务失败:', commitErr);
                    return errorResponse(res, 500, '删除预警失败', commitErr);
                  });
                }
                
                successResponse(res, null, '删除风险预警成功');
              });
            });
          });
        });
      });
    });
  });
};