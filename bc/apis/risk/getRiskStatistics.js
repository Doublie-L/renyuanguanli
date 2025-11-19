/**
 * @swagger
 * /api/risk-warnings/statistics: 
 *   get:
 *     summary: 获取预警统计数据
 *     tags: [风险预警]
 *     security:
 *       - BearerAuth: []
 *     parameters:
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
 *         description: 成功获取统计数据
 *       401: 
 *         description: 未授权
 *       500: 
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (app, db) => {
  app.get('/risk-warnings/statistics', verifyToken, (req, res) => {
    // 支持前端传递的参数格式
    const { departmentId, startDate, endDate, dateStart, dateEnd } = req.query;
    
    // 获取用户信息
    const currentUserId = req.user.id;
    const userRole = req.user.role;
    
    // 构建基础查询条件
    const conditions = [];
    const params = [];
    
    // 对于非SA用户，限制只能查看自己创建的记录统计
    if (userRole !== 'SA') {
      conditions.push('creator_id = ?');
      params.push(parseInt(currentUserId));
    }
    
    if (departmentId) {
      conditions.push('department_id = ?');
      params.push(parseInt(departmentId));
    }
    
    // 支持两种日期参数格式
    const actualStartDate = dateStart || startDate;
    const actualEndDate = dateEnd || endDate;
    
    if (actualStartDate) {
      conditions.push('create_time >= ?');
      params.push(actualStartDate);
    }
    
    if (actualEndDate) {
      conditions.push('create_time <= ?');
      params.push(actualEndDate + ' 23:59:59');
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // 并行执行多个统计查询
    const queries = {
      totalCount: `SELECT COUNT(*) as count FROM risk_warnings ${whereClause}`,
      byStatus: `SELECT status, COUNT(*) as count FROM risk_warnings ${whereClause} GROUP BY status`,
      byRiskLevel: `SELECT risk_level as riskLevel, COUNT(*) as count FROM risk_warnings ${whereClause} GROUP BY risk_level`,
      recentDays: `SELECT DATE(create_time) as date, COUNT(*) as count FROM risk_warnings ${whereClause}${whereClause ? ' AND' : ' WHERE'} create_time >= DATE_SUB(NOW(), INTERVAL 7 DAY) GROUP BY DATE(create_time) ORDER BY date`
    };
    
    // 执行所有查询
    let completedQueries = 0;
    const results = {};
    let hasError = false;
    
    // 执行单个查询的函数
    const executeQuery = (key, query, queryParams = params) => {
      db.query(query, queryParams, (err, queryResults) => {
        if (hasError) return;
        
        if (err) {
          hasError = true;
          console.error(`执行统计查询 ${key} 失败:`, err);
          return errorResponse(res, 500, '获取统计数据失败', err);
        }
        
        results[key] = queryResults;
        completedQueries++;
        
        if (completedQueries === Object.keys(queries).length) {
          // 所有查询完成
          // 转换为前端期望的格式
          const statusDistribution = results.byStatus.reduce((acc, item) => {
            acc[item.status] = item.count;
            return acc;
          }, {});
          
          const riskLevelDistribution = results.byRiskLevel.reduce((acc, item) => {
            acc[item.riskLevel] = item.count;
            return acc;
          }, {});
          
          const responseData = {
            total: results.totalCount[0].count,
            unhandled: statusDistribution['pending'] || 0,
            processing: statusDistribution['processing'] || 0,
            resolved: statusDistribution['resolved'] || 0,
            urgent: riskLevelDistribution['urgent'] || 0,
            high: riskLevelDistribution['high'] || 0,
            medium: riskLevelDistribution['medium'] || 0,
            low: riskLevelDistribution['low'] || 0,
            normal: riskLevelDistribution['normal'] || 0,
            trend: results.recentDays,
            resolutionRate: 0 // 可以根据实际情况计算解决率
          };
          
          successResponse(res, responseData, '获取统计数据成功');
        }
      });
    };
    
    // 开始执行所有查询
    for (const [key, query] of Object.entries(queries)) {
      executeQuery(key, query);
    }
  });
};