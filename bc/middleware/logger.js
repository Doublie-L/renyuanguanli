/**
 * 日志中间件模块
 * 提供请求日志记录功能
 */

const fs = require('fs');
const path = require('path');
const { formatDateTime } = require('../apis/common');

// 确保日志目录存在
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * 写入日志到文件
 * @param {String} level - 日志级别
 * @param {String} message - 日志消息
 * @param {Object} data - 附加数据
 */
const writeLogToFile = (level, message, data = null) => {
  const timestamp = formatDateTime(new Date(), 'YYYY-MM-DD HH:mm:ss');
  const logEntry = `[${timestamp}] [${level}] ${message}${data ? ' ' + JSON.stringify(data) : ''}\n`;
  
  const logFileName = `app-${formatDateTime(new Date(), 'YYYY-MM-DD')}.log`;
  const logFilePath = path.join(logsDir, logFileName);
  
  fs.appendFile(logFilePath, logEntry, (err) => {
    if (err) {
      console.error('Failed to write log:', err);
    }
  });
};

/**
 * 日志记录中间件
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件函数
 */
const logger = (req, res, next) => {
  // 记录请求开始时间
  const startTime = Date.now();
  
  // 记录请求信息
  const logData = {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    userId: req.user ? req.user.id : null
  };
  
  // 打印到控制台
  console.log(`[${formatDateTime(new Date(), 'YYYY-MM-DD HH:mm:ss')}] ${req.method} ${req.originalUrl} ${req.ip}`);
  
  // 写入到日志文件
  writeLogToFile('INFO', `Request received`, logData);
  
  // 保存原始的send方法
  const originalSend = res.send;
  
  // 重写send方法以记录响应信息
  res.send = function(body) {
    // 计算请求处理时间
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    // 记录响应信息
    const responseLog = {
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      contentLength: body ? body.length : 0
    };
    
    // 根据状态码决定日志级别
    let logLevel = 'INFO';
    if (res.statusCode >= 400 && res.statusCode < 500) {
      logLevel = 'WARN';
    } else if (res.statusCode >= 500) {
      logLevel = 'ERROR';
    }
    
    // 写入响应日志
    writeLogToFile(logLevel, `Response sent`, responseLog);
    
    // 调用原始的send方法
    return originalSend.call(this, body);
  };
  
  next();
};

/**
 * 错误日志记录函数
 * @param {Error} error - 错误对象
 * @param {String} context - 错误上下文
 */
const logError = (error, context = 'Unknown') => {
  const errorData = {
    context,
    message: error.message,
    stack: error.stack,
    name: error.name
  };
  
  console.error(`[ERROR] ${context}:`, error);
  writeLogToFile('ERROR', `Error occurred in ${context}`, errorData);
};

/**
 * 信息日志记录函数
 * @param {String} message - 日志消息
 * @param {Object} data - 附加数据
 */
const logInfo = (message, data = null) => {
  console.log(`[INFO] ${message}`, data ? data : '');
  writeLogToFile('INFO', message, data);
};

/**
 * 警告日志记录函数
 * @param {String} message - 警告消息
 * @param {Object} data - 附加数据
 */
const logWarn = (message, data = null) => {
  console.warn(`[WARN] ${message}`, data ? data : '');
  writeLogToFile('WARN', message, data);
};

module.exports = {
  logger,
  logError,
  logInfo,
  logWarn
};