import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleName } from '../../../common/constants/roles';
import { PrismaService } from '../../../database/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user?.id) {
      return false;
    }
    if (user.roles?.includes(RoleName.SUPER_ADMIN)) {
      return true;
    }

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: {
        deletedAt: null,
        role: {
          deletedAt: null,
          users: {
            some: {
              userId: user.id,
              deletedAt: null,
            },
          },
        },
        permission: {
          deletedAt: null,
        },
      },
      include: {
        permission: {
          select: {
            resource: true,
            action: true,
          },
        },
      },
    });

    const userPermissionSet = new Set(
      rolePermissions.map(
        (rp) => `${rp.permission.resource}.${rp.permission.action}`,
      ),
    );

    return requiredPermissions.every((perm) => userPermissionSet.has(perm));
  }
}
