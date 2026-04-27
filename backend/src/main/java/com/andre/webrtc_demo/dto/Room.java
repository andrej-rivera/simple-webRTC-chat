package com.andre.webrtc_demo.dto;

import java.util.List;

public class Room {
    private Long id;
    private List<Long> participants;

    public Room(Long id, List<Long> participants) {
        this.id = id;
        this.participants = participants;
    }

    // Getters and setters
    public Long getId() { return id; }

    public void setId(Long id) { this.id = id; }

    public List<Long> getParticipants() { return participants; }

    public void setParticipants(List<Long> participants) { this.participants = participants; }
}
