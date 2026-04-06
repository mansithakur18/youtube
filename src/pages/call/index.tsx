import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const socket = io("http://localhost:5000");

export default function CallPage() {
  const [me, setMe] = useState("");
  const [stream, setStream] = useState<MediaStream>();
  const [receivingCall, setReceivingCall] = useState(false);
  const [caller, setCaller] = useState("");
  const [callerSignal, setCallerSignal] = useState<any>();
  const [callAccepted, setCallAccepted] = useState(false);
  const [idToCall, setIdToCall] = useState("");
  const [callEnded, setCallEnded] = useState(false);
  const [name, setName] = useState("");
  const [screenStream, setScreenStream] = useState<MediaStream>();
  const [recording, setRecording] = useState(false);

  const myVideo = useRef<HTMLVideoElement>(null);
  const userVideo = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunks = useRef<Blob[]>([]);

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((currentStream) => {
      setStream(currentStream);
      if (myVideo.current) {
        myVideo.current.srcObject = currentStream;
      }
    });

    socket.on("me", (id) => {
      setMe(id);
    });

    socket.on("callUser", async (data) => {
      setReceivingCall(true);
      setCaller(data.from);
      setName(data.name);
      setCallerSignal(data.signal);
    });

    socket.on("callAccepted", (signal) => {
      setCallAccepted(true);
      if (peerRef.current) {
        const desc = new RTCSessionDescription(signal);
        peerRef.current.setRemoteDescription(desc);
      }
    });

    socket.on("iceCandidate", (candidate) => {
      if (peerRef.current) {
        peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });

    return () => {
      socket.off("me");
      socket.off("callUser");
      socket.off("callAccepted");
      socket.off("iceCandidate");
    };
  }, []);

  const createPeer = () => {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });

    if (stream) {
      stream.getTracks().forEach(track => {
        peer.addTrack(track, stream);
      });
    }

    peer.ontrack = (event) => {
      if (userVideo.current) {
        userVideo.current.srcObject = event.streams[0];
      }
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("iceCandidate", { to: idToCall || caller, candidate: event.candidate });
      }
    };

    return peer;
  };

  const callUser = async (id: string) => {
    if(!stream) return toast.error("Camera not available");
    
    const peer = createPeer();
    peerRef.current = peer;

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);

    socket.emit("callUser", {
      userToCall: id,
      signalData: offer,
      from: me,
      name: name,
    });
  };

  const answerCall = async () => {
    setCallAccepted(true);
    if (!stream) return;

    const peer = createPeer();
    peerRef.current = peer;

    const desc = new RTCSessionDescription(callerSignal);
    await peer.setRemoteDescription(desc);

    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);

    socket.emit("answerCall", { signal: answer, to: caller });
  };

  const leaveCall = () => {
    setCallEnded(true);
    if (peerRef.current) peerRef.current.close();
    window.location.reload();
  };

  const shareScreen = async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      setScreenStream(displayStream);
      
      const videoTrack = displayStream.getVideoTracks()[0];
      
      if (peerRef.current && stream) {
        const senders = peerRef.current.getSenders();
        const sender = senders.find(s => s.track?.kind === 'video');
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      }
      
      if (myVideo.current) {
        myVideo.current.srcObject = displayStream;
      }

      videoTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      console.error(err);
      toast.error("Failed to share screen");
    }
  };

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
    }
    setScreenStream(undefined);
    
    if (stream && peerRef.current) {
      const videoTrack = stream.getVideoTracks()[0];
      const senders = peerRef.current.getSenders();
      const sender = senders.find(s => s.track?.kind === 'video');
      if (sender) {
        sender.replaceTrack(videoTrack);
      }
      if (myVideo.current) myVideo.current.srcObject = stream;
    }
  };

  const startRecording = () => {
    if (!stream && !screenStream) return;
    recordedChunks.current = [];
    const targetStream = screenStream || stream;

    mediaRecorderRef.current = new MediaRecorder(targetStream, { mimeType: 'video/webm' });
    
    mediaRecorderRef.current.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.current.push(e.data);
    };
    
    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(recordedChunks.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `recording_${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    };

    mediaRecorderRef.current.start();
    setRecording(true);
    toast("Recording started");
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      toast("Recording ready to download");
    }
  };

  return (
    <div className="flex flex-col items-center mt-10 w-full p-4 mb-24 min-h-screen">
      <h1 className="text-3xl font-bold mb-6">Video Call</h1>
      
      <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
        {stream && (
           <div className="relative">
             <video playsInline muted ref={myVideo} autoPlay className="w-[400px] h-[300px] bg-black rounded-lg object-cover" />
             <div className="absolute bottom-2 left-2 text-white bg-black/50 px-2 rounded">Me</div>
           </div>
        )}
        
        {callAccepted && !callEnded && (
           <div className="relative">
             <video playsInline ref={userVideo} autoPlay className="w-[400px] h-[300px] bg-black rounded-lg object-cover" />
             <div className="absolute bottom-2 left-2 text-white bg-black/50 px-2 rounded">Remote</div>
           </div>
        )}
      </div>

      <div className="my-6 flex gap-4 bg-gray-100 dark:bg-zinc-900 p-6 rounded-lg w-[80%] max-w-lg shadow-md flex-col items-center">
        <h2 className="text-xl">Your Call ID</h2>
        <p className="bg-gray-200 dark:bg-zinc-800 p-2 rounded text-center w-full font-mono select-all cursor-pointer">{me || 'Connecting...'}</p>
        
        <input 
          type="text" 
          placeholder="Enter Your Name"
          value={name} 
          onChange={(e) => setName(e.target.value)}
          className="p-2 mt-2 border rounded w-full bg-transparent border-gray-300 dark:border-zinc-700 focus:outline-none"
        />

        <input 
          type="text" 
          placeholder="Enter ID to call"
          value={idToCall} 
          onChange={(e) => setIdToCall(e.target.value)}
          className="p-2 border rounded w-full bg-transparent border-gray-300 dark:border-zinc-700 focus:outline-none"
        />
        
        <div className="flex gap-2 w-full mt-2">
            {callAccepted && !callEnded ? (
            <Button variant="destructive" onClick={leaveCall} className="w-full">End Call</Button>
            ) : (
            <Button onClick={() => callUser(idToCall)} className="w-full">Call Friend</Button>
            )}
        </div>
      </div>

      {receivingCall && !callAccepted && (
        <div className="bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-700 p-4 rounded-lg flex gap-4 items-center">
          <h1 className="text-lg font-medium">{name || caller} is calling...</h1>
          <Button onClick={answerCall}>Accept</Button>
        </div>
      )}

      {callAccepted && !callEnded && (
        <div className="flex flex-wrap gap-4 mt-4 bg-gray-50 dark:bg-zinc-900 p-4 rounded-lg">
          {!screenStream ? (
            <Button onClick={shareScreen} variant="secondary">Share Screen</Button>
          ) : (
            <Button variant="destructive" onClick={stopScreenShare}>Stop Screen Share</Button>
          )}

          {!recording ? (
            <Button onClick={startRecording} variant="default">Record Call</Button>
          ) : (
            <Button variant="destructive" onClick={stopRecording}>Stop Recording</Button>
          )}
        </div>
      )}

    </div>
  );
}
