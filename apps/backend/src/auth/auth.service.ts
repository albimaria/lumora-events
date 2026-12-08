import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { logActivity } from '../common/utils/activity.js';

// Used to equalise timing when the email does not exist (prevents user enumeration).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 12);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const admin = await this.prisma.admin.findUnique({ where: { email: email.toLowerCase() } });
    const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
    if (!admin || !ok) throw new UnauthorizedException('Invalid email or password');

    await this.prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
    await logActivity(this.prisma, admin.id, 'LOGIN', 'Admin', admin.id, `${admin.name} signed in`);

    const token = await this.jwt.signAsync({ sub: admin.id, role: admin.role });
    return { token, admin: this.publicAdmin(admin) };
  }

  async me(id: string) {
    const admin = await this.prisma.admin.findUniqueOrThrow({ where: { id } });
    return this.publicAdmin(admin);
  }

  async changePassword(id: string, current: string, next: string) {
    const admin = await this.prisma.admin.findUniqueOrThrow({ where: { id } });
    if (!(await bcrypt.compare(current, admin.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (current === next) throw new BadRequestException('Choose a different password');
    await this.prisma.admin.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(next, 12), mustChangePassword: false },
    });
    await logActivity(this.prisma, id, 'UPDATE', 'Admin', id, 'Changed account password');
    return { success: true };
  }

  private publicAdmin(a: { id: string; email: string; name: string; role: string; mustChangePassword: boolean }) {
    return { id: a.id, email: a.email, name: a.name, role: a.role, mustChangePassword: a.mustChangePassword };
  }
}
