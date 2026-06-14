import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { User } from "./user.entity";
import { RegisterDto, LoginDto } from "./dto/auth.dto";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(
    registerDto: RegisterDto,
  ): Promise<{ token: string; user: Partial<User> }> {
    const { email, password, fullName } = registerDto;

    // Check if user exists by email
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });
    if (existingUser) {
      throw new ConflictException("Email already registered");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = this.userRepository.create({
      email,
      username: registerDto.username || email.split("@")[0],
      password: hashedPassword,
      fullName,
      organizationId: registerDto.organizationId || undefined,
      role: registerDto.organizationId ? "staff" : "org_admin",
    });
    await this.userRepository.save(user);

    // Generate token
    const token = this.generateToken(user);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        organizationId: user.organizationId,
        role: user.role,
      },
    };
  }

  async login(
    loginDto: LoginDto,
  ): Promise<{ token: string; user: Partial<User> }> {
    const { email, password } = loginDto;

    // Find user by email
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // Update last login
    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    // Generate token
    const token = this.generateToken(user);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        organizationId: user.organizationId,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
      },
    };
  }

  async getProfile(userId: number): Promise<Partial<User>> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      organizationId: user.organizationId,
      role: user.role,
      isSuperAdmin: user.isSuperAdmin,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  async checkOrganization(
    userId: number,
  ): Promise<{ hasOrganization: boolean; organizationId: number | null }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    return {
      hasOrganization: !!user.organizationId,
      organizationId: user.organizationId,
    };
  }

  async updateProfile(
    userId: number,
    data: {
      fullName?: string;
      email?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    if (data.fullName) user.fullName = data.fullName;
    if (data.email) user.email = data.email;

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new UnauthorizedException(
          "Current password is required to set a new password",
        );
      }
      const bcrypt = require("bcryptjs");
      const isValid = await bcrypt.compare(data.currentPassword, user.password);
      if (!isValid) {
        throw new UnauthorizedException("Current password is incorrect");
      }
      user.password = await bcrypt.hash(data.newPassword, 10);
    }

    await this.userRepository.save(user);
    return { message: "Profile updated successfully" };
  }

  private generateToken(user: User): string {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      isSuperAdmin: user.isSuperAdmin,
    };
    return this.jwtService.sign(payload);
  }
}
