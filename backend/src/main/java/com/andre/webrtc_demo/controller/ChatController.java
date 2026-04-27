package com.andre.webrtc_demo.controller;


import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.andre.webrtc_demo.dto.ChatMessage;
import com.andre.webrtc_demo.dto.SignalMessage;
import com.andre.webrtc_demo.service.ChatService;

@Controller
public class ChatController {
    private final ChatService chatService;

    // we use simple messaging template so that we can have a dynamic destination for sending messages to specific chatrooms (e.g. /topic/chat/{roomId})    
    private final SimpMessagingTemplate messagingTemplate; 


    public ChatController(ChatService chatService, SimpMessagingTemplate messagingTemplate) {
        this.chatService = chatService;
        this.messagingTemplate = messagingTemplate;
    }

    //========== ROOM CREATION (Basic HTML REST API) ==========//

    // Create a chatroom
    @PostMapping("/api/rooms/create")
    public ResponseEntity<String> createRoom() {
        String sessionId = chatService.createChatroom();
        return ResponseEntity.ok(sessionId);
    }    


    // Join a chatroom (if userID is blank, a random userID will be generated and returned in the response)
    @GetMapping("/api/rooms/join/{roomID}")
    public ResponseEntity<String> joinRoom(@PathVariable("roomID") String roomID, @RequestParam(name="userID", required=false) String userID) {
        try {
            String validID = chatService.joinChatroom(roomID, userID);
            return ResponseEntity.ok(validID);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }

    }

    // Leave a chatroom
    @DeleteMapping("/api/rooms/leave/{roomID}/{userID}")
    public ResponseEntity<String> leaveRoom(@PathVariable("roomID") String roomID, @PathVariable("userID") String userID) {
        try {
            chatService.leaveChatroom(roomID, userID);
            return ResponseEntity.ok("Left chatroom successfully");
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }



    // Get all chatrooms (for testing purposes)
    @GetMapping("/api/rooms")
    public ResponseEntity<Object> getRooms() {
        return ResponseEntity.ok(chatService.getChatrooms());
    }


    //========== CHAT FUNCTIONALITY (WebSocket API) ==========//


    // Handle incoming chat messages sent to /app/chat/{roomId}
    // @DestinationVariable is used to extract the roomId from the destination path (e.g. /app/chat/{roomId}) (websocket equivalent of @PathVariable)
    // @Payload is used to extract the message content from the message body (websocket equivalent of @RequestBody)
    @MessageMapping("/chat/{roomID}")
    public void handleMessage(@DestinationVariable("roomID") String roomID, @Payload ChatMessage message) {
        
        // Try to send message
        if (!chatService.roomExists(roomID)) {
            return; // If room doesn't exist, ignore the message (don't send)
        }
        if (!chatService.userInRoom(roomID, message.getSender())) {
            return; // If user is not in the room, ignore the message (don't send)
        }
        

        // Broadcast the messaage to "/topic/room/{roomID}/chat"
        // Only users subscribed to that topic will receive the message
        messagingTemplate.convertAndSend("/topic/room/" + roomID + "/chat", message);
    }


    //========== HANDSHAKE SIGNALLING (for webRTC) ==========//

    
    // Handles all communication between users for webRTC signalling
    @MessageMapping("/signal/{roomID}")
    public void handleSignal(@DestinationVariable("roomID") String roomID, @Payload SignalMessage message) {
        // Try to send message
        if (!chatService.roomExists(roomID)) {
            return; // If room doesn't exist, ignore the message (don't send)
        }
        if (!chatService.userInRoom(roomID, message.getSender())) {
            return; // If user is not in the room, ignore the message (don't send)
        }

        // Broadcast the messaage to "/topic/room/{roomID}/signal"
        // Only users subscribed to that topic will receive the message
        messagingTemplate.convertAndSend("/topic/room/" + roomID + "/signal", message);
    }

    // Handles metadata communication between users for webRTC media tracks
    @MessageMapping("/metadata/{roomID}")
    public void handleMetadata(@DestinationVariable("roomID") String roomID, @Payload SignalMessage message) {
        // Try to send message
        if (!chatService.roomExists(roomID)) {
            return; // If room doesn't exist, ignore the message (don't send)
        }
        if (!chatService.userInRoom(roomID, message.getSender())) {
            return; // If user is not in the room, ignore the message (don't send)
        }

        // Broadcast the messaage to "/topic/room/{roomID}/signal"
        // Only users subscribed to that topic will receive the message
        messagingTemplate.convertAndSend("/topic/room/" + roomID + "/metadata", message);
    }


}