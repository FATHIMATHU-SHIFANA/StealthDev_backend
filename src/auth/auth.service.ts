import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface User {
  id: string;
  name: string;
  secretKey: string;
  createdAt: Date;
  lastActive: Date;
}

@Injectable()
export class AuthService {
  private users: Map<string, User> = new Map();
  private sessions: Map<string, string> = new Map(); // token -> userId

  constructor(private readonly jwtService: JwtService) {
    // Initialize with some demo users
    this.initializeDemoUsers();
  }

  private initializeDemoUsers() {
    const demoUsers = [
      {
        id: 'user_1',
        name: 'Alice',
        secretKey: 'alice_secret_key_2024',
      },
      {
        id: 'user_2', 
        name: 'Bob',
        secretKey: 'bob_secret_key_2024',
      },
      {
        id: 'user_3',
        name: 'Charlie',
        secretKey: 'charlie_secret_key_2024',
      },
    ];

    demoUsers.forEach(user => {
      this.users.set(user.id, {
        ...user,
        createdAt: new Date(),
        lastActive: new Date(),
      });
    });
  }

  async validateSecretKey(secretKey: string): Promise<User | null> {
    // Find user by secret key
    for (const user of this.users.values()) {
      if (user.secretKey === secretKey) {
        user.lastActive = new Date();
        return user;
      }
    }
    return null;
  }

  async login(secretKey: string) {
    const user = await this.validateSecretKey(secretKey);
    
    if (!user) {
      throw new Error('Invalid secret key');
    }

    const payload = {
      sub: user.id,
      name: user.name,
      iat: Math.floor(Date.now() / 1000),
    };

    const token = this.jwtService.sign(payload);
    this.sessions.set(token, user.id);

    return {
      access_token: token,
      user: {
        id: user.id,
        name: user.name,
      },
    };
  }

  async validateToken(token: string): Promise<User | null> {
    try {
      const payload = this.jwtService.verify(token);
      const userId = payload.sub;
      
      const user = this.users.get(userId);
      if (user) {
        user.lastActive = new Date();
        return user;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async logout(token: string) {
    this.sessions.delete(token);
  }

  async register(name: string, secretKey?: string): Promise<User> {
    const userId = `user_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const userSecretKey = secretKey || this.generateSecretKey();

    const user: User = {
      id: userId,
      name,
      secretKey: userSecretKey,
      createdAt: new Date(),
      lastActive: new Date(),
    };

    this.users.set(userId, user);

    return user;
  }

  private generateSecretKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let result = '';
    for (let i = 0; i < 16; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  getUserById(userId: string): User | null {
    return this.users.get(userId) || null;
  }

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  getActiveUsers(): User[] {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    return Array.from(this.users.values()).filter(
      user => user.lastActive > fiveMinutesAgo
    );
  }

  updateUserActivity(userId: string): void {
    const user = this.users.get(userId);
    if (user) {
      user.lastActive = new Date();
    }
  }

  getActiveSessions(): number {
    return this.sessions.size;
  }
}
