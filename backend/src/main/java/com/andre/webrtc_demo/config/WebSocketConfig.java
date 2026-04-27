package com.andre.webrtc_demo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;


@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Enable simple in-memory message broker with /topic prefix for broadcasting
        config.enableSimpleBroker("/topic");
        config.setApplicationDestinationPrefixes("/app");
    }

    // Establish STOMP endpoint for WebSocket connections to subscribe to
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Generate /chat endpoint for frontend to connect to socket
        registry.addEndpoint("/chat").setAllowedOriginPatterns("*").withSockJS(); 
        //.withSockJS() allows fallback to non-websocket options
    }
}