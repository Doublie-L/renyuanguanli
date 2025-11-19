// 文件上传处理模块
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 文件上传配置
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // 确保uploads目录存在
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // 生成安全的文件名
    const safeFilename = generateSafeFilename(file.originalname);
    const timestamp = Date.now();
    cb(null, `${timestamp}-${safeFilename}`);
  }
});

// 文件上传中间件
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 限制文件大小为10MB
  },
  fileFilter: function (req, file, cb) {
    // 验证文件扩展名
    if (validateFileExtension(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型'), false);
    }
  }
});

// 创建上传路径
function createUploadPath(subPath = '') {
  const basePath = path.join(__dirname, 'uploads');
  const fullPath = path.join(basePath, subPath);
  
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
  
  return fullPath;
}

// 验证文件扩展名
function validateFileExtension(filename) {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx'];
  const extension = path.extname(filename).toLowerCase();
  return allowedExtensions.includes(extension);
}

// 验证文件内容
function validateFileContent(fileBuffer) {
  // 这里可以添加文件内容验证逻辑
  // 例如检查文件头、文件格式等
  return true;
}

// 生成安全的文件名
function generateSafeFilename(originalFilename) {
  // 移除特殊字符，只保留字母、数字、下划线和点号
  const safeName = originalFilename.replace(/[^a-zA-Z0-9_\.]/g, '_');
  return safeName;
}

module.exports = {
  upload,
  createUploadPath,
  validateFileExtension,
  validateFileContent,
  generateSafeFilename
};