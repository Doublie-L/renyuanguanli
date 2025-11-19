const express = require('express');
const router = express.Router();

/**
 * 获取人员列表API
 * 支持按部门、单位、姓名、警号、风险等级、人员类别、入职日期范围等条件筛选
 * 支持分页
 */
/**
 * 通过身份证号计算性别和年龄
 * @param {string} idCard - 身份证号
 * @returns {object} - 包含性别和年龄的对象
 */
function calculateGenderAndAge(idCard) {
  if (!idCard || idCard.length !== 18) {
    return { gender: null, age: null };
  }

  try {
    // 从身份证号第17位判断性别（奇数为男性，偶数为女性）
    const genderCode = parseInt(idCard.charAt(16));
    const gender = genderCode % 2 === 1 ? '男' : '女';
    
    // 从身份证号第7-14位获取出生日期
    const birthYear = parseInt(idCard.substring(6, 10));
    const birthMonth = parseInt(idCard.substring(10, 12));
    const birthDay = parseInt(idCard.substring(12, 14));
    
    // 计算年龄
    const today = new Date();
    const birthDate = new Date(birthYear, birthMonth - 1, birthDay);
    let age = today.getFullYear() - birthYear;
    
    // 如果今年生日还没到，年龄减1
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
      age--;
    }
    
    return { gender, age };
  } catch (error) {
    console.error('身份证号解析失败:', error);
    return { gender: null, age: null };
  }
}

