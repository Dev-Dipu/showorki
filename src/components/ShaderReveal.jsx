import React, { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame, extend } from "@react-three/fiber";
import { shaderMaterial } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import {
    getCachedRevealTexture,
    loadRevealTexture,
} from "../utils/revealTextures";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform sampler2D uTexture;
  uniform sampler2D uMask;
  uniform float uProgress;
  uniform float uImageAspect;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform vec2 uVelocity;
  varying vec2 vUv;

  // Simplex 2D noise
  vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
             -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
    + i.x + vec3(0.0, i1.x, 1.0 ));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m ;
    m = m*m ;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  vec2 getCoverUv(vec2 uv, float imgAspect) {
    vec2 centered = uv - 0.5;
    if (imgAspect > 1.0) {
      centered.x /= imgAspect;
    } else if (imgAspect > 0.0) {
      centered.y *= imgAspect;
    }
    return clamp(centered + 0.5, 0.0, 1.0);
  }

  void main() {
    vec2 uv = vUv;

    // Liquid cursor distortion & ripple
    vec2 toCursor = uv - uMouse;
    float dist = length(toCursor);
    float falloff = smoothstep(0.32, 0.0, dist) * uHover;
    vec2 dir = dist > 0.0001 ? toCursor / dist : vec2(0.0);
    float ripple = sin(dist * 26.0 - uTime * 5.0) * 0.018 * falloff;
    float liquidNoise = snoise(uv * 5.0 + uTime * 0.6) * 0.015 * falloff;
    vec2 liquidOffset = dir * ripple + vec2(liquidNoise) - uVelocity * falloff * 0.45;

    vec2 distortedUv = clamp(uv + liquidOffset, 0.0, 1.0);

    float noiseVal = snoise(distortedUv * 2.0 + uTime * 0.1);
    vec2 maskUv = clamp(distortedUv + noiseVal * 0.05, 0.0, 1.0);
    vec4 maskColor = texture2D(uMask, maskUv);

    float maskVal = maskColor.r;
    float finalMask = maskVal + noiseVal * 0.1;

    // Start threshold slightly open so the color smoke blooms on frame 1
    float threshold = (uProgress * 1.35) - 0.02;

    float visibility = 1.0 - smoothstep(threshold - 0.15, threshold + 0.15, finalMask);

    vec2 coverUv = getCoverUv(distortedUv, uImageAspect);
    vec4 texColor = texture2D(uTexture, coverUv);

    float edge = smoothstep(threshold - 0.15, threshold, finalMask) - smoothstep(threshold, threshold + 0.15, finalMask);

    vec3 edgeColor = uColor * 2.0;
    vec3 col = mix(edgeColor, texColor.rgb, visibility);
    col = mix(col, edgeColor, edge * 0.8);

    float finalAlpha = visibility;
    gl_FragColor = vec4(col, finalAlpha * texColor.a);

    if (finalAlpha < 0.01) discard;
  }
