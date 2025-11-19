// 测试上传附件接口
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// 测试配置
const BASE_URL = 'http://localhost:3000/api';
const TEST_FILE_PATH = path.join(__dirname, '../../../testdata/test-image.jpg');
const TEST_PDF_PATH = path.join(__dirname, '../../../testdata/test-file1.pdf');
let TEST_WARNING_ID = null; // 将从数据库获取

// 先获取token
async function getToken() {
  try {
    // 尝试使用不同的登录参数格式
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123' // 使用刚刚创建的测试账号密码
    });
    
    console.log('获取Token响应:', response.data);
    // 检查token可能的字段名
    const token = response.data.token || response.data.accessToken || response.data.data?.token;
    
    if (!token) {
      throw new Error('响应中未找到token');
    }
    
    console.log('获取Token成功:', token);
    return token;
  } catch (error) {
    console.error('获取Token失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试上传图片附件
async function testUploadImageAttachment(token) {
  console.log('\n=== 测试上传图片附件 ===');
  
  try {
    // 创建form-data
    const formData = new FormData();
    formData.append('file', fs.createReadStream(TEST_FILE_PATH));
    formData.append('description', '测试图片附件');
    
    // 发送请求
    const response = await axios.post(
      `${BASE_URL}/risk-warnings/${TEST_WARNING_ID}/attachments`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('上传成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('上传失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试上传PDF附件
async function testUploadPdfAttachment(token) {
  console.log('\n=== 测试上传PDF附件 ===');
  
  try {
    // 创建form-data
    const formData = new FormData();
    formData.append('file', fs.createReadStream(TEST_PDF_PATH));
    formData.append('description', '测试PDF附件');
    
    // 发送请求
    const response = await axios.post(
      `${BASE_URL}/risk-warnings/${TEST_WARNING_ID}/attachments`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('上传成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('上传失败:', error.response?.data || error.message);
    throw error;
  }
}

// 测试上传无效的预警ID
async function testUploadWithInvalidWarningId(token) {
  console.log('\n=== 测试上传无效的预警ID ===');
  
  try {
    const formData = new FormData();
    formData.append('file', fs.createReadStream(TEST_FILE_PATH));
    
    const response = await axios.post(
      `${BASE_URL}/risk-warnings/999999/attachments`, // 不存在的预警ID
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('测试失败: 应该返回404但成功了');
  } catch (error) {
    console.log('预期的错误:', error.response?.status, error.response?.data);
  }
}

// 测试未授权上传
async function testUploadWithoutAuth() {
  console.log('\n=== 测试未授权上传 ===');
  
  try {
    const formData = new FormData();
    formData.append('file', fs.createReadStream(TEST_FILE_PATH));
    
    const response = await axios.post(
      `${BASE_URL}/risk-warnings/${TEST_WARNING_ID}/attachments`,
      formData
    );
    
    console.log('测试失败: 应该返回401但成功了');
  } catch (error) {
    console.log('预期的错误:', error.response?.status, error.response?.data);
  }
}

// 从数据库获取预警ID
async function getWarningIdFromDatabase() {
  console.log('\n=== 从数据库获取预警ID ===');
  const mysql = require('mysql2/promise');
  
  try {
    // 硬编码数据库配置
    const dbConfig = {
      host: 'localhost',
      user: 'root',
      password: 'root',
      database: 'dwgl'
    };
    
    // 创建数据库连接
    const connection = await mysql.createConnection(dbConfig);
    
    // 查询第一个预警ID
    const [rows] = await connection.execute(
      'SELECT id FROM risk_warnings ORDER BY id LIMIT 1'
    );
    
    await connection.end();
    
    if (rows.length > 0) {
      TEST_WARNING_ID = rows[0].id;
      console.log('成功获取预警ID:', TEST_WARNING_ID);
      return TEST_WARNING_ID;
    } else {
      console.log('数据库中没有预警记录，尝试使用一个合理的默认值');
      TEST_WARNING_ID = 1;
      console.log('使用默认预警ID:', TEST_WARNING_ID);
      return TEST_WARNING_ID;
    }
  } catch (error) {
    console.error('获取预警ID失败:', error.message);
    console.log('尝试使用默认预警ID: 1');
    TEST_WARNING_ID = 1;
    return TEST_WARNING_ID;
  }
}

// 执行所有测试
async function runAllTests() {
  try {
    console.log('开始测试上传附件接口...');
    
    // 先测试未授权情况
    await testUploadWithoutAuth();
    
    // 获取token
    const token = await getToken();
    
    // 3. 从数据库获取预警ID
    await getWarningIdFromDatabase();
    
    // 测试有效上传
    await testUploadImageAttachment(token);
    await testUploadPdfAttachment(token);
    
    // 测试无效预警ID
    await testUploadWithInvalidWarningId(token);
    
    console.log('\n✅ 所有测试完成！');
  } catch (error) {
    console.error('\n❌ 测试过程中出现错误:', error.message);
  }
}

// 运行测试
runAllTests();