

const socketHandler=(io)=>{
   
io.on("connection", (socket) => {
    const userId=socket.data.user.userId;
    socket.join(`user_${userId}`);
    console.log("A user connected with id: ", socket.id);
    //io.emit("connection_message", "Welcome to the Socket.IO server!");
    
    socket.on("send_message", (data) => {
        console.log("Received message:", data);
        socket.broadcast.emit("receive_message",
            {
                
                response: "Message received successfully",data
            }
        );
    });

    socket.on("disconnect", () => {
        console.log("A user disconnected:", socket.id);
    });



});
};
export default socketHandler;