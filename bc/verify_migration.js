const mysql = require('mysql2/promise');

async function verifyMigration() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: 'root',
      database: 'dwgl'
    });

    console.log('=== 验证迁移结果 ===');
    
    console.log('1. 检查tag_categories表:');
    const [categories] = await connection.execute('SELECT * FROM tag_categories ORDER BY id');
    console.log('分类列表:', categories.map(cat => ({ id: cat.id, name: cat.name })));
    
    console.log('2. 检查tags表的分类关联:');
    const [tagStats] = await connection.execute(`
      SELECT tc.name as category_name, COUNT(t.id) as tag_count
      FROM tag_categories tc
      LEFT JOIN tags t ON tc.id = t.category_id
      GROUP BY tc.id, tc.name
      ORDER BY tag_count DESC
    `);
    console.log('分类标签统计:', tagStats);
    
    console.log('3. 检查未分类的标签:');
    const [uncategorized] = await connection.execute(`
      SELECT COUNT(*) as count 
      FROM tags 
      WHERE category_id IS NULL OR category_id = 0
    `);
    console.log('未分类标签数量:', uncategorized[0].count);
    
    if (uncategorized[0].count > 0) {
      const [uncategorizedTags] = await connection.execute(`
        SELECT DISTINCT tag_type, COUNT(*) as count
        FROM tags
        WHERE category_id IS NULL OR category_id = 0
        GROUP BY tag_type
      `);
      console.log('未分类的tag_type:', uncategorizedTags);
    }
    
    console.log('4. 检查tags表样本数据:');
    const [sampleTags] = await connection.execute(`
      SELECT name, tag_type, category_id 
      FROM tags 
      LIMIT 10
    `);
    console.log('标签样本:', sampleTags);
    
    await connection.end();
  } catch (error) {
    console.error('验证失败:', error.message);
  }
}

verifyMigration();