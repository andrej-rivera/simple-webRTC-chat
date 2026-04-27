package com.andre.webrtc_demo.dto;

import java.time.Instant;

public class SignalMessage {

    private String senderID;
    private Object content;
    private String type;
    private Instant timestamp;

    public SignalMessage() {}

    public SignalMessage(String senderID, Object content, String type) {
        this.senderID = senderID;
        this.content = content;
        this.type = type;
        this.timestamp = Instant.now();
    }

    // Getters and setters
    public Object getContent() { return content; }
    public void setContent(Object content) { this.content = content; }

    public String getSender() { return senderID; }
    public void setSender(String sender) { this.senderID = sender; } 

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
}
