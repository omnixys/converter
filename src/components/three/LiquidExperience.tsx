"use client";

import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Float, MeshDistortMaterial } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useAdaptiveQuality } from "@/lib/hooks/useAdaptiveQuality";

const liquidVertexShader = `
  varying vec2 vUv;
  varying float vWave;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uIntensity;
  uniform float uAspect;

  void main() {
    vUv = uv;
    vec3 transformed = position;
    vec2 centered = uv - uMouse;
    centered.x *= uAspect;
    float distanceToMouse = length(centered);
    float ripple = sin(distanceToMouse * 64.0 - uTime * 8.2) * exp(-distanceToMouse * 5.6);
    float swell = sin((uv.x * 3.0 + uv.y * 4.0 + uTime * 0.42) * 3.14159) * 0.032;
    transformed.z += ripple * 0.24 * uIntensity + swell;
    vWave = ripple * uIntensity + swell;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
  }
`;

const liquidFragmentShader = `
  precision highp float;
  varying vec2 vUv;
  varying float vWave;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uIntensity;
  uniform float uAspect;

  float ripple(vec2 uv, vec2 center, float scale, float speed, float decay) {
    vec2 delta = uv - center;
    delta.x *= uAspect;
    float d = length(delta);
    return sin(d * scale - uTime * speed) * exp(-d * decay);
  }

  void main() {
    vec2 uv = vUv;
    float primary = ripple(uv, uMouse, 78.0, 8.0, 4.8) * uIntensity;
    float secondary = ripple(uv, vec2(1.0 - uMouse.x, 1.0 - uMouse.y), 46.0, 4.6, 3.2) * 0.34;
    float field = primary + secondary + vWave;
    vec2 displacedUv = uv + vec2(field * 0.024, field * 0.016);

    float horizon = smoothstep(0.0, 1.0, displacedUv.y);
    float caustic = pow(abs(sin((displacedUv.x * 18.0 + displacedUv.y * 9.0 + field * 2.0 - uTime * 0.7))), 9.0);
    float lightShaft = pow(max(0.0, 1.0 - length((displacedUv - vec2(0.72, 0.18)) * vec2(0.8, 2.0))), 2.2);
    float cursorGlow = pow(max(0.0, 1.0 - length((displacedUv - uMouse) * vec2(uAspect, 1.0)) * 3.0), 3.0) * uIntensity;

    vec3 abyss = vec3(0.006, 0.012, 0.032);
    vec3 blue = vec3(0.08, 0.42, 0.78);
    vec3 cyan = vec3(0.45, 0.86, 1.0);
    vec3 lime = vec3(0.74, 0.95, 0.44);
    vec3 color = mix(abyss, blue, horizon * 0.55 + 0.12);
    color += cyan * (caustic * 0.08 + cursorGlow * 0.28 + lightShaft * 0.16);
    color += lime * smoothstep(0.55, 1.0, caustic) * 0.035;
    color += vec3(0.92, 0.98, 1.0) * max(field, 0.0) * 0.12;

    float vignette = smoothstep(0.9, 0.22, length(displacedUv - 0.5));
    float alpha = 0.92 * vignette + 0.04;
    gl_FragColor = vec4(color, alpha);
  }
`;

