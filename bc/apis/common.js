/**
 * 公共工具模块
 * 提供通用的响应处理、错误处理和参数验证等功能
 */

/**
 * 成功响应函数
 * @param {Object} res - Express响应对象
 * @param {Object} data - 响应数据
 * @param {string} message - 响应消息
 */
const successResponse = (res, data = null, message = '操作成功') => {
  res.json({
    success: true,
    message,
    data
  });
};

/**
 * 错误响应函数
 * @param {Object} res - Express响应对象
 * @param {number} code - HTTP状态码
 * @param {string} message - 错误消息
 * @param {Object} error - 错误对象（可选）
 */
const errorResponse = (res, code = 500, message = '服务器内部错误', error = null) => {
  // 只在非生产环境返回详细错误信息
  const responseError = process.env.NODE_ENV !== 'production' ? error : null;
  
  res.status(code).json({
    success: false,
    message,
    error: responseError
  });
};

/**
 * 参数验证函数
 * @param {Object} params - 需要验证的参数对象
 * @param {Object} rules - 验证规则
 * @returns {Object} 验证结果 { valid: boolean, errors: Array }
 */
const validateParams = (params, rules) => {
  const errors = [];
  
  Object.keys(rules).forEach(key => {
    const value = params[key];
    const rule = rules[key];
    
    // 必填验证
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push(`${key}是必填项`);
      return;
    }
    
    // 类型验证
    if (value !== undefined && value !== null && value !== '') {
      if (rule.type === 'number' && isNaN(Number(value))) {
        errors.push(`${key}必须是数字类型`);
      } else if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${key}必须是字符串类型`);
      } else if (rule.type === 'array' && !Array.isArray(value)) {
        errors.push(`${key}必须是数组类型`);
      } else if (rule.type === 'object' && typeof value !== 'object') {
        errors.push(`${key}必须是对象类型`);
      }
    }
    
    // 长度验证
    if (rule.minLength && value && value.toString().length < rule.minLength) {
      errors.push(`${key}长度不能小于${rule.minLength}`);
    }
    
    if (rule.maxLength && value && value.toString().length > rule.maxLength) {
      errors.push(`${key}长度不能大于${rule.maxLength}`);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * SQL注入防护函数
 * @param {string} str - 需要过滤的字符串
 * @returns {string} 过滤后的字符串
 */
const escapeSQL = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/[\0\x08\x09\x1a\n\r\'\"\x14\x15\x00]/g, (char) => {
    switch (char) {
      case '\0':
        return '\\0';
      case '\x08':
        return '\\b';
      case '\x09':
        return '\\t';
      case '\x1a':
        return '\\z';
      case '\n':
        return '\\n';
      case '\r':
        return '\\r';
      case "'":
        return "''";
      case '"':
        return '\"';
      case '\x14':
        return '\\x14';
      case '\x15':
        return '\\x15';
      default:
        return char;
    }
  });
};

/**
 * 格式化日期时间
 * @param {Date} date - 日期对象
 * @param {string} format - 格式化字符串
 * @returns {string} 格式化后的日期字符串
 */
const formatDateTime = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  if (!date || !(date instanceof Date)) return '';
  
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
};

/**
 * 分页参数处理
 * @param {Object} query - Express查询参数
 * @returns {Object} 处理后的分页参数
 */
const handlePagination = (query) => {
  const page = parseInt(query.page) || 1;
  const pageSize = parseInt(query.pageSize) || 10;
  const offset = (page - 1) * pageSize;
  
  return {
    page,
    pageSize,
    offset
  };
};

module.exports = {
  successResponse,
  errorResponse,
  validateParams,
  escapeSQL,
  formatDateTime,
  handlePagination
};