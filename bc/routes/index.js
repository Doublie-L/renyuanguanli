const express = require('express');
const fs = require('fs');
const path = require('path');

/**
 * 统一API路由注册模块
 * 自动扫描并加载/backend/apis目录下的所有API文件
 */

/**
 * 初始化API路由
 * @param {Object} pool - 数据库连接池
 * @returns {Object} - Express路由器
 */
function initApiRoutes(pool) {
  const router = express.Router();
  const apisDir = path.join(__dirname, '../apis');
  
  /**
   * 递归扫描API目录并注册路由
   * @param {string} dir - 当前扫描目录
   * @param {string} basePath - 基础API路径
   */
  function scanAndRegisterRoutes(dir, basePath = '') {
    try {
      const files = fs.readdirSync(dir);
      
      files.forEach(file => {
        const fullPath = path.join(dir, file);
        const stats = fs.statSync(fullPath);
        
        // 如果是目录，递归扫描
        if (stats.isDirectory()) {
          const newBasePath = basePath ? `${basePath}/${file}` : file;
          scanAndRegisterRoutes(fullPath, newBasePath);
          return;
        }
        
        // 跳过非JavaScript文件和common.js文件
        if (!file.endsWith('.js') || file === 'common.js' || file === '接口.txt') {
          return;
        }
        
        try {
          // 导入API模块
          const apiModule = require(fullPath);
          
          // 处理不同类型的API模块导出
          if (typeof apiModule === 'function') {
            console.log(`正在注册API: ${basePath}/${file}`);
            // 标准API模块：导出一个函数，接收app/router和数据库连接
            apiModule(router, pool);
          } else if (apiModule.default && typeof apiModule.default === 'function') {
            console.log(`正在注册API(使用default导出): ${basePath}/${file}`);
            // ES6 default导出的API模块
            apiModule.default(router, pool);
          } else {
            console.log(`警告: ${fullPath} 不是一个有效的API模块(不是函数)`);
          }
        } catch (error) {
          console.error(`加载API模块失败: ${fullPath}`, error);
        }
      });
    } catch (error) {
      console.error(`扫描API目录失败: ${dir}`, error);
    }
  }
  
  // 开始扫描API目录
  scanAndRegisterRoutes(apisDir);
  
  // 所有API路由已迁移到apis目录，不再加载原始api.js
  console.log('API路由初始化完成，所有路由均来自apis目录');
  
  return router;
}

module.exports = initApiRoutes;