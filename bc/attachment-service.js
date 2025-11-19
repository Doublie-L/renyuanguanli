// 附件服务模块

/**
 * 创建附件服务实例
 * @param {Object} pool - 数据库连接池
 * @returns {Object} - 附件服务对象
 */
module.exports = function(pool) {
  return {
    /**
     * 保存附件信息到数据库
     * @param {Object} attachmentData - 附件数据
     * @returns {Promise} - 保存结果
     */
    saveAttachment: function(attachmentData) {
      return new Promise((resolve, reject) => {
        const { warning_id, file_name, file_path, file_size, file_type, uploader_id } = attachmentData;
        
        const query = `
          INSERT INTO risk_attachments 
          (warning_id, file_name, file_path, file_size, file_type, uploader_id, upload_time)
          VALUES (?, ?, ?, ?, ?, ?, NOW())
        `;
        
        pool.execute(query, [warning_id, file_name, file_path, file_size, file_type, uploader_id], (error, results) => {
          if (error) {
            reject(error);
          } else {
            resolve({ id: results.insertId, ...attachmentData });
          }
        });
      });
    },
    
    /**
     * 根据预警ID获取附件列表
     * @param {number} warningId - 预警ID
     * @returns {Promise} - 附件列表
     */
    getAttachmentsByWarning: function(warningId) {
      return new Promise((resolve, reject) => {
        const query = `
          SELECT * FROM risk_attachments 
          WHERE warning_id = ? 
          ORDER BY upload_time DESC
        `;
        
        pool.execute(query, [warningId], (error, results) => {
          if (error) {
            reject(error);
          } else {
            resolve(results);
          }
        });
      });
    },
    
    /**
     * 根据附件ID获取附件信息
     * @param {number} attachmentId - 附件ID
     * @returns {Promise} - 附件信息
     */
    getAttachmentById: function(attachmentId) {
      return new Promise((resolve, reject) => {
        const query = `
          SELECT * FROM risk_attachments 
          WHERE id = ?
        `;
        
        pool.execute(query, [attachmentId], (error, results) => {
          if (error) {
            reject(error);
          } else if (results.length === 0) {
            reject(new Error('附件不存在'));
          } else {
            resolve(results[0]);
          }
        });
      });
    },
    
    /**
     * 删除附件
     * @param {number} attachmentId - 附件ID
     * @returns {Promise} - 删除结果
     */
    deleteAttachment: function(attachmentId) {
      return new Promise((resolve, reject) => {
        const query = `DELETE FROM risk_attachments WHERE id = ?`;
        
        pool.execute(query, [attachmentId], (error, results) => {
          if (error) {
            reject(error);
          } else if (results.affectedRows === 0) {
            reject(new Error('附件不存在或已被删除'));
          } else {
            resolve({ success: true });
          }
        });
      });
    }
  };
};