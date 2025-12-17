import React, { useEffect, useRef } from 'react';
import { GameState, Particle, ApologyText, Star } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  power: number;
  onAnimationComplete: (finalDepth: number) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, power, onAnimationComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Mutable game state for the animation loop
  const physicsRef = useRef({
    depth: 0,
    velocity: 0,
    shake: 0,
    particles: [] as Particle[],
    texts: [] as ApologyText[],
    stars: [] as Star[],
    cameraY: 0,
    characterAngle: 0, // 0 is standing, 90 is flat
    characterState: 'stand' as 'stand' | 'bowing' | 'impact' | 'drilling',
    bgColor: [135, 206, 235] as [number, number, number], // RGB Sky Blue
  });

  const requestRef = useRef<number>();

  // Initialize stars once
  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight * 2, // Taller field
        size: Math.random() * 2,
        brightness: Math.random(),
      });
    }
    physicsRef.current.stars = stars;
  }, []);

  useEffect(() => {
    if (gameState === GameState.IDLE) {
      // Reset physics
      physicsRef.current = {
        ...physicsRef.current,
        depth: 0,
        velocity: 0,
        shake: 0,
        particles: [],
        texts: [],
        cameraY: 0,
        characterAngle: 0,
        characterState: 'stand',
        bgColor: [135, 206, 235],
      };
    } else if (gameState === GameState.DOGEZA) {
      // Start the physics sequence
      startDogezaSequence();
    }
  }, [gameState, power]);

  const startDogezaSequence = () => {
    const phys = physicsRef.current;
    
    // Animation phases
    // 1. Rapid Bow
    let bowProgress = 0;
    const bowSpeed = 0.15; // Fast!

    const bowLoop = () => {
      bowProgress += bowSpeed;
      phys.characterAngle = Math.min(Math.PI / 2, bowProgress * Math.PI);
      
      if (bowProgress >= 1) {
        // Impact!
        phys.characterState = 'impact';
        phys.shake = power * 0.8; // Initial impact shake
        
        // Spawn particles
        for (let i = 0; i < 30; i++) {
          phys.particles.push({
            x: 0, 
            y: 0,
            vx: (Math.random() - 0.5) * 20,
            vy: (Math.random() - 1) * 20,
            life: 1.0,
            color: '#8B4513', // Dirt
            size: Math.random() * 5 + 2
          });
        }

        // Determine max depth and start drilling
        if (power > 20) {
          phys.characterState = 'drilling';
          // Velocity based on power (exponential)
          phys.velocity = Math.pow(power, 2.5) / 100; 
        } else {
          // Fail state - just a thud
          setTimeout(() => onAnimationComplete(0), 1000);
        }
      }
      
      if (phys.characterState !== 'drilling' && gameState === GameState.DOGEZA && bowProgress < 1.2) {
         requestAnimationFrame(bowLoop);
      }
    };
    
    bowLoop();
  };

  const updatePhysics = () => {
    const phys = physicsRef.current;

    if (phys.characterState === 'drilling') {
      // Move depth
      phys.depth += phys.velocity;
      
      // Friction / Drag
      phys.velocity *= 0.98;

      // Stop condition
      if (phys.velocity < 0.5) {
        onAnimationComplete(phys.depth);
        return; // Stop loop
      }

      // Screen Shake maintains while moving fast
      phys.shake = Math.min(50, phys.velocity * 0.5);

      // Background Color Transition
      // 0 - 500: Sky [135, 206, 235] -> Dirt [101, 67, 33]
      // 500 - 2000: Dirt -> Magma [255, 69, 0]
      // 2000+: Magma -> Space [0, 0, 0]
      
      if (phys.depth < 500) {
        const t = Math.min(1, phys.depth / 500);
        phys.bgColor = lerpColor([135, 206, 235], [101, 67, 33], t);
      } else if (phys.depth < 2000) {
        const t = Math.min(1, (phys.depth - 500) / 1500);
        phys.bgColor = lerpColor([101, 67, 33], [200, 20, 0], t);
         // Spawn magma particles
         if (Math.random() > 0.5) {
            phys.particles.push({
                x: (Math.random() - 0.5) * window.innerWidth,
                y: window.innerHeight, // Come from bottom relative to camera
                vx: 0,
                vy: -Math.random() * 20 - 10, // Move up fast (speed lines effect)
                life: 0.5,
                color: '#FF4500',
                size: Math.random() * 4
            });
         }
      } else {
        const t = Math.min(1, (phys.depth - 2000) / 3000);
        phys.bgColor = lerpColor([200, 20, 0], [0, 0, 5], t);
      }

      // Apology Danmaku at high speeds
      if (phys.velocity > 50 && Math.random() > 0.8) {
         phys.texts.push({
             x: Math.random() * window.innerWidth,
             y: window.innerHeight + 50,
             text: getRandomApology(),
             speed: Math.random() * 10 + 10,
             size: Math.random() * 30 + 20,
             opacity: 1
         });
      }
    } else {
        // Decay shake if not drilling
        phys.shake *= 0.9;
    }

    // Update Particles
    phys.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.05;
      p.vy += 0.5; // Gravity
    });
    phys.particles = phys.particles.filter(p => p.life > 0);

    // Update Texts
    phys.texts.forEach(t => {
        t.y -= t.speed; // Move up (since camera goes down)
        t.opacity -= 0.01;
    });
    phys.texts = phys.texts.filter(t => t.opacity > 0);
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const phys = physicsRef.current;
    const { width, height } = canvas;
    const centerX = width / 2;
    const centerY = height / 2 + 100; // Character stands lower on screen

    // 1. Clear & Background
    ctx.fillStyle = `rgb(${phys.bgColor[0]}, ${phys.bgColor[1]}, ${phys.bgColor[2]})`;
    ctx.fillRect(0, 0, width, height);

    // 2. Stars (Space only)
    if (phys.depth > 2500) {
        ctx.fillStyle = '#FFF';
        phys.stars.forEach(star => {
            // Stars stream upward to simulate falling
            const starY = (star.y - phys.depth * 0.2) % height; 
            const drawY = starY < 0 ? starY + height : starY;
            
            ctx.globalAlpha = star.brightness;
            ctx.beginPath();
            ctx.arc(star.x, drawY, star.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;
    }

    // Screen Shake Offset
    const shakeX = (Math.random() - 0.5) * phys.shake;
    const shakeY = (Math.random() - 0.5) * phys.shake;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 3. Ground Plane
    // If depth > 0, the ground moves up and off screen
    const groundY = centerY + 10 - phys.depth; // 10 is offset for feet
    
    // Draw Sky/Ground horizon line if visible
    if (groundY > -500) {
        ctx.fillStyle = '#654321'; // Earth
        ctx.fillRect(-100, groundY, width + 200, height);
        
        ctx.fillStyle = '#228B22'; // Grass
        ctx.fillRect(-100, groundY, width + 200, 20);
    }

    // 4. Character
    // If drilling, character stays in center, everything else moves
    // Character Pivot Point is the knees/feet
    const charX = centerX;
    const charY = centerY; 

    // Visual Offset for drilling (Head stuck in ground)
    // When drilling, the body stays fixed relative to the screen, shaking
    
    drawStickFigure(ctx, charX, charY, phys.characterAngle, phys.characterState === 'drilling');

    // 5. Particles
    phys.particles.forEach(p => {
       ctx.fillStyle = p.color;
       ctx.globalAlpha = p.life;
       ctx.beginPath();
       ctx.arc(centerX + p.x, centerY + p.y, p.size, 0, Math.PI * 2);
       ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // 6. Speed Lines (Drilling)
    if (phys.characterState === 'drilling' && phys.velocity > 10) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for(let i=0; i<10; i++) {
            const x = Math.random() * width;
            const len = Math.random() * 100 + 50;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, len);
        }
        ctx.stroke();
    }

    // 7. Apology Text (Danmaku)
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px "Noto Sans JP"';
    ctx.fillStyle = 'white';
    phys.texts.forEach(t => {
        ctx.save();
        ctx.globalAlpha = t.opacity;
        ctx.font = `900 ${t.size}px "Noto Sans JP"`;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
    });

    ctx.restore(); // End shake

    // Depth HUD (in-game)
    if (phys.characterState === 'drilling') {
        ctx.fillStyle = 'white';
        ctx.font = '20px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`深度: ${Math.floor(phys.depth)}m`, 20, 40);
        ctx.fillText(`速度: ${Math.floor(phys.velocity)} m/s`, 20, 65);
    }
  };

  const drawStickFigure = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, isDrilling: boolean) => {
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'black';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Scale
    const s = 1.5;

    // Positions relative to pivot (feet/knees area)
    // Standing:
    // Head: (0, -80)
    // Torso: (0, -30)
    // Legs: (0, 0)
    
    // Rotation logic
    // We rotate the upper body around the hip/knee
    
    ctx.save();
    ctx.translate(x, y);

    // Legs (Standing or Kneeling)
    // For Dogeza, legs fold under. 
    // Simplify: Draw kneeling legs always fixed at bottom
    ctx.beginPath();
    ctx.moveTo(-10*s, 0); // Left Knee
    ctx.lineTo(10*s, 0);  // Right Knee
    ctx.stroke();

    // Upper Body Rotate
    ctx.rotate(angle); // Rotate forward

    // Torso
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -50*s);
    ctx.stroke();

    // Arms (Dogeza style: hands near head)
    ctx.beginPath();
    ctx.moveTo(0, -40*s); // Shoulder
    ctx.lineTo(15*s, -20*s); // Elbow
    ctx.lineTo(25*s, -40*s); // Hand (on floor when rotated)
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -40*s); // Shoulder
    ctx.lineTo(-15*s, -20*s); // Elbow
    ctx.lineTo(-25*s, -40*s); // Hand
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.fillStyle = 'white';
    ctx.arc(0, -65*s, 15*s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face (Sweating)
    if (isDrilling) {
        ctx.fillStyle = 'blue';
        ctx.beginPath();
        ctx.arc(8*s, -70*s, 2*s, 0, Math.PI*2); // Sweat drop
        ctx.fill();
    }
    
    // Face (Expression)
    ctx.fillStyle = 'black';
    ctx.font = `${10*s}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText("😣", 0, -62*s);

    ctx.restore();
  };

  const loop = () => {
    if (gameState === GameState.DOGEZA) {
        updatePhysics();
    }
    draw();
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    
    requestRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]); // Re-bind loop if state changes mainly

  return <canvas ref={canvasRef} className="block absolute inset-0 z-0" />;
};

// Utils
function lerpColor(a: number[], b: number[], t: number) {
    return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
    ] as [number, number, number];
}

function getRandomApology() {
    const phrases = [
        "申し訳ありません！！！", // I am terribly sorry
        "すいませんでした！！！", // I'm sorry
        "許してください！！！",   // Please forgive me
        "もうしません！！！",     // I won't do it again
        "ごめんなさい！！！",     // I'm sorry (casual but loud)
        "SORRY!!!",
        "APOLOGIES!!!",
        "DOGEZA!!!",
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
}