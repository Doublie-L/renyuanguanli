/**
 * @swagger
 * /api/risk-warnings/{id}/status: 
 *   put:
 *     summary: 更新风险预警状态
 *     tags: [风险预警]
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
 *               status: {type: string, required: true}
 *               comment: {type: string}
 *               remark: {type: string}
 *               userId: {type: integer}
 *     responses:
 *       200: 
 *         description: 更新成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       404: 
 *         description: 预警不存在
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, validateParams, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkRiskPermission = require('../../middleware/permission').checkRiskPermission;

module.exports = (app, db) => {
  // 处理函数
  const handleUpdateStatus = (req, res) => {
      const warningId = parseInt(req.params.id);
      // 优先使用请求体中的userId，如果没有则使用token中的用户ID
      const userId = req.body.userId || req.user.userId;
      // 支持remark和comment两种字段名
      const { status, remark, comment = remark || '', assigneeId } = req.body;
      
      // 验证参数
      if (isNaN(warningId)) {
        return errorResponse(res, 400, '无效的预警ID');
      }
      
      // 验证参数格式
      const rules = {
        status: { required: true, type: 'string' },
        remark: { type: 'string' },
        userId: { type: 'number' },
        assigneeId: { type: 'number' }
      };
      const validationResult = validateParams(req.body, rules);
      if (!validationResult.valid) {
        return errorResponse(res, 400, '参数验证失败', validationResult);
      }
      
      // 检查预警是否存在
      const checkQuery = 'SELECT * FROM risk_warnings WHERE id = ?';
      db.query(checkQuery, [warningId], (checkErr, checkResults) => {
        if (checkErr) {
          console.error('查询预警失败:', checkErr);
          return errorResponse(res, 500, '更新状态失败', checkErr);
        }
        
        if (checkResults.length === 0) {
          return errorResponse(res, 404, '预警不存在');
        }
        
        const warning = checkResults[0];
        
        // 如果状态未改变，直接返回
        if (warning.status === status) {
          return successResponse(res, null, '状态未改变');
        }
        
        const oldStatus = warning.status;
        
        // 1. 更新预警状态和处理人（如果提供了assigneeId）
        let updateStatusQuery;
        let updateParams;
        
        if (assigneeId !== undefined) {
          updateStatusQuery = 'UPDATE risk_warnings SET status = ?, assignee_id = ?, updated_at = NOW() WHERE id = ?';
          updateParams = [status, assigneeId, warningId];
        } else {
          updateStatusQuery = 'UPDATE risk_warnings SET status = ?, updated_at = NOW() WHERE id = ?';
          updateParams = [status, warningId];
        }
        
        db.query(updateStatusQuery, updateParams, (updateErr) => {
          if (updateErr) {
            console.error('更新状态失败:', updateErr);
            return errorResponse(res, 500, '更新状态失败', updateErr);
          }
          
          // 2. 记录状态变更历史
          const historyQuery = `
            INSERT INTO risk_status_history 
            (warning_id, old_status, new_status, operator_id, remark) 
            VALUES (?, ?, ?, ?, ?)
          `;
          
          db.query(historyQuery, [warningId, oldStatus, status, userId, escapeSQL(comment)], (historyErr) => {
            if (historyErr) {
              console.error('记录状态历史失败:', historyErr);
              return errorResponse(res, 500, '更新状态成功但记录历史失败', historyErr);
            }
            
            successResponse(res, null, '更新风险预警状态成功');
          });
        });
      });
  };
  
  // 同时支持PUT和POST方法，以兼容前端请求
  app.put('/risk-warnings/:id/status', verifyToken, checkRiskPermission, handleUpdateStatus);
  app.post('/risk-warnings/:id/status', verifyToken, checkRiskPermission, handleUpdateStatus);
};