import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { inject } from '@angular/core';


@Component({
  selector: 'app-home',
  imports: [
    CommonModule,
    RouterLink,
    RouterOutlet,
    NzLayoutModule,
    NzMenuModule,
    NzButtonModule,
    NzCardModule,
    NzTypographyModule,
    NzIconModule
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})export class HomeComponent {
  private router = inject(Router);
  username = this.getCurrentUsername();
  
  getCurrentUsername(): string {
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        return userInfo.full_name || userInfo.name || userInfo.username || '';
      } catch (e) {
        console.error('解析用户信息失败:', e);
      }
    }
    return '';
  }
  isCollapsed = false;
  currentContent = 'profile'; // 默认显示个人档案
  
  toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
  }
  
  showContent(content: string): void {
    this.currentContent = content;
  }
  
  handleLogout(): void {
    // 清除登录状态
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    
    // 跳转到登录页面
    this.router.navigate(['/login']);
  }
}
