/**
 * @swagger
 * /api/risk-warnings/{warningId}/attachments: 
 *   get:
 *     summary: 获取附件列表
 *     tags: [附件管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: warningId
 *         in: path
 *         type: integer
 *         required: true
 *     responses:
 *       200: 
 *         description: 成功获取附件列表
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
  app.get('/risk-warnings/:warningId/attachments', verifyToken, (req, res) => {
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
        return errorResponse(res, 500, '获取附件列表失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 查询附件列表
      const query = `
        SELECT a.*, 
               u.username as uploaderName
        FROM risk_attachments a
        LEFT JOIN users u ON a.uploader_id = u.id
        WHERE a.warning_id = ?
        ORDER BY a.upload_time DESC
      `;
      
      db.query(query, [warningId], (err, results) => {
        if (err) {
          console.error('获取附件列表失败:', err);
          return errorResponse(res, 500, '获取附件列表失败', err);
        }
        
        // 为每个附件添加可访问的URL信息
        const attachments = results.map(attachment => ({
          ...attachment,
          downloadUrl: `/api/attachments/${attachment.id}/download`,
          previewUrl: attachment.file_type && attachment.file_type.startsWith('image/') 
            ? `/api/attachments/${attachment.id}/preview` 
            : null
        }));
        
        successResponse(res, attachments, '获取附件列表成功');
      });
    });
  });
};