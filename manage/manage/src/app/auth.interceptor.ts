import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * 全局HTTP拦截器，负责为所有API请求添加认证Token
 * 确保与attachment.service.ts中的getHeaders()方法保持一致的Token处理方式
 * 所有API请求都会自动携带Bearer Token，无需在每个service中单独实现
 */
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    console.log('拦截器被调用，请求URL:', req.url);
    // 从本地存储获取token，与attachment.service.ts中的实现保持一致
    const token = localStorage.getItem('token');
    console.log('获取到的token:', token ? '存在' : '不存在');
    
    // 检查token是否存在
    if (token) {
      try {
        // 创建包含Authorization头的新请求
        const authReq = req.clone({
          headers: req.headers
            .set('Authorization', `Bearer ${token}`)
            .set('X-Interceptor-Test', 'Interceptor-Working') // 添加测试头用于验证
        });
        console.log('已添加Authorization和测试头');
        return next.handle(authReq);
      } catch (error) {
        console.error('添加认证头失败:', error);
      }
    }
    
    // 确保总是返回请求
    return next.handle(req);
  }
}