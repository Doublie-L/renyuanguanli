/**
 * @swagger
 * /api/risk-warnings: 
 *   post:
 *     summary: 创建风险预警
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
 *               title: {type: string, required: true}
 *               description: {type: string, required: true}
 *               riskLevel: {type: string, required: true}
 *               departmentId: {type: integer, required: true}
 *               warningNo: {type: string}
 *               relatedPerson: {type: string}
 *               relatedPhone: {type: string}
 *               address: {type: string}
 *               latitude: {type: number}
 *               longitude: {type: number}
 *     responses:
 *       201: 
 *         description: 创建成功
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, validateParams, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.post('/risk-warnings', verifyToken, (req, res) => {
    const userId = req.user.userId;
    const {
      title, description, riskLevel, departmentId,
      warningNo, relatedPerson, relatedPhone, address,
      latitude, longitude
    } = req.body;
    
    // 验证必填参数
    const requiredFields = ['title', 'description', 'riskLevel', 'departmentId'];
    const validationErrors = validateParams(requiredFields, req.body);
    if (validationErrors) {
      return errorResponse(res, 400, '参数验证失败', validationErrors);
    }
    
    // 生成预警编号（如果未提供）
    const generateWarningNo = async () => {
      if (warningNo) return warningNo;
      
      // 生成格式：RW + 年月日 + 4位序号
      const today = new Date();
      const dateStr = today.getFullYear() + 
                     String(today.getMonth() + 1).padStart(2, '0') + 
                     String(today.getDate()).padStart(2, '0');
      
      const query = 'SELECT MAX(warningNo) as maxNo FROM risk_warnings WHERE warningNo LIKE ?';
      const prefix = `RW${dateStr}`;
      
      return new Promise((resolve, reject) => {
        db.query(query, [`${prefix}%`], (err, results) => {
          if (err) return reject(err);
          
          let sequence = 1;
          if (results[0].maxNo) {
            const lastSequence = parseInt(results[0].maxNo.slice(-4));
            if (!isNaN(lastSequence)) {
              sequence = lastSequence + 1;
            }
          }
          
          resolve(`${prefix}${String(sequence).padStart(4, '0')}`);
        });
      });
    };
    
    generateWarningNo()
      .then(finalWarningNo => {
        // 插入风险预警
        const insertQuery = `
          INSERT INTO risk_warnings 
          (title, description, riskLevel, departmentId, warningNo, 
           relatedPerson, relatedPhone, address, latitude, longitude, 
           createdBy, status, created_at, updated_at) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())
        `;
        
        const values = [
          escapeSQL(title),
          escapeSQL(description),
          riskLevel,
          parseInt(departmentId),
          finalWarningNo,
          relatedPerson ? escapeSQL(relatedPerson) : null,
          relatedPhone ? escapeSQL(relatedPhone) : null,
          address ? escapeSQL(address) : null,
          latitude || null,
          longitude || null,
          userId
        ];
        
        db.query(insertQuery, values, (insertErr, insertResult) => {
          if (insertErr) {
            console.error('创建风险预警失败:', insertErr);
            return errorResponse(res, 500, '创建风险预警失败', insertErr);
          }
          
          // 记录状态变更历史
          const historyQuery = `
            INSERT INTO risk_status_history 
            (warningId, status, changedBy, comment, created_at) 
            VALUES (?, 'pending', ?, '创建预警', NOW())
          `;
          
          db.query(historyQuery, [insertResult.insertId, userId], (historyErr) => {
            if (historyErr) {
              console.error('记录状态历史失败:', historyErr);
            }
            
            const newWarning = {
              warningId: insertResult.insertId,
              title,
              description,
              riskLevel,
              departmentId,
              warningNo: finalWarningNo,
              status: 'pending',
              createdBy: userId
            };
            
            successResponse(res, newWarning, '创建风险预警成功', 201);
          });
        });
      })
      .catch(err => {
        console.error('生成预警编号失败:', err);
        return errorResponse(res, 500, '创建风险预警失败', err);
      });
  });
};