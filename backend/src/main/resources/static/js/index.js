// Handles room creation/joining and other UI interactions on the index page
console.log("Index page script loaded");

// creates a new chat room and navigates the user to the room page
async function createChat() {
    try {
        const response = await fetch("http://localhost:8080/api/rooms/create", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error (response.statusText + " - " + response.status);
        }

        const roomID = await response.text();
        console.log("Created room with ID:", roomID);

        joinChat(roomID);
        return;

    } catch (error) {
        console.error("Error creating chat room:", error);
    }
}

// joins a chat room with the specified room ID
async function joinChat(id) {
    try {
        const nickname = document.getElementById("nickname").value;
        const roomID = id || document.getElementById("roomID").value;
        const existingUserID = localStorage.getItem("userID") || "";

        console.log("fetching: " + `http://localhost:8080/api/rooms/join/${roomID}?userID=${existingUserID}`);
        const response = await fetch(`http://localhost:8080/api/rooms/join/${roomID}?userID=${existingUserID}`, {
            method: "GET"
        });

        if (!response.ok) {
            throw new Error (response.statusText + " - " + response.status);
        }

        // grab userID from either localStorage or generated backend response
        const userID = localStorage.getItem("userID") || await response.text();

        localStorage.setItem("roomID", roomID);
        localStorage.setItem("userID", userID);

        if (nickname === "") {
            localStorage.setItem("nickname", "user-" + userID);
        } else {
            localStorage.setItem("nickname", nickname);
        }

        window.location.href = `/room.html`;
        return;
    } catch (error) {
        console.error("Error joining chat room:", error);
    }
}
