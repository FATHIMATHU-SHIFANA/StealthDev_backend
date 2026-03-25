import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class MessageDto {
  @IsString()
  @IsNotEmpty()
  content: string;

  @IsString()
  @IsOptional()
  senderId?: string;

  @IsString()
  @IsOptional()
  roomId?: string;
}

export class EncryptedMessageDto {
  @IsString()
  @IsNotEmpty()
  encryptedContent: string;

  @IsString()
  @IsOptional()
  senderId?: string;

  @IsString()
  @IsOptional()
  roomId?: string;
}
