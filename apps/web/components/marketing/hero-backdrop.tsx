"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const VERTEX = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Soft, slowly drifting aurora painted on a very low resolution canvas and
 * upscaled. The low resolution is intentional: the field is blurry by nature,
 * so a ~0.4x buffer looks identical and costs a fraction of the pixels.
 */
const FRAGMENT = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = uv * vec2(u_res.x / u_res.y, 1.0) * 1.75;
  p += (u_pointer - 0.5) * 0.3;

  float t = u_time * 0.055;

  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 1.4)),
    fbm(p + vec2(5.2, 1.3) - t)
  );
  vec2 r = vec2(
    fbm(p + 2.6 * q + vec2(1.7, 9.2) + t * 0.8),
    fbm(p + 2.6 * q + vec2(8.3, 2.8) - t * 0.55)
  );
  float f = fbm(p + 2.2 * r);

  float band = smoothstep(0.28, 0.82, f);

  vec3 base = vec3(0.0314, 0.0353, 0.0392);
  vec3 violet = vec3(0.545, 0.361, 0.965);
  vec3 blue = vec3(0.33, 0.62, 1.0);
  vec3 magenta = vec3(0.78, 0.36, 0.98);

  vec3 col = mix(violet, blue, smoothstep(0.3, 0.78, r.y));
  col = mix(col, magenta, smoothstep(0.55, 0.92, q.x) * 0.5);

  float broadWave =
    sin((uv.x * 2.2 + uv.y * 0.85 + fbm(p * 0.55) * 0.9) * 3.14159);
  broadWave = smoothstep(-0.15, 0.72, broadWave);

  float horizontalFade = smoothstep(0.0, 0.22, uv.x)
    * (1.0 - smoothstep(0.78, 1.0, uv.x));
  float verticalFade = smoothstep(0.0, 0.12, uv.y)
    * (1.0 - smoothstep(0.82, 1.0, uv.y));
  float mask = horizontalFade * verticalFade;

  float glow = band * broadWave * mask;
  float filament =
    smoothstep(0.68, 0.74, f)
    * (1.0 - smoothstep(0.78, 0.9, f))
    * broadWave
    * mask;

  vec3 finalCol =
    base
    + col * glow * 0.38
    + col * filament * 0.22;

  float dither = (hash(gl_FragCoord.xy + u_time) - 0.5) / 255.0;
  gl_FragColor = vec4(finalCol + dither, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Decorative animated background for the hero. Falls back to the static
 * radial gradient underneath when WebGL is unavailable or fails, and renders
 * a single still frame when the user prefers reduced motion.
 */
export function HeroBackdrop({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: true,
    });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );

    gl.useProgram(program);
    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uPointer = gl.getUniformLocation(program, "u_pointer");

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;
    let inView = true;
    let hidden = document.hidden;
    let raf = 0;
    let started = false;
    let last = 0;
    let elapsed = 0;
    const pointer = { x: 0.5, y: 0.42, tx: 0.5, ty: 0.42 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const scale = 0.4;
      const w = Math.max(1, Math.round(rect.width * scale));
      const h = Math.max(1, Math.round(rect.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (time: number) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      if (!started) {
        started = true;
        last = now;
      }
      const dt = Math.min(now - last, 64);
      last = now;
      elapsed += dt;

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      draw(6 + elapsed / 1000);

      if (!reduced && inView && !hidden) {
        raf = window.requestAnimationFrame(frame);
      } else {
        raf = 0;
      }
    };

    const schedule = () => {
      if (raf) return;
      last = 0;
      if (reduced || !inView || hidden) {
        // One still frame: enough for reduced motion and off-screen states.
        draw(reduced ? 12 : 6 + elapsed / 1000);
        return;
      }
      raf = window.requestAnimationFrame(frame);
    };

    const onPointer = (event: PointerEvent) => {
      pointer.tx = event.clientX / Math.max(window.innerWidth, 1);
      pointer.ty = event.clientY / Math.max(window.innerHeight, 1);
    };

    const onReduce = () => {
      reduced = reduceQuery.matches;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      schedule();
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) schedule();
    };

    resize();
    schedule();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced || !inView || hidden) draw(reduced ? 12 : 6 + elapsed / 1000);
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) schedule();
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(canvas);

    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduce);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduce);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute", className)}>
      <div className="grid-bg absolute inset-0" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ display: "block" }}
      />
    </div>
  );
}
