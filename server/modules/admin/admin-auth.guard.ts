import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AdminProfile } from '@shared/api.interface';
import { AdminService } from './admin.service';
import { extractAdminToken } from './admin-auth.util';

export type AdminRequest = Request & { adminProfile?: AdminProfile };

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly adminService: AdminService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = extractAdminToken(request);
    if (!token) {
      throw new UnauthorizedException('请先登录管理后台');
    }
    const profile = await this.adminService.getProfileByToken(token);
    if (!profile) {
      throw new UnauthorizedException('登录已失效，请重新登录');
    }
    request.adminProfile = profile;
    return true;
  }
}
