import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { AuthService, User } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login with secret key' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid secret key' })
  async login(@Body() body: { secretKey: string }) {
    return this.authService.login(body.secretKey);
  }

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  async register(@Body() body: { name: string; secretKey?: string }) {
    const user = await this.authService.register(body.name, body.secretKey);
    return {
      user: {
        id: user.id,
        name: user.name,
        secretKey: user.secretKey,
        createdAt: user.createdAt,
      },
    };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Req() req: any) {
    const user = await this.authService.getUserById(req.user.sub);
    return {
      user: {
        id: user.id,
        name: user.name,
        createdAt: user.createdAt,
        lastActive: user.lastActive,
      },
    };
  }

  @Get('users')
  @ApiOperation({ summary: 'Get all users (for demo purposes)' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  getAllUsers() {
    const users = this.authService.getAllUsers();
    return {
      users: users.map(user => ({
        id: user.id,
        name: user.name,
        createdAt: user.createdAt,
        lastActive: user.lastActive,
      })),
    };
  }

  @Get('users/active')
  @ApiOperation({ summary: 'Get active users' })
  @ApiResponse({ status: 200, description: 'Active users retrieved successfully' })
  getActiveUsers() {
    const users = this.authService.getActiveUsers();
    return {
      users: users.map(user => ({
        id: user.id,
        name: user.name,
        lastActive: user.lastActive,
      })),
      count: users.length,
    };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get authentication statistics' })
  @ApiResponse({ status: 200, description: 'Stats retrieved successfully' })
  getStats() {
    const allUsers = this.authService.getAllUsers();
    const activeUsers = this.authService.getActiveUsers();
    const activeSessions = this.authService.getActiveSessions();

    return {
      totalUsers: allUsers.length,
      activeUsers: activeUsers.length,
      activeSessions,
      timestamp: new Date(),
    };
  }
}