function getPersonnelListApi(router, pool) {
  /**
   * @swagger
   * /api/police-personnel:
   *   get:
   *     summary: 获取人员列表
   *     description: 支持按部门、单位、姓名、警号、风险等级、人员类别、入职日期范围等条件筛选，支持分页，包含荣誉种类信息
   *     tags: [Police Personnel]
   *     parameters:
   *       - name: secondaryUnitId
   *         in: query
   *         description: 二级单位ID
   *         schema:
   *           type: string
   *       - name: tertiaryUnitId
   *         in: query
   *         description: 三级单位ID
   *         schema:
   *           type: string
   *       - name: department_id
   *         in: query
   *         description: 部门ID（兼容旧接口）
   *         schema:
   *           type: string
   *       - name: department
   *         in: query
   *         description: 部门名称（兼容旧接口）
   *         schema:
   *           type: string
   *       - name: unit
   *         in: query
   *         description: 单位名称
   *         schema:
   *           type: string
   *       - name: name
   *         in: query
   *         description: 人员姓名
   *         schema:
   *           type: string
   *       - name: policeId
   *         in: query
   *         description: 警号
   *         schema:
   *           type: string
   *       - name: riskLevel
   *         in: query
   *         description: 风险等级
   *         schema:
   *           type: string
   *       - name: personnelType
   *         in: query
   *         description: 人员类别（正式警/辅警）
   *         schema:
   *           type: string
   *       - name: entryDateStart
   *         in: query
   *         description: 入职开始日期
   *         schema:
   *           type: string
   *       - name: entryDateEnd
   *         in: query
   *         description: 入职结束日期
   *         schema:
   *           type: string
   *       - name: pageNum
   *         in: query
   *         description: 页码
   *         schema:
   *           type: integer
   *           default: 1
   *       - name: pageSize
   *         in: query
   *         description: 每页数量
   *         schema:
   *           type: integer
   *           default: 15
   *     responses:
   *       200:
   *         description: 成功获取人员列表
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 total: { type: number, description: '总记录数' }
   *                 items: 
   *                   type: array
   *                   description: '人员列表'
   *                   items:
   *                     type: object
   *                     properties:
 *                       id: { type: number, description: '民警ID' }
 *                       name: { type: string, description: '姓名' }
 *                       gender: { type: string, description: '性别（通过身份证号计算）' }
 *                       age: { type: number, description: '年龄（通过身份证号计算）' }
 *                       police_no: { type: string, description: '警号' }
 *                       department: { type: string, description: '部门名称' }
 *                       departmentId: { type: string, description: '部门ID' }
 *                       personnelType: { type: number, description: '人员类别' }
 *                       entryDate: { type: string, description: '入职日期' }
 *                       education: { type: string, description: '学历' }
 *                       honorTypes: 
 *                         type: array
 *                         description: '荣誉种类列表，包含该民警获得的所有荣誉类型'
 *                         items: { type: string }
   *       500:
   *         description: 服务器错误
   */
  router.get('/police-personnel', (req, res) => {
    try {
      // 解析查询参数
      const { 
        department, 
        unit, 
        name, 
        policeId, 
        riskLevel,
        personnelType, 
        entryDateStart,
        entryDateEnd,
        secondaryUnitId, // 新增二级单位ID参数
        tertiaryUnitId,  // 新增三级单位ID参数
        pageNum = 1,
        pageSize = 15
      } = req.query;

      // 构建查询条件
      let conditions = [];
      let params = [];

      // 优先使用tertiaryUnitId参数
      if (tertiaryUnitId) {
        // 三级单位直接使用精确查询
        conditions.push('po.department_id = ?');
        params.push(tertiaryUnitId);
      } 
      // 其次使用secondaryUnitId参数
      else if (secondaryUnitId) {
        // 对于二级单位，查询该单位及其所有直接下属的三级单位
        conditions.push('(po.department_id = ? OR po.department_id LIKE ?)');
        params.push(secondaryUnitId);
        params.push(`${secondaryUnitId.substring(0, 4)}%`);
      }
      // 保留原有的department_id支持，保持兼容性
      else if (req.query.department_id) {
        const departmentId = req.query.department_id;
        // 检查是否为二级单位（ID格式为XXYY0000，其中XX是一级代码，YY是二级代码）
        if (departmentId.endsWith('0000')) {
          // 对于二级单位，查询该单位及其所有直接下属的三级单位
          conditions.push('(po.department_id = ? OR po.department_id LIKE ?)');
          params.push(departmentId);
          params.push(`${departmentId.substring(0, 4)}%`);
        } else {
          // 对于三级单位，直接使用精确查询
          conditions.push('po.department_id = ?');
          params.push(departmentId);
        }
      } else if (department && department !== '全部') {
        // 保持对旧参数的兼容支持
        conditions.push('d.department_name = ?');
        params.push(department);
      }

      // 移除unit条件，因为departments表中没有unit_name字段
      // if (unit && unit !== '全部') {
      //   conditions.push('d.unit_name = ?');
      //   params.push(unit);
      // }

      if (name) {
        conditions.push('po.name LIKE ?');
        params.push(`%${name}%`);
      }

      if (policeId) {
        conditions.push('po.police_no = ?');
        params.push(policeId);
      }

      // 移除riskLevel条件，因为police_officers表中没有risk_level字段
      // if (riskLevel && riskLevel !== '全部') {
      //   conditions.push('po.risk_level = ?');
      //   params.push(riskLevel);
      // }

      // 添加personnel_type条件支持
      if (personnelType) {
        // 处理前端传递的可能是逗号分隔的多个类型
        const types = personnelType.split(',');
        if (types.length === 1) {
          conditions.push('po.personnel_type = ?');
          params.push(parseInt(personnelType));
        } else {
          // 构建IN查询
          const placeholders = types.map(() => '?').join(',');
          conditions.push(`po.personnel_type IN (${placeholders})`);
          params.push(...types.map(type => parseInt(type)));
        }
      }

      if (entryDateStart) {
        conditions.push('po.entry_date >= ?');
        params.push(entryDateStart);
      }

      if (entryDateEnd) {
        conditions.push('po.entry_date <= ?');
        params.push(entryDateEnd);
      }

      // 构建WHERE子句
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // 计算分页
      const offset = (parseInt(pageNum) - 1) * parseInt(pageSize);

      // 获取总数的SQL
      const countSql = `SELECT COUNT(*) as total FROM police_officers po 
                        LEFT JOIN departments d ON po.department_id = d.department_id 
                        ${whereClause}`;

      // 获取数据的SQL，包含新增的personnel_type字段和level_path，以及身份证号
      const dataSql = `SELECT po.id, po.name, po.gender, po.police_no, po.id_card,
                       d.department_name as department, 
                       d.level_path as levelPath,
                       po.department_id as departmentId,
                       po.personnel_type as personnelType, 
                       po.entry_date as entryDate, 
                       po.education 
                       FROM police_officers po 
                       LEFT JOIN departments d ON po.department_id = d.department_id 
                       ${whereClause} 
                       ORDER BY po.id 
                       LIMIT ? OFFSET ?`;

      // 执行查询总数
      pool.query(countSql, params, (countError, countResults) => {
        if (countError) {
          console.error('获取人员总数失败:', countError);
          return res.status(500).json({ error: '服务器内部错误' });
        }

        const total = countResults[0].total;

        // 执行查询数据
          const dataParams = [...params, parseInt(pageSize), offset];
          pool.query(dataSql, dataParams, (dataError, dataResults) => {
            if (dataError) {
              console.error('获取人员列表失败:', dataError);
              return res.status(500).json({ error: '服务器内部错误' });
            }

            // 如果查询到人员数据，为每个人员查询荣誉种类信息
            if (dataResults && dataResults.length > 0) {
              // 提取所有人员ID
              const policeIds = dataResults.map(item => item.id);
              
              // 查询荣誉种类信息
              const honorSql = `SELECT DISTINCT police_id, reward_type 
                              FROM rewards 
                              WHERE police_id IN (?) 
                              ORDER BY police_id, reward_type`;
              
              // 查询标签信息
              const tagsSql = `SELECT pt.police_id, t.name, t.tag_type 
                              FROM police_tags pt 
                              JOIN tags t ON pt.tag_id = t.id 
                              WHERE pt.police_id IN (?) 
                              ORDER BY pt.police_id, t.tag_type, t.name`;
              
              pool.query(honorSql, [policeIds], (honorError, honorResults) => {
                if (honorError) {
                  console.error('获取荣誉种类信息失败:', honorError);
                  // 即使荣誉查询失败，也返回基础人员信息 - 修复响应格式
                  return res.json({
                    success: true,
                    total: total,
                    pageNum: parseInt(pageNum),
                    pageSize: parseInt(pageSize),
                    data: dataResults.map(item => {
                      // 通过身份证号计算性别和年龄
                      const { gender: calculatedGender, age: calculatedAge } = calculateGenderAndAge(item.id_card);
                      
                      return {
                        ...item,
                        gender: calculatedGender || item.gender, // 优先使用身份证号计算的性别
                        age: calculatedAge, // 添加年龄字段
                        honorTypes: [], // 荣誉查询失败时返回空数组
                        tags: [] // 标签查询失败时返回空数组
                      };
                    }),
                    message: '查询成功'
                  });
                }

                // 查询标签信息
                pool.query(tagsSql, [policeIds], (tagsError, tagsResults) => {
                  if (tagsError) {
                    console.error('获取标签信息失败:', tagsError);
                    // 即使标签查询失败，也返回基础人员信息和荣誉信息 - 修复响应格式
                  return res.json({
                    success: true,
                    total: total,
                    pageNum: parseInt(pageNum),
                    pageSize: parseInt(pageSize),
                    data: dataResults.map(item => {
                      // 通过身份证号计算性别和年龄
                      const { gender: calculatedGender, age: calculatedAge } = calculateGenderAndAge(item.id_card);
                      
                      return {
                        ...item,
                        gender: calculatedGender || item.gender, // 优先使用身份证号计算的性别
                        age: calculatedAge, // 添加年龄字段
                        honorTypes: honorMap[item.id] || [],
                        tags: [] // 标签查询失败时返回空数组
                      };
                    }),
                    message: '查询成功'
                  });
                }

                // 按人员ID分组荣誉种类
                  const honorMap = {};
                  if (honorResults && honorResults.length > 0) {
                    honorResults.forEach(honor => {
                      if (!honorMap[honor.police_id]) {
                        honorMap[honor.police_id] = [];
                      }
                      if (!honorMap[honor.police_id].includes(honor.reward_type)) {
                        honorMap[honor.police_id].push(honor.reward_type);
                      }
                    });
                  }

                  // 按人员ID分组标签信息
                  const tagsMap = {};
                  if (tagsResults && tagsResults.length > 0) {
                    tagsResults.forEach(tag => {
                      if (!tagsMap[tag.police_id]) {
                        tagsMap[tag.police_id] = [];
                      }
                      tagsMap[tag.police_id].push({
                        name: tag.name,
                        type: tag.tag_type
                      });
                    });
                  }

                  // 合并荣誉种类和标签信息到人员数据，并添加身份证号计算的性别和年龄
                  const itemsWithHonorsAndTags = dataResults.map(item => {
                    // 通过身份证号计算性别和年龄
                    const { gender: calculatedGender, age: calculatedAge } = calculateGenderAndAge(item.id_card);
                    
                    return {
                      ...item,
                      gender: calculatedGender || item.gender, // 优先使用身份证号计算的性别
                      age: calculatedAge, // 添加年龄字段
                      honorTypes: honorMap[item.id] || [], // 如果没有荣誉记录，返回空数组
                      tags: tagsMap[item.id] || [] // 如果没有标签记录，返回空数组
                    };
                  });

                  // 返回结果 - 修复响应格式以匹配前端期望
                  res.json({
                    success: true,
                    total: total,
                    pageNum: parseInt(pageNum),
                    pageSize: parseInt(pageSize),
                    data: itemsWithHonorsAndTags,
                    message: '查询成功'
                  });
                });
              });
            } else {
              // 没有人员数据时直接返回 - 修复响应格式
              res.json({
                success: true,
                total: total,
                pageNum: parseInt(pageNum),
                pageSize: parseInt(pageSize),
                data: dataResults.map(item => {
                  // 通过身份证号计算性别和年龄
                  const { gender: calculatedGender, age: calculatedAge } = calculateGenderAndAge(item.id_card);
                  
                  return {
                    ...item,
                    gender: calculatedGender || item.gender, // 优先使用身份证号计算的性别
                    age: calculatedAge // 添加年龄字段
                  };
                }),
                message: '查询成功'
              });
            }
          });
      });
    } catch (error) {
      console.error('处理人员列表请求失败:', error);
      res.status(500).json({ error: '服务器内部错误' });
    }
  });
}

module.exports = getPersonnelListApi;