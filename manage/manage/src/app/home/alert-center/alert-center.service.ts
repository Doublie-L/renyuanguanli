import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';

// 风险级别接口定义
export interface RiskLevel {
  code: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
}

// 风险状态接口定义
export interface RiskStatus {
  code: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
}

// 预警数据接口定义
export interface AlertItem {
  id: string;
  title: string;
  description: string;
  level: string; // 修改为字符串类型以支持所有级别
  time: Date;
  status: string; // 修改为字符串类型以支持所有状态
  source: string;
  personId: string;
  personName: string;
  department: string;
  unit: string;
  code?: string; // 预警编号
}

// 统计数据接口定义
export interface StatisticsData {
  total: number;
  unhandled: number;
  processing: number;
  resolved: number;
  critical: number;
  urgent: number; // 紧急风险统计
  high: number;
  medium: number;
  low: number;
  normal: number; // 普通风险统计
  byDepartment: Array<{ name: string; value: number }>;
  bySource: Array<{ name: string; value: number }>;
  trend?: Array<{ date: string; count: number }>; // 趋势数据
  resolutionRate?: number; // 解决率指标
}

// API响应接口
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  total?: number;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AlertCenterService {
  private apiUrl = '/api/risk-warnings';

  constructor(private http: HttpClient) {
    // 检查localStorage中是否有token
    const token = localStorage.getItem('token');
    console.log('AlertCenterService初始化 - localStorage中的token:', token ? '存在' : '不存在');
  }

  /**
   * 获取风险预警列表
   * @param params 查询参数
   * @returns 预警列表数据
   */
  getAlerts(params: {
    pageNum: number;
    pageSize: number;
    level?: string;
    status?: string;
    dateStart?: string;
    dateEnd?: string;
    history?: string;
  }): Observable<ApiResponse<AlertItem[]>> {
    // 直接构建查询字符串，避免HttpParams可能的问题
    let queryString = `pageNum=${params.pageNum}&pageSize=${params.pageSize}`;
    
    console.log('服务层接收到的查询参数:', params);
    
    // 详细记录level和status参数的类型和完整值
    console.log('服务层接收到的level参数 - 类型:', typeof params.level, '值:', params.level);
    console.log('服务层接收到的status参数 - 类型:', typeof params.status, '值:', params.status);
    
    // 从localStorage获取用户信息，添加userId参数
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        if (userInfo.id) {
          console.log('添加userId参数:', userInfo.id);
          queryString += `&userId=${encodeURIComponent(userInfo.id.toString())}`;
        }
      } catch (error) {
        console.error('解析用户信息失败:', error);
      }
    }
    
    // 手动添加其他参数
    if (params.level !== undefined && params.level !== null) {
      const levelStr = params.level.toString();
      console.log(`添加level参数: '${levelStr}'`);
      queryString += `&level=${encodeURIComponent(levelStr)}`;
    }
    
    if (params.status !== undefined && params.status !== null) {
      const statusStr = params.status.toString();
      console.log(`添加status参数: '${statusStr}'`);
      queryString += `&status=${encodeURIComponent(statusStr)}`;
    }
    
    if (params.dateStart) {
      queryString += `&dateStart=${encodeURIComponent(params.dateStart)}`;
    }
    
    if (params.dateEnd) {
      queryString += `&dateEnd=${encodeURIComponent(params.dateEnd)}`;
    }
    
    if (params.history) {
      queryString += `&history=${encodeURIComponent(params.history)}`;
    }
    
    console.log('最终构建的查询字符串:', queryString);
    const fullUrl = `${this.apiUrl}?${queryString}`;
    console.log('完整请求URL:', fullUrl);

    // 显式设置Authorization头（作为备选方案）
    const token = localStorage.getItem('token');
    
    console.log('发送getAlerts请求 - token状态:', token ? '存在' : '不存在');
    
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<AlertItem[]>>(fullUrl, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取预警数据失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 更新预警状态
   * @param id 预警ID
   * @param status 新状态
   * @param assigneeId 处理人ID（可选）
   * @param remark 操作备注（可选）
   * @returns 更新结果
   */
  updateAlertStatus(id: string, status: string, assigneeId?: string, remark?: string): Observable<ApiResponse<void>> {
    console.log(`更新预警 ${id} 的状态为 ${status}`);
    
    // 构建请求体，包含status和可选的assigneeId和remark
    const requestBody: any = { status };
    if (assigneeId) {
      requestBody.assigneeId = assigneeId;
      console.log(`添加assigneeId参数: ${assigneeId}`);
    }
    if (remark) {
      requestBody.remark = remark;
      console.log(`添加remark参数: ${remark}`);
    }
    
    // 从localStorage获取用户信息，添加userId参数（用于processedBy）
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        if (userInfo.id) {
          requestBody.userId = userInfo.id;
          console.log(`添加userId参数: ${userInfo.id}`);
        }
      } catch (error) {
        console.error('解析用户信息失败:', error);
      }
    }
    
    // 显式设置Authorization头
    const token = localStorage.getItem('token');
    
    console.log('发送updateAlertStatus请求 - token状态:', token ? '存在' : '不存在');
    
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${id}/status`, requestBody, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('更新预警状态失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 获取预警统计数据
   * @returns 统计数据
   */
  getStatistics(): Observable<ApiResponse<StatisticsData>> {
    // 显式设置Authorization头
    const token = localStorage.getItem('token');
    
    console.log('发送getStatistics请求 - token状态:', token ? '存在' : '不存在');
    
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<StatisticsData>>(`${this.apiUrl}/statistics`, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取统计数据失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 获取风险预警级别列表
   * @returns 风险级别列表
   */
  getRiskLevels(): Observable<ApiResponse<RiskLevel[]>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<RiskLevel[]>>('/api/risk-levels', {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取风险级别失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 获取风险预警状态列表
   * @returns 风险状态列表
   */
  getRiskStatuses(): Observable<ApiResponse<RiskStatus[]>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<RiskStatus[]>>('/api/risk-statuses', {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取风险状态失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 获取风险预警状态历史记录
   * @param warningId 预警ID
   * @returns 状态历史记录列表
   */
  getRiskStatusHistory(warningId: string): Observable<ApiResponse<any>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/${warningId}/status-history`, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取风险状态历史失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 添加风险预警状态历史记录
   * @param data 状态历史记录数据
   * @returns 添加结果
   */
  addRiskStatusHistory(data: any): Observable<ApiResponse<any>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/status-history`, data, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('添加风险状态历史失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 创建风险预警
   * @param alertData 预警数据
   * @returns 创建结果
   */
  createAlert(alertData: Partial<AlertItem>): Observable<ApiResponse<AlertItem>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    // 从localStorage获取用户信息，创建请求数据
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        // 确保用户ID存在，但不将其添加到alertData中（避免类型错误）
        if (userInfo.id) {
          console.log('用户ID:', userInfo.id);
        }
      } catch (error) {
        console.error('解析用户信息失败:', error);
      }
    }

    return this.http.post<ApiResponse<AlertItem>>(this.apiUrl, alertData, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('创建预警失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 获取单个风险预警详情
   * @param id 预警ID
   * @returns 预警详情
   */
  getAlertById(id: string): Observable<ApiResponse<AlertItem>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.get<ApiResponse<AlertItem>>(`${this.apiUrl}/${id}`, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('获取预警详情失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 更新风险预警基本信息
   * @param id 预警ID
   * @param updateData 更新数据
   * @returns 更新结果
   */
  updateAlert(id: string, updateData: Partial<AlertItem>): Observable<ApiResponse<AlertItem>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    // 从localStorage获取用户信息
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        // 确保用户ID存在，但不将其添加到updateData中（避免类型错误）
        if (userInfo.id) {
          console.log('用户ID:', userInfo.id);
        }
      } catch (error) {
        console.error('解析用户信息失败:', error);
      }
    }

    return this.http.put<ApiResponse<AlertItem>>(`${this.apiUrl}/${id}`, updateData, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('更新预警失败:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * 删除风险预警
   * @param id 预警ID
   * @returns 删除结果
   */
  deleteAlert(id: string): Observable<ApiResponse<void>> {
    const token = localStorage.getItem('token');
    let httpHeaders = new HttpHeaders();
    if (token) {
      httpHeaders = httpHeaders.append('Authorization', `Bearer ${token}`);
    }

    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${id}`, {
      headers: httpHeaders
    })
      .pipe(
        catchError(error => {
          console.error('删除预警失败:', error);
          return throwError(() => error);
        })
      );
  }
}