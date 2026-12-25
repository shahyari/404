/**
 * Draws a grid of colors as knitted fabric. Each grid cell is one stitch: a V
 * of two slanted strands. The shader works out strand, shadow and yarn detail
 * per pixel, so it is sharp at any size, and a frame only costs one small
 * texture upload.
 */

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform sampler2D grid;
uniform vec2 gridSize;
uniform vec2 resolution;
uniform vec2 origin;
uniform float cell;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 43.17);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
  vec2 p = (px - origin) / cell;

  // Yarn is never perfectly straight.
  p += (vec2(noise(p * 1.7), noise(p * 1.7 + 40.0)) - 0.5) * 0.12;

  float column = floor(p.x);
  float side = fract(p.x) - 0.5;
  float m = abs(side) * 2.0; // 0 in the middle of the stitch, 1 at its edge

  // Slant the rows upwards from the middle, so the Vs nest into each other.
  float v = p.y + 0.95 * (pow(m, 1.15) - 0.5);
  float row = floor(v);
  float across = (fract(v) - 0.5) * 2.0; // -1 to 1 across the strand

  vec2 stitch = vec2(column, row);
  vec3 color = texture2D(grid, (stitch + 0.5) / gridSize).rgb;

  // A strand is round, and thinner where it dives under its neighbours.
  float width = 1.0 - 0.45 * pow(abs(m - 0.5) * 2.0, 3.0);
  float r = clamp(abs(across) / width, 0.0, 1.0);
  float height = sqrt(1.0 - r * r);
  float gutter = smoothstep(1.0, 0.8, m) * (0.72 + 0.28 * smoothstep(0.0, 0.16, m));

  // Lit from the top left.
  float light = 0.30 + 0.72 * height * gutter;
  light -= across * 0.09 * height;
  light -= side * 0.10;

  // Twisted plies and fuzz, faded out when stitches are too small to show it.
  float detail = smoothstep(7.0, 18.0, cell);
  float ply = sin((m * 1.5 + across * 0.55) * 12.566);
  light += ply * 0.05 * detail * height;
  light += (noise(px / max(1.0, cell * 0.07)) - 0.5) * 0.16 * detail;
  light *= 0.95 + 0.10 * hash(stitch);

  // The cloth itself: soft folds, and darker towards the corners.
  light *= 0.91 + 0.18 * noise(vec2(p.x * 0.10, p.y * 0.025));
  vec2 corner = px / resolution - 0.5;
  light *= 1.06 - 0.42 * dot(corner, corner);

  gl_FragColor = vec4(color * light, 1.0);
}`;

/** Returns a renderer, or null when WebGL isn't available. */
export function createKnit(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;

  let uniforms;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function setup() {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);

    // One triangle that covers the whole canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    uniforms = Object.fromEntries(['gridSize', 'resolution', 'origin', 'cell']
      .map((name) => [name, gl.getUniformLocation(program, name)]));
    return true;
  }

  if (!setup()) return null;
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    canvas.dispatchEvent(new Event('knitrestored'));
  });

  return {
    /** `pixels` is RGBA, one pixel per stitch. Sizes are in device pixels. */
    draw(pixels, { cols, rows, cell, originX, originY }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.uniform2f(uniforms.gridSize, cols, rows);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform2f(uniforms.origin, originX, originY);
      gl.uniform1f(uniforms.cell, cell);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
