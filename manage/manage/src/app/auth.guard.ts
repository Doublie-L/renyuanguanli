import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  console.log('认证守卫检查开始');
  
  // 检查URL参数中是否包含forceLogin=true，如果有则强制显示登录页面
  const forceLogin = new URLSearchParams(window.location.search).get('forceLogin') === 'true';
  console.log('ForceLogin参数:', forceLogin);
  
  // 如果设置了forceLogin=true，清除登录状态并重定向到登录页面
  if (forceLogin) {
    console.log('检测到forceLogin=true，清除登录状态');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    router.navigate(['/login']);
    return false;
  }
  
  // 检查用户是否已登录 - 同时检查token
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const hasToken = !!localStorage.getItem('token');
  console.log('登录状态检查 - isLoggedIn:', isLoggedIn, 'hasToken:', hasToken);
  
  // 改进的登录状态验证
  if (isLoggedIn || hasToken) {
    console.log('登录验证通过，允许访问');
    return true;
  } else {
    console.log('未登录，重定向到登录页面');
    // 未登录则重定向到登录页面
    router.navigate(['/login']);
    return false;
  }
};