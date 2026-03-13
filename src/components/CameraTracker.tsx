import React, { useEffect, useRef } from 'react';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';
import '@tensorflow/tfjs-backend-webgl';
import '@tensorflow/tfjs-core';

export interface HandPoint {
  x: number;
  y: number;
  z?: number;
}

export interface TrackedHands {
  leftHandFingertips: HandPoint[];
  rightHandFingertips: HandPoint[];
  leftHandCenter: HandPoint | null;
  rightHandCenter: HandPoint | null;
}

interface CameraTrackerProps {
  onHandsDetected: (hands: TrackedHands) => void;
  setReady: (ready: boolean) => void;
}

// Simple lerp function
function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t;
}

export const CameraTracker: React.FC<CameraTrackerProps> = ({ onHandsDetected, setReady }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Store smoothed positions for lerping (smoothing factor)
  const smoothedLeftFingers = useRef<HandPoint[]>([]);
  const smoothedRightFingers = useRef<HandPoint[]>([]);

  useEffect(() => {
    let detector: handPoseDetection.HandDetector | null = null;
    let animationFrameId: number;
    const model = handPoseDetection.SupportedModels.MediaPipeHands;
    
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720, facingMode: 'user' } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = async () => {
             videoRef.current?.play();
             // Initialize detector once camera is ready
             detector = await handPoseDetection.createDetector(model, {
               runtime: 'mediapipe',
               modelType: 'full',
               solutionPath: `https://cdn.jsdelivr.net/npm/@mediapipe/hands`
             });
             setReady(true);
             detectHands();
          };
        }
      } catch (err) {
        console.error('Camera access failed:', err);
      }
    };

    const detectHands = async () => {
      if (!detector || !videoRef.current || !canvasRef.current) return;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx || video.videoWidth === 0) {
        animationFrameId = requestAnimationFrame(detectHands);
        return;
      }

      // Detect hands
      const hands = await detector.estimateHands(video, { flipHorizontal: true });
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const result: TrackedHands = {
        leftHandFingertips: [],
        rightHandFingertips: [],
        leftHandCenter: null,
        rightHandCenter: null
      };

      // Ensure smoothed arrays are initialized if empty
      if (smoothedLeftFingers.current.length === 0) smoothedLeftFingers.current = Array(5).fill({x:0, y:0});
      if (smoothedRightFingers.current.length === 0) smoothedRightFingers.current = Array(5).fill({x:0, y:0});

      hands.forEach(hand => {
        // Find fingertips: indices [4(thumb), 8(index), 12(middle), 16(ring), 20(pinky)]
        const fingertipIndices = [4, 8, 12, 16, 20];
        
        // Render skeletal
        const isLeft = hand.handedness === 'Left'; // mediapipe reverses left/right with flipHorizontal
        ctx.strokeStyle = isLeft ? 'var(--neon-orange)' : 'var(--neon-blue)';
        ctx.fillStyle = isLeft ? 'var(--neon-orange)' : 'var(--neon-blue)';
        ctx.lineWidth = 2;
        
        // Draw hand skeleton lines based on connections
        const connections = [
          [0,1],[1,2],[2,3],[3,4], // thumb
          [0,5],[5,6],[6,7],[7,8], // index
          [5,9],[9,10],[10,11],[11,12], // middle
          [9,13],[13,14],[14,15],[15,16], // ring
          [13,17],[17,18],[18,19],[19,20], // pinky
          [0,17] // palm base to pinky base
        ];
        
        ctx.beginPath();
        connections.forEach(([p1, p2]) => {
           const kp1 = hand.keypoints[p1];
           const kp2 = hand.keypoints[p2];
           if (kp1 && kp2) {
             ctx.moveTo(canvas.width - kp1.x, kp1.y); // Flip X for mirror effect
             ctx.lineTo(canvas.width - kp2.x, kp2.y);
           }
        });
        ctx.stroke();

        // Draw joints & fingertips
        hand.keypoints.forEach((kp, idx) => {
          const x = canvas.width - kp.x; // mirror
          const y = kp.y;
          
          if (fingertipIndices.includes(idx)) {
             // Glowing fingertip
             ctx.beginPath();
             ctx.arc(x, y, 8, 0, 2 * Math.PI);
             ctx.fill();
             
             ctx.shadowBlur = 15;
             ctx.shadowColor = isLeft ? 'var(--neon-orange)' : 'var(--neon-blue)';
             ctx.beginPath();
             ctx.arc(x, y, 6, 0, 2 * Math.PI);
             ctx.fill();
             ctx.shadowBlur = 0; // reset
          } else {
             // Small joint dot
             ctx.beginPath();
             ctx.arc(x, y, 3, 0, 2 * Math.PI);
             ctx.fill();
          }
        });

        // Add to result arrays
        const rawFingertips = fingertipIndices.map(i => ({
           x: canvas.width - hand.keypoints[i].x, 
           y: hand.keypoints[i].y 
        }));
        
        // Center palm is generally given by keypoint 9 (middle finger metacarpophalangeal joint) or 0 (wrist)
        const center = hand.keypoints[9];
        const centerPos = { x: canvas.width - center.x, y: center.y };
        
        // Apply Lerping here
        const LERP_FACTOR = 0.4;
        
        if (isLeft) {
          result.leftHandFingertips = rawFingertips.map((pt, i) => {
             const px = smoothedLeftFingers.current[i];
             const nx = lerp(px.x, pt.x, LERP_FACTOR);
             const ny = lerp(px.y, pt.y, LERP_FACTOR);
             smoothedLeftFingers.current[i] = { x: nx, y: ny };
             return { x: nx, y: ny };
          });
          result.leftHandCenter = centerPos;
        } else {
          result.rightHandFingertips = rawFingertips.map((pt, i) => {
             const px = smoothedRightFingers.current[i];
             const nx = lerp(px.x, pt.x, LERP_FACTOR);
             const ny = lerp(px.y, pt.y, LERP_FACTOR);
             smoothedRightFingers.current[i] = { x: nx, y: ny };
             return { x: nx, y: ny };
          });
          result.rightHandCenter = centerPos;
        }
      });
      
      // Calculate viewport fractions to send upward
      if (result.leftHandFingertips.length > 0 || result.rightHandFingertips.length > 0) {
         // Normalize values between 0 and 1, so the UI can map it to viewport using window.innerWidth/Height
         const toNormalized = (pts: HandPoint[]) => pts.map(p => ({
             x: p.x / canvas.width, 
             y: p.y / canvas.height 
         }));
         
         onHandsDetected({
            leftHandFingertips: toNormalized(result.leftHandFingertips),
            rightHandFingertips: toNormalized(result.rightHandFingertips),
            leftHandCenter: result.leftHandCenter ? {
              x: result.leftHandCenter.x / canvas.width,
              y: result.leftHandCenter.y / canvas.height
            } : null,
            rightHandCenter: result.rightHandCenter ? {
              x: result.rightHandCenter.x / canvas.width,
              y: result.rightHandCenter.y / canvas.height
            } : null
         });
      }

      animationFrameId = requestAnimationFrame(detectHands);
    };

    initCamera();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (detector) detector.dispose();
      const currentStream = videoRef.current?.srcObject as MediaStream;
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="camera-section">
      <video ref={videoRef} playsInline muted className="hidden" />
      <canvas ref={canvasRef} className="hand-canvas" />
    </div>
  );
};
