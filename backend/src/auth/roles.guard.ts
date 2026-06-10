import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { OrganizationService } from "../organization/organization.service";
import { Organization } from "../organization/organization.entity";
import { SubscriptionPlan } from "../organization/subscription-plan.entity";

export const ROLES_KEY = "roles";
export const FEATURES_KEY = "requiredFeatures";

/**
 * Decorator: restrict endpoint to specific roles.
 * Usage: @Roles('org_admin', 'manager')
 */
export const Roles = (...roles: string[]) => {
  const reflector = new Reflector();
  return (target: any, key?: string, descriptor?: any) => {
    if (descriptor) {
      Reflect.defineMetadata(ROLES_KEY, roles, descriptor.value);
      return descriptor;
    }
    Reflect.defineMetadata(ROLES_KEY, roles, target);
    return target;
  };
};

/**
 * Decorator: require specific plan features.
 * Usage: @RequireFeature('hasSaleModule')
 */
export const RequireFeature = (...features: string[]) => {
  return (target: any, key?: string, descriptor?: any) => {
    if (descriptor) {
      Reflect.defineMetadata(FEATURES_KEY, features, descriptor.value);
      return descriptor;
    }
    Reflect.defineMetadata(FEATURES_KEY, features, target);
    return target;
  };
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private orgService: OrganizationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const requiredFeatures = this.reflector.getAllAndOverride<string[]>(
      FEATURES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException("Not authenticated");
    }

    // Super admins bypass all checks
    if (user.isSuperAdmin) {
      return true;
    }

    // Check roles
    if (requiredRoles && requiredRoles.length > 0) {
      // Super admins can access super_admin endpoints via isSuperAdmin flag
      const hasRole =
        requiredRoles.includes(user.role) ||
        (requiredRoles.includes("super_admin") && user.isSuperAdmin);
      if (!hasRole) {
        throw new ForbiddenException(
          `Insufficient permissions. Required: ${requiredRoles.join(" or ")}. Your role: ${user.role}`,
        );
      }
    }

    // Check feature gating
    if (
      requiredFeatures &&
      requiredFeatures.length > 0 &&
      user.organizationId
    ) {
      const org = await this.orgService.findOne(user.organizationId);
      const plan = await this.orgService.getPlanBySlug(org.planSlug);

      if (!plan) {
        throw new ForbiddenException("No subscription plan found");
      }

      // Check trial expiration
      if (org.trialEndsAt && new Date(org.trialEndsAt) < new Date()) {
        throw new ForbiddenException(
          "Your trial has expired. Please upgrade your plan.",
        );
      }

      for (const feature of requiredFeatures) {
        if (!(plan as any)[feature]) {
          throw new ForbiddenException(
            `This feature requires a higher plan. Please upgrade to access: ${feature}`,
          );
        }
      }
    }

    return true;
  }
}
