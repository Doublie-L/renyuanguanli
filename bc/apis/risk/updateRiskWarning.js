/**
 * @swagger
 * /api/risk-warnings/{id}: 
 *   put:
 *     summary: 更新风险预警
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
 *               title: {type: string}
 *               description: {type: string}
 *               riskLevel: {type: string}
 *               relatedPerson: {type: string}
 *               relatedPhone: {type: string}
 *               address: {type: string}
 *               latitude: {type: number}
 *               longitude: {type: number}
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
const { successResponse, errorResponse, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkRiskPermission = require('../../middleware/permission').checkRiskPermission;

module.exports = (app, db) => {
  app.put('/risk-warnings/:id', verifyToken, checkRiskPermission, (req, res) => {
    const warningId = parseInt(req.params.id);
    const updateData = req.body;
    
    // 验证参数
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 检查预警是否存在
    const checkQuery = 'SELECT * FROM risk_warnings WHERE warningId = ?';
    db.query(checkQuery, [warningId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询预警失败:', checkErr);
        return errorResponse(res, 500, '更新预警失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 构建更新语句
      const updateFields = [];
      const updateValues = [];
      
      if (updateData.title !== undefined) {
        updateFields.push('title = ?');
        updateValues.push(escapeSQL(updateData.title));
      }
      if (updateData.description !== undefined) {
        updateFields.push('description = ?');
        updateValues.push(escapeSQL(updateData.description));
      }
      if (updateData.riskLevel !== undefined) {
        updateFields.push('riskLevel = ?');
        updateValues.push(updateData.riskLevel);
      }
      if (updateData.relatedPerson !== undefined) {
        updateFields.push('relatedPerson = ?');
        updateValues.push(escapeSQL(updateData.relatedPerson));
      }
      if (updateData.relatedPhone !== undefined) {
        updateFields.push('relatedPhone = ?');
        updateValues.push(escapeSQL(updateData.relatedPhone));
      }
      if (updateData.address !== undefined) {
        updateFields.push('address = ?');
        updateValues.push(escapeSQL(updateData.address));
      }
      if (updateData.latitude !== undefined) {
        updateFields.push('latitude = ?');
        updateValues.push(updateData.latitude);
      }
      if (updateData.longitude !== undefined) {
        updateFields.push('longitude = ?');
        updateValues.push(updateData.longitude);
      }
      
      if (updateFields.length === 0) {
        return errorResponse(res, 400, '未提供更新内容');
      }
      
      updateFields.push('updated_at = NOW()');
      updateValues.push(warningId);
      
      const query = `UPDATE risk_warnings SET ${updateFields.join(', ')} WHERE warningId = ?`;
      
      db.query(query, updateValues, (updateErr, updateResult) => {
        if (updateErr) {
          console.error('更新预警失败:', updateErr);
          return errorResponse(res, 500, '更新预警失败', updateErr);
        }
        
        successResponse(res, null, '更新风险预警成功');
      });
    });
  });
};