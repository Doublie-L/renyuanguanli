const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
// 引入统一API路由注册模块
const initApiRoutes = require('./routes');
// 所有API路由都通过统一扫描机制注册

// 创建Express应用
const app = express();
const PORT = 3000;

// 配置中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Swagger配置选项
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: '后台管理系统 API 文档',
      version: '1.0.0',
      description: '提供用户认证和系统管理功能的API文档',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: '本地开发服务器',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [ './apis/**/*.js'], // 扫描api.js和所有拆分后的API文件
};

// 初始化Swagger
const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// 创建数据库连接池（使用回调版本）
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root', // 使用正确的数据库密码
  database: 'dwgl',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 测试数据库连接
pool.getConnection((err, connection) => {
  if (err) {
    console.error('数据库连接失败:', err);
    console.log('服务将在没有数据库连接的情况下启动，部分功能可能受限');
  } else {
    console.log('数据库连接成功!');
    connection.release(); // 释放连接回池中
  }
});

// 配置静态文件服务
app.use(express.static('static'));

// 处理SPA应用的路由，当访问非API路由时返回index.html
app.get('*', (req, res, next) => {
  // 如果请求不是API路由且不是已存在的静态文件
  if (!req.originalUrl.startsWith('/api') && !req.originalUrl.startsWith('/api-docs')) {
    res.sendFile(__dirname + '/static/index.html');
  } else {
    next();
  }
});

// 初始化并注册API路由
const apiRoutes = initApiRoutes(pool);
app.use('/api', apiRoutes);
// 部门层级API已通过统一路由扫描机制注册，无需单独注册

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log('可用接口:');
  console.log('  POST /api/auth/login - 用户登录');
  console.log('  GET  /api/health - 健康检查');
  console.log('  GET  /api/user/profile - 获取用户信息（需认证）');
  console.log('  GET  /api/users - 获取用户列表（需认证）');
  console.log('  GET  /api/police-personnel/department-hierarchy - 获取部门层级结构（需认证）');
});