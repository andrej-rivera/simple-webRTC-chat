package com.andre.webrtc_demo.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class WebController {
    @GetMapping("/")
    public String index() {
        return "index.html";
    }

    @GetMapping("/chatroom")
    public String room() {
        return "room.html";
    }
}
