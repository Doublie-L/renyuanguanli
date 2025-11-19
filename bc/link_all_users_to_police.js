const mysql = require('mysql2/promise');

async function linkUsersToPolice() {
  let connection;
  
  try {
    // 连接数据库
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'root',
      database: 'dwgl'
    });
    
    console.log('数据库连接成功！');
    
    // 获取所有没有关联民警的用户
    const [usersWithoutPolice] = await connection.execute(
      'SELECT id, username FROM users WHERE police_id IS NULL OR police_id = 0'
    );
    
    if (usersWithoutPolice.length === 0) {
      console.log('所有用户都已关联民警！');
      return;
    }
    
    console.log(`找到 ${usersWithoutPolice.length} 个未关联民警的用户`);
    
    // 获取所有可用的民警
    const [policeOfficers] = await connection.execute(
      'SELECT id, name, police_no FROM police_officers WHERE status = ?',
      ['active']
    );
    
    if (policeOfficers.length === 0) {
      console.log('没有可用的民警数据！');
      return;
    }
    
    console.log(`找到 ${policeOfficers.length} 个可用的民警`);
    
    let policeIndex = 0;
    let updateCount = 0;
    
    // 为每个用户分配民警
    for (const user of usersWithoutPolice) {
      // 如果民警数量不够，则循环使用
      if (policeIndex >= policeOfficers.length) {
        policeIndex = 0;
      }
      
      const police = policeOfficers[policeIndex];
      
      // 更新用户的police_id
      await connection.execute(
        'UPDATE users SET police_id = ? WHERE id = ?',
        [police.id, user.id]
      );
      
      console.log(`用户 ${user.username} (ID: ${user.id}) 已关联民警 ${police.name} (警号: ${police.police_no}, ID: ${police.id})`);
      
      policeIndex++;
      updateCount++;
    }
    
    console.log(`\n操作完成！共为 ${updateCount} 个用户关联了民警。`);
    
  } catch (error) {
    console.error('发生错误:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('数据库连接已关闭');
    }
  }
}

// 执行脚本
linkUsersToPolice();