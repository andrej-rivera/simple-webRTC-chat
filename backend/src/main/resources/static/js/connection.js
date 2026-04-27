
// Establishes websocket & webRTC connections, handles incoming messages/signals, and sends messages/signals to the backend
console.log("Connection script loaded");

// variables will be stored in localstorage
const BASE_URL = "";
var roomID = localStorage.getItem("roomID") || "";
var userID = localStorage.getItem("userID") || "";
var nickname = localStorage.getItem("nickname") || "";

// ========== INITIALIZE ========== //
function populateUserData() {
    document.getElementById("roomID").textContent = roomID;
    document.getElementById("userID").textContent = userID;
    document.getElementById("nickname").textContent = nickname;
}
populateUserData();

// Create a sockJS connection to the backend websocket endpoint

function socketFactory() {
    return new SockJS(`${BASE_URL}/chat`);
}

// Create a STOMP client (handles messaging protocol for websocket)
const client = new StompJs.Client({
    webSocketFactory: socketFactory // Native Websocket URL
});


// WebRTC configuration (STUN servers for ICE candidates)
const configuration = {
    'iceServers': [{'urls': 'stun:stun.l.google.com:19302'}], // public STUN server by google
    'sdpSemantics': 'unified-plan'}; // utilize unified-plan
const peerConnection = new RTCPeerConnection(configuration);

// ========== CHAT COMMUNICATION ========== //

// callback function for when a chat message is received from the websocket connection
function onMessage(message) {
    var msg = JSON.parse(message.body);
    if (msg.roomID != roomID) {
        return; // If the message is not for the current room, ignore it
    }

    // handle the incoming message (e.g., display it in the chat UI)
    var formattedMsg = document.createTextNode(msg.timestamp + "  -  " + msg.nickname + ": " + msg.content);
    var li = document.createElement("li");
    li.textContent = formattedMsg.textContent;
    document.getElementById("messages").appendChild(li);
    return formattedMsg;
}

// sends a chat message to the backend via the websocket connection
function sendMessage() {
    var input = document.getElementById("messageInput").value;
    var message = {
        roomID: roomID,
        sender: userID,
        nickname: nickname,
        content: input
    };

    client.publish({
        destination: '/app/chat/' + roomID, 
        body: JSON.stringify(message)
    });

    input = "";
}

// ========== HANDSHAKE SIGNALLING (for webRTC) ========== //

// Listen for new ICE candidates and send them to the other user via the websocket connection
peerConnection.addEventListener('icecandidate', event => {
    if (event.candidate) {
        sendSignal("candidate", event.candidate);
    }
});

// Listen for connection state changes (e.g., when the peer connection is established)
peerConnection.addEventListener('connectionstatechange', event => {
    if (peerConnection.connectionState === 'connected') {
        console.log("Peers connected!");
    }
});

// Check ICE connection state changes (e.g., for debugging ICE candidate issues)
peerConnection.addEventListener('iceconnectionstatechange', event => {
    console.log("ICE state:", peerConnection.iceConnectionState);
    // "connected" or "completed" both mean ICE is done
});

let negotiationFlag = false;

// Renegotiate
peerConnection.addEventListener('negotiationneeded', async () => {
    console.log("renegotiating...");
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    negotiationFlag = true;
    console.log("sent webRTC OFFER")
    sendSignal("offer", offer); // send new offer via your signaling server
});

let iceQueue = []; // Queue to hold ICE candidates until the WebRTC handshake is complete


// callback function for when a signal message is received from the websocket connection
async function onSignal(signal) {
    var sig = JSON.parse(signal.body);
    if (sig.sender == userID) {
        return; // ignore signals sent by ourselves
    }
    var signalType = sig.type; // The type of the signal (e.g., "offer", "answer", "candidate")
    var signalData = sig.content; // The actual signal data (SDP offer/answer or ICE candidate)

    // if signal type is join, begin the handshake process with the new user (we are the "sender" of the offer)
    if (signalType === "join") {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer); 
        sendSignal("offer", offer);

        console.log("sent webRTC OFFER")
    }

    // if the signal type is offer, we need to respond with an answer (we are the "receiver" of the offer)
    else if (signalType === "offer") {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signalData));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        sendSignal("answer", answer);
        console.log("sent webRTC ANSWER")
        negotiationFlag = true;

        for (const candidate of iceQueue) {
            await peerConnection.addIceCandidate(candidate)
        }
        iceQueue = [];

    }

    // if the signal type is answer, complete the handshake by setting our remoteDescription to the response
    else if (signalType === "answer") {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signalData));
        negotiationFlag = true;
        console.log("received webRTC ANSWER, handshake should be complete?")
    }

    // if the signal type is candidate, add the new ICE candidate to our peer connection
    else if (signalType === "candidate") {
        if (!peerConnection.remoteDescription) {
            iceQueue.push(new RTCIceCandidate(signalData)); // Queue it instead
        } else {
            await peerConnection.addIceCandidate(new RTCIceCandidate(signalData))
                .catch(e => console.error("Error adding ICE candidate:", e));
        }
    }
}

// sends a signal message to the backend via the websocket connection
function sendSignal(type, signalData) {
    var signalMessage = {
        sender: userID,
        content: signalData,
        type: type
    };

    client.publish({
        destination: '/app/signal/' + roomID,
        body: JSON.stringify(signalMessage)
    });
}


