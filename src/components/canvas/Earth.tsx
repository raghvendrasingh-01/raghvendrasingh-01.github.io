import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Preload, useGLTF } from "@react-three/drei";
import * as THREE from "three";

import CanvasLoader from "../layout/Loader";
import { config } from "../../constants/config";
import {
  useExperienceControls,
  type ScrollMetrics,
} from "../../context/ExperienceContext";
import { playClickChime, playHoverTick } from "../../utils/sound";

interface SatelliteSpec {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  radius: number;
  speed: number;
  phase: number;
  tilt: [number, number, number];
  actionType: "github" | "email" | "apps";
}

const SATELLITES: SatelliteSpec[] = [
  {
    id: "github",
    label: "GitHub",
    sublabel: "@raghvendrasingh-01",
    color: "#FF7A1A",
    radius: 3.45,
    speed: 0.42,
    phase: 0.4,
    tilt: [0.38, 0.2, 0.15],
    actionType: "github",
  },
  {
    id: "email",
    label: "Direct Email",
    sublabel: config.html.email,
    color: "#00cea8",
    radius: 3.65,
    speed: -0.34,
    phase: 2.4,
    tilt: [-0.45, 0.35, -0.2],
    actionType: "email",
  },
  {
    id: "apps",
    label: "Live Apps",
    sublabel: "5 Deployed Systems",
    color: "#38bdf8",
    radius: 3.55,
    speed: 0.3,
    phase: 4.5,
    tilt: [0.15, -0.4, 0.42],
    actionType: "apps",
  },
];

interface SatelliteNodeProps {
  spec: SatelliteSpec;
  reducedMotion: boolean;
  onActivate: (actionType: SatelliteSpec["actionType"]) => void;
}

