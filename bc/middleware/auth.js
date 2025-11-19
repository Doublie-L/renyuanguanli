/**
 * 认证中间件模块
 * 提供JWT令牌验证功能
 */

const jwt = require('jsonwebtoken');
const { errorResponse } = require('../apis/common');

// JWT密钥 - 实际项目中应该从环境变量中读取
const JWT_SECRET = process.env.JWT_SECRET || 'fixed-jwt-secret-key-for-development';

/**
 * 验证JWT令牌的中间件
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件函数
 */
const verifyToken = (req, res, next) => {
  try {
    // 从请求头获取Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return errorResponse(res, 401, '缺少认证令牌');
    }
    
    // 检查Bearer前缀
    if (!authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 401, '认证令牌格式错误');
    }
    
    // 提取令牌
    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return errorResponse(res, 401, '认证令牌不能为空');
    }
    
    // 验证令牌
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // 将用户信息存储在请求对象中
    req.user = decoded;
    
    // 继续处理请求
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, '认证令牌已过期');
    } else if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 401, '认证令牌无效');
    }
    
    console.error('Token verification error:', error);
    return errorResponse(res, 500, '认证过程中发生错误');
  }
};

/**
 * 验证用户角色的中间件
 * @param {Array<String>} allowedRoles - 允许的角色列表
 * @returns {Function} Express中间件函数
 */
const verifyRole = (allowedRoles) => {
  return (req, res, next) => {
    try {
      // 确保用户信息已在请求对象中
      if (!req.user) {
        return errorResponse(res, 401, '用户未认证');
      }
      
      // 检查用户角色是否在允许的角色列表中
      const userRole = req.user.role;
      
      if (!userRole || !allowedRoles.includes(userRole)) {
        return errorResponse(res, 403, '权限不足，无法访问此资源');
      }
      
      // 继续处理请求
      next();
    } catch (error) {
      console.error('Role verification error:', error);
      return errorResponse(res, 500, '权限验证过程中发生错误');
    }
  };
};

/**
 * 生成JWT令牌
 * @param {Object} userData - 用户数据
 * @param {Number} expiresIn - 过期时间（秒）
 * @returns {String} JWT令牌
 */
const generateToken = (userData, expiresIn = 3600) => {
  return jwt.sign(userData, JWT_SECRET, { expiresIn });
};

module.exports = {
  verifyToken,
  verifyRole,
  generateToken
};