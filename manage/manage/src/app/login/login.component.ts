import { Component } from '@angular/core';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from './login.service';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-login',
  imports: [
    NzFormModule,
    NzInputModule,
    NzButtonModule,
    NzCardModule,
    NzTypographyModule,
    NzDividerModule,
    ReactiveFormsModule
  ],
  templateUrl: './login.html',
  styles: [
    `.login-container {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      background: #f0f2f5;
    }
    .login-card {
      width: 400px;
      padding: 24px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
    .login-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .login-title {
      font-size: 24px;
      color: #1890ff;
      margin-bottom: 8px;
    }
    .login-description {
      font-size: 14px;
      color: #8c8c8c;
    }
    .login-button {
      width: 100%;
      margin-top: 16px;
    }
    .other-login {
      display: flex;
      justify-content: space-around;
      margin-top: 16px;
    }
    .other-login-btn {
      flex: 1;
      margin: 0 8px;
    }
    nz-form-item {
      margin-bottom: 16px;
    }
    `
  ]
})export class LoginComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private loginService = inject(LoginService);
  
  loginForm: FormGroup = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });
  
  handleLogin(): void {
    if (this.loginForm.valid) {
      const { username, password } = this.loginForm.value;
      
      // 使用LoginService进行登录验证
      this.loginService.login(username, password).subscribe({
        next: (response) => {
          console.log('Login response:', response);
          // 适配后端返回的数据结构 - token和userInfo在data对象中
          if (response.success && response.data && response.data.token) {
            // 使用后端返回的用户信息，完整保存所有字段
            const userInfo = {
              id: response.data.user.id,
              username: response.data.user.username,
              role: response.data.user.role,
              full_name: response.data.user.full_name,
              name: response.data.user.full_name || username,
              department: response.data.user.department
            };
            // 保存登录信息
            this.loginService.saveLoginInfo(response.data.token, userInfo);
            console.log('登录信息已保存，准备跳转到首页');
            
            // 跳转到首页 - 使用replace避免用户可以返回到登录页
            this.router.navigate(['/home'], { replaceUrl: true });
            console.log('路由跳转命令已执行');
          } else {
            alert(response.message || '登录失败，请重试');
          }
        },
        error: (error) => {
          alert('登录请求失败，请重试');
          console.error('Login error:', error);
        }
      });
    }
  }
}
