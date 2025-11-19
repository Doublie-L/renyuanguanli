/**
 * @swagger
 * /api/attachments/{attachmentId}/download: 
 *   get:
 *     summary: 下载附件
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
 *         description: 成功下载文件
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       400: 
 *         description: 参数错误
 *       401: 
 *         description: 未授权
 *       404: 
 *         description: 附件不存在
 *       500: 
 *         description: 服务器错误
 */
const { errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const fs = require('fs');
const path = require('path');

module.exports = (app, db) => {
  app.get('/attachments/:attachmentId/download', verifyToken, function(req, res) {
    const attachmentId = parseInt(req.params.attachmentId);
    
    // 验证参数
    if (isNaN(attachmentId)) {
      return errorResponse(res, 400, '无效的附件ID');
    }
    
    // 查询附件信息
    const query = "SELECT a.* FROM risk_attachments a JOIN risk_warnings rw ON a.warning_id = rw.id WHERE a.id = ?";
    
    db.query(query, [attachmentId], function(err, results) {
      if (err) {
        console.error('查询附件失败:', err);
        return errorResponse(res, 500, '下载附件失败', err);
      }
      
      if (results.length === 0) {
        return errorResponse(res, 404, '附件不存在');
      }
      
      const attachment = results[0];
      const fullPath = path.join(__dirname, '../../../uploads', attachment.filePath);
      
      // 检查文件是否存在
      fs.exists(fullPath, function(exists) {
        if (!exists) {
          console.error('文件不存在:', fullPath);
          return errorResponse(res, 404, '文件不存在');
        }
        
        // 设置下载头
        res.setHeader('Content-Type', attachment.file_type || 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(attachment.file_name) + '"');
        res.setHeader('Content-Length', attachment.file_size);
        
        // 读取并发送文件
        const fileStream = fs.createReadStream(fullPath);
        
        fileStream.on('error', function(streamErr) {
          console.error('读取文件失败:', streamErr);
          return errorResponse(res, 500, '读取文件失败', streamErr);
        });
        
        fileStream.pipe(res);
      });
    });
  });
};