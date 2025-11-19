// 测试民警标签关联接口
const axios = require('axios');
const mysql = require('mysql2/promise');

// 测试配置
const BASE_URL = 'http://localhost:3000/api';
let token = null;
let testCategoryId = null;
let testTagId = null;
let testPoliceId = null;

// 数据库配置
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'dwgl'
};

// 清理测试数据
async function cleanupTestData() {
  console.log('\n=== 清理测试数据 ===');
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // 删除民警标签关联
    if (testPoliceId && testTagId) {
      await connection.execute(
        'DELETE FROM police_tags WHERE police_id = ? AND tag_id = ?',
        [testPoliceId, testTagId]
      );
      console.log(`已删除民警标签关联: police_id=${testPoliceId}, tag_id=${testTagId}`);
    }
    
    // 删除测试创建的标签
    if (testTagId) {
      await connection.execute('DELETE FROM tags WHERE id = ?', [testTagId]);
      console.log(`已删除测试标签: ${testTagId}`);
    }
    
    // 删除测试创建的标签分类
    if (testCategoryId) {
      await connection.execute('DELETE FROM tag_categories WHERE id = ?', [testCategoryId]);
      console.log(`已删除测试标签分类: ${testCategoryId}`);
    }
    
    await connection.end();
  } catch (error) {
    console.error('清理测试数据失败:', error.message);
  }
}

// 获取token
async function getToken() {
  try {
    console.log('\n=== 获取登录Token ===');
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    
    console.log('获取Token响应:', response.data);
    token = response.data.token || response.data.accessToken || response.data.data?.token;
    
    if (!token) {
      throw new Error('响应中未找到token');
    }
    
    console.log('获取Token成功');
    return token;
  } catch (error) {
    console.error('获取Token失败:', error.response?.data || error.message);
    throw error;
  }
}

// 获取测试用的民警ID
async function getTestPoliceId() {
  console.log('\n=== 获取测试用的民警ID ===');
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // 查询第一个民警ID
    const [rows] = await connection.execute(
      'SELECT id FROM police_officers ORDER BY id LIMIT 1'
    );
    
    await connection.end();
    
    if (rows.length > 0) {
      testPoliceId = rows[0].id;
      console.log('成功获取民警ID:', testPoliceId);
      return testPoliceId;
    } else {
      throw new Error('数据库中没有民警记录');
    }
  } catch (error) {
    console.error('获取民警ID失败:', error.message);
    throw error;
  }
}

// 创建测试用的标签分类和标签
async function createTestTag() {
  // 创建标签分类
  console.log('创建测试标签分类...');
  const categoryResponse = await axios.post(`${BASE_URL}/tag-categories`, {
    name: '测试民警标签分类_' + Date.now(),
    description: '用于测试民警标签的分类',
    sortOrder: 999
  }, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  console.log('标签分类响应:', categoryResponse.data);
  testCategoryId = categoryResponse.data.id || categoryResponse.data.data?.id;
  
  if (!testCategoryId) {
    throw new Error('创建标签分类失败，未返回有效的分类ID');
  }
  
  console.log('创建测试标签分类成功:', testCategoryId);
  
  // 创建标签
  console.log('创建测试标签...');
  const tagResponse = await axios.post(`${BASE_URL}/tags`, {
    name: '测试民警标签_' + Date.now(),
    color: '#5733FF',
    description: '这是一个测试民警标签',
    categoryId: testCategoryId,
    sortOrder: 999
  }, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  console.log('标签响应:', tagResponse.data);
  testTagId = tagResponse.data.id || tagResponse.data.data?.id;
  
  if (!testTagId) {
    throw new Error('创建标签失败，未返回有效的标签ID');
  }
  
  console.log('创建测试标签成功:', testTagId);
  return testTagId;
}

// 测试获取民警标签列表
async function testGetPoliceTags() {
  console.log('\n=== 测试获取民警标签列表 ===');
  try {
    if (!testPoliceId) {
      console.log('没有民警ID');
      return;
    }
    
    const response = await axios.get(`${BASE_URL}/police-tags/${testPoliceId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const tagsList = response.data.data || response.data;
    console.log(`获取民警 ${testPoliceId} 的标签列表成功，共`, tagsList.length, '个标签');
    return tagsList;
  } catch (error) {
    console.error('获取民警标签列表失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试添加民警标签
async function testAddPoliceTag() {
  console.log('\n=== 测试添加民警标签 ===');
  try {
    if (!testPoliceId || !testTagId) {
      console.log('缺少民警ID或标签ID');
      return;
    }
    
    const response = await axios.post(`${BASE_URL}/police-tags`, {
      policeId: testPoliceId,
      tagId: testTagId
    }, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('添加民警标签成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('添加民警标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试移除民警标签
async function testRemovePoliceTag() {
  console.log('\n=== 测试移除民警标签 ===');
  try {
    if (!testPoliceId || !testTagId) {
      console.log('缺少民警ID或标签ID');
      return;
    }
    
    const response = await axios.delete(`${BASE_URL}/police-tags`, {
      data: {
        policeId: testPoliceId,
        tagId: testTagId
      },
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('移除民警标签成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('移除民警标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试添加重复标签
async function testAddDuplicatePoliceTag() {
  console.log('\n=== 测试添加重复标签 ===');
  try {
    if (!testPoliceId || !testTagId) {
      console.log('缺少民警ID或标签ID');
      return;
    }
    
    // 先添加一次
    await axios.post(`${BASE_URL}/police-tags`, {
      policeId: testPoliceId,
      tagId: testTagId
    }, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    // 再次添加相同的标签
      await axios.post(`${BASE_URL}/police-tags`, {
        policeId: testPoliceId,
        tagId: testTagId
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    
    console.log('测试失败: 应该不允许添加重复标签');
  } catch (error) {
    console.log('预期的重复标签错误:', error.response?.status, error.response?.data);
  }
}

// 测试未授权访问
async function testUnauthorizedAccess() {
  console.log('\n=== 测试未授权访问 ===');
  try {
    if (!testPoliceId) return;
    
    await axios.get(`${BASE_URL}/police-tags/${testPoliceId}`);
    console.log('测试失败: 未授权访问应该被拒绝');
  } catch (error) {
    console.log('预期的未授权错误:', error.response?.status);
  }
}

// 执行所有测试
async function runAllTests() {
  try {
    console.log('开始测试民警标签关联接口...');
    
    // 获取民警ID用于测试
    await getTestPoliceId();
    
    // 先测试未授权情况
    await testUnauthorizedAccess();
    
    // 获取token
    await getToken();
    
    // 创建测试用的标签
    await createTestTag();
    
    // 测试获取民警标签列表（初始为空）
    await testGetPoliceTags();
    
    // 测试添加民警标签
    await testAddPoliceTag();
    
    // 测试获取民警标签列表（添加后）
    await testGetPoliceTags();
    
    // 测试添加重复标签
    await testAddDuplicatePoliceTag();
    
    // 测试移除民警标签
    await testRemovePoliceTag();
    
    // 测试获取民警标签列表（移除后）
    await testGetPoliceTags();
    
    console.log('\n✅ 民警标签关联接口测试完成！');
  } catch (error) {
    console.error('\n❌ 测试过程中出现错误:', error.message);
  } finally {
    // 清理测试数据
    await cleanupTestData();
  }
}

// 运行测试
runAllTests();