`;

const RevealMaterial = shaderMaterial(
    {
        uTime: 0,
        uColor: new THREE.Color(0.0, 0.0, 0.0),
        uTexture: new THREE.Texture(),
        uMask: new THREE.Texture(),
        uProgress: 0,
        uImageAspect: 1.0,
        uMouse: new THREE.Vector2(0.5, 0.5),
        uHover: 0,
        uVelocity: new THREE.Vector2(0, 0),
    },
    vertexShader,
    fragmentShader
);

extend({ RevealMaterial });

class ShaderErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidUpdate(prevProps) {
        if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
            this.setState({ hasError: false });
        }
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback;
        }
        return this.props.children;
    }
}

const Scene = ({
    texture,
    mask,
    color,
    isActive,
    pointerRef,
}) => {
    const materialRef = useRef();
    const threeColor = useMemo(() => new THREE.Color(color), [color]);
    const prevMouse = useRef(new THREE.Vector2(0.5, 0.5));

    const imageAspect = useMemo(() => {
        const img = texture?.image;
        if (img && img.width && img.height) {
            return img.width / img.height;
        }
        return 1.0;
    }, [texture]);

    useFrame((_, delta) => {
        const mat = materialRef.current;
        if (!mat) return;

        mat.uTime += delta;

        const target = pointerRef.current;
        const mouseLerp = 1 - Math.exp(-10 * delta);
        const hoverLerp = 1 - Math.exp(-6 * delta);
        const velLerp = 1 - Math.exp(-8 * delta);

        mat.uMouse.x += (target.x - mat.uMouse.x) * mouseLerp;
        mat.uMouse.y += (target.y - mat.uMouse.y) * mouseLerp;
        mat.uHover += (target.hover - mat.uHover) * hoverLerp;

        const vx = mat.uMouse.x - prevMouse.current.x;
        const vy = mat.uMouse.y - prevMouse.current.y;
        mat.uVelocity.x += (vx * 6.0 - mat.uVelocity.x) * velLerp;
        mat.uVelocity.y += (vy * 6.0 - mat.uVelocity.y) * velLerp;
        prevMouse.current.copy(mat.uMouse);
    });

    useEffect(() => {
        const mat = materialRef.current;
        if (!mat) return;

        gsap.killTweensOf(mat);

        if (isActive) {
            mat.uProgress = 0;
            gsap.to(mat, {
                uProgress: 0.48,
                duration: 2.6,
                ease: "power2.out",
                delay: 0.35,
            });
        } else {
            mat.uProgress = 0;
        }

        return () => {
            gsap.killTweensOf(mat);
        };
    }, [isActive, texture]);

    return (
        <mesh>
            <planeGeometry args={[5, 5, 32, 32]} />
            <revealMaterial
                ref={materialRef}
                uTexture={texture}
                uMask={mask}
                uColor={threeColor}
                uImageAspect={imageAspect}
                transparent
            />
        </mesh>
    );
};

const FallbackReveal = ({ image, color }) => {
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [image]);

    return (
        <div
            className="w-full h-full relative overflow-hidden flex items-center justify-center"
            style={{ backgroundColor: color }}
        >
            {!imgFailed && image ? (
                <img
                    src={image}
                    alt=""
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover transition-opacity duration-500"
                />
            ) : (
                <div
                    className="w-full h-full opacity-40"
                    style={{
                        backgroundImage: "url(/smoke_mask.png)",
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        mixBlendMode: "multiply",
                    }}
                />
            )}
        </div>
    );
};

const ShaderReveal = ({ image, color, isActive }) => {
    const pointerRef = useRef({ x: 0.5, y: 0.5, hover: 0 });
    const [assets, setAssets] = useState(() => {
        const cachedTexture = getCachedRevealTexture(image);
        const cachedMask = getCachedRevealTexture("/smoke_mask.png");
        if (cachedTexture && cachedMask) {
            return {
                status: "ready",
                texture: cachedTexture,
                mask: cachedMask,
            };
        }
        return { status: "loading", texture: null, mask: null };
    });

    useEffect(() => {
        let cancelled = false;

        const cachedTexture = getCachedRevealTexture(image);
        const cachedMask = getCachedRevealTexture("/smoke_mask.png");
        if (cachedTexture && cachedMask) {
            setAssets((prev) =>
                prev.status === "ready" &&
                prev.texture === cachedTexture &&
                prev.mask === cachedMask
                    ? prev
                    : {
                          status: "ready",
                          texture: cachedTexture,
                          mask: cachedMask,
                      }
            );
            return;
        }

        setAssets({ status: "loading", texture: null, mask: null });

        Promise.all([
            loadRevealTexture(image),
            loadRevealTexture("/smoke_mask.png"),
        ]).then(([texture, mask]) => {
            if (cancelled) return;
            if (texture && mask) {
                setAssets({ status: "ready", texture, mask });
            } else {
                setAssets({ status: "fallback", texture: null, mask: null });
            }
        });

        return () => {
            cancelled = true;
        };
    }, [image]);

    if (!isActive) {
        return null;
    }

    if (assets.status === "fallback") {
        return <FallbackReveal image={image} color={color} />;
    }

    if (assets.status === "loading") {
        return (
            <div
                className="w-full h-full animate-pulse opacity-30"
                style={{ backgroundColor: color }}
            />
        );
    }

    const handlePointerMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerRef.current.x = (e.clientX - rect.left) / rect.width;
        pointerRef.current.y = 1 - (e.clientY - rect.top) / rect.height;
        pointerRef.current.hover = 1;
    };

    const handlePointerLeave = () => {
        pointerRef.current.hover = 0;
    };

    return (
        <div
            className="w-full h-full cursor-pointer"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            <ShaderErrorBoundary
                resetKey={image}
                fallback={<FallbackReveal image={image} color={color} />}
            >
                <Canvas
                    camera={{ position: [0, 0, 3], fov: 75 }}
                    gl={{ antialias: true, alpha: true }}
                >
                    <Scene
                        texture={assets.texture}
                        mask={assets.mask}
                        color={color}
                        isActive={isActive}
                        pointerRef={pointerRef}
                    />
                </Canvas>
            </ShaderErrorBoundary>
        </div>
    );
};

export default ShaderReveal;
