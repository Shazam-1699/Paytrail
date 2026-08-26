import React, { useRef, useMemo, useState, useCallback, useLayoutEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';

import { cn } from '@/lib/cn';

/**
 * Interactive 3D globe with pinned markers.
 *
 * Adapted for this codebase from a TypeScript/Next.js original:
 *  - types moved into JSDoc, since the project is JavaScript
 *  - the "use client" directive dropped (Vite has no server components)
 *  - Earth textures served from /public instead of unpkg, so the hero cannot be
 *    broken by a third-party CDN being slow, blocked, or down
 *  - markers fall back to an initials bubble when no image is supplied
 *
 * @typedef {Object} GlobeMarker
 * @property {number} lat
 * @property {number} lng
 * @property {string} [src]     Optional avatar image URL
 * @property {string} [label]   Shown as initials when no image is given
 * @property {number} [size]    Bubble diameter in px, overrides config.markerSize
 *
 * @typedef {Object} Globe3DConfig
 * @property {number} [radius]
 * @property {string} [textureUrl]
 * @property {string} [bumpMapUrl]
 * @property {boolean} [showAtmosphere]
 * @property {string} [atmosphereColor]
 * @property {number} [atmosphereIntensity]
 * @property {number} [atmosphereBlur]        Higher is more diffuse
 * @property {number} [bumpScale]             0 is flat terrain
 * @property {number} [autoRotateSpeed]       0 disables rotation
 * @property {boolean} [enableZoom]
 * @property {boolean} [enablePan]
 * @property {number} [minDistance]
 * @property {number} [maxDistance]
 * @property {number} [markerSize]            Bubble diameter in px
 * @property {boolean} [showWireframe]
 * @property {string} [wireframeColor]
 * @property {number} [ambientIntensity]
 * @property {number} [pointLightIntensity]
 * @property {string|null} [backgroundColor]
 * @property {string} [pinColor]
 * @property {string} [pinHoverColor]
 */

const DEFAULT_EARTH_TEXTURE = '/textures/earth-blue-marble.jpg';
const DEFAULT_BUMP_TEXTURE = '/textures/earth-topology.png';

/** Convert latitude/longitude to a point on a sphere of the given radius. */
function latLngToVector3(lat, lng, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/** "New York" -> "NY", "London" -> "LO" */
function initialsOf(label = '') {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '•';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function Marker({ marker, radius, defaultSize, pinColor, pinHoverColor, onClick, onHover }) {
  const [hovered, setHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const imageGroupRef = useRef(null);
  const { camera } = useThree();

  const surfacePosition = useMemo(
    () => latLngToVector3(marker.lat, marker.lng, radius * 1.001),
    [marker.lat, marker.lng, radius],
  );

  const topPosition = useMemo(
    () => latLngToVector3(marker.lat, marker.lng, radius * 1.18),
    [marker.lat, marker.lng, radius],
  );

  const lineHeight = topPosition.distanceTo(surfacePosition);

  // Hide markers on the far side of the globe so they do not show through it.
  useFrame(() => {
    if (!imageGroupRef.current) return;

    const worldPos = new THREE.Vector3();
    imageGroupRef.current.getWorldPosition(worldPos);

    const dot = worldPos.clone().normalize().dot(camera.position.clone().normalize());
    setIsVisible(dot > 0.1);
  });

  const handlePointerEnter = useCallback(() => {
    setHovered(true);
    onHover?.(marker);
  }, [marker, onHover]);

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    onHover?.(null);
  }, [onHover]);

  const handleClick = useCallback(() => onClick?.(marker), [marker, onClick]);

  // Orient the pin cylinder along the surface-to-bubble direction.
  const { lineCenter, lineQuaternion } = useMemo(() => {
    const center = surfacePosition.clone().lerp(topPosition, 0.5);
    const direction = topPosition.clone().sub(surfacePosition).normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction,
    );
    return { lineCenter: center, lineQuaternion: quaternion };
  }, [surfacePosition, topPosition]);

  const bubbleSize = marker.size ?? defaultSize;

  return (
    <group visible={isVisible}>
      <mesh position={lineCenter} quaternion={lineQuaternion}>
        <cylinderGeometry args={[0.003, 0.003, lineHeight, 8]} />
        <meshBasicMaterial
          color={hovered ? '#ffffff' : '#94a3b8'}
          transparent
          opacity={hovered ? 0.9 : 0.6}
        />
      </mesh>

      <mesh position={surfacePosition} quaternion={lineQuaternion}>
        <coneGeometry args={[0.015, 0.04, 8]} />
        <meshBasicMaterial color={hovered ? pinHoverColor : pinColor} />
      </mesh>

      <group ref={imageGroupRef} position={topPosition}>
        <Html
          transform
          center
          sprite
          distanceFactor={10}
          style={{
            pointerEvents: isVisible ? 'auto' : 'none',
            opacity: isVisible ? 1 : 0,
            transition: 'opacity 0.15s ease-out',
          }}
        >
          <div
            className={cn(
              'flex cursor-pointer items-center justify-center overflow-hidden rounded-full',
              'bg-ink-900 shadow-lg ring-1 ring-white/25 transition-transform duration-200',
              hovered && 'scale-125 shadow-xl ring-white/60',
            )}
            style={{ width: `${bubbleSize}px`, height: `${bubbleSize}px` }}
            onMouseEnter={handlePointerEnter}
            onMouseLeave={handlePointerLeave}
            onClick={handleClick}
            title={marker.label}
          >
            {marker.src ? (
              <img
                src={marker.src}
                alt={marker.label || 'Marker'}
                className="h-full w-full object-cover"
                draggable={false}
              />
            ) : (
              <span
                className="font-semibold text-white"
                style={{ fontSize: `${bubbleSize * 0.42}px`, lineHeight: 1 }}
              >
                {initialsOf(marker.label)}
              </span>
            )}
          </div>
        </Html>
      </group>
    </group>
  );
}

function RotatingGlobe({ config, markers, onMarkerClick, onMarkerHover }) {
  const [earthTexture, bumpTexture] = useTexture([config.textureUrl, config.bumpMapUrl]);

  // Configured in an effect rather than during render: these objects belong to
  // drei's texture cache, and mutating them mid-render is what trips React's
  // immutability rule. needsUpdate makes the change take before the first draw.
  useLayoutEffect(() => {
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    earthTexture.anisotropy = 16;
    earthTexture.needsUpdate = true;

    bumpTexture.anisotropy = 8;
    bumpTexture.needsUpdate = true;
  }, [earthTexture, bumpTexture]);

  const geometry = useMemo(
    () => new THREE.SphereGeometry(config.radius, 64, 64),
    [config.radius],
  );

  const wireframeGeometry = useMemo(
    () => new THREE.SphereGeometry(config.radius * 1.002, 32, 16),
    [config.radius],
  );

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          map={earthTexture}
          bumpMap={bumpTexture}
          bumpScale={config.bumpScale * 0.05}
          roughness={0.7}
          metalness={0}
        />
      </mesh>

      {config.showWireframe && (
        <mesh geometry={wireframeGeometry}>
          <meshBasicMaterial color={config.wireframeColor} wireframe transparent opacity={0.08} />
        </mesh>
      )}

      {/* Markers live inside this group so they rotate with the globe. */}
      {markers.map((marker, index) => (
        <Marker
          key={`marker-${index}-${marker.lat}-${marker.lng}`}
          marker={marker}
          radius={config.radius}
          defaultSize={config.markerSize}
          pinColor={config.pinColor}
          pinHoverColor={config.pinHoverColor}
          onClick={onMarkerClick}
          onHover={onMarkerHover}
        />
      ))}
    </group>
  );
}

