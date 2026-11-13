import api from "./apiConfig";

const messagingService = {
  getMessages: (user1: number, user2: number) => {
    return api.get("/api/messages", { params: { user1, user2 } });
  },

  sendMessage: (data: {
    sender_id: number;
    receiver_id: number;
    content: string;
    application_id: number;
  }) => {
    return api.post("/api/messages", data);
  },
};

export default messagingService;
