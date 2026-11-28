'use strict';

window.PairformRibbons = (() => {
  const vertexSource = `
    precision highp float;
    attribute float aAlong;
    attribute vec2 aProfile;
    attribute vec2 aProfileNormal;
    uniform float uAspect;
    uniform mediump float uProgress;
    uniform mediump float uSilver;
    uniform mediump float uReflection;
    varying mediump vec3 vNormal;
    varying mediump vec3 vPosition;
    varying mediump vec3 vTangent;
    varying mediump vec2 vCoordinates;
    varying mediump float vRim;

    void ribbonFrame(float t, out vec3 center, out vec3 across, out vec3 face) {
      float travel = uProgress * mix(3.0, 2.42, uSilver);
      float phase = t * 9.15 + 2.56 + travel + uSilver * 3.14159;
      float height = sin(phase) + 0.10 * sin(2.0 * phase + 0.45);
      float depth = cos(phase);
      center = vec3(
        (t - 0.5) * 2.05 * uAspect,
        (t - 0.5) * 1.43 + 0.04 + 0.34 * height,
        0.46 * depth
      );
      vec3 tangent = normalize(vec3(
        2.05 * uAspect,
        1.43 + 0.34 * 9.15 * (cos(phase) + 0.20 * cos(2.0 * phase + 0.45)),
        -0.46 * 9.15 * sin(phase)
      ));
      vec3 vertical = normalize(cross(vec3(0.0, 0.0, 1.0), tangent));
      vec3 front = normalize(cross(tangent, vertical));
      float roll = 0.49 + 4.5 * t + 0.59 * sin(phase - 0.6)
        + uSilver * 1.63 + uProgress * mix(3.65, -3.05, uSilver);
      across = vertical * cos(roll) + front * sin(roll);
      face = normalize(cross(tangent, across));
    }

    float crown(float t) {
      return 0.026 + 0.009 * sin(t * 8.1 + uProgress * 1.8);
    }

    vec3 surface(float t, vec2 section) {
      vec3 center, across, face;
      ribbonFrame(t, center, across, face);
      float halfWidth = mix(0.275, 0.253, uSilver);
      float thickness = mix(0.009, 0.022, uSilver);
      return center + halfWidth * section.x * across
        + (section.y * thickness + crown(t) * (1.0 - section.x * section.x)) * face;
    }

    void main() {
      if (uReflection > 1.5) {
        vCoordinates = vec2(aAlong,aProfile.x);
        vPosition = vNormal = vTangent = vec3(0.0);
        vRim = 0.0;
        gl_Position = vec4(vCoordinates,0.99,1.0);
        return;
      }
      vec3 center, across, face;
      ribbonFrame(aAlong, center, across, face);
      vec3 position = surface(aAlong, aProfile);
      vec3 tangent = normalize(surface(aAlong + 0.0005, aProfile)
        - surface(aAlong - 0.0005, aProfile));
      vec3 lateral = across * mix(0.275, 0.253, uSilver)
        - face * (2.0 * crown(aAlong) * aProfile.x);
      vec3 outward = normalize(cross(tangent, lateral));
      vec3 edge = normalize(cross(outward, tangent));
      vNormal = normalize(edge * aProfileNormal.x + outward * aProfileNormal.y);
      vTangent = tangent;
      vCoordinates = vec2(aAlong, aProfile.x);
      vRim = abs(aProfileNormal.x);
      vPosition = position;
      if (uReflection > 0.5) position.y = -1.76 - position.y;
      float cameraDistance = 5.4 - position.z;
      gl_Position = vec4(position.x * 5.4 / uAspect, position.y * 5.4,
        -position.z * 2.0, cameraDistance);
    }
  `;

  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform mediump float uSilver;
    uniform mediump float uReflection;
    uniform mediump float uProgress;
    varying mediump vec3 vNormal;
    varying mediump vec3 vPosition;
    varying mediump vec3 vTangent;
    varying mediump vec2 vCoordinates;
    varying mediump float vRim;

    // An unbounded cylindrical studio wall with diffusion fabric and a dark flag.
    // Cylindrical gradients continue through the folds rather than ending in squares.
    vec3 studio(vec3 ray) {
      float sweep = ray.y + 0.27 * dot(ray.xz,vec2(0.73,0.68));
      float key = smoothstep(-0.19,0.91,sweep);
      float curtain = 0.50 + 0.50 * dot(ray.xz,vec2(0.52,0.85));
      float flag = exp(-19.0*(sweep-0.22)*(sweep-0.22)) * (0.50 + 0.50*dot(ray.xz,vec2(-0.56,0.82)));
      float upper = key * (0.42+0.65*curtain) * (1.0-0.91*flag);
      float overhead = smoothstep(0.58,0.90,sweep) * (0.18+0.82*curtain);
      float bottom = smoothstep(0.34,0.80,-sweep) * (0.48-0.42*dot(ray.xz,vec2(0.76,0.65)));
      float horizon = exp(-110.0*(sweep+0.19)*(sweep+0.19)) * (0.25+0.72*curtain);
      float heater = exp(-10.0*(sweep+0.45)*(sweep+0.45)) * pow(0.5+0.5*dot(ray.xz,vec2(-0.60,-0.80)),3.0);
      return vec3(0.009,0.011,0.013) + upper*vec3(0.75,0.78,0.80)
        + overhead*vec3(1.25,1.28,1.30) + bottom*vec3(0.57,0.56,0.55)
        + horizon*vec3(0.28,0.28,0.27) + heater*vec3(0.51,0.14,0.025);
    }

    float brushedHighlight(vec3 N, vec3 T, vec3 B, vec3 V, vec3 L) {
      vec3 H = normalize(V+L);
      vec2 spread = vec2(dot(H,T)*4.6, dot(H,B)*1.8);
      float nh = max(dot(N,H),0.10);
      return exp(-dot(spread,spread)/(nh*nh));
    }

    void main() {
      if (uReflection > 1.5) {
        vec2 p = vCoordinates;
        float ground = 1.0-smoothstep(-0.90,-0.36,p.y);
        float vertical = p.y+0.81;
        float pool = exp(-11.0*vertical*vertical);
        float t = 0.5 + p.x/2.05;
        float phase = 9.15*t + 2.56 + uProgress * 3.0;
        float sourceHeight = (t-0.5)*1.43 + 0.34*sin(phase);
        float contact = exp(-4.0*abs(sourceHeight+0.74));
        float ripple = 0.97+0.03*sin(p.y*160.0 + 0.6*sin(p.x*5.0));
        float streak = pow(0.5+0.5*cos(phase*2.1+0.90),5.0);
        vec3 floorGlow = vec3(0.044,0.046,0.045) + pool*vec3(0.065,0.061,0.056)
          + pool*(0.28+0.72*contact)*(0.24+streak)*ripple*vec3(0.39,0.116,0.029);
        float ambience = 0.57*exp(-dot(p*vec2(1.6,1.05),p*vec2(1.6,1.05)));
        float opacity = mix(ambience,0.92,ground);
        gl_FragColor = vec4(mix(vec3(0.15,0.151,0.145),floorGlow,ground)*opacity,opacity);
        return;
      }
      vec3 viewDirection = normalize(vec3(0.0,0.0,5.4) - vPosition);
      vec3 normal = normalize(vNormal);
      vec3 facing = faceforward(normal, -viewDirection, normal);
      vec3 tangent = normalize(vTangent - facing*dot(vTangent,facing));
      vec3 lateral = cross(facing,tangent);
      float hair = 0.45*sin(vCoordinates.y*252.0 + 0.72*sin(vCoordinates.x*17.0))
        + 0.32*sin(vCoordinates.y*112.0 + vCoordinates.x*9.0)
        + 0.17*sin(vCoordinates.y*447.0 + 0.6*cos(vCoordinates.x*23.0));
      float brushed = (1.0-uSilver)*(1.0-vRim);
      facing = normalize(facing + lateral*(hair*0.012*brushed));
      vec3 reflected = reflect(-viewDirection, facing);
      vec3 light = studio(reflected);
      float edge = pow(1.0 - max(dot(facing, viewDirection), 0.0), 3.0);
      vec3 key = normalize(vec3(-0.38,0.75,0.54));
      float top = max(dot(facing,key),0.0);
      float streak = brushedHighlight(facing,tangent,lateral,viewDirection,key);
      vec3 copper = vec3(0.83,0.126,0.013);
      vec3 orange = copper*(0.047 + 0.18*top + light*0.76 + streak*0.49);
      orange += light*vec3(0.073,0.053,0.039)*(0.12+edge+vRim*0.5);
      orange *= 1.0 + brushed*hair*0.055;

      // A second, displaced reflection suggests the back of smoked optical glass.
      vec3 internal = studio(normalize(reflected - 0.38*facing + 0.095*lateral));
      vec3 silver = vec3(0.010,0.013,0.014) + light*vec3(0.42,0.445,0.452)*(0.55+0.63*edge);
      silver += internal*vec3(0.084,0.090,0.092)*(1.0-edge);
      float glaze = smoothstep(0.72,1.0,abs(vCoordinates.y));
      silver += (glaze*glaze*0.32+0.62*vRim)*(vec3(0.035)+light*0.67);

      vec3 material = mix(orange, silver, uSilver);
      // Compress bright softbox reflections and convert scene-linear light to display color.
      vec3 mapped = clamp((material * (2.51 * material + 0.03)) /
        (material * (2.43 * material + 0.59) + 0.14), 0.0, 1.0);
      vec3 color = pow(mapped, vec3(1.0 / 2.2));
      float alpha = 1.0;
      if (uReflection > 0.5) {
        alpha = 0.074 * exp(-max(0.0, vPosition.y + 0.88) * 5.2)
          * (1.0-smoothstep(0.3,1.0,abs(vCoordinates.y)));
        color *= 0.70;
      }
      gl_FragColor = vec4(color, alpha);
    }
  `;

  // Cross section of a wide sheet with a slight crown and rounded physical edges.
  function makeMesh() {
    const section = [];
    for (let column = -8; column <= 8; column++) section.push([column * 0.121, 1, 0, 1]);
    for (let i = 1; i <= 8; i++) {
      const angle = Math.PI * i / 8;
      section.push([0.968 + 0.032 * Math.sin(angle), Math.cos(angle), Math.sin(angle), Math.cos(angle)]);
    }
    for (let column = 7; column >= -8; column--) section.push([column * 0.121, -1, 0, -1]);
    for (let i = 1; i <= 8; i++) {
      const angle = Math.PI * i / 8;
      section.push([-0.968 - 0.032 * Math.sin(angle), -Math.cos(angle), -Math.sin(angle), -Math.cos(angle)]);
    }
    const segments = 152;
    const stride = section.length;
    const vertices = new Float32Array((segments + 1) * stride * 5);
    const indices = new Uint16Array(segments * (stride - 1) * 6);
    let index = 0;
    for (let ring = 0; ring <= segments; ring++) {
      const t = -0.20 + 1.40 * ring / segments;
      for (let side = 0; side < stride; side++) {
        const start = (ring * stride + side) * 5;
        vertices[start] = t;
        vertices.set(section[side], start + 1);
        if (ring === segments || side === stride - 1) continue;
        const corner = ring * stride + side;
        indices.set([corner,corner + stride,corner + 1,corner + 1,corner + stride,corner + stride + 1],index);
        index += 6;
      }
    }
    return {vertices, indices};
  }

  let mesh;

  function mount(canvas) {
    let gl;
    try {
      gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:true,
        stencil:false, preserveDrawingBuffer:false, powerPreference:'low-power'});
    } catch { return null; }
    if (!gl) return null;

    let program, vertexBuffer, floorBuffer, indexBuffer, uniforms, attributes;
    let enabled = true, alive = true, lost = false, pending = 0;
    let progress = 0, latest = 0, width = 0, height = 0, observer;
    function release() {
      if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
      if (floorBuffer) gl.deleteBuffer(floorBuffer);
      if (indexBuffer) gl.deleteBuffer(indexBuffer);
      if (program) gl.deleteProgram(program);
      program = vertexBuffer = floorBuffer = indexBuffer = null;
    }
    function compile(type, source) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
      gl.deleteShader(shader);
      return null;
    }
    function initialize() {
      const vertex = compile(gl.VERTEX_SHADER, vertexSource);
      const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram();
      if (program && vertex && fragment) {
        gl.attachShader(program,vertex);
        gl.attachShader(program,fragment);
        gl.linkProgram(program);
      }
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      if (!program || !gl.getProgramParameter(program,gl.LINK_STATUS)) { release(); return false; }
      gl.useProgram(program);
      if (!mesh) mesh = makeMesh();
      vertexBuffer = gl.createBuffer();
      indexBuffer = gl.createBuffer();
      floorBuffer = gl.createBuffer();
      if (!vertexBuffer || !indexBuffer || !floorBuffer) { release(); return false; }
      gl.bindBuffer(gl.ARRAY_BUFFER,floorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([
        -1,-1,0,0,0, 3,-1,0,0,0, -1,3,0,0,0
      ]),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      attributes = [['aAlong',1,0],['aProfile',2,4],['aProfileNormal',2,12]].map(([name,size,offset]) => {
        const attribute=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(attribute);
        return [attribute,size,offset];
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
      uniforms = {};
      for (const name of ['uAspect','uProgress','uSilver','uReflection']) {
        uniforms[name] = gl.getUniformLocation(program,name);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0,0,0,0);
      return true;
    }
    function bindVertices(buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [attribute,size,offset] of attributes) {
        gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,20,offset);
      }
    }

    function draw() {
      pending = 0;
      if (!alive || lost || !width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(1600000 / (width * height)));
      const pixelWidth = Math.max(1, Math.round(width * density));
      const pixelHeight = Math.max(1, Math.round(height * density));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth; canvas.height = pixelHeight;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniforms.uAspect,width / height);
      gl.uniform1f(uniforms.uProgress,progress);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      bindVertices(floorBuffer);
      gl.uniform1f(uniforms.uReflection,2);
      gl.drawArrays(gl.TRIANGLES,0,3);
      bindVertices(vertexBuffer);
      for (const reflection of [1,0]) {
        if (reflection) {
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        } else {
          gl.disable(gl.BLEND);
          gl.depthMask(true);
        }
        gl.uniform1f(uniforms.uReflection,reflection);
        for (const silver of [1,0]) {
          gl.uniform1f(uniforms.uSilver,silver);
          gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
        }
      }
      if (canvas.dataset.ready !== 'true' && !gl.isContextLost() && gl.getError() === gl.NO_ERROR) {
        canvas.dataset.ready = 'true';
      }
    }

    function schedule() {
      if (!pending && alive && !lost) pending = requestAnimationFrame(draw);
    }
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      schedule();
    }
    function onLoss(event) {
      event.preventDefault();
      lost = true;
      delete canvas.dataset.ready;
      cancelAnimationFrame(pending); pending = 0;
      program = vertexBuffer = floorBuffer = indexBuffer = null;
    }
    function onRestore() {
      if (!alive) return;
      lost = !initialize();
      if (!lost) resize();
    }
    if (!initialize()) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return null;
    }
    canvas.addEventListener('webglcontextlost',onLoss);
    canvas.addEventListener('webglcontextrestored',onRestore);
    if (window.ResizeObserver) {
      observer = new ResizeObserver(resize); observer.observe(canvas);
    } else window.addEventListener('resize',resize);
    width = canvas.clientWidth; height = canvas.clientHeight;
    draw();
    return {
      setProgress(value) {
        if (!Number.isFinite(value)) return;
        latest = Math.max(0,Math.min(1,value));
        if (!enabled || latest === progress) return;
        progress = latest; schedule();
      },
      setEnabled(value) {
        enabled = Boolean(value);
        if (enabled && progress !== latest) { progress = latest; schedule(); }
      },
      destroy() {
        if (!alive) return;
        alive = false; cancelAnimationFrame(pending);
        observer?.disconnect();
        window.removeEventListener('resize',resize);
        canvas.removeEventListener('webglcontextlost',onLoss);
        canvas.removeEventListener('webglcontextrestored',onRestore);
        delete canvas.dataset.ready;
        if (!lost) { release(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
      }
    };
  }
  return {mount};
})();
