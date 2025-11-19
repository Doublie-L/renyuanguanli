import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { HomeComponent } from './home/home.component';
import { authGuard } from './auth.guard';
import { ProfileComponent } from './home/profile/profile.component';
import { AlertCenterComponent } from './home/alert-center/alert-center.component';
import { ModelListComponent } from './home/model-list/model-list.component';
import { UserManagementComponent } from './home/user-management/user-management.component';
import { TagManagementComponent } from './home/tag-management/tag-management.component';
import { CategoryManagementComponent } from './home/tag-management/category-management/category-management.component';
import { TagListComponent } from './home/tag-management/tag-list/tag-list.component';
import { PoliceTagsComponent } from './home/tag-management/police-tags/police-tags.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'home',
    component: HomeComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'profile',
        pathMatch: 'full'
      },
      {
        path: 'profile',
        component: ProfileComponent
      },
      {
        path: 'alert-center',
        component: AlertCenterComponent
      },
      {
        path: 'model-list',
        component: ModelListComponent
      },
      {
        path: 'user-management',
        component: UserManagementComponent
      },
      {
        path: 'tag-management',
        component: TagManagementComponent,
        children: [
          {
            path: '',
            redirectTo: 'category-management',
            pathMatch: 'full'
          },
          {
            path: 'category-management',
            component: CategoryManagementComponent
          },
          {
            path: 'tag-list',
            component: TagListComponent
          },
          {
            path: 'police-tags',
            component: PoliceTagsComponent
          }
        ]
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
