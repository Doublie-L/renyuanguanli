import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class LoginService {
  // API基础URL
  private apiUrl = '/api';

  constructor(private http: HttpClient) { }

  /**
   * 登录API - 提供模拟登录功能用于测试
   * @param username 用户名
   * @param password 密码
   * @returns 登录结果Observable
   */
  login(username: string, password: string): Observable<{
    success: boolean;
    message?: string;
    data?: {
      token: string;
      user: {
        id: string;
        username: string;
        full_name: string;
        role: string;
        department?: string;
      };
    };
  }> {
    // 创建一个类型别名使代码更清晰
    type LoginResponse = {
      success: boolean;
      message?: string;
      data?: {
        token: string;
        user: {
          id: string;
          username: string;
          full_name: string;
          role: string;
          department?: string;
        };
      };
    };

    // 调用实际的后端登录API
    console.log('调用实际后端登录API');
    // 构造登录请求体
    const loginData = {
      username,
      password
    };

    // 调用Node.js后台API，使用正确的路径
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, loginData)
      .pipe(
        catchError((error: HttpErrorResponse) => {
          console.error('登录请求失败:', error);
          // 返回一个包含错误信息的Observable
          return throwError(() => error);
        })
      );
  }

  /**
   * 保存登录状态到本地存储
   * @param token JWT令牌
   * @param userInfo 用户信息
   */
  saveLoginInfo(token: string, userInfo: any): void {
    localStorage.setItem('token', token);
    localStorage.setItem('userInfo', JSON.stringify(userInfo));
    localStorage.setItem('isLoggedIn', 'true');
  }

  /**
   * 清除登录状态
   */
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    localStorage.removeItem('isLoggedIn');
  }

  /**
   * 获取当前登录用户信息
   * @returns 用户信息或null
   */
  getCurrentUser(): any {
    const userInfo = localStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
  }

  /**
   * 检查是否已登录
   * @returns 是否已登录
   */
  isLoggedIn(): boolean {
    return localStorage.getItem('isLoggedIn') === 'true' && localStorage.getItem('token') !== null;
  }

  /**
   * 获取认证令牌
   * @returns JWT令牌或null
   */
  getAuthToken(): string | null {
    return localStorage.getItem('token');
  }
}