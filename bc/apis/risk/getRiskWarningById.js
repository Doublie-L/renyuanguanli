/**
 * @swagger
 * /api/risk-warnings/{id}: 
 *   get:
 *     summary: 获取单个预警详情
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
 *         description: 成功获取预警详情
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
  app.get('/risk-warnings/:id', verifyToken, (req, res) => {
    const warningId = parseInt(req.params.id);
    
    // 验证参数
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 查询预警详情，添加assigneeName字段
    const query = `
      SELECT rw.*, 
             d.department_name as departmentName,
             u.username as createdByUser,
             ap.name as assigneeName,
             rl.name as riskLevelName,
             rs.name as statusName
      FROM risk_warnings rw
      LEFT JOIN departments d ON rw.police_department = d.department_name
      LEFT JOIN users u ON rw.creator_id = u.id
      LEFT JOIN users assignee ON rw.assignee_id = assignee.id
      LEFT JOIN police_officers ap ON assignee.police_id = ap.id
      LEFT JOIN risk_levels rl ON rw.risk_level = rl.code
      LEFT JOIN risk_statuses rs ON rw.status = rs.code
      WHERE rw.id = ?
    `;
    
    db.query(query, [warningId], (err, results) => {
      if (err) {
        console.error('获取预警详情失败:', err);
        return errorResponse(res, 500, '获取预警详情失败', err);
      }
      
      if (results.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      const warning = results[0];
      
      // 查询相关附件数量
      const attachmentCountQuery = 'SELECT COUNT(*) as attachmentCount FROM risk_attachments WHERE warning_id = ?';
      db.query(attachmentCountQuery, [warningId], (attachmentErr, attachmentResults) => {
        if (attachmentErr) {
          console.error('查询附件数量失败:', attachmentErr);
          // 即使附件查询失败，也返回预警详情
          return successResponse(res, warning, '获取预警详情成功');
        }
        
        const warningWithAttachments = {
          ...warning,
          attachmentCount: attachmentResults?.[0]?.attachmentCount || 0
        };
        
        successResponse(res, warningWithAttachments, '获取预警详情成功');
      });
    });
  });
};