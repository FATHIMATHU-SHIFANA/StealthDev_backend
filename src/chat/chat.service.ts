import { Injectable } from '@nestjs/common';
import { MessageDto, EncryptedMessageDto } from './dto/message.dto';

export interface ChatMessage {
  id: string;
  content: string;
  encryptedContent: string;
  timestamp: Date;
  senderId: string;
  senderName?: string;
  roomId: string;
  type: 'message' | 'system';
}

@Injectable()
export class ChatService {
  private messages: Map<string, ChatMessage[]> = new Map();
  private rooms: Map<string, Set<string>> = new Map();

  private encodeMessage(message: string): string {
    // Simple XOR encoding for demo - in production, use proper encryption
    const secretKey = process.env.SECRET_KEY || 'stealth_dev_key_2024';
    let encoded = '';
    
    for (let i = 0; i < message.length; i++) {
      encoded += String.fromCharCode(
        message.charCodeAt(i) ^ secretKey.charCodeAt(i % secretKey.length)
      );
    }
    
    return Buffer.from(encoded).toString('base64');
  }

  private decodeMessage(encodedMessage: string): string {
    const secretKey = process.env.SECRET_KEY || 'stealth_dev_key_2024';
    
    try {
      const decoded = Buffer.from(encodedMessage, 'base64').toString();
      let result = '';
      
      for (let i = 0; i < decoded.length; i++) {
        result += String.fromCharCode(
          decoded.charCodeAt(i) ^ secretKey.charCodeAt(i % secretKey.length)
        );
      }
      
      return result;
    } catch {
      return 'Failed to decode message';
    }
  }

  createMessage(messageDto: MessageDto, senderId: string, senderName?: string): ChatMessage {
    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      content: messageDto.content,
      encryptedContent: this.encodeMessage(messageDto.content),
      timestamp: new Date(),
      senderId: senderId || 'anonymous',
      senderName,
      roomId: messageDto.roomId || 'general',
      type: 'message',
    };

    this.addMessage(message.roomId, message);
    return message;
  }

  createEncryptedMessage(messageDto: EncryptedMessageDto, senderId: string, senderName?: string): ChatMessage {
    const decodedContent = this.decodeMessage(messageDto.encryptedContent);
    
    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      content: decodedContent,
      encryptedContent: messageDto.encryptedContent,
      timestamp: new Date(),
      senderId: senderId || 'anonymous',
      senderName,
      roomId: messageDto.roomId || 'general',
      type: 'message',
    };

    this.addMessage(message.roomId, message);
    return message;
  }

  private addMessage(roomId: string, message: ChatMessage) {
    if (!this.messages.has(roomId)) {
      this.messages.set(roomId, []);
    }
    
    const roomMessages = this.messages.get(roomId)!;
    roomMessages.push(message);
    
    // Keep only last 100 messages per room
    if (roomMessages.length > 100) {
      roomMessages.splice(0, roomMessages.length - 100);
    }
  }

  getMessages(roomId: string): ChatMessage[] {
    return this.messages.get(roomId) || [];
  }

  getEncodedMessages(roomId: string): ChatMessage[] {
    const messages = this.getMessages(roomId);
    return messages.map(msg => ({
      ...msg,
      content: msg.encryptedContent,
    }));
  }

  joinRoom(roomId: string, clientId: string): void {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }
    this.rooms.get(roomId)!.add(clientId);
  }

  leaveRoom(roomId: string, clientId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.delete(clientId);
      if (room.size === 0) {
        this.rooms.delete(roomId);
        this.messages.delete(roomId);
      }
    }
  }

  getRoomClients(roomId: string): string[] {
    return Array.from(this.rooms.get(roomId) || []);
  }

  getActiveRooms(): string[] {
    return Array.from(this.rooms.keys());
  }

  generateFakeDevMessage(): ChatMessage {
    const fakeMessages = [
      'Processing user request...',
      'Cache miss for key',
      'Validating input parameters',
      'Executing database query',
      'Rendering template',
      'Loading configuration',
      'Checking permissions',
      'Logging user activity',
      'API response received',
      'Data validation passed',
    ];

    const randomMessage = fakeMessages[Math.floor(Math.random() * fakeMessages.length)];
    
    return {
      id: `fake_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      content: randomMessage,
      encryptedContent: this.encodeMessage(randomMessage),
      timestamp: new Date(),
      senderId: 'system',
      roomId: 'general',
      type: 'system',
    };
  }
}
