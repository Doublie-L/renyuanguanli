/**
 * @swagger
 * /api/police-personnel/{id}:
 *   get:
 *     summary: 根据ID获取人员信息
 *     tags: [部门管理]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: 人员ID
 *     responses:
 *       200:
 *         description: 成功获取人员信息
 *       400:
 *         description: 参数错误
 *       404:
 *         description: 人员不存在
 *       401:
 *         description: 未授权
 *       500:
 *         description: 服务器错误
 */
const { successResponse, errorResponse } = require('../common');
const verifyToken = require('../../middleware/auth').verifyToken;

module.exports = (router, pool) => {
  router.get('/police-personnel/:id', verifyToken, (req, res) => {
    try {
      const { id } = req.params;
      
      // 验证ID
      if (!id || isNaN(parseInt(id))) {
        return errorResponse(res, 400, '无效的人员ID');
      }
      
      // 查询民警信息，联合查询部门信息
      const query = `
        SELECT 
          po.id, 
          po.name, 
          po.police_no, 
          po.gender, 
          po.position, 
          po.contact_phone as phone, 
          po.email, 
          po.contact_phone as office_phone, 
          po.address, 
          po.birthday as birth_date, 
          po.id_card,
          po.entry_date, 
          po.status, 
          po.personnel_type as personnelType,
          po.department_id as departmentId, 
          d.department_name as departmentName,
          d.level_path as levelPath
        FROM police_officers po
        LEFT JOIN departments d ON po.department_id = d.department_id
        WHERE po.id = ?
      `;
      
      pool.query(query, [id], (err, results) => {
        if (err) {
          console.error('获取人员信息失败:', err);
          return errorResponse(res, 500, '获取人员信息失败', err);
        }
        
        if (results.length === 0) {
          return errorResponse(res, 404, '人员不存在');
        }
        
        const personnel = results[0];
        
        // 计算年龄（如果身份证号存在）
        let age = null;
        if (personnel.id_card && personnel.id_card.length === 18) {
          const birthYear = parseInt(personnel.id_card.substring(6, 10));
          const currentYear = new Date().getFullYear();
          age = currentYear - birthYear;
        }
        
        // 查询标签信息
        const tagsQuery = `
          SELECT t.name, t.tag_type 
          FROM police_tags pt 
          JOIN tags t ON pt.tag_id = t.id 
          WHERE pt.police_id = ? 
          ORDER BY t.tag_type, t.name
        `;
        
        // 查询表彰奖励信息
        const rewardsQuery = `
          SELECT 
            reward_id as id,
            reward_details as details,
            reward_type as type,
            award_date as date,
            create_time as createTime
          FROM rewards 
          WHERE police_id = ? 
          ORDER BY award_date DESC
        `;
        
        // 查询投诉举报信息
        const complaintsQuery = `
          SELECT 
            complaint_id as id,
            complaint_type as complaintType,
            complaint_content as description,
            complaint_status as status,
            create_time as complaintDate,
            update_time as updateTime,
            accused_police_id as caseNumber
          FROM complaints 
          WHERE accused_police_id = ? 
          ORDER BY create_time DESC
        `;
        
        // 并行查询标签、表彰奖励和投诉举报信息
        Promise.all([
          new Promise((resolve) => {
            pool.query(tagsQuery, [id], (tagsErr, tagsResults) => {
              if (tagsErr) {
                console.error('获取标签信息失败:', tagsErr);
                resolve([]);
              } else {
                resolve(tagsResults.map(tag => ({
                  name: tag.name,
                  type: tag.tag_type
                })));
              }
            });
          }),
          new Promise((resolve) => {
            pool.query(rewardsQuery, [id], (rewardsErr, rewardsResults) => {
              if (rewardsErr) {
                console.error('获取表彰奖励信息失败:', rewardsErr);
                resolve([]);
              } else {
                resolve(rewardsResults.map(reward => ({
                  id: reward.id,
                  details: reward.details,
                  type: reward.type,
                  date: reward.date,
                  createTime: reward.createTime
                })));
              }
            });
          }),
          new Promise((resolve) => {
            pool.query(complaintsQuery, [id], (complaintsErr, complaintsResults) => {
              if (complaintsErr) {
                console.error('获取投诉举报信息失败:', complaintsErr);
                resolve([]);
              } else {
                resolve(complaintsResults.map(complaint => ({
                id: complaint.id,
                complaintType: complaint.complaintType,
                description: complaint.description,
                status: complaint.status,
                complaintDate: complaint.complaintDate,
                updateTime: complaint.updateTime,
                caseNumber: `XF${complaint.caseNumber}${complaint.id}` // 生成案件编号格式
              })));
              }
            });
          })
        ]).then(([tags, rewards, policeComplaints]) => {
          // 返回包含所有信息的人员数据
          successResponse(res, {
            ...personnel,
            policeId: personnel.police_no, // 将police_no映射为policeId
            age: age, // 添加年龄字段
            department: personnel.departmentName, // 使用部门名称
            unit: personnel.levelPath, // 使用层级路径
            tags: tags,
            rewards: rewards, // 添加表彰奖励信息
            policeComplaints // 添加涉警投诉信息
          }, '获取人员信息成功');
        }).catch(error => {
          console.error('并行查询失败:', error);
          // 即使并行查询失败，也返回基础人员信息
          successResponse(res, {
            ...personnel,
            policeId: personnel.police_no,
            age: age,
            department: personnel.departmentName,
            unit: personnel.levelPath,
            tags: [],
            rewards: [],
            complaints: []
          }, '获取人员信息成功');
        });
      });
    } catch (error) {
      console.error('获取人员信息异常:', error);
      return errorResponse(res, 500, '获取人员信息失败', error);
    }
  });
};