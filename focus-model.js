// Viewer for the static, untextured Blender GLBs shipped with FocusRewards.
(() => {
  if (!window.customElements || customElements.get("focus-model")) return;

  function readModel(buffer) {
    const header = new DataView(buffer);
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2) {
      throw new Error("Expected a GLB 2.0 model");
    }
    const jsonLength = header.getUint32(12, true);
    const file = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
    const binary = new DataView(buffer, 28 + jsonLength);
    const vertices = [];
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];

    // The exporter emits float positions/normals and unsigned integer indices.
    function accessor(id, components) {
      const a = file.accessors[id];
      const view = file.bufferViews[a.bufferView];
      const formats = { 5121: ["getUint8", 1], 5123: ["getUint16", 2], 5125: ["getUint32", 4], 5126: ["getFloat32", 4] };
      const [method, size] = formats[a.componentType];
      const start = (view.byteOffset || 0) + (a.byteOffset || 0);
      const stride = view.byteStride || components * size;
      return (i, c = 0) => binary[method](start + i * stride + c * size, true);
    }

    function visit(id, parent) {
      const node = file.nodes[id];
      const local = new DOMMatrix(node.matrix);
      if (!node.matrix) {
        local.translateSelf(...(node.translation || [0, 0, 0]));
        const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
        if (x || y || z) local.rotateAxisAngleSelf(x, y, z, Math.acos(Math.max(-1, Math.min(1, w))) * 360 / Math.PI);
        local.scaleSelf(...(node.scale || [1, 1, 1]));
      }
      const world = parent.multiply(local);
      const inverse = world.inverse();
      for (const part of file.meshes?.[node.mesh]?.primitives || []) {
        if ((part.mode ?? 4) !== 4) throw new Error("Expected triangles");
        const position = accessor(part.attributes.POSITION, 3);
        const normal = accessor(part.attributes.NORMAL, 3);
        const index = part.indices == null ? i => i : accessor(part.indices, 1);
        const count = file.accessors[part.indices ?? part.attributes.POSITION].count;
        const material = file.materials?.[part.material]?.pbrMetallicRoughness || {};
        const color = material.baseColorFactor || [1, 1, 1, 1];
        for (let i = 0; i < count; i++) {
          const j = index(i);
          const p = world.transformPoint({ x: position(j), y: position(j, 1), z: position(j, 2) });
          const nx = normal(j), ny = normal(j, 1), nz = normal(j, 2);
          const coords = [p.x, p.y, p.z];
          for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], coords[k]);
            max[k] = Math.max(max[k], coords[k]);
          }
          vertices.push(...coords,
            inverse.m11 * nx + inverse.m12 * ny + inverse.m13 * nz,
            inverse.m21 * nx + inverse.m22 * ny + inverse.m23 * nz,
            inverse.m31 * nx + inverse.m32 * ny + inverse.m33 * nz,
            color[0], color[1], color[2], material.metallicFactor ?? 1, material.roughnessFactor ?? 1);
        }
      }
      for (const child of node.children || []) visit(child, world);
    }

    for (const root of file.scenes[file.scene ?? 0].nodes) visit(root, new DOMMatrix());
    if (!vertices.length) throw new Error("Empty model");
    const center = min.map((value, i) => (value + max[i]) / 2);
    let radius = 0;
    for (let i = 0; i < vertices.length; i += 11) {
      for (let k = 0; k < 3; k++) vertices[i + k] -= center[k];
      radius = Math.max(radius, Math.hypot(vertices[i], vertices[i + 1], vertices[i + 2]));
    }
    return { vertices: new Float32Array(vertices), radius: radius || 1 };
  }

  const vertexSource = `
    attribute vec3 position, normal, color;
    attribute vec2 surface;
    uniform vec2 angles, scale;
    uniform float radius;
    varying vec3 n, albedo;
    varying vec2 finish;
    vec3 rotateView(vec3 v) {
      float c = cos(angles.x), s = sin(angles.x);
      vec3 p = vec3(c*v.x-s*v.z, v.y, s*v.x+c*v.z);
      c = cos(angles.y); s = sin(angles.y);
      return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z);
    }
    void main() {
      vec3 p = rotateView(position) / radius;
      gl_Position = vec4(p.xy * scale, -0.85*p.z, 1.);
      n = rotateView(normalize(normal));
      albedo = color;
      finish = surface;
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec3 n, albedo;
    varying vec2 finish;
    void main() {
      vec3 N = normalize(n);
      vec3 key = normalize(vec3(-0.45, 0.75, 0.72));
      vec3 halfLight = normalize(key + vec3(0.,0.,1.));
      float roughness = clamp(finish.y, 0.12, 1.);
      float diffuse = 0.56 + 0.58 * max(dot(N, key), 0.) + 0.14 * max(N.y, 0.);
      float shine = pow(max(dot(N, halfLight), 0.), mix(68., 8., roughness));
      vec3 lit = albedo * diffuse + mix(vec3(0.08), albedo, finish.x) * shine * (1.1 - roughness);
      gl_FragColor = vec4(pow(clamp(lit, 0., 1.), vec3(1./2.2)), 1.);
    }`;

  function renderer(canvas, model) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) throw new Error("WebGL unavailable");
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Unable to start the 3D renderer");
    gl.useProgram(program);
    const data = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bufferData(gl.ARRAY_BUFFER, model.vertices, gl.STATIC_DRAW);
    for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 3], ["color", 3, 6], ["surface", 2, 9]]) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 44, offset * 4);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(gl.getUniformLocation(program, "radius"), model.radius);
    const angles = gl.getUniformLocation(program, "angles");
    const scale = gl.getUniformLocation(program, "scale");
    const count = model.vertices.length / 11;
    return (yaw, pitch) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(angles, yaw, pitch);
      const size = Math.min(width, height) * 0.95;
      gl.uniform2f(scale, size / width, size / height);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    };
  }

  class FocusModel extends HTMLElement {
    connectedCallback() {
      this.label = this.getAttribute("label") || "Model";
      this.controls = document.createElement("div");
      this.controls.className = "model-controls";
      this.status = document.createElement("span");
      this.status.className = "model-status";
      this.status.setAttribute("role", "status");
      this.append(this.status, this.controls);
      this.showPoster();
    }

    disconnectedCallback() {
      this.release();
      this.controls?.remove();
      this.status?.remove();
    }

    release() {
      this.request?.abort();
      this.request = null;
      this.observer?.disconnect();
      this.draw = null;
      if (this.canvas) {
        this.canvas.remove();
        this.canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
        this.canvas = null;
      }
      this.removeAttribute("data-interactive");
    }

    button(text, label, action) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.setAttribute("aria-label", label);
      button.addEventListener("click", action);
      this.controls.append(button);
      return button;
    }

    showPoster(message = "", restoreFocus = false) {
      this.release();
      this.status.textContent = message;
      this.controls.replaceChildren();
      const start = this.button("View in 3D", "View " + this.label + " in 3D", () => this.open(start));
      if (restoreFocus) start.focus({ preventScroll: true });
    }

    async open(start) {
      if (this.request) return;
      const request = new AbortController();
      this.request = request;
      start.textContent = "Loading…";
      start.setAttribute("aria-busy", "true");
      this.status.textContent = "";
      try {
        const response = await fetch(this.getAttribute("src"), { signal: request.signal });
        if (!response.ok) throw new Error("Model unavailable");
        const model = readModel(await response.arrayBuffer());
        if (request.signal.aborted) return;
        const canvas = document.createElement("canvas");
        this.canvas = canvas;
        this.prepend(canvas);
        this.draw = renderer(canvas, model);
        this.setAttribute("data-interactive", "");
        this.yaw = 0.28;
        this.pitch = Number(this.getAttribute("elevation") ?? 22) * Math.PI / 180;
        this.rotate(0, 0);
        this.observer = new ResizeObserver(() => this.rotate(0, 0));
        this.observer.observe(canvas);
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", this.label + " in 3D. Drag or use the arrow keys to rotate.");
        const moveFocus = document.activeElement === start;
        this.controls.replaceChildren();
        this.button("↶", "Rotate " + this.label + " left", () => this.rotate(-Math.PI / 8, 0));
        this.button("↷", "Rotate " + this.label + " right", () => this.rotate(Math.PI / 8, 0));
        this.button("Close 3D", "Close 3D view of " + this.label, () => this.showPoster("", true));
        if (moveFocus) canvas.focus({ preventScroll: true });
        canvas.addEventListener("webglcontextlost", () => {
          if (this.canvas === canvas) this.showPoster("3D view interrupted.", true);
        });
        canvas.addEventListener("keydown", event => {
          const steps = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] };
          if (event.key === "Escape") return this.showPoster("", true);
          if (!steps[event.key]) return;
          event.preventDefault();
          this.rotate(...steps[event.key]);
        });
        let previous;
        canvas.addEventListener("pointerdown", event => {
          if (!event.isPrimary || event.button !== 0) return;
          previous = [event.clientX, event.clientY];
          canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener("pointermove", event => {
          if (!previous || !canvas.hasPointerCapture(event.pointerId)) return;
          this.rotate((previous[0] - event.clientX) * 0.012, (event.clientY - previous[1]) * 0.01);
          previous = [event.clientX, event.clientY];
        });
        canvas.addEventListener("lostpointercapture", () => { previous = null; });
      } catch (error) {
        if (!request.signal.aborted) this.showPoster("3D unavailable. Showing the illustration.", document.activeElement === start);
      }
    }

    rotate(horizontal, vertical) {
      if (!this.draw) return;
      this.yaw += horizontal;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch + vertical));
      this.draw(this.yaw, this.pitch);
    }
  }

  customElements.define("focus-model", FocusModel);
})();
