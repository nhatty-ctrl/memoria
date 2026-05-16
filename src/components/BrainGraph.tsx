import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function BrainGraph({ isProcessing = false, blastOnly = false }: { isProcessing?: boolean, blastOnly?: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const pointGeometryRef = useRef<THREE.BufferGeometry>(null);
  const linesMatRef = useRef<THREE.LineBasicMaterial>(null);

  const particleCount = 3000; // Increased density for volume
  const activeNodes = useRef<{idx: number, intensity: number}[]>([]);

  const [positions, linesPositions, baseColors, dynamicColors] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const linePos = [];
    const colorArr = new Float32Array(particleCount * 3);

    const color = new THREE.Color();

    for (let i = 0; i < particleCount; i++) {
      let x, y, z;
      while (true) {
        x = (Math.random() - 0.5) * 4.0;
        y = (Math.random() - 0.5) * 3.2;
        z = (Math.random() - 0.5) * 4.8;
        
        // Brain-like ellipsoid constraint
        if (x*x/(1.6*1.6) + y*y/(1.3*1.3) + z*z/(2.0*2.0) > 1.0) continue; 

        // Gap between hemispheres
        if (Math.abs(x) < 0.08) continue;
        
        // Shape narrowing at the front (z > 0) and bottom
        if (z > 0.8 && y < -0.4 && Math.abs(x) > 1.0) continue;
        if (z > 1.4 && Math.abs(x) > 0.8) continue;
        // Cerebellum cutout area
        if (z < -0.8 && y < -0.6 && Math.abs(x) < 0.8) continue;

        break;
      }

      // Add structured Perlin-like clustering (simulated by sine waves)
      const density = Math.sin(x * 5) + Math.cos(y * 4) + Math.sin(z * 6);
      
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Base color depends on structure
      if (blastOnly) {
         color.setRGB(0, 0, 0); // Black for additive blending (invisible)
      } else if (density > 1.0) {
         color.setHSL(0.04, 0.8, 0.35); // Slight reddish tint
      } else {
         color.setHSL(0.6, 0.1, 0.15); // Cool grayish/purple for most surface
      }
      color.toArray(colorArr, i * 3);
    }

    // Connect close points to form neural web
    for (let i = 0; i < particleCount; i++) {
      for (let j = i + 1; j < Math.min(particleCount, i + 60); j++) {
        const dx = pos[i * 3] - pos[j * 3];
        const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
        const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (dist < 0.3 && Math.random() > 0.6) {
          linePos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
          linePos.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
        }
      }
    }

    return [pos, new Float32Array(linePos), colorArr, new Float32Array(colorArr)];
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (pointsRef.current && linesRef.current) {
      const speedFactor = isProcessing ? 2.0 : 0.5;
      pointsRef.current.rotation.y = time * 0.05 * speedFactor + Math.PI / 4; // Start slightly angled
      linesRef.current.rotation.y = time * 0.05 * speedFactor + Math.PI / 4;
      pointsRef.current.position.y = Math.sin(time * 0.5 * speedFactor) * 0.05;
      linesRef.current.position.y = Math.sin(time * 0.5 * speedFactor) * 0.05;
    }

    if (linesMatRef.current) {
      if (blastOnly) {
        const targetOpacity = isProcessing ? 0.3 : 0.0;
        linesMatRef.current.opacity += (targetOpacity - linesMatRef.current.opacity) * 0.1;
        if (isProcessing && Math.random() > 0.6) {
           linesMatRef.current.color.setHex(0xffffff); // Bright flash
        } else {
           linesMatRef.current.color.setHex(0x000000); // invisible otherwise
        }
      } else {
        const targetOpacity = isProcessing ? 0.3 : 0.08;
        linesMatRef.current.opacity += (targetOpacity - linesMatRef.current.opacity) * 0.1;
        
        // Random firing sparks over all lines during processing
        if (isProcessing && Math.random() > 0.6) {
           linesMatRef.current.opacity = 0.5;
           linesMatRef.current.color.setHex(0xffaa22); // yellow flash
        } else {
           linesMatRef.current.color.setHex(0xaa3311); // red base
        }
      }
    }

    if (pointGeometryRef.current) {
      const colorsAttr = pointGeometryRef.current.attributes.color as THREE.BufferAttribute;
      const colorArray = colorsAttr.array as Float32Array;
      
      // Spawn new active nodes
      const triggerProb = isProcessing ? 0.4 : 0.05;
      if (Math.random() < triggerProb && activeNodes.current.length < (isProcessing ? 25 : 8)) {
         activeNodes.current.push({ 
             idx: Math.floor(Math.random() * particleCount), 
             intensity: Math.random() * 0.5 + 0.8 // Random intensity 0.8 - 1.3
         });
      }

      const pointIntensities = new Float32Array(particleCount);

      // Process clusters
      for (let p = activeNodes.current.length - 1; p >= 0; p--) {
          const node = activeNodes.current[p];
          node.intensity -= isProcessing ? 0.02 : 0.015;
          
          if (node.intensity <= 0) {
              activeNodes.current.splice(p, 1);
              continue;
          }

          const cx = positions[node.idx * 3];
          const cy = positions[node.idx * 3 + 1];
          const cz = positions[node.idx * 3 + 2];

          // Compute distance and add to intensities
          for(let i=0; i<particleCount; i++) {
             const dx = positions[i*3] - cx;
             const dy = positions[i*3+1] - cy;
             const dz = positions[i*3+2] - cz;
             const distSq = dx*dx + dy*dy + dz*dz;
             
             // Cluster radius squared
             if (distSq < 0.5) {
                const falloff = (1 - (distSq / 0.5));
                pointIntensities[i] += node.intensity * falloff;
             }
          }
      }

      for(let i=0; i<particleCount; i++) {
          const intensity = pointIntensities[i];
          if (intensity > 0) {
              // High activity: bright orange/yellow glow
              colorArray[i*3] = baseColors[i*3] + (1.2 * intensity); // R
              colorArray[i*3+1] = baseColors[i*3+1] + (0.6 * intensity); // G
              colorArray[i*3+2] = baseColors[i*3+2] + (0.1 * intensity); // B
          } else {
               // Default back to base
              colorArray[i*3] = baseColors[i*3];
              colorArray[i*3+1] = baseColors[i*3+1];
              colorArray[i*3+2] = baseColors[i*3+2];
          }
      }
      colorsAttr.needsUpdate = true;
    }
  });

  return (
    <group scale={[1.2, 1.2, 1.2]}>
      <points ref={pointsRef}>
        <bufferGeometry ref={pointGeometryRef}>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={dynamicColors.length / 3}
            array={dynamicColors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.035}
          vertexColors={true}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linesPositions.length / 3}
            array={linesPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          ref={linesMatRef}
          color="#aa3311"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
