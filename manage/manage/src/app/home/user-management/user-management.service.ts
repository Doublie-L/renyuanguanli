import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';

// 用户接口定义
export interface User {
  id: string;
  username: string;
  status: string;
  full_name?: string;
  role?: string;
  department?: string;
  police_id?: number;
  email?: string;
  loginAttempts?: number;
  lockedUntil?: string;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {
  private apiUrl = '/api/users';

  constructor(private http: HttpClient) { }

  // 获取请求头
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  // 获取用户列表
  getUsers(params?: any): Observable<any> {
    return this.http.get(this.apiUrl, { params, headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error('获取用户列表失败:', error);
        return of({ success: false, message: '获取用户列表失败', data: [] });
      })
    );
  }

  // 获取单个用户信息
  getUserById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error(`获取用户 ${id} 信息失败:`, error);
        return of({ success: false, message: '获取用户信息失败' });
      })
    );
  }

  // 创建用户
  createUser(userData: any): Observable<any> {
    return this.http.post(this.apiUrl, userData, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error('创建用户失败:', error);
        return of({ success: false, message: '创建用户失败' });
      })
    );
  }

  // 更新用户
  updateUser(userId: number, userData: any): Observable<any> {
    const url = `${this.apiUrl}/${userId}`;
    return this.http.put(url, userData, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error(`更新用户 ${userId} 失败:`, error);
        return of({ success: false, message: '更新用户失败' });
      })
    );
  }

  // 删除用户
  deleteUser(userId: number): Observable<any> {
    const url = `${this.apiUrl}/${userId}`;
    return this.http.delete(url, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error(`删除用户 ${userId} 失败:`, error);
        return of({ success: false, message: '删除用户失败' });
      })
    );
  }

  // 重置用户密码
  resetPassword(id: string, newPassword: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/reset-password`, { newPassword }, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error(`重置用户 ${id} 密码失败:`, error);
        return of({ success: false, message: '重置密码失败' });
      })
    );
  }

  // 解锁用户账户
  unlockUser(id: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/unlock`, {}, { headers: this.getHeaders() }).pipe(
      catchError(error => {
        console.error(`解锁用户 ${id} 账户失败:`, error);
        return of({ success: false, message: '解锁账户失败' });
      })
    );
  }
}