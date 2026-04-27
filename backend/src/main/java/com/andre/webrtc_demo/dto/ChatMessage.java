package com.andre.webrtc_demo.dto;

import java.time.Instant;

public class ChatMessage {
    private String roomID;
    private String senderID;
    private String nickname;
    private String content;
    private Instant timestamp;

    public ChatMessage() { this.timestamp = Instant.now();}

    public ChatMessage(String roomID, String senderID, String nickname, String content) {
        this.roomID = roomID;
        this.senderID = senderID;
        this.nickname = nickname;
        this.content = content;
        this.timestamp = Instant.now();
    }

    // Getters and setters
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getSender() { return senderID; }
    public void setSender(String sender) { this.senderID = sender; } 

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    public String getRoomID() { return roomID; }
    public void setRoomID(String roomID) { this.roomID = roomID; }
}
