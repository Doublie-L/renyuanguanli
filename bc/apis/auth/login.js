/**
 * @swagger
 * /api/auth/login: 
 *   post:
 *     summary: 用户登录
 *     description: 用户登录接口，验证用户名和密码并返回JWT令牌
 *     tags: [认证]
 *     requestBody:
 *       required: true
 *       content:
 *         'application/json':
 *           schema:
 *             type: object
 *             required: ['username', 'password']
 *             properties:
 *               username:
 *                 type: 'string'
 *                 description: '用户名'
 *                 example: 'admin'
 *               password:
 *                 type: 'string'
 *                 description: '密码'
 *                 example: 'password123'
 *     responses:
 *       200:
 *         description: '登录成功'
 *         content:
 *           'application/json':
 *             schema:
 *               type: 'object'
 *               properties:
 *                 success:
 *                   type: 'boolean'
 *                   example: true
 *                 message:
 *                   type: 'string'
 *                   example: '登录成功'
 *                 data:
 *                   type: 'object'
 *                   properties:
 *                     token:
 *                       type: 'string'
 *                       description: 'JWT认证令牌'
 *                     user:
 *                       type: 'object'
 *                       properties:
 *                         id:
 *                           type: 'integer'
 *                           description: '用户ID'
 *                         username:
 *                           type: 'string'
 *                           description: '用户名'
 *                         role:
 *                           type: 'string'
 *                           description: '用户角色'
 *                         department_id:
 *                           type: 'integer'
 *                           description: '部门ID'
 *                         police_id:
 *                           type: 'integer'
 *                           description: '民警ID'
 *                         police_name:
 *                           type: 'string'
 *                           description: '民警姓名'
 *       400:
 *         description: '参数验证失败'
 *       401:
 *         description: '用户名或密码错误'
 *       403:
 *         description: '账号已被禁用'
 *       500:
 *         description: '服务器内部错误'
 */
const { successResponse, errorResponse, validateParams } = require('../common');
const { generateToken } = require('../../middleware/auth');
const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET || 'fixed-jwt-secret-key-for-development';

