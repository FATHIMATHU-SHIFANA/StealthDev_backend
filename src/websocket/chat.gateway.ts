import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService, ChatMessage } from '../chat/chat.service';
import { MessageDto, EncryptedMessageDto } from '../chat/dto/message.dto';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL?.split(',').map((value) => value.trim()) || ['http://localhost:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
  namespace: '/',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly chatService: ChatService) {}

  handleConnection(client: Socket) {
    const username = String(client.handshake.auth?.username || '').trim() || client.id;
    client.data.username = username;
    console.log(`Client connected: ${client.id}`);
    
    // Join default room
    client.join('general');
    this.chatService.joinRoom('general', client.id);
    
    // Send existing messages to new client
    const existingMessages = this.chatService.getMessages('general');
    client.emit('load_messages', existingMessages);
    
    // Notify others
    client.broadcast.to('general').emit('user_joined', {
      userId: client.id,
      senderName: username,
      timestamp: new Date(),
    });
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    
    // Leave all rooms
    const activeRooms = this.chatService.getActiveRooms();
    activeRooms.forEach(roomId => {
      this.chatService.leaveRoom(roomId, client.id);
      client.broadcast.to(roomId).emit('user_left', {
        userId: client.id,
        senderName: client.data.username || client.id,
        timestamp: new Date(),
      });
    });
  }

  @SubscribeMessage('join_room')
  handleJoinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { roomId } = data;
    
    // Leave previous rooms
    const activeRooms = this.chatService.getActiveRooms();
    activeRooms.forEach(room => {
      if (client.rooms.has(room)) {
        client.leave(room);
        this.chatService.leaveRoom(room, client.id);
      }
    });
    
    // Join new room
    client.join(roomId);
    this.chatService.joinRoom(roomId, client.id);
    
    // Send room messages
    const roomMessages = this.chatService.getMessages(roomId);
    client.emit('load_messages', roomMessages);
    
    // Notify others
    client.broadcast.to(roomId).emit('user_joined_room', {
      userId: client.id,
      senderName: client.data.username || client.id,
      roomId,
      timestamp: new Date(),
    });
    
    return { success: true, roomId };
  }

  @SubscribeMessage('send_message')
  handleSendMessage(
    @MessageBody() messageDto: MessageDto,
    @ConnectedSocket() client: Socket,
  ): ChatMessage {
    const senderName = client.data.username || client.id;
    const message = this.chatService.createMessage(messageDto, senderName, senderName);
    
    // Broadcast to all clients in the room
    this.server.to(message.roomId).emit('new_message', message);
    
    return message;
  }

  @SubscribeMessage('send_encrypted_message')
  handleSendEncryptedMessage(
    @MessageBody() messageDto: EncryptedMessageDto,
    @ConnectedSocket() client: Socket,
  ): ChatMessage {
    const senderName = client.data.username || client.id;
    const message = this.chatService.createEncryptedMessage(messageDto, senderName, senderName);
    
    // Broadcast to all clients in the room
    this.server.to(message.roomId).emit('new_message', message);
    
    return message;
  }

  @SubscribeMessage('get_messages')
  handleGetMessages(
    @MessageBody() data: { roomId: string; encoded?: boolean },
    @ConnectedSocket() client: Socket,
  ): ChatMessage[] {
    const { roomId, encoded } = data;
    
    const messages = encoded 
      ? this.chatService.getEncodedMessages(roomId)
      : this.chatService.getMessages(roomId);
    
    client.emit('load_messages', messages);
    return messages;
  }

  @SubscribeMessage('get_fake_message')
  handleGetFakeMessage(@ConnectedSocket() client: Socket): ChatMessage {
    const fakeMessage = this.chatService.generateFakeDevMessage();
    
    // Send to requesting client
    client.emit('fake_message', fakeMessage);
    
    return fakeMessage;
  }

  @SubscribeMessage('get_active_rooms')
  handleGetActiveRooms(@ConnectedSocket() client: Socket): string[] {
    const rooms = this.chatService.getActiveRooms();
    client.emit('active_rooms', rooms);
    return rooms;
  }

  @SubscribeMessage('get_room_clients')
  handleGetRoomClients(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ): string[] {
    const { roomId } = data;
    const clients = this.chatService.getRoomClients(roomId);
    client.emit('room_clients', { roomId, clients });
    return clients;
  }

  afterInit(server: Server) {
    console.log('WebSocket Gateway initialized');
  }

  beforeShutdown() {
    return;
  }
}
