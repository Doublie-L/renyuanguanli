/**
 * 权限检查中间件模块
 * 提供细粒度的权限控制功能
 */

const { errorResponse } = require('../apis/common');

/**
 * 管理员权限检查中间件
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件函数
 */
const checkAdminRole = (req, res, next) => {
  try {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'SA')) {
      return errorResponse(res, 403, '需要管理员权限才能执行此操作');
    }
    next();
  } catch (error) {
    console.error('Admin role check error:', error);
    return errorResponse(res, 500, '权限检查过程中发生错误');
  }
};

/**
 * 用户角色检查辅助函数
 * @param {Object} user - 用户对象
 * @param {Array<String>} allowedRoles - 允许的角色列表
 * @returns {Boolean} 是否有权限
 */
const checkUserRole = (user, allowedRoles) => {
  if (!user || !user.role) {
    return false;
  }
  
  // 如果允许的角色是数组，检查用户角色是否在其中
  if (Array.isArray(allowedRoles)) {
    return allowedRoles.includes(user.role);
  }
  
  // 如果允许的角色是单个字符串，直接比较
  return user.role === allowedRoles;
};

/**
 * 部门权限检查中间件
 * 验证用户是否有权限访问指定部门的资源
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件函数
 */
const checkDepartmentPermission = (req, res, next) => {
  try {
    if (!req.user) {
      return errorResponse(res, 401, '用户未认证');
    }
    
    // 管理员可以访问所有部门
    if (req.user.role === 'admin' || req.user.role === 'SA') {
      return next();
    }
    
    // 获取请求中的部门ID
    const targetDepartmentId = req.params.departmentId || req.body.department_id || req.query.departmentId;
    
    // 如果没有指定部门ID，检查用户是否有department_id属性
    if (!targetDepartmentId && !req.user.department_id) {
      return errorResponse(res, 403, '无法确定部门权限');
    }
    
    // 普通用户只能访问自己部门的资源
    if (targetDepartmentId && targetDepartmentId !== req.user.department_id.toString()) {
      return errorResponse(res, 403, '没有权限访问其他部门的资源');
    }
    
    next();
  } catch (error) {
    console.error('Department permission check error:', error);
    return errorResponse(res, 500, '部门权限检查过程中发生错误');
  }
};

/**
 * 风险预警权限检查中间件
 * 根据用户角色和部门检查是否有权限操作风险预警
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - Express下一个中间件函数
 */
const checkRiskPermission = (req, res, next) => {
  try {
    if (!req.user) {
      return errorResponse(res, 401, '用户未认证');
    }
    
    // 管理员拥有所有权限
    if (req.user.role === 'admin' || req.user.role === 'SA') {
      return next();
    }
    
    // 根据HTTP方法判断操作类型
    const method = req.method.toLowerCase();
    
    // 查看操作通常对所有认证用户开放
    if (method === 'get') {
      // 可以在这里添加更多的查看权限控制
      return next();
    }
    
    // 编辑、删除等操作通常需要特定权限
    // 这里简单实现，实际项目中可以根据业务需求调整
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      // 检查用户是否有操作风险预警的权限
      // 例如，是否是部门负责人或指定的风险管理员
      // 或者是被分配处理该风险预警的IA用户
      if (req.user.can_manage_risk === true || 
          (req.user.role === 'IA' && req.body.userId && req.body.userId === req.user.id)) {
        return next();
      }
      
      return errorResponse(res, 403, '没有权限执行此操作');
    }
    
    next();
  } catch (error) {
    console.error('Risk permission check error:', error);
    return errorResponse(res, 500, '风险权限检查过程中发生错误');
  }
};

module.exports = {
  checkAdminRole,
  checkUserRole,
  checkDepartmentPermission,
  checkRiskPermission
};