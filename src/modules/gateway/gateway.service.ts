import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  ConnectedSocket,
} from '@nestjs/websockets';
import { PrismaService } from '../prisma';
import { Socket } from 'socket.io';
import { addMessageDto, CreateRoomDto, JoinRoomDto } from './dtos';
import { messsageType } from '@prisma/client';
const SOCKET_PORT = Number(process.env.SOCKET_PORT) || 2006;

@WebSocketGateway(SOCKET_PORT, { cors: '*', transports: ['websocket'] })
export class GatewayService {
  constructor(private readonly prisma: PrismaService) {}

  @SubscribeMessage('create-room')
  async createRoom(
    @MessageBody() payload: CreateRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const founded = await this.prisma.room.findFirst({
      where: { name: payload.roomName },
    });

    if (founded) {
      client.emit('reply-error', 'This roomname already exists!');
      return;
    }

    const room = await this.prisma.room.create({
      data: {
        id: client.id,
        name: payload.roomName,
      },
    });
    client.emit('reply-success', `Your room name - ${room.name}`);
  }

  @SubscribeMessage('join-room')
  async joinRoom(
    @MessageBody() payload: JoinRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    if (!payload?.userName || !payload?.roomName) {
      client.emit('reply-error', 'Username and room name are required!');
      return;
    }

    const foundedRoom = await this.prisma.room.findFirst({
      where: { name: payload.roomName },
      include: { users: true },
    });

    if (!foundedRoom) {
      client.emit('reply-error', 'Given room name not found!');
      return;
    }

    let user = foundedRoom.users.find((u) => u.name === payload.userName);

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          name: payload.userName,
          roomId: foundedRoom.id,
        },
      });
    }

    await this.prisma.message.create({
      data: {
        text: `${payload.userName} joined`,
        roomId: foundedRoom.id,
        userId: user.id,
        type: messsageType.Join,
      },
    });

    client.emit(
      'reply-success',
      `${payload.userName} successfully joined the room - ${payload.roomName}`,
    );
  }

  @SubscribeMessage('get-messages')
  async getMessages(
    @MessageBody() roomName: string,
    @ConnectedSocket() client: Socket,
  ) {
    const messages = await this.prisma.message.findMany({
      where: {
        room: {
          name: roomName,
        },
      },
      include: {
        user: true,
        room: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    client.emit('room-message', messages);
  }

  @SubscribeMessage('leave-room')
  async leaveRoom(
    @MessageBody() payload: JoinRoomDto,
    @ConnectedSocket() client: Socket,
  ) {
    const foundedRoom = await this.prisma.room.findFirst({
      where: { name: payload.roomName },
    });
    const foundedUser = await this.prisma.user.findFirst({
      where: { name: payload.userName },
    });

    if (!foundedRoom || !foundedUser) {
      return client.emit('rely-error', 'Something went wrong');
    }
    await this.prisma.message.create({
      data: {
        text: `${payload.userName} left`,
        type: messsageType.Join,
        roomId: foundedRoom?.id,
        userId: foundedUser?.id,
      },
    });
    client.leave(payload.userName);
  }
  @SubscribeMessage('add-message')
  async addMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: addMessageDto,
  ) {
    const foundedUser = await this.prisma.user.findFirst({
      where: {
        name: payload.userName,
      },
    });
    const foundedRoom = await this.prisma.room.findFirst({
      where: { name: payload.roomName },
    });

    if (!foundedRoom || !foundedUser) {
      client.emit('reply-error', 'Something went wrong!');
      return;
    }
    await this.prisma.message.create({
      data: {
        type: messsageType.Other,
        userId: foundedUser?.id,
        roomId: foundedRoom?.id,
        text: payload.text,
      },
    });
  }

  @SubscribeMessage('get-users')
  async getUsers(
    @ConnectedSocket() client: Socket,
    @MessageBody() roomName: string,
  ) {
    const founded = await this.prisma.user.findMany({
      where: {
        room: {
          name: roomName,
        },
      },
    });

    if (!founded) {
      client.emit('reply-error', 'Something went wrong!');
      return;
    }

    client.emit('users-by-room', founded);
  }
}