const SatelliteNode = ({
  spec,
  reducedMotion,
  onActivate,
}: SatelliteNodeProps) => {
  const orbitRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const angleRef = useRef(spec.phase);
  const [hovered, setHovered] = useState(false);

  useFrame((_state, delta) => {
    if (!satRef.current) return;
    if (!reducedMotion && !hovered) {
      angleRef.current += delta * spec.speed;
    }

    satRef.current.position.set(
      Math.cos(angleRef.current) * spec.radius,
      0,
      Math.sin(angleRef.current) * spec.radius
    );
    satRef.current.lookAt(0, 0, 0);

    const nextScale = THREE.MathUtils.lerp(
      satRef.current.scale.x,
      hovered ? 1.4 : 1,
      Math.min(1, delta * 10)
    );
    satRef.current.scale.setScalar(nextScale);
  });

  return (
    <group ref={orbitRef} rotation={spec.tilt}>
      {/* Faint orbital track */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.radius, 0.008, 8, 96]} />
        <meshBasicMaterial
          color={spec.color}
          transparent
          opacity={hovered ? 0.55 : 0.2}
        />
      </mesh>

      {/* Satellite craft */}
      <group
        ref={satRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          playHoverTick();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          playClickChime();
          onActivate(spec.actionType);
        }}
      >
        <mesh>
          <sphereGeometry args={[0.38, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial
            color={spec.color}
            emissive={spec.color}
            emissiveIntensity={hovered ? 1.3 : 0.75}
          />
        </mesh>
        {/* Solar wings */}
        <mesh position={[0.24, 0, 0]}>
          <boxGeometry args={[0.2, 0.02, 0.1]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.24, 0, 0]}>
          <boxGeometry args={[0.2, 0.02, 0.1]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>

        {hovered && (
          <Html center position={[0, 0.42, 0]} style={{ pointerEvents: "none" }}>
            <div className="whitespace-nowrap rounded-lg border border-[#E8B86D]/25 bg-[#121110]/95 px-2.5 py-1 text-center shadow-lg backdrop-blur-md">
              <div className="font-mono text-[11px] font-bold text-[#F5F0E6]">
                {spec.label}
              </div>
              <div className="text-[9px] text-[#A8A29E]">{spec.sublabel}</div>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};

interface EarthSceneProps {
  reducedMotion: boolean;
  scrollRef: MutableRefObject<ScrollMetrics>;
  onJumpStage: (stageId: string) => void;
}

const EarthScene = ({
  reducedMotion,
  scrollRef,
  onJumpStage,
}: EarthSceneProps) => {
  const earth = useGLTF("/models/planet.glb", "/draco/");
  const { gl, scene, camera, invalidate } = useThree();
  const tiltGroupRef = useRef<THREE.Group>(null);
  const planetSpinRef = useRef<THREE.Group>(null);
  const statusRingRef = useRef<THREE.Group>(null);
  const beaconPulseRef = useRef<THREE.Mesh>(null);
  const [hoveredBeacon, setHoveredBeacon] = useState<
    "india" | "status" | null
  >(null);

  // Spherical placement for India location beacon above planet clouds (r ~ 2.86)
  const indiaPos = useMemo<[number, number, number]>(() => {
    const lat = THREE.MathUtils.degToRad(21);
    const lon = THREE.MathUtils.degToRad(78);
    const r = 2.86;
    return [
      r * Math.cos(lat) * Math.cos(lon),
      r * Math.sin(lat),
      r * Math.cos(lat) * Math.sin(lon),
    ];
  }, []);

  const indiaQuat = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3(...indiaPos).normalize();
    return new THREE.Quaternion().setFromUnitVectors(up, dir);
  }, [indiaPos]);
  const paintFramesRef = useRef(0);
  const paintedRef = useRef(false);

  useFrame((state, delta) => {
    if (!paintedRef.current && state.gl?.domElement && state.size.width > 120) {
      paintFramesRef.current += 1;
      if (paintFramesRef.current < 2) {
        state.invalidate();
      } else {
        paintedRef.current = true;
        const domEl = state.gl.domElement;
        window.requestAnimationFrame(() => {
          domEl.dataset.sceneReady = "true";
          window.dispatchEvent(new CustomEvent("raghav:webgl-painted", { detail: domEl }));
        });
      }
    }
    if (tiltGroupRef.current && !reducedMotion) {
      tiltGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        tiltGroupRef.current.rotation.x,
        state.pointer.y * 0.14,
        Math.min(1, delta * 3.5)
      );
      tiltGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        tiltGroupRef.current.rotation.z,
        -state.pointer.x * 0.14,
        Math.min(1, delta * 3.5)
      );
    }

    if (planetSpinRef.current && !reducedMotion) {
      planetSpinRef.current.rotation.y += delta * 0.12;
    }

    if (statusRingRef.current && !reducedMotion) {
      statusRingRef.current.rotation.z += delta * 0.18;
    }

    if (beaconPulseRef.current) {
      const pulse = reducedMotion
        ? 1
        : 1 + Math.sin(state.clock.getElapsedTime() * 3.2) * 0.25;
      beaconPulseRef.current.scale.setScalar(pulse);
    }

    // Subtle orbital arrival zoom as Contact enters focus
    const progress = scrollRef.current.progress;
    if (!reducedMotion && progress > 0.7) {
      const targetLen = THREE.MathUtils.lerp(10.7, 9.95, (progress - 0.7) / 0.3);
      const currLen = state.camera.position.length();
      if (currLen > 0.01) {
        const nextLen = THREE.MathUtils.lerp(
          currLen,
          targetLen,
          Math.min(1, delta * 2.5)
        );
        state.camera.position.multiplyScalar(nextLen / currLen);
      }
    }
  });

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    const syncAndPaint = () => {
      const parent = gl.domElement?.parentElement;
      if (parent) {
        const w = Math.round(parent.clientWidth);
        const h = Math.round(parent.clientHeight);
        if (w > 120 && h > 120) {
          const persp = camera as THREE.PerspectiveCamera;
          const nextAspect = w / h;
          if (Math.abs(persp.aspect - nextAspect) > 0.002) {
            persp.aspect = nextAspect;
            persp.updateProjectionMatrix();
          }
          gl.setSize(w, h, false);
        }
      }
      gl.render(scene, camera);
      invalidate();
      if (gl.domElement && gl.domElement.width > 120 && gl.domElement.height > 120) {
        gl.domElement.dataset.sceneReady = "true";
        window.dispatchEvent(
          new CustomEvent("raghav:webgl-painted", { detail: gl.domElement })
        );
        window.dispatchEvent(
          new CustomEvent("raghav:invalidate-stage", {
            detail: { stageId: "contact" },
          })
        );
      }
    };
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(syncAndPaint);
    });
    const parent = gl.domElement?.parentElement;
    let ro: ResizeObserver | null = null;
    if (parent && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        syncAndPaint();
      });
      ro.observe(parent);
    }
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      ro?.disconnect();
    };
  }, [gl, scene, camera, invalidate]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  const handleSatelliteActivate = (
    actionType: SatelliteSpec["actionType"]
  ) => {
    if (actionType === "github") {
      window.open(
        "https://github.com/raghvendrasingh-01",
        "_blank",
        "noopener,noreferrer"
      );
    } else if (actionType === "email") {
      const input = document.querySelector<HTMLInputElement>(
        '#contact input[name="name"]'
      );
      if (input) {
        input.focus({ preventScroll: true });
      } else {
        window.location.href = `mailto:${config.html.email}`;
      }
    } else {
      onJumpStage("projects");
    }
  };

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[6, 6, 6]} intensity={1.1} color="#ffffff" />
      <pointLight position={[-6, -4, 4]} intensity={0.7} color="#FF7A1A" />

      <OrbitControls
        autoRotate={!reducedMotion && hoveredBeacon === null}
        autoRotateSpeed={0.85}
        enablePan={false}
        enableZoom={false}
        maxPolarAngle={Math.PI / 1.8}
        minPolarAngle={Math.PI / 2.6}
      />

      <group ref={tiltGroupRef} scale={0.91} position={[0, 0.12, 0]}>
        {/* Original Planet GLTF + India Surface Beacon */}
        <group ref={planetSpinRef}>
          <primitive
            object={earth.scene}
            scale={3.2}
            position-y={0}
            position-x={0}
            rotation-y={0}
          />

          {/* India Location Beacon */}
          <group position={indiaPos} quaternion={indiaQuat}>
            {/* Beacon mast from surface out past cloud layer */}
            <mesh position={[0, -0.25, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.55, 12]} />
              <meshBasicMaterial color="#00cea8" />
            </mesh>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
                playHoverTick();
                setHoveredBeacon("india");
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "auto";
                setHoveredBeacon(null);
              }}
            >
              <sphereGeometry args={[0.11, 16, 16]} />
              <meshStandardMaterial
                color="#00cea8"
                emissive="#00cea8"
                emissiveIntensity={1.5}
              />
            </mesh>
            <mesh ref={beaconPulseRef} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.15, 0.21, 24]} />
              <meshBasicMaterial
                color="#00cea8"
                side={THREE.DoubleSide}
                transparent
                opacity={0.75}
              />
            </mesh>

            {hoveredBeacon === "india" && (
              <Html
                center
                position={[0, 0.38, 0]}
                style={{ pointerEvents: "none" }}
              >
                <div className="whitespace-nowrap rounded-lg border border-[#E8B86D]/35 bg-[#121110]/95 px-2.5 py-1 text-center shadow-lg backdrop-blur-md">
                  <div className="font-mono text-[11px] font-bold text-[#E8B86D]">
                    India • IST (UTC+5:30)
                  </div>
                  <div className="text-[9px] text-[#F5F0E6]/80">
                    Home Base • Remote Ready
                  </div>
                </div>
              </Html>
            )}
          </group>
        </group>

        {/* Open to Opportunities Orbital Status Ring */}
        <group ref={statusRingRef} rotation={[Math.PI / 2.25, 0.25, 0]}>
          <mesh
            onPointerOver={(e) => {
              e.stopPropagation();
              playHoverTick();
              setHoveredBeacon("status");
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHoveredBeacon(null);
            }}
          >
            <torusGeometry args={[3.2, 0.022, 12, 120]} />
            <meshStandardMaterial
              color="#00cea8"
              emissive="#00cea8"
              emissiveIntensity={0.9}
              transparent
              opacity={0.65}
            />
          </mesh>

          <mesh position={[3.2, 0, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color="#00cea8" />
          </mesh>

          {hoveredBeacon === "status" && (
            <Html
              center
              position={[3.2, 0.35, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div className="whitespace-nowrap rounded-full border border-[#E8B86D]/45 bg-[#121110]/95 px-3 py-1 font-mono text-[10px] font-semibold text-[#E8B86D] shadow-lg">
                ● Open to Full-Stack & Agentic AI Roles
              </div>
            </Html>
          )}
        </group>

        {/* Interactive Clickable Satellites */}
        {SATELLITES.map((sat) => (
          <SatelliteNode
            key={sat.id}
            spec={sat}
            reducedMotion={reducedMotion}
            onActivate={handleSatelliteActivate}
          />
        ))}
      </group>
    </>
  );
};

const EarthCanvas = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [shouldMount, setShouldMount] = useState(false);
  const { scrollRef, jumpToStage, classicView, prefersReducedMotion } =
    useExperienceControls();

  const reducedMotion = classicView || prefersReducedMotion;

  useEffect(() => {
    if (reducedMotion) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      setShouldMount(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setShouldMount(true);
        }
      },
      { threshold: 0.01, rootMargin: "900px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const win = window as unknown as { __raghavPreloaderDone?: boolean };
    if (win.__raghavPreloaderDone) {
      const t = window.setTimeout(() => setShouldMount(true), 800);
      return () => window.clearTimeout(t);
    }
    let timer = 0;
    const onPreloaderDone = () => {
      timer = window.setTimeout(() => {
        setShouldMount(true);
      }, 950);
    };
    window.addEventListener("raghav:preloader-done", onPreloaderDone, {
      once: true,
    });
    return () => {
      window.removeEventListener("raghav:preloader-done", onPreloaderDone);
      if (timer) window.clearTimeout(timer);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        ref={containerRef}
        className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E8B86D]/20 bg-[#121110] p-6"
      >
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E8B86D]">
            <span className="h-2 w-2 rounded-full bg-[#00CEA8]" />
            <span>Orbital Beacon · India (UTC+5:30)</span>
          </div>
          <h3 className="font-display mt-2 text-xl font-bold text-[#F5F0E6]">
            Direct Channels
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#B8B0A4]">
            Open to Full-Stack, Systems, and Applied AI roles. Remote ready.
          </p>
        </div>

        <div className="my-5 space-y-2.5">
          {SATELLITES.map((sat) => (
            <button
              key={sat.id}
              type="button"
              onMouseEnter={() => playHoverTick()}
              onClick={() => {
                playClickChime();
                if (sat.actionType === "github") {
                  window.open(
                    "https://github.com/raghvendrasingh-01",
                    "_blank",
                    "noopener,noreferrer"
                  );
                } else if (sat.actionType === "email") {
                  const input = document.querySelector<HTMLInputElement>(
                    '#contact input[name="name"]'
                  );
                  if (input) {
                    input.focus({ preventScroll: true });
                  } else {
                    window.location.href = `mailto:${config.html.email}`;
                  }
                } else {
                  jumpToStage("projects");
                }
              }}
              className="cursor-target flex w-full items-center justify-between rounded-xl border border-[#E8B86D]/20 bg-[#0E0D0C] px-4 py-3 text-left transition hover:border-[#FF7A1A]"
            >
              <div>
                <div className="font-mono text-xs font-bold text-[#F5F0E6]">
                  {sat.label}
                </div>
                <div className="font-mono text-[11px] text-[#A8A29E]">
                  {sat.sublabel}
                </div>
              </div>
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: sat.color }}
              />
            </button>
          ))}
        </div>

        <div className="rounded-full border border-[#E8B86D]/25 bg-[#0E0D0C] px-3.5 py-1.5 text-center font-mono text-[11px] text-[#E8B86D]">
          Open to Opportunities · Remote &amp; On-site
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[350px] w-full overflow-hidden rounded-2xl"
    >
      {shouldMount ? (
        <Canvas
          frameloop={inView ? "always" : "demand"}
          dpr={[1, 1.25]}
          style={{ width: "100%", height: "100%", display: "block" }}
          gl={{ preserveDrawingBuffer: true, powerPreference: "high-performance" }}
          camera={{
            fov: 45,
            near: 0.1,
            far: 200,
            position: [-4.2, 2.1, 9.1],
          }}
        >
          <Suspense fallback={<CanvasLoader />}>
            <EarthScene
              reducedMotion={reducedMotion}
              scrollRef={scrollRef}
              onJumpStage={jumpToStage}
            />
            <Preload all />
          </Suspense>
        </Canvas>
      ) : (
        <div className="h-full w-full bg-[#121110]" />
      )}

      <div className="pointer-events-none absolute bottom-4 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center justify-center gap-2 rounded-full border border-[#E8B86D]/25 bg-[#121110]/95 px-3.5 py-1.5 text-center font-mono text-[10.5px] font-medium text-[#F5F0E6] sm:whitespace-nowrap sm:text-[11px]">
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#FF7A1A]" />
        <span>Open to Opportunities • Click orbiting satellites</span>
      </div>
    </div>
  );
};

export default EarthCanvas;
