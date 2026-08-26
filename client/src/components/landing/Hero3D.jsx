import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Icosahedron } from '@react-three/drei';
import { MathUtils } from 'three';

import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * One focal mesh: a faceted form that turns slowly and tilts a few degrees
 * toward the cursor. Deliberately a single object with basic materials — the
 * scene should read as alive, not as a demo of everything Three.js can do.
 */
function Crystal() {
  const mesh = useRef(null);

  useFrame((state, delta) => {
    if (!mesh.current) return;

    mesh.current.rotation.y += delta * 0.18;

    // state.pointer is normalised to -1..1 across the canvas.
    const targetX = state.pointer.y * 0.22;
    const targetZ = -state.pointer.x * 0.18;
    mesh.current.rotation.x = MathUtils.lerp(mesh.current.rotation.x, targetX, 0.06);
    mesh.current.rotation.z = MathUtils.lerp(mesh.current.rotation.z, targetZ, 0.06);
  });

  return (
    <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.6}>
      <Icosahedron ref={mesh} args={[1.45, 0]}>
        <meshStandardMaterial
          color="#f75c3c"
          flatShading
          roughness={0.28}
          metalness={0.35}
          emissive="#7a2917"
          emissiveIntensity={0.35}
        />
      </Icosahedron>
    </Float>
  );
}

function StaticFallback() {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-48 w-48 rotate-12 rounded-3xl bg-linear-to-br from-coral-400 to-coral-700 shadow-glow" />
    </div>
  );
}

export function Hero3D({ className }) {
  const reducedMotion = usePrefersReducedMotion();

  // Anyone asking for reduced motion gets the shape without the movement.
  if (reducedMotion) {
    return (
      <div className={className}>
        <StaticFallback />
      </div>
    );
  }

  return (
    <div className={className}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 5, 3]} intensity={2.2} color="#fff1ee" />
        <pointLight position={[-4, -2, 2]} intensity={30} color="#2cbfa7" />

        {/* Lit by hand rather than an HDR environment: no CDN asset to fetch. */}
        <Suspense fallback={null}>
          <Crystal />
        </Suspense>
      </Canvas>
    </div>
  );
}
