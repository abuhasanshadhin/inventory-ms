import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";

@WebSocketGateway()
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  afterInit(server: Server) {
    console.log("[WS] WebSocket Gateway initialized");
  }

  handleConnection(client: Socket) {
    // Join organization room based on query
    const orgId = client.handshake.query.organizationId;
    if (orgId && orgId !== 'null' && orgId !== 'undefined') {
      client.join(`org:${orgId}`);
    }
    console.log(`[WS] Client connected: ${client.id} (org: ${orgId})`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[WS] Client disconnected: ${client.id}`);
  }

  // Broadcast to all clients in an organization
  broadcastToOrg(organizationId: number, event: string, data: any) {
    this.server.to(`org:${organizationId}`).emit(event, data);
  }

  // Broadcast to all connected clients
  broadcastAll(event: string, data: any) {
    this.server.emit(event, data);
  }

  @SubscribeMessage("ping")
  handlePing(client: Socket): string {
    return "pong";
  }
}
