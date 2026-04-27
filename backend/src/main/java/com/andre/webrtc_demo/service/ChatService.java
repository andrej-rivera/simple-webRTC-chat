package com.andre.webrtc_demo.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

@Service
public class ChatService {
    
    // data structure for chatrooms
    // stores sessionID as key and userIDs as a list of values
    // we will only allow 2 users to be in the same chatroom, so the list will only have 2 userIDs at most
    private final ConcurrentHashMap<String, List<String>> chatrooms = new ConcurrentHashMap<>();

    // generate random 6-digit longs for IDs (returns long as string)
    public String generateID() {
        Random random = new Random();
        int randomNumber = 10000000 + random.nextInt(90000000);
        return String.valueOf(randomNumber);
    }

    // create chatroom, returns the roomID of the created chatroom
    public String createChatroom() {
        String roomID = generateID();

        // If session ID already exists, repeat recursively until successful creation
        if(chatrooms.containsKey(roomID)) { 
            return createChatroom();
        }

        chatrooms.put(roomID, new ArrayList<>());
        return roomID;
    }

    public boolean roomExists(String roomID) {
        return chatrooms.containsKey(roomID);
    }

    public boolean userInRoom(String roomID, String userId) {
        List<String> participants = chatrooms.get(roomID);
        return participants != null && participants.contains(userId);
    }


    // joins a chatroom, returns userID if successful, or an error message if the chatroom is full or does not exist
    public String joinChatroom(String roomID, String userID) {
        // check if chatroom exists
        if (!roomExists(roomID)) {
            throw new IllegalStateException("Chatroom does not exist");
        }
        
        // if no userID is provided, generate a random one for the user
        if(userID == null || userID.isEmpty()) {
            userID = generateID();
        }

        List<String> participants = chatrooms.get(roomID);

        // if chatroom exists and has < 2 participants, add user to chatroom
        if (participants != null && participants.size() < 2) {
            participants.add(userID);
            return userID;
        } else {
            throw new IllegalStateException("Chatroom is full");
        }
    }


    // removes a user from a chatroom, throws error if session is not found or if user is not in the chatroom
    public void leaveChatroom(String roomID, String userID) {
        // check if chatroom exists
        if (!roomExists(roomID)) {
            throw new IllegalStateException("Chatroom does not exist");
        }

        // if chatroom exists, remove user from chatroom
        List<String> participants = chatrooms.get(roomID);
        if (participants != null && participants.contains(userID)) {
            participants.remove(userID);
            // if chatroom is empty after user leaves, remove the chatroom
            if (participants.isEmpty()) {
                chatrooms.remove(roomID);
            }
        } else {
            throw new IllegalStateException("User is not in the chatroom");
        }
    }

    // get all chatrooms (for testing purposes)
    public ConcurrentHashMap<String, List<String>> getChatrooms() {
        return chatrooms;
    }




}
