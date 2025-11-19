// 测试标签接口
const axios = require('axios');
const mysql = require('mysql2/promise');

// 测试配置
const BASE_URL = 'http://localhost:3000/api';
let token = null;
let testCategoryId = null;
let testTagId = null;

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
    
    // 先删除所有与测试分类相关的标签（避免外键约束错误）
    if (testCategoryId) {
      const [tagResults] = await connection.execute('DELETE FROM tags WHERE category_id = ?', [testCategoryId]);
      console.log(`已删除分类 ${testCategoryId} 相关的标签: ${tagResults.affectedRows} 个`);
    }
    
    // 然后删除测试创建的标签分类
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

// 创建测试用的标签分类
async function createTestCategory() {
  try {
    const response = await axios.post(`${BASE_URL}/tag-categories`, {
      name: '测试标签分类_' + Date.now(),
      description: '用于测试标签的分类',
      sort_order: 999
    }, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('创建标签分类响应:', response.data);
    // 从响应中提取正确的ID字段
    testCategoryId = response.data.id || response.data.data?.id;
    
    if (!testCategoryId) {
      throw new Error('无法从响应中获取分类ID');
    }
    
    console.log('创建测试标签分类成功:', testCategoryId);
    return testCategoryId;
  } catch (error) {
    console.error('创建测试标签分类失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试获取标签列表
async function testGetTags() {
  console.log('\n=== 测试获取标签列表 ===');
  try {
    const response = await axios.get(`${BASE_URL}/tags`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    // 检查响应格式并获取数据
    const data = response.data.data || response.data;
    const count = Array.isArray(data) ? data.length : 0;
    
    console.log('获取标签列表成功，共', count, '个标签');
    return data;
  } catch (error) {
    console.error('获取标签列表失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试按分类筛选获取标签
async function testGetTagsByCategory() {
  console.log('\n=== 测试按分类筛选获取标签 ===');
  try {
    const response = await axios.get(`${BASE_URL}/tags?categoryId=${testCategoryId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    // 检查响应格式并获取数据
    const data = response.data.data || response.data;
    const count = Array.isArray(data) ? data.length : 0;
    
    console.log(`按分类 ${testCategoryId} 筛选标签成功，共`, count, '个标签');
    return data;
  } catch (error) {
    console.error('按分类筛选获取标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试创建标签
async function testCreateTag() {
  console.log('\n=== 测试创建标签 ===');
  try {
    const testTag = {
      name: '测试标签_' + Date.now(),
      color: '#FF5733',
      description: '这是一个测试标签',
      categoryId: testCategoryId,
      sortOrder: 999
    };
    
    const response = await axios.post(`${BASE_URL}/tags`, testTag, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('创建标签成功:', response.data);
    // 从响应中提取正确的标签ID
    testTagId = response.data.id || response.data.data?.id;
    
    if (!testTagId) {
      console.log('警告：无法从响应中获取标签ID');
    }
    
    return response.data;
  } catch (error) {
    console.error('创建标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试更新标签
async function testUpdateTag() {
  console.log('\n=== 测试更新标签 ===');
  try {
    if (!testTagId) {
      console.log('没有可更新的标签ID');
      return;
    }
    
    const updateData = {
      name: '更新后的测试标签_' + Date.now(),
      color: '#33FF57',
      description: '这是更新后的测试标签描述',
      categoryId: testCategoryId,
      sortOrder: 888
    };
    
    const response = await axios.put(`${BASE_URL}/tags/${testTagId}`, updateData, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('更新标签成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('更新标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试删除标签
async function testDeleteTag() {
  console.log('\n=== 测试删除标签 ===');
  try {
    if (!testTagId) {
      console.log('没有可删除的标签ID');
      return;
    }
    
    const response = await axios.delete(`${BASE_URL}/tags/${testTagId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('删除标签成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('删除标签失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试未授权访问
async function testUnauthorizedAccess() {
  console.log('\n=== 测试未授权访问 ===');
  try {
    await axios.get(`${BASE_URL}/tags`);
    console.log('测试失败: 未授权访问应该被拒绝');
  } catch (error) {
    console.log('预期的未授权错误:', error.response?.status);
  }
}

// 执行所有测试
async function runAllTests() {
  try {
    console.log('开始测试标签接口...');
    
    // 先测试未授权情况
    await testUnauthorizedAccess();
    
    // 获取token
    await getToken();
    
    // 创建测试用的标签分类
    await createTestCategory();
    
    // 测试获取标签列表
    await testGetTags();
    
    // 测试创建标签
    await testCreateTag();
    
    // 测试按分类筛选获取标签
    await testGetTagsByCategory();
    
    // 测试更新标签
    await testUpdateTag();
    
    // 测试再次获取标签列表
    await testGetTags();
    
    // 测试删除标签
    await testDeleteTag();
    
    console.log('\n✅ 标签接口测试完成！');
  } catch (error) {
    console.error('\n❌ 测试过程中出现错误:', error.message);
  } finally {
    // 清理测试数据
    await cleanupTestData();
  }
}

// 运行测试
runAllTests();