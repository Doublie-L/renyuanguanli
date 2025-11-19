/**
 * @swagger
 * /api/risk-warnings/{warningId}/status-history: 
 *   get:
 *     summary: 获取预警状态历史记录
 *     tags: [风险预警]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: warningId
 *         in: path
 *         type: integer
 *         required: true
 *     responses:
 *       200: 
 *         description: 成功获取状态历史
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       404: 
 *         description: 预警不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/risk-warnings/:warningId/status-history', verifyToken, (req, res) => {
    const warningId = parseInt(req.params.warningId);
    
    // 验证参数
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 检查预警是否存在
    const checkQuery = 'SELECT id FROM risk_warnings WHERE id = ?';
    db.query(checkQuery, [warningId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询预警失败:', checkErr);
        return errorResponse(res, 500, '获取状态历史失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 查询状态历史记录
      const historyQuery = `
        SELECT rsh.*, 
               u.username as changedByUser,
               rs.name as statusName
        FROM risk_status_history rsh
        LEFT JOIN users u ON rsh.operator_id = u.id
        LEFT JOIN risk_statuses rs ON rsh.new_status = rs.code
        WHERE rsh.warning_id = ?
        ORDER BY rsh.operate_time DESC
      `;
      
      db.query(historyQuery, [warningId], (historyErr, historyResults) => {
        if (historyErr) {
          console.error('获取状态历史失败:', historyErr);
          return errorResponse(res, 500, '获取状态历史失败', historyErr);
        }
        
        successResponse(res, historyResults, '获取预警状态历史成功');
      });
    });
  });
};