/**
 * @swagger
 * /api/risk-warnings: 
 *   get:
 *     summary: 获取风险预警列表
 *     tags: [风险预警]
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
 *         description: 搜索关键词
 *       - name: status
 *         in: query
 *         type: string
 *       - name: riskLevel
 *         in: query
 *         type: string
 *       - name: departmentId
 *         in: query
 *         type: integer
 *       - name: startDate
 *         in: query
 *         type: string
 *         format: date
 *       - name: endDate
 *         in: query
 *         type: string
 *         format: date
 *     responses:
 *       200: 
 *         description: 成功获取风险预警列表
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse, handlePagination, escapeSQL } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/risk-warnings', verifyToken, (req, res) => {
    try {
      // 支持前端传递的参数格式
      const { 
        keyword, 
        status, 
        riskLevel = req.query.level, // 支持level参数
        departmentId, 
        startDate = req.query.dateStart, // 支持dateStart参数
        endDate = req.query.dateEnd, // 支持dateEnd参数
        pageNum,
        pageSize,
        history,
        userId: queryUserId // 添加userId参数支持，重命名避免冲突
      } = req.query;
      
      // 获取用户信息
      const currentUserId = req.user.id;
      const userRole = req.user.role;
      
      // 处理分页参数，支持前端的pageNum和pageSize
      const pagination = {
        page: pageNum ? parseInt(pageNum) : 1,
        pageSize: pageSize ? parseInt(pageSize) : 10,
        offset: pageNum && pageSize ? (parseInt(pageNum) - 1) * parseInt(pageSize) : 0
      };
    
    // 如果是历史记录查询，可以添加相应的条件
    if (history) {
      // 可以根据需要添加历史记录的特定过滤条件
      console.log('查询历史预警记录');
    }
    
    // 构建查询条件
    const conditions = [];
    const params = [];
    
    // SA用户可以看到所有记录
    // 对于非SA用户，根据角色限制查看权限
    if (userRole !== 'SA') {
      // IA用户只能查看分配给他们的预警
      conditions.push('rw.assignee_id = ?');
      params.push(parseInt(currentUserId));
    }
    
    if (keyword) {
      conditions.push('(rw.title LIKE ? OR rw.description LIKE ? OR rw.warning_no LIKE ?)');
      const searchKeyword = `%${escapeSQL(keyword)}%`;
      params.push(searchKeyword, searchKeyword, searchKeyword);
    }
    
    if (status) {
      conditions.push('rw.status = ?');
      params.push(status);
    }
    
    if (riskLevel) {
      conditions.push('rw.risk_level = ?');
      params.push(riskLevel);
    }
    
    // 暂时注释部门筛选，因为表结构可能不支持
    // if (departmentId) {
    //   conditions.push('rw.department_id = ?');
    //   params.push(parseInt(departmentId));
    // }
    
    if (startDate) {
      conditions.push('rw.create_time >= ?');
      params.push(startDate);
    }
    
    if (endDate) {
      conditions.push('rw.create_time <= ?');
      params.push(endDate + ' 23:59:59');
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // 计算总数
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM risk_warnings rw
      ${whereClause}
    `;
    
    db.query(countQuery, params, (countErr, countResults) => {
      if (countErr) {
        console.error('获取风险预警总数失败:', countErr);
        return errorResponse(res, 500, '获取风险预警列表失败', countErr);
      }
      
      const total = countResults[0].total;
      
      // 查询风险预警列表
      const warningsQuery = `
        SELECT rw.*, 
               u.username as createdByUser,
               rl.name as riskLevelName,
               rs.name as statusName
        FROM risk_warnings rw
        LEFT JOIN users u ON rw.creator_id = u.id
        LEFT JOIN risk_levels rl ON rw.risk_level = rl.code
        LEFT JOIN risk_statuses rs ON rw.status = rs.code
        ${whereClause}
        ORDER BY rw.create_time DESC
        LIMIT ? OFFSET ?
      `;
      
      const warningsParams = [...params, pagination.pageSize, pagination.offset];
      
      db.query(warningsQuery, warningsParams, (warningsErr, warningsResults) => {
        if (warningsErr) {
          console.error('获取风险预警列表失败:', warningsErr);
          return errorResponse(res, 500, '获取风险预警列表失败', warningsErr);
        }
        
        // 转换结果格式以匹配前端预期的字段名
        const formattedResults = warningsResults.map(item => ({
        id: item.id,
        title: item.title,
        description: item.description,
        level: item.risk_level, // 使用数据库中的字段名
        time: item.create_time, // 修正字段名
        status: item.status,
        source: item.source || '系统',
        personId: item.police_id, // 修正为涉事民警ID
        personName: item.police_name, // 使用涉事民警姓名
        unit: '公安局', // 按照前端期望的默认值
        code: item.warning_no || '', // 修正字段名
        riskLevelName: item.riskLevelName, // 添加风险级别名称
        statusName: item.statusName, // 添加状态名称
        assigneeId: item.assignee_id || null // 添加处理人ID
      }));
        
        // 返回前端期望的数据格式
        const responseData = formattedResults;
        
        // 添加total字段到响应头或直接在数据中返回
        res.setHeader('X-Total-Count', total);
        
        successResponse(res, responseData, '获取风险预警列表成功');
      });
    });
    } catch (error) {
      console.error('获取风险预警列表异常:', error);
      return errorResponse(res, 500, '获取风险预警列表失败', error);
    }
  });
};