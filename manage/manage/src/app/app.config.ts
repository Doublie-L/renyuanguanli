import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ReactiveFormsModule } from '@angular/forms';
import { importProvidersFrom } from '@angular/core';
import { NzConfig, provideNzConfig } from 'ng-zorro-antd/core/config';
import * as AllIcons from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { IconDefinition } from '@ant-design/icons-angular';

import { routes } from './app.routes';
import { AuthInterceptor } from './auth.interceptor';

// NgZorro配置
const ngZorroConfig: NzConfig = {
  theme: {
    primaryColor: '#1890ff'
  },
  message: {
    nzTop: 60, // 设置消息距离顶部的距离，避免被导航栏挡住
    nzDuration: 3000
  }
};

// 全量注册所有图标
const icons = Object.values(AllIcons) as IconDefinition[];

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    importProvidersFrom(ReactiveFormsModule),
    provideAnimations(),
    provideNzConfig(ngZorroConfig),
    provideNzIcons(icons)
  ]
};
