/**
 * @swagger
 * /api/health: 
 *   get:
 *     summary: 健康检查接口
 *     tags: [系统接口]
 *     responses:
 *       200: 
 *         description: 系统正常
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: {type: string, example: 'ok'}
 *                 timestamp: {type: string}
 *                 uptime: {type: number}
 *                 database: {type: string}
 */
const { successResponse } = require('../common');
const { formatDateTime } = require('../common');

module.exports = (app, db) => {
  app.get('/health', (req, res) => {
    // 检查数据库连接
    db.getConnection((err, connection) => {
      let databaseStatus = 'error';
      
      if (err) {
        console.error('数据库连接检查失败:', err);
      } else {
        databaseStatus = 'connected';
        connection.release(); // 释放连接回池中
      }
      
      const healthData = {
        status: databaseStatus === 'connected' ? 'ok' : 'error',
        timestamp: formatDateTime(new Date()),
        uptime: process.uptime(),
        database: databaseStatus,
        version: '1.0.0'
      };
      
      res.status(databaseStatus === 'connected' ? 200 : 500).json(healthData);
    });
  });
};