/** Fresnel rim glow. Stays static so it does not rotate with the globe. */
function Atmosphere({ radius, color, intensity, blur }) {
  const fresnelPower = Math.max(0.5, 5 - blur);

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          atmosphereColor: { value: new THREE.Color(color) },
          intensity: { value: intensity },
          fresnelPower: { value: fresnelPower },
        },
        vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
        fragmentShader: `
        uniform vec3 atmosphereColor;
        uniform float intensity;
        uniform float fresnelPower;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float fresnel = pow(1.0 - abs(dot(vNormal, normalize(-vPosition))), fresnelPower);
          gl_FragColor = vec4(atmosphereColor, fresnel * intensity);
        }
      `,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [color, intensity, fresnelPower],
  );

  return (
    <mesh scale={[1.12, 1.12, 1.12]}>
      <sphereGeometry args={[radius, 64, 32]} />
      <primitive object={atmosphereMaterial} attach="material" />
    </mesh>
  );
}

function Scene({ markers, config, onMarkerClick, onMarkerHover }) {
  const { camera } = useThree();

  React.useEffect(() => {
    camera.position.set(0, 0, config.radius * 3.5);
    camera.lookAt(0, 0, 0);
  }, [camera, config.radius]);

  return (
    <>
      <ambientLight intensity={config.ambientIntensity} />
      <directionalLight
        position={[config.radius * 5, config.radius * 2, config.radius * 5]}
        intensity={config.pointLightIntensity}
        color="#ffffff"
      />
      <directionalLight
        position={[-config.radius * 3, config.radius, -config.radius * 2]}
        intensity={config.pointLightIntensity * 0.3}
        color="#88ccff"
      />

      <RotatingGlobe
        config={config}
        markers={markers}
        onMarkerClick={onMarkerClick}
        onMarkerHover={onMarkerHover}
      />

      {config.showAtmosphere && (
        <Atmosphere
          radius={config.radius}
          color={config.atmosphereColor}
          intensity={config.atmosphereIntensity}
          blur={config.atmosphereBlur}
        />
      )}

      <OrbitControls
        makeDefault
        enablePan={config.enablePan}
        enableZoom={config.enableZoom}
        minDistance={config.minDistance}
        maxDistance={config.maxDistance}
        rotateSpeed={0.4}
        autoRotate={config.autoRotateSpeed > 0}
        autoRotateSpeed={config.autoRotateSpeed}
        enableDamping
        dampingFactor={0.1}
      />
    </>
  );
}

