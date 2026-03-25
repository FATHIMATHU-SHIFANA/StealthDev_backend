import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ChatService, ChatMessage } from './chat.service';
import { MessageDto, EncryptedMessageDto } from './dto/message.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('message')
  @ApiOperation({ summary: 'Send a new message' })
  @ApiResponse({ status: 201, description: 'Message sent successfully' })
  createMessage(@Body() messageDto: MessageDto): ChatMessage {
    return this.chatService.createMessage(messageDto, 'web_client');
  }

  @Post('message/encrypted')
  @ApiOperation({ summary: 'Send an encrypted message' })
  @ApiResponse({ status: 201, description: 'Encrypted message sent successfully' })
  createEncryptedMessage(@Body() messageDto: EncryptedMessageDto): ChatMessage {
    return this.chatService.createEncryptedMessage(messageDto, 'web_client');
  }

  @Get('messages/:roomId')
  @ApiOperation({ summary: 'Get messages from a room' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  getMessages(
    @Param('roomId') roomId: string,
    @Query('encoded') encoded?: string,
  ): ChatMessage[] {
    if (encoded === 'true') {
      return this.chatService.getEncodedMessages(roomId);
    }
    return this.chatService.getMessages(roomId);
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Get all active rooms' })
  @ApiResponse({ status: 200, description: 'Active rooms retrieved successfully' })
  getActiveRooms(): string[] {
    return this.chatService.getActiveRooms();
  }

  @Get('rooms/:roomId/clients')
  @ApiOperation({ summary: 'Get clients in a room' })
  @ApiResponse({ status: 200, description: 'Room clients retrieved successfully' })
  getRoomClients(@Param('roomId') roomId: string): string[] {
    return this.chatService.getRoomClients(roomId);
  }

  @Get('fake')
  @ApiOperation({ summary: 'Generate a fake developer message' })
  @ApiResponse({ status: 200, description: 'Fake message generated successfully' })
  generateFakeMessage(): ChatMessage {
    return this.chatService.generateFakeDevMessage();
  }
}
