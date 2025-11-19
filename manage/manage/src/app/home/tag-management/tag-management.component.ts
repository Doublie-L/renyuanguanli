import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-tag-management',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  templateUrl: './tag-management.component.html',
  styleUrl: './tag-management.component.css'
})
export class TagManagementComponent {

  constructor() { }

}