function LoadingFallback() {
  return (
    <Html center>
      <span className="text-sm whitespace-nowrap text-ink-400">Loading globe…</span>
    </Html>
  );
}

const defaultConfig = {
  radius: 2,
  textureUrl: DEFAULT_EARTH_TEXTURE,
  bumpMapUrl: DEFAULT_BUMP_TEXTURE,
  showAtmosphere: false,
  atmosphereColor: '#4da6ff',
  atmosphereIntensity: 0.5,
  atmosphereBlur: 2,
  bumpScale: 1,
  autoRotateSpeed: 0.3,
  enableZoom: false,
  enablePan: false,
  minDistance: 5,
  maxDistance: 15,
  markerSize: 8,
  showWireframe: false,
  wireframeColor: '#4a9eff',
  ambientIntensity: 0.6,
  pointLightIntensity: 1.5,
  backgroundColor: null,
  pinColor: '#ef4444',
  pinHoverColor: '#f97316',
};

export function Globe3D({ markers = [], config = {}, className, onMarkerClick, onMarkerHover }) {
  const mergedConfig = useMemo(() => ({ ...defaultConfig, ...config }), [config]);

  return (
    <div className={cn('relative h-[500px] w-full', className)}>
      <Canvas
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        camera={{ fov: 45, near: 0.1, far: 1000, position: [0, 0, mergedConfig.radius * 3.5] }}
        style={{ background: mergedConfig.backgroundColor || 'transparent' }}
      >
        <Suspense fallback={<LoadingFallback />}>
          <Scene
            markers={markers}
            config={mergedConfig}
            onMarkerClick={onMarkerClick}
            onMarkerHover={onMarkerHover}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default Globe3D;
