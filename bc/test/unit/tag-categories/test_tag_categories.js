// 测试标签分类接口
const axios = require('axios');
const mysql = require('mysql2/promise');

// 测试配置
const BASE_URL = 'http://localhost:3000/api';
let token = null;
let testCategoryId = null;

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

// 测试获取标签分类列表
async function testGetTagCategories() {
  console.log('\n=== 测试获取标签分类列表 ===');
  try {
    const response = await axios.get(`${BASE_URL}/tag-categories`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('获取标签分类列表成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('获取标签分类列表失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试创建标签分类
async function testCreateTagCategory() {
  console.log('\n=== 测试创建标签分类 ===');
  try {
    const testCategory = {
      name: '测试分类_' + Date.now(),
      description: '这是一个测试分类',
      sort_order: 999
    };
    
    const response = await axios.post(`${BASE_URL}/tag-categories`, testCategory, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('创建标签分类成功:', response.data);
    testCategoryId = response.data.id;
    return response.data;
  } catch (error) {
    console.error('创建标签分类失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试更新标签分类
async function testUpdateTagCategory() {
  console.log('\n=== 测试更新标签分类 ===');
  try {
    if (!testCategoryId) {
      console.log('没有可更新的标签分类ID');
      return;
    }
    
    const updateData = {
      name: '更新后的测试分类_' + Date.now(),
      description: '这是更新后的测试分类描述',
      sort_order: 888
    };
    
    const response = await axios.put(`${BASE_URL}/tag-categories/${testCategoryId}`, updateData, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('更新标签分类成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('更新标签分类失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试删除标签分类
async function testDeleteTagCategory() {
  console.log('\n=== 测试删除标签分类 ===');
  try {
    if (!testCategoryId) {
      console.log('没有可删除的标签分类ID');
      return;
    }
    
    const response = await axios.delete(`${BASE_URL}/tag-categories/${testCategoryId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('删除标签分类成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('删除标签分类失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试未授权访问
async function testUnauthorizedAccess() {
  console.log('\n=== 测试未授权访问 ===');
  try {
    await axios.get(`${BASE_URL}/tag-categories`);
    console.log('测试失败: 未授权访问应该被拒绝');
  } catch (error) {
    console.log('预期的未授权错误:', error.response?.status);
  }
}

// 执行所有测试
async function runAllTests() {
  try {
    console.log('开始测试标签分类接口...');
    
    // 先测试未授权情况
    await testUnauthorizedAccess();
    
    // 获取token
    await getToken();
    
    // 测试获取标签分类列表
    await testGetTagCategories();
    
    // 测试创建标签分类
    await testCreateTagCategory();
    
    // 测试更新标签分类
    await testUpdateTagCategory();
    
    // 测试再次获取标签分类列表
    await testGetTagCategories();
    
    // 测试删除标签分类
    await testDeleteTagCategory();
    
    console.log('\n✅ 标签分类接口测试完成！');
  } catch (error) {
    console.error('\n❌ 测试过程中出现错误:', error.message);
  } finally {
    // 清理测试数据
    await cleanupTestData();
  }
}

// 运行测试
runAllTests();