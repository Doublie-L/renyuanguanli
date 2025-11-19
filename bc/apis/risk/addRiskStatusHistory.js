/**
 * @swagger
 * /api/risk-warnings/status-history: 
 *   post:
 *     summary: 添加预警状态历史记录
 *     tags: [风险预警]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               warningId: {type: integer, required: true}
 *               status: {type: string, required: true}
 *               comment: {type: string, required: true}
 *     responses:
 *       201: 
 *         description: 添加成功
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
  app.post('/risk-warnings/status-history', verifyToken, checkRiskPermission, (req, res) => {
    const userId = req.user.userId;
    const { warningId, status, comment } = req.body;
    
    // 验证参数
    const requiredFields = ['warningId', 'status', 'comment'];
    const validationErrors = validateParams(requiredFields, req.body);
    if (validationErrors) {
      return errorResponse(res, 400, '参数验证失败', validationErrors);
    }
    
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 检查预警是否存在
    const checkQuery = 'SELECT warningId FROM risk_warnings WHERE warningId = ?';
    db.query(checkQuery, [warningId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询预警失败:', checkErr);
        return errorResponse(res, 500, '添加状态历史失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 添加状态历史记录
      const insertQuery = `
        INSERT INTO risk_status_history 
        (warningId, status, changedBy, comment, created_at) 
        VALUES (?, ?, ?, ?, NOW())
      `;
      
      db.query(insertQuery, [warningId, status, userId, escapeSQL(comment)], (insertErr, insertResult) => {
        if (insertErr) {
          console.error('添加状态历史失败:', insertErr);
          return errorResponse(res, 500, '添加状态历史失败', insertErr);
        }
        
        // 获取新添加的记录
        const newHistoryQuery = 'SELECT * FROM risk_status_history WHERE historyId = ?';
        db.query(newHistoryQuery, [insertResult.insertId], (newErr, newResults) => {
          if (newErr) {
            console.error('获取新记录失败:', newErr);
          }
          
          successResponse(res, newResults[0] || { historyId: insertResult.insertId }, '添加状态历史成功', 201);
        });
      });
    });
  });
};