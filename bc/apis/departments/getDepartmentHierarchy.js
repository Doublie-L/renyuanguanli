const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

/**
 * @swagger
 * /api/police-personnel/department-hierarchy/root:
 *   get:
 *     summary: 获取一级部门列表
 *     tags: [部门管理]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: 成功获取一级部门列表
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data: 
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: number, example: 1 }
 *                       name: { type: string, example: '公安局' }
 *       401:
 *         description: 未授权
 *       500:
 *         description: 服务器内部错误
 */
module.exports = (router, pool) => {
  /**
   * @swagger
   * /api/police-personnel/department-hierarchy/root:
   *   get:
   *     summary: 获取一级部门列表
   *     tags: [部门管理]
   *     security:
   *       - BearerAuth: []
   *     responses:
   *       200:
   *         description: 成功获取一级部门列表
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean, example: true }
   *                 data: 
   *                   type: array
   *                   items:
   *                     type: object
   *                     properties:
   *                       id: { type: number, example: 1 }
   *                       name: { type: string, example: '公安局' }
   *       401:
   *         description: 未授权
   *       500:
   *         description: 服务器内部错误
   */
  router.get('/police-personnel/department-hierarchy/root', verifyToken, (req, res) => {
    console.log('=== 一级部门接口开始执行 ===');
    try {
      console.log('执行一级部门SQL查询...');
      // 查询所有没有父部门的一级部门
      pool.query(
        `SELECT d.department_id as id, d.department_name as name 
         FROM departments d 
         WHERE d.parent_id IS NULL OR d.parent_id = ''
         ORDER BY d.department_id`,
        (error, rows) => {
          if (error) {
            console.error('=== 获取一级部门列表失败 ===', error);
            errorResponse(res, 500, error.message || '服务器内部错误');
            return;
          }
          
          console.log('一级部门查询完成，结果数量:', rows.length);
          console.log('一级部门数据详情:', JSON.stringify(rows));
          console.log('准备返回响应...');
          successResponse(res, rows);
          console.log('=== 一级部门接口执行完成 ===');
        }
      );
    } catch (error) {
      console.error('=== 获取一级部门列表失败 ===', error);
      console.error('错误堆栈:', error.stack);
      errorResponse(res, 500, error.message || '服务器内部错误');
    }
  });

/**
 * @swagger
 * /api/police-personnel/department-hierarchy/children/{parentId}:
 *   get:
 *     summary: 根据父部门ID获取子部门列表
 *     tags: [部门管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: parentId
 *         required: true
 *         schema: { type: integer }
 *         description: 父部门ID
 *     responses:
 *       200:
 *         description: 成功获取子部门列表
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data: 
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: number, example: 2 }
 *                       name: { type: string, example: '刑警大队' }
 *       401:
 *         description: 未授权
 *       500:
 *         description: 服务器内部错误
 */
  /**
   * @swagger
   * /api/police-personnel/department-hierarchy/children/{parentId}:
   *   get:
   *     summary: 根据父部门ID获取子部门列表
   *     tags: [部门管理]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: parentId
   *         required: true
   *         schema: { type: integer }
   *         description: 父部门ID
   *     responses:
   *       200:
   *         description: 成功获取子部门列表
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean, example: true }
   *                 data: 
   *                   type: array
   *                   items:
   *                     type: object
   *                     properties:
   *                       id: { type: number, example: 2 }
   *                       name: { type: string, example: '刑警大队' }
   *       401:
   *         description: 未授权
   *       500:
   *         description: 服务器内部错误
   */
  router.get('/police-personnel/department-hierarchy/children/:parentId', verifyToken, (req, res) => {
    console.log('=== 子部门接口开始执行 ===');
    const parentId = req.params.parentId;
    
    console.log('子部门接口 - 父部门ID:', parentId);
    console.log('执行子部门SQL查询...');
    
    // 查询指定父部门的所有子部门
    pool.query(
      `SELECT d.department_id as id, d.department_name as name 
       FROM departments d 
       WHERE d.parent_id = ?
       ORDER BY d.department_id`,
      [parentId],
      (error, rows) => {
        if (error) {
          console.error('=== 获取子部门列表失败 ===', error);
          console.error('错误堆栈:', error.stack);
          errorResponse(res, 500, error.message || '服务器内部错误');
          return;
        }
        
        console.log('子部门查询完成，结果数量:', rows.length);
        console.log('子部门数据详情:', JSON.stringify(rows));
        console.log('准备返回响应...');
        successResponse(res, rows);
        console.log('=== 子部门接口执行完成 ===');
      }
    );
  });
}