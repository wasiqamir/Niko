export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { startRoomLoop } = await import("./lib/rooms");
      startRoomLoop();
    } catch (error) {
      console.error(error);
    }
    try {
      const { startMeetingSocket } = await import("./lib/meeting-socket");
      startMeetingSocket();
    } catch (error) {
      console.error(error);
    }
  }
}