module.exports = (router, db) => {
  router.post('/auth/login', async (req, res) => {
    try {
      // 参数验证
      const validation = validateParams(req.body, {
        username: { required: true, type: 'string', minLength: 1, maxLength: 50 },
        password: { required: true, type: 'string', minLength: 1 }
      });
      
      if (!validation.valid) {
        return errorResponse(res, 400, '参数验证失败', validation.errors);
      }
      
      const { username, password } = req.body;
      
      // 查询用户信息 - 使用回调风格的查询
      const query = 'SELECT * FROM users WHERE username = ?';
      
      console.log('Executing query:', query);
      console.log('With parameters:', [username]);
      
      // 使用回调风格进行数据库查询
      db.query(query, [username], (error, results) => {
        if (error) {
          console.error('Database query error:', error);
          return res.json({
            success: false,
            message: '登录过程中发生错误',
            error: null
          });
        }
        
        console.log('Query results:', results);
        const users = results || [];
        
        if (users.length === 0) {
          return res.json({
            success: false,
            message: '用户名或密码错误',
            error: null
          });
        }
        
        const user = users[0];
        
        // 检查密码（这里假设密码是明文存储，实际应该使用bcrypt等加密方式）
        if (password !== user.password) {
          return res.json({
            success: false,
            message: '用户名或密码错误',
            error: null
          });
        }
        
        // 检查用户状态
        if (user.status !== 'active') {
          return res.json({
            success: false,
            message: '账号已被禁用',
            error: null
          });
        }
        
        // 更新最后登录时间 - 注释掉因为数据库中不存在last_login_time字段
          
          // 查询民警信息（如果police_id存在）
          if (user.police_id) {
            db.query('SELECT name, department_id, CAST(personnel_type AS SIGNED) as personnel_type FROM police_officers WHERE id = ?', [user.police_id], (policeError, policeResults) => {
              if (policeError) {
                console.error('Failed to get police officer info:', policeError);
              }
              
              // 数据验证：确保police_id对应的警察记录存在
              const policeInfo = policeResults && policeResults.length > 0 ? policeResults[0] : null;
              if (user.police_id && !policeInfo) {
                console.warn(`Police officer with id ${user.police_id} not found for user ${user.id}`);
                return res.json({ 
                  success: false, 
                  message: '用户信息不完整', 
                  data: null, 
                  error: '关联的警察信息不存在' 
                });
              }
              const police_name = policeInfo ? policeInfo.name : null;
              const police_department_id = policeInfo ? policeInfo.department_id : null;
              const personnel_type = policeInfo ? policeInfo.personnel_type : null;
              
              // 获取部门完整路径
              function getDepartmentPath(departmentId) {
                return new Promise((resolve) => {
                  if (!departmentId) {
                    return resolve(null);
                  }
                  
                  // 使用递归查询获取部门层级路径，从当前部门向上追溯到根部门
                  const query = `
                    WITH RECURSIVE department_path AS (
                      -- 基础查询：从指定部门开始
                      SELECT 
                        department_id, 
                        department_name, 
                        parent_id, 
                        level,
                        level_path,
                        CAST(department_id AS CHAR(1000)) AS path_ids,
                        CAST(department_name AS CHAR(1000)) AS path_names,
                        1 AS path_level
                      FROM departments
                      WHERE department_id = ?
                      UNION ALL
                      -- 递归查询：查找父部门
                      SELECT 
                        d.department_id,
                        d.department_name,
                        d.parent_id,
                        d.level,
                        d.level_path,
                        CAST(CONCAT(d.department_id, ' / ', dp.path_ids) AS CHAR(1000)) AS path_ids,
                        CAST(CONCAT(d.department_name, ' / ', dp.path_names) AS CHAR(1000)) AS path_names,
                        dp.path_level + 1 AS path_level
                      FROM departments d
                      JOIN department_path dp ON d.department_id = dp.parent_id
                      WHERE dp.parent_id IS NOT NULL
                    )
                    -- 获取根部门（层级最深的部门）的路径
                    SELECT path_ids, path_names FROM department_path ORDER BY path_level DESC LIMIT 1;
                  `;
                  
                  db.query(query, [departmentId], (err, results) => {
                    if (err) {
                      console.error('Error getting department path:', err);
                      return resolve(null);
                    }
                    
                    console.log('Department path results:', results);
                    
                    // 确保返回正确的路径，检查结果是否存在
                    if (results && results.length > 0) {
                      // 返回部门ID路径和部门名称路径的组合
                      return resolve({
                        idPath: results[0].path_ids,
                        namePath: results[0].path_names
                      });
                    }
                    
                    // 如果没有找到路径，返回null
                    return resolve(null);
                  });
                });
              }
              
              // 获取部门路径
              let departmentIdPath = null;
              let departmentNamePath = null;
              
              if (police_department_id) {
                // 数据验证：确保department_id存在且有效
                if (!police_department_id || (typeof police_department_id === 'string' && police_department_id.trim() === '')) {
                  console.warn('Invalid department_id for police officer:', user.police_id);
                } else {
                  // 验证department_id是否存在于departments表
                  db.query('SELECT * FROM departments WHERE department_id = ?', [police_department_id], (deptErr, deptResults) => {
                    if (deptErr) {
                      console.error('Error validating department:', deptErr);
                    } else if (deptResults.length === 0) {
                      console.warn(`Department with id ${police_department_id} not found`);
                    }
                    
                    // 获取部门路径
                    getDepartmentPath(police_department_id).then(departmentPathResult => {
                      if (departmentPathResult) {
                        departmentIdPath = departmentPathResult.idPath;
                        departmentNamePath = departmentPathResult.namePath;
                      }
                      
                      // 构建返回的用户信息
                      const userInfo = {
                        id: user.id,
                        username: user.username,
                        role: user.role,
                        department_id: police_department_id,
                        department_path: departmentNamePath || departmentIdPath, // 优先使用部门名称路径
                        police_id: user.police_id || null,
                        police_name: police_name,
                        personnel_type: personnel_type
                      };
                      
                      console.log('User info with department path:', userInfo);
                      
                      // 生成JWT token
                      const token = jwt.sign(
                        {
                          user_id: user.id,
                          username: user.username,
                          role: user.role,
                          police_id: user.police_id || null,
                          police_name: police_name,
                          personnel_type: personnel_type
                        },
                        SECRET_KEY,
                        { expiresIn: '1h' }
                      );
                      
                      // 返回登录成功响应
                      return res.json({
                        success: true,
                        message: '登录成功',
                        data: {
                          token,
                          user: userInfo
                        },
                        error: null
                      });
                    }).catch(error => {
                      console.error('Error getting department path:', error);
                      return res.json({
                        success: false,
                        message: '获取部门信息失败',
                        data: null,
                        error: error.message
                      });
                    });
                  });
                }
              } else {
                // 构建返回的用户信息
                const userInfo = {
                  id: user.id,
                  username: user.username,
                  role: user.role,
                  department_id: police_department_id,
                  department_path: departmentIdPath,
                  police_id: user.police_id || null,
                  police_name: police_name,
                  personnel_type: personnel_type
                };
                
                console.log('User info without department path:', userInfo);
                
                // 生成JWT token
                const token = jwt.sign(
                  {
                    user_id: user.id,
                    username: user.username,
                    role: user.role,
                    police_id: user.police_id || null,
                    police_name: police_name,
                    personnel_type: personnel_type
                  },
                  SECRET_KEY,
                  { expiresIn: '1h' }
                );
                
                // 返回登录成功响应
                return res.json({
                  success: true,
                  message: '登录成功',
                  data: {
                    token,
                    user: userInfo
                  },
                  error: null
                });
              }
            });
          } else {
            // 没有police_id的情况
            // 生成JWT token
            const token = jwt.sign(
              {
                user_id: user.id,
                username: user.username,
                role: user.role,
                police_id: null,
                police_name: null
              },
              SECRET_KEY,
              { expiresIn: '1h' }
            );
            
            // 返回登录成功响应
            return res.json({
              success: true,
              message: '登录成功',
              data: {
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role,
                    department_id: null,
                    department_path: null,
                    police_id: null,
                    police_name: null,
                    personnel_type: null
                  }
              },
              error: null
            });
          }
        });
      
    } catch (error) {
      console.error('Login error:', error);
      errorResponse(res, 500, '登录过程中发生错误');
    }
  });
};