/**
 * @swagger
 * /api/risk-warnings/{warningId}/attachments: 
 *   post:
 *     summary: 上传附件
 *     tags: [附件管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: warningId
 *         in: path
 *         type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: 
 *                 type: string
 *                 format: binary
 *                 required: true
 *               description: 
 *                 type: string
 *     responses:
 *       201: 
 *         description: 上传成功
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
const fs = require('fs');
const path = require('path');

module.exports = (app, db) => {
  app.post('/risk-warnings/:warningId/attachments', verifyToken, checkRiskPermission, (req, res) => {
    const warningId = parseInt(req.params.warningId);
    const userId = req.user.userId;
    
    // 验证参数
    if (isNaN(warningId)) {
      return errorResponse(res, 400, '无效的预警ID');
    }
    
    // 检查预警是否存在
    const checkQuery = 'SELECT id FROM risk_warnings WHERE id = ?';
    db.query(checkQuery, [warningId], (checkErr, checkResults) => {
      if (checkErr) {
        console.error('查询预警失败:', checkErr);
        return errorResponse(res, 500, '上传附件失败', checkErr);
      }
      
      if (checkResults.length === 0) {
        return errorResponse(res, 404, '预警不存在');
      }
      
      // 使用上传处理器处理文件上传
      const uploadHandler = require('../../../upload-handler');
      uploadHandler.handleUpload(req, res, {
        allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'],
        maxFileSize: 10 * 1024 * 1024, // 10MB
        uploadDir: path.join(__dirname, '../../../uploads'),
        onSuccess: (fileInfo) => {
          // 保存附件信息到数据库
          const insertQuery = `
            INSERT INTO risk_attachments 
            (warning_id, file_name, file_path, file_size, file_type, uploader_id, upload_time) 
            VALUES (?, ?, ?, ?, ?, ?, NOW())
          `;
          
          const values = [
            warningId,
            fileInfo.originalName,
            fileInfo.filePath,
            fileInfo.fileSize,
            fileInfo.fileType,
            userId
          ];
          
          db.query(insertQuery, values, (insertErr, insertResult) => {
            if (insertErr) {
              // 删除已上传的文件
              if (fileInfo.fullPath) {
                fs.unlink(fileInfo.fullPath, (unlinkErr) => {
                  if (unlinkErr) console.error('删除文件失败:', unlinkErr);
                });
              }
              
              console.error('保存附件信息失败:', insertErr);
              return errorResponse(res, 500, '上传附件失败', insertErr);
            }
            
            const attachment = {
              attachmentId: insertResult.insertId,
              warningId,
              fileName: fileInfo.fileName,
              originalName: fileInfo.originalName,
              fileSize: fileInfo.fileSize,
              fileType: fileInfo.fileType,
              description: req.body.description,
              createdBy: userId
            };
            
            successResponse(res, attachment, '上传附件成功', 201);
          });
        },
        onError: (error) => {
          return errorResponse(res, error.status || 400, error.message || '文件上传失败');
        }
      });
    });
  });
};