const particleVertexShader = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  varying float vSignal;

  void main() {
    vec3 p = position;
    float orbit = sin(uTime * 0.24 + position.x * 1.8 + position.y * 0.7);
    p.x += orbit * 0.08;
    p.y += cos(uTime * 0.2 + position.z * 1.7) * 0.06;

    vec2 screenish = vec2(position.x * 0.12 + 0.5, position.y * 0.14 + 0.5);
    vec2 delta = screenish - uMouse;
    delta.x *= uAspect;
    float influence = smoothstep(0.36, 0.0, length(delta));
    p.xy += normalize(delta + 0.0001) * influence * 0.42;
    vSignal = influence + abs(orbit) * 0.18;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (2.0 + vSignal * 8.0) * (6.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const particleFragmentShader = `
  precision highp float;
  varying float vSignal;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.0, d);
    vec3 base = mix(vec3(0.35, 0.72, 1.0), vec3(0.85, 1.0, 0.62), vSignal);
    gl_FragColor = vec4(base, alpha * (0.38 + vSignal * 0.42));
  }
`;

const shaftFragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    float vertical = smoothstep(1.0, 0.0, vUv.y);
    float horizontal = smoothstep(0.58, 0.0, abs(vUv.x - 0.5));
    float pulse = sin(uTime * 0.7 + vUv.y * 8.0) * 0.5 + 0.5;
    vec3 color = vec3(0.42, 0.83, 1.0);
    gl_FragColor = vec4(color, vertical * horizontal * (0.035 + pulse * 0.035));
  }
`;

const shaftVertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export function LiquidExperience() {
  const quality = useAdaptiveQuality();

  return (
    <div className="webgl-stage" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 45 }}
        dpr={quality.dpr}
        gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#03050A"]} />
        <fog attach="fog" args={["#03050A", 5.5, 12]} />
        <ambientLight intensity={0.45} />
        <pointLight position={[2.4, 2.2, 3.2]} intensity={7} color="#72D7FF" distance={8} />
        <pointLight position={[-3, -1.8, 2.4]} intensity={2.2} color="#C9F26A" distance={7} />
        <LiquidPlane segments={quality.geometrySegments} />
        <ParticleField count={quality.particleCount} />
        <FloatingStructures />
        <VolumetricShafts />
        <EffectComposer multisampling={0}>
          <Bloom intensity={quality.bloom} luminanceThreshold={0.18} luminanceSmoothing={0.34} mipmapBlur />
          {quality.enableDepth ? <DepthOfField focusDistance={0.02} focalLength={0.02} bokehScale={1.7} /> : <></>}
          <Vignette eskil={false} offset={0.22} darkness={0.72} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

function LiquidPlane({ segments }: { segments: number }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef({ x: 0.5, y: 0.5, intensity: 0 });
  const smoothPointer = useMemo(() => new THREE.Vector2(0.5, 0.5), []);
  const { viewport, size } = useThree();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uIntensity: { value: 0 },
      uAspect: { value: 1 },
    }),
    [],
  );

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = event.clientX / window.innerWidth;
      pointer.current.y = 1 - event.clientY / window.innerHeight;
      pointer.current.intensity = Math.min(1.6, pointer.current.intensity + 0.22);
    };

    const onPointerDown = () => {
      pointer.current.intensity = 1.6;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    smoothPointer.lerp(new THREE.Vector2(pointer.current.x, pointer.current.y), 0.12);
    pointer.current.intensity = THREE.MathUtils.damp(pointer.current.intensity, 0.08, 2.4, delta);
    material.uniforms.uTime.value += delta;
    material.uniforms.uMouse.value.copy(smoothPointer);
    material.uniforms.uIntensity.value = pointer.current.intensity;
    material.uniforms.uAspect.value = size.width / Math.max(size.height, 1);
  });

  return (
    <mesh position={[0, 0, -2.35]} scale={[viewport.width * 1.22, viewport.height * 1.22, 1]}>
      <planeGeometry args={[1, 1, segments, segments]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={liquidVertexShader}
        fragmentShader={liquidFragmentShader}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function ParticleField({ count }: { count: number }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef(new THREE.Vector2(0.5, 0.5));
  const { size } = useThree();
  const positions = useMemo(() => {
    const array = new Float32Array(count * 3);

    for (let index = 0; index < count; index += 1) {
      const stride = index * 3;
      array[stride] = (seededNoise(index, 1) - 0.5) * 8.8;
      array[stride + 1] = (seededNoise(index, 2) - 0.5) * 5.4;
      array[stride + 2] = -1.8 - seededNoise(index, 3) * 4.6;
    }

    return array;
  }, [count]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uAspect: { value: 1 },
    }),
    [],
  );

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.set(event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    material.uniforms.uTime.value += delta;
    material.uniforms.uMouse.value.lerp(pointer.current, 0.08);
    material.uniforms.uAspect.value = size.width / Math.max(size.height, 1);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={particleVertexShader}
        fragmentShader={particleFragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function seededNoise(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function FloatingStructures() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) {
      return;
    }

    group.current.rotation.y += delta * 0.04;
    group.current.position.x = Math.sin(state.clock.elapsedTime * 0.16) * 0.1;
  });

  return (
    <group ref={group}>
      <Float speed={1.6} rotationIntensity={0.24} floatIntensity={0.48}>
        <mesh position={[-2.9, 1.25, -1.2]} rotation={[0.25, 0.5, -0.14]}>
          <icosahedronGeometry args={[0.74, 5]} />
          <MeshDistortMaterial
            color="#72D7FF"
            emissive="#0A5D8A"
            emissiveIntensity={0.34}
            roughness={0.18}
            metalness={0.45}
            distort={0.42}
            speed={1.3}
            transparent
            opacity={0.42}
          />
        </mesh>
      </Float>
      <Float speed={1.1} rotationIntensity={0.18} floatIntensity={0.38}>
        <mesh position={[2.55, -0.7, -1.6]} rotation={[0.35, -0.52, 0.16]}>
          <torusKnotGeometry args={[0.38, 0.09, 140, 18]} />
          <meshStandardMaterial
            color="#C9F26A"
            emissive="#6B8A1F"
            emissiveIntensity={0.22}
            roughness={0.28}
            metalness={0.55}
            transparent
            opacity={0.54}
          />
        </mesh>
      </Float>
      {[-1.4, -0.42, 0.56, 1.48].map((x, index) => (
        <Float key={x} speed={1.25 + index * 0.12} rotationIntensity={0.1} floatIntensity={0.28}>
          <mesh position={[x, -1.75 + index * 0.08, -0.8 - index * 0.28]} rotation={[0.22, 0.22, -0.08]}>
            <boxGeometry args={[0.52, 0.72, 0.035]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? "#A7E9FF" : "#F7FAFF"}
              emissive="#123F5A"
              emissiveIntensity={0.2}
              roughness={0.16}
              metalness={0.16}
              transparent
              opacity={0.32}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function VolumetricShafts() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <group position={[0.6, 0.75, -2.05]} rotation={[0, 0, -0.36]}>
      {[0, 1, 2].map((index) => (
        <mesh key={index} position={[index * 0.62, 0, -index * 0.1]} scale={[0.9 + index * 0.3, 5.4, 1]}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial
            ref={index === 0 ? materialRef : undefined}
            uniforms={uniforms}
            vertexShader={shaftVertexShader}
            fragmentShader={shaftFragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
