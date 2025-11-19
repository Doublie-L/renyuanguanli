/**
 * 迁移脚本：将tags表中的tag_type数据迁移到tag_categories表
 * 1. 清空现有的tag_categories表
 * 2. 分析tags表中的tag_type值
 * 3. 创建对应的tag_categories记录
 * 4. 更新tags表中的category_id字段
 */

const mysql = require('mysql2/promise');

async function migrateTagCategories() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'root',
    database: 'dwgl'
  });

  try {
    console.log('=== 开始迁移tag_categories数据 ===');
    
    // 开始事务
    await connection.beginTransaction();
    
    // 步骤1：备份现有的tag_categories数据（可选）
    console.log('备份现有的tag_categories数据...');
    const [existingCategories] = await connection.execute('SELECT * FROM tag_categories');
    if (existingCategories.length > 0) {
      console.log(`找到 ${existingCategories.length} 条现有分类数据`);
      console.log('现有分类:', existingCategories.map(cat => ({ id: cat.id, name: cat.name })));
    }
    
    // 步骤2：修改字段允许NULL
    console.log('修改字段允许NULL...');
    await connection.execute('ALTER TABLE tags MODIFY COLUMN category_id INT NULL');
    console.log('已修改字段为可NULL');
    
    // 步骤2.1：重置tags表的category_id字段
    console.log('重置tags表的category_id字段...');
    await connection.execute('UPDATE tags SET category_id = NULL WHERE category_id IS NOT NULL');
    console.log('已重置tags表的category_id字段');
    
    // 步骤2.2：清空tag_categories表
    console.log('清空tag_categories表...');
    await connection.execute('DELETE FROM tag_categories');
    console.log('tag_categories表已清空');
    
    // 步骤3：分析tags表中的tag_type值
    console.log('分析tags表中的tag_type值...');
    const [tagTypes] = await connection.execute(`
      SELECT DISTINCT tag_type, COUNT(*) as count 
      FROM tags 
      WHERE tag_type IS NOT NULL AND tag_type != ''
      GROUP BY tag_type 
      ORDER BY count DESC
    `);
    
    console.log('发现的tag_type类型:', tagTypes.map(row => ({
      tag_type: row.tag_type,
      count: row.count
    })));
    
    // 步骤4：创建tag_type到分类名称的映射
    const tagTypeMapping = {
      '表彰奖励': '表彰奖励',
      '表彰和奖励': '表彰奖励',
      '专业能力': '专业能力',
      '技能能力': '专业能力',
      '特殊经历': '特殊经历',
      '特殊背景': '特殊经历',
      '岗位表现': '岗位表现',
      '工作表现': '岗位表现',
      '培训认证': '培训认证',
      '培训资质': '培训认证',
      '性格特点': '性格特点',
      '性格特征': '性格特点',
      '兴趣爱好': '兴趣爱好',
      '兴趣特长': '兴趣爱好',
      '社会关系': '社会关系',
      '社会背景': '社会关系',
      '工作履历': '工作履历',
      '履历经历': '工作履历',
      'natural': '自然属性',
      'social': '社会属性',
      'work': '工作属性',
      'reward': '表彰奖励',
      'skill': '专业能力',
      'special': '特殊经历'
    };
    
    // 步骤5：为每个唯一的tag_type创建tag_categories记录
    console.log('创建tag_categories记录...');
    const insertedCategories = [];
    let sortOrder = 1;
    
    for (const row of tagTypes) {
      const tagType = row.tag_type;
      const categoryName = tagTypeMapping[tagType] || tagType;
      
      // 检查是否已经插入了同名分类
      const existing = insertedCategories.find(cat => cat.name === categoryName);
      if (existing) {
        console.log(`跳过重复分类: ${categoryName} (原tag_type: ${tagType})`);
        continue;
      }
      
      const [result] = await connection.execute(
        'INSERT INTO tag_categories (name, description, sort_order) VALUES (?, ?, ?)',
        [categoryName, `${tagType}类标签`, sortOrder]
      );
      
      insertedCategories.push({
        id: result.insertId,
        name: categoryName,
        originalTagType: tagType
      });
      
      console.log(`创建分类: ${categoryName} (ID: ${result.insertId}, 原tag_type: ${tagType})`);
      sortOrder++;
    }
    
    // 步骤6：更新tags表中的category_id字段
    console.log('更新tags表中的category_id字段...');
    let updatedCount = 0;
    
    for (const category of insertedCategories) {
      const [result] = await connection.execute(
        'UPDATE tags SET category_id = ? WHERE tag_type = ?',
        [category.id, category.originalTagType]
      );
      
      updatedCount += result.affectedRows;
      console.log(`更新 ${result.affectedRows} 条标签，分类: ${category.name}`);
    }
    
    // 步骤7：验证更新结果
    console.log('验证更新结果...');
    const [verification] = await connection.execute(`
      SELECT tc.name as category_name, COUNT(t.id) as tag_count
      FROM tag_categories tc
      LEFT JOIN tags t ON tc.id = t.category_id
      GROUP BY tc.id, tc.name
      ORDER BY tag_count DESC
    `);
    
    console.log('分类验证结果:', verification.map(row => ({
      category: row.category_name,
      tag_count: row.tag_count
    })));
    
    // 步骤8：检查未分类的标签
    const [uncategorized] = await connection.execute(`
      SELECT COUNT(*) as count 
      FROM tags 
      WHERE category_id IS NULL OR category_id = 0
    `);
    
    if (uncategorized[0].count > 0) {
      console.log(`警告: 还有 ${uncategorized[0].count} 条标签未分类`);
      
      const [uncategorizedTags] = await connection.execute(`
        SELECT DISTINCT tag_type, COUNT(*) as count
        FROM tags
        WHERE category_id IS NULL OR category_id = 0
        GROUP BY tag_type
      `);
      
      console.log('未分类的tag_type:', uncategorizedTags);
    }
    
    // 提交事务
    await connection.commit();
    
    // 恢复字段约束
    console.log('恢复字段约束...');
    await connection.execute('ALTER TABLE tags MODIFY COLUMN category_id INT NOT NULL');
    console.log('已恢复字段约束');
    
    console.log('\n=== 迁移完成 ===');
    console.log(`总计:`);
    console.log(`- 清空了 ${existingCategories.length} 条现有分类`);
    console.log(`- 创建了 ${insertedCategories.length} 个新分类`);
    console.log(`- 更新了 ${updatedCount} 条标签的分类`);
    console.log(`- 还有 ${uncategorized[0].count} 条标签未分类`);
    
  } catch (error) {
    // 回滚事务
    await connection.rollback();
    console.error('迁移失败，已回滚:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

// 执行迁移
migrateTagCategories()
  .then(() => {
    console.log('迁移脚本执行成功！');
    process.exit(0);
  })
  .catch((error) => {
    console.error('迁移脚本执行失败:', error);
    process.exit(1);
  });