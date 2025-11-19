/**
 * @swagger
 * /api/users: 
 *   get:
 *     summary: 获取用户列表
 *     tags: [用户管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: page
 *         in: query
 *         type: integer
 *         default: 1
 *       - name: pageSize
 *         in: query
 *         type: integer
 *         default: 10
 *       - name: keyword
 *         in: query
 *         type: string
 *         description: 搜索关键词（用户名、真实姓名）
 *       - name: departmentId
 *         in: query
 *         type: integer
 *     responses:
 *       200: 
 *         description: 成功获取用户列表
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, handlePagination, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;
const checkAdminRole = require('../../middleware/permission').checkAdminRole;

module.exports = (app, db) => {
  app.get('/users', verifyToken, checkAdminRole, (req, res) => {
    const { keyword, departmentId } = req.query;
    const pagination = handlePagination(req.query);
    
    // 构建查询条件
    const conditions = [];
    const params = [];
    
    if (keyword) {
      conditions.push('(u.username LIKE ? OR p.name LIKE ?)');
      const searchKeyword = `%${escapeSQL(keyword)}%`;
      params.push(searchKeyword, searchKeyword);
    }
    
    if (departmentId) {
      conditions.push('p.department = ?');
      params.push(parseInt(departmentId));
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // 计算总数
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM users u
      LEFT JOIN police_officers p ON u.police_id = p.id
      LEFT JOIN departments d ON p.department = d.department_id
      ${whereClause}
    `;
    
    db.query(countQuery, params, (countErr, countResults) => {
      if (countErr) {
        console.error('获取用户总数失败:', countErr);
        return errorResponse(res, 500, '获取用户列表失败', countErr);
      }
      
      const total = countResults[0].total;
      
      // 查询用户列表
      const usersQuery = `
        SELECT u.id as userId, u.username, p.name as realName, u.role, u.status,
               d.department_id as departmentId, d.department_name as departmentName,
               CAST(p.personnel_type AS SIGNED) as personnelType,
               u.created_at, u.updated_at
        FROM users u
        LEFT JOIN police_officers p ON u.police_id = p.id
        LEFT JOIN departments d ON p.department = d.department_id
        ${whereClause}
        ORDER BY u.id DESC
        LIMIT ? OFFSET ?
      `;
      
      const usersParams = [...params, pagination.pageSize, pagination.offset];
      
      db.query(usersQuery, usersParams, (usersErr, usersResults) => {
        if (usersErr) {
          console.error('获取用户列表失败:', usersErr);
          return errorResponse(res, 500, '获取用户列表失败', usersErr);
        }
        
        const responseData = {
          list: usersResults,
          pagination: {
            page: pagination.page,
            pageSize: pagination.pageSize,
            total: total,
            totalPages: Math.ceil(total / pagination.pageSize)
          }
        };
        
        successResponse(res, responseData, '获取用户列表成功');
      });
    });
  });
};