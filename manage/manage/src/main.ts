import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { registerLocaleData } from '@angular/common';
import zh from '@angular/common/locales/zh';

// 注册中文区域数据
registerLocaleData(zh);

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