// ========== FINAL SETUP FOR CONNECTION ========== //

// Subscribe to chatroom
function subscribeToRoom() {
    client.subscribe('/topic/room/' + roomID + '/chat', onMessage);
    client.subscribe('/topic/room/' + roomID + '/signal', onSignal);
    client.subscribe('/topic/room/' + roomID + '/metadata', onMetadata);
}

// When websocket connection is established, subscribe & start WebRTC handshake
client.onConnect = (frame) => {
        console.log("You connected :D?");
        subscribeToRoom();
        sendSignal("join", ""); 
}

client.onStompError = (frame) => {
    console.error("Broker reported error: " + frame.headers['message']);
    console.error("Additional details: " + frame.body);
}


client.activate();

// ========== MEDIA STREAMS ========== //

let metadataStore = {}; // stores trackID : type pairs
let pendingTracks = []; // stores pending track events
                        // tracks are pending if their metadata isn't in the store.

let pendingMetadata = {};


// given a track event, assign a stream to the correct video
function assignStream (event) {
    const id = event.streams[0].id.replace(/[{}]/g, '');
    const type = metadataStore[id];

    // if (type == null) {
    //     return;
    // }

    console.log("Assigning " + type + " track with " + id + " to object." );
    const [remoteStream] = event.streams;

    if (type === "camera") {
        const remoteVideo = document.getElementById('remoteVideo');
        remoteVideo.srcObject = remoteStream;
    }
    else if (type === "screen") {
        const remoteScreen = document.getElementById('remoteScreen');
        // remoteScreen.srcObject = remoteStream;
        remoteScreen.srcObject = remoteStream;
    }
}

// function to send track metadata via websocket
function sendMetadata(type, trackID) {
    const cleanedID = trackID.replace(/[{}]/g, '');

    var metadataMessage = {
        sender: userID,
        content: cleanedID, // track ID
        type: type // metadata type
    };

    console.log("Sending a " + type + " track with ID: " + cleanedID);

    client.publish({
        destination: '/app/metadata/' + roomID,
        body: JSON.stringify(metadataMessage)
    }); 
}

// function to handle track metadata when received via websocket
async function onMetadata(metadata) {
    var metadata = JSON.parse(metadata.body);
    if (metadata.sender == userID) {
        return; // ignore signals sent by ourselves
    }
    var type = metadata.type; // The type of the signal (e.g., "offer", "answer", "candidate")
    var trackID = metadata.content; // The actual signal data (SDP offer/answer or ICE candidate)

    console.log("Received metadata for " + type + " track with ID: " + trackID);
    metadataStore[trackID] = type;

    console.log("metadataStore is now:", JSON.stringify(metadataStore));

    if (pendingMetadata[trackID]) {
        assignStream(pendingMetadata[trackID]);
        delete pendingMetadata[trackID];
    }
    // console.log("pending tracks:", pendingTracks.length);

    // // process pending tracks
    // pendingTracks.forEach(event => {
    //     console.log(metadataStore);
    //     assignStream(event);
    // });

    // pendingTracks = [];
}


// Function to setup webcams upon entering room
async function setupMedia() {

    // Setup constraints for audio and video transmission
    const constraints = { 
        'audio': {},
        'video': { 
            'width': {
                'min': 640,
                'max': 1920
            }, 
            'height': {
                'min': 480,
                'max': 1080
            }
         }
     };


    // obtain local media w/ constraints
    const localStream = await navigator.mediaDevices.getUserMedia(constraints); // Gets user's media (webcam & mic) via browser prompt
    const localVideo = document.getElementById('localVideo'); // HTML element for video

    localVideo.srcObject = localStream;

    console.log("setting up local webcam");
    localStream.getTracks().forEach(track => { // uploads media stream to connection
        peerConnection.addTrack(track, localStream);
        if (track.kind === 'video') {
            sendMetadata("camera", localStream.id);
        }
    });

    console.log("setting up remote webcam");

}

async function shareScreen() {

    // note that screen share audio only works on chrome.
    console.log("sharing screen");
    // determine constraints for screen share
    const constraints = {
        'video': {
            'cursor': 'motion',
            'displaySurface': 'monitor'
        },
        'audio': true

        // firefox specific options
        // ,'surfaceSwitching': 'include',
        // 'monitorTypeSurfaces': 'include',
        // 'systemAudio': 'exclude',
        // 'windowAudio': 'include'

    };

    const localStream = await navigator.mediaDevices.getDisplayMedia(constraints);
    const localScreen = document.getElementById('localScreen');

    localScreen.srcObject = localStream;

    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
        if (track.kind === 'video') {
            sendMetadata("screen", localStream.id);
        }
    });
}

// Get remote stream

peerConnection.addEventListener('track', async (event) => { // obtains remote media stream from connection
    const streamID = event.streams[0].id.replace(/[{}]/g, '');
    console.log("track event grabbed: ", streamID, event.track.kind);
    console.log("metadataStore is:",metadataStore);
    if (metadataStore[streamID] == null) {
        console.log("Queueing track, metadata not yet received");
        // pendingTracks.push(event);
        pendingMetadata[streamID] = event;
    }
    else {
        console.log("Assigning track immediately, metadata exists!");
        assignStream(event);
    }
});
