// A local, single-scene WebGL2 viewer. No fetch(), external shader library or server.
(() => {
  const K = globalThis.Kasumi;
  const { sub, unit, scale, add, cross, up, view, project, ortho, mul, transform, id, shaders } = K;
  function program(gl, vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let j = 0; j < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); j++) {
      const name = gl.getActiveUniform(p, j).name;
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  function bind(gl, unit, texture) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }
  function texture(gl, filter) {
    const tex = gl.createTexture(),
      t = gl.TEXTURE_2D;
    bind(gl, 0, tex);
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  function sheet(gl, image) {
    const tex = texture(gl, gl.LINEAR),
      t = gl.TEXTURE_2D;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(t, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(t);
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext)
      gl.texParameterf(
        t,
        ext.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT), 4),
      );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return tex;
  }
  function target(gl, w, h, depth = false, shadow = false) {
    const f = gl.createFramebuffer(),
      t = gl.TEXTURE_2D,
      b = gl.FRAMEBUFFER;
    gl.bindFramebuffer(b, f);
    let color = null,
      z = null;
    if (!shadow) {
      color = texture(gl, gl.LINEAR);
      gl.texStorage2D(t, 1, gl.RGBA8, w, h);
      gl.framebufferTexture2D(b, gl.COLOR_ATTACHMENT0, t, color, 0);
    } else {
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    }
    if (depth) {
      z = texture(gl, shadow ? gl.LINEAR : gl.NEAREST);
      gl.texStorage2D(t, 1, gl.DEPTH_COMPONENT24, w, h);
      if (shadow) {
        gl.texParameteri(t, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(t, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      }
      gl.framebufferTexture2D(b, gl.DEPTH_ATTACHMENT, t, z, 0);
    }
    if (gl.checkFramebufferStatus(b) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Could not allocate frame buffers');
    gl.bindFramebuffer(b, null);
    return {
      f,
      w,
      h,
      color,
      z,
      dispose() {
        gl.deleteFramebuffer(f);
        gl.deleteTexture(color);
        gl.deleteTexture(z);
      },
    };
  }

  function antialias(gl, destination) {
    const { w, h } = destination;
    const b = gl.FRAMEBUFFER,
      t = gl.RENDERBUFFER;
    const formats = [
      [gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ];
    const supported = formats.map(([format]) => gl.getInternalformatParameter(t, format, gl.SAMPLES));
    const samples = [4, 2].find((n) => supported.every((list) => list.includes(n)));
    if (!samples) return null;
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(b, f);
    const buffers = formats.map(([format, attachment]) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(t, buffer);
      gl.renderbufferStorageMultisample(t, samples, format, w, h);
      gl.framebufferRenderbuffer(b, attachment, t, buffer);
      return buffer;
    });
    function dispose() {
      for (const buffer of buffers) gl.deleteRenderbuffer(buffer);
      gl.deleteFramebuffer(f);
    }
    if (gl.checkFramebufferStatus(b) !== gl.FRAMEBUFFER_COMPLETE) {
      dispose();
      return null;
    }
    function resolve() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, destination.f);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }
    return { f, w, h, resolve, dispose };
  }
  function upload(gl, { name, v, i, bounds }) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    // Keep panes out of the depth pass. Blend them over the finished solids.
    let n = 0;
    for (let k = 0; k < i.length; k += 3) {
      if (v[13 * i[k] + 10] === 4) continue;
      if (n !== k)
        for (let j = 0; j < 3; j++) {
          const tmp = i[n + j];
          i[n + j] = i[k + j];
          i[k + j] = tmp;
        }
      n += 3;
    }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
    let offset = 0;
    for (const [slot, d] of [3, 3, 3, 1, 1, 2].entries()) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, d, gl.FLOAT, false, 52, offset);
      offset += d * 4;
    }
    gl.bindVertexArray(null);
    if (!bounds) {
      const min = [Infinity, Infinity, Infinity],
        max = min.map((n) => -n);
      for (let p = 0; p < v.length; p += 13)
        for (let j = 0; j < 3; j++) {
          min[j] = Math.min(min[j], v[p + j]);
          max[j] = Math.max(max[j], v[p + j]);
        }
      bounds = [...min, ...sub(max, min)];
    }
    const half = scale(bounds.slice(3), 0.5);
    return {
      name,
      vao,
      n,
      glass: i.length - n,
      offset: n * i.BYTES_PER_ELEMENT,
      type: i.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT,
      half,
      mid: add(bounds.slice(0, 3), half),
    };
  }
  function frustum(m) {
    const planes = [];
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1]) {
        planes.push([0, 4, 8, 12].map((i) => m[i + 3] + m[i + j] * s));
      }
    return planes;
  }
  function visible(planes, { x, y, z, w, d, h }) {
    for (const [a, b, c, e] of planes)
      if (a * x + b * y + c * z + e + Math.abs(a) * w + Math.abs(b) * d + Math.abs(c) * h < 0) return false;
    return true;
  }

  class Renderer {
    constructor(canvas, quality = 'high') {
      const gl = (this.gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      }));
      if (!gl)
        throw Error('This view needs WebGL 2. Try a desktop browser with hardware acceleration enabled.');
      this.quality = quality;
      this.canvas = canvas;
      this.meshes = new Map();
      this.main = program(gl, shaders.surface, shaders.lighting);
      this.shadow = program(gl, shaders.depthVS, shaders.depthFS);
      this.sky = program(gl, shaders.canvas, shaders.atmosphere);
      this.blur = program(gl, shaders.canvas, shaders.bloom);
      this.grade = program(gl, shaders.canvas, shaders.grade);
      gl.depthFunc(gl.LEQUAL);
      this.frames = [];
      this.selection = target(gl, 1, 1, true);
    }
    add(mesh) {
      const data = mesh.finish ? mesh.finish() : mesh;
      if (this.meshes.has(data.name)) throw Error('Duplicate model ' + data.name);
      this.meshes.set(data.name, upload(this.gl, data));
    }
    async prepare(report) {
      const { gl } = this;
      const arts = await Promise.all(
        [K.lettering, K.covers, K.print, K.vertical, K.horizontal].map(async (url) => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return sheet(gl, image);
        }),
      );
      this.sheets = [...arts, sheet(gl, K.type.canvas)];
      let i = 0;
      for (const asset of K.assets) {
        this.add(await K.unpack(asset));
        report(++i / K.assets.length);
      }
    }
    resize(width, height, dpr = 1) {
      const high = this.quality === 'high';
      const scale = Math.min(dpr, Math.sqrt((high ? 4.2e6 : 9.3e5) / (width * height)));
      const w = Math.max(2, Math.round(width * scale)),
        h = Math.max(2, Math.round(height * scale));
      if (this.w === w && this.h === h && this.high === high) return;
      this.w = this.canvas.width = w;
      this.h = this.canvas.height = h;
      this.high = high;
      for (const frame of this.frames) frame.dispose();
      const { gl } = this,
        k = high ? 1536 : 768;
      const small = (x, d = 4) => Math.max(1, Math.round(x / d));
      this.frames = [
        (this.sun = target(gl, k, k, true, true)),
        (this.scene = target(gl, w, h, true)),
        (this.reflection = target(gl, small(w, 2.6), small(h, 2.6), true)),
        (this.lights = target(gl, small(w), small(h))),
        (this.halo = target(gl, small(w), small(h))),
      ];
      this.smooth = high ? antialias(gl, this.scene) : null;
      if (this.smooth) this.frames.push(this.smooth);
    }
    start(frame, program) {
      const { gl } = this;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame?.f ?? null);
      gl.viewport(0, 0, frame?.w ?? this.w, frame?.h ?? this.h);
      gl.useProgram(program.p);
      gl.bindVertexArray(null);
      return program.u;
    }
    collect(frame) {
      const group = [];
      for (const { name, model, tint, actor, owner } of frame.objects) {
        const mesh = this.meshes.get(name);
        if (!mesh) throw Error('Missing ' + name);
        const { mid, half } = mesh;
        const [x, y, z] = model === id ? mid : transform(model, mid);
        const [w, d, h] =
          model === id
            ? half
            : [0, 1, 2].map(
                (j) =>
                  Math.abs(model[j]) * half[0] +
                  Math.abs(model[4 + j]) * half[1] +
                  Math.abs(model[8 + j]) * half[2],
              );
        group.push({ mesh, x, y, z, w, d, h, model, tint, actor, owner });
      }
      return group;
    }
    draw(group, u, vp, shadow = false) {
      const planes = frustum(vp),
        gl = this.gl;
      const panes = [];
      gl.uniformMatrix4fv(u.vp, false, vp);
      for (const item of group) {
        if (!visible(planes, item)) continue;
        const { mesh, model, tint, actor } = item;
        gl.bindVertexArray(mesh.vao);
        gl.uniformMatrix4fv(u.model, false, model);
        if (!shadow) {
          gl.uniform3fv(u.tint, tint);
          gl.uniform1i(u.actor, actor);
        }
        gl.drawElements(gl.TRIANGLES, mesh.n, mesh.type, 0);
        if (!shadow && mesh.glass) panes.push(item);
        this.triangles += mesh.n / 3;
        this.calls++;
      }
      if (panes.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const { mesh, model, tint, actor } of panes) {
          gl.bindVertexArray(mesh.vao);
          gl.uniformMatrix4fv(u.model, false, model);
          gl.uniform3fv(u.tint, tint);
          gl.uniform1i(u.actor, actor);
          gl.drawElements(gl.TRIANGLES, mesh.glass, mesh.type, mesh.offset);
          this.triangles += mesh.glass / 3;
          this.calls++;
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }
    // Ask the depth buffer which resident owns the clicked pixel. Use the
    // displayed pose, including the doors, walls and the overhead cutaway.
    pick(clientX, clientY) {
      if (!this.last) return;
      const {
        gl,
        w,
        h,
        last: { vp, group, people },
      } = this;
      const rect = this.canvas.getBoundingClientRect();
      const x = Math.floor((w * (clientX - rect.left)) / rect.width);
      const y = h - 1 - Math.floor((h * (clientY - rect.top)) / rect.height);
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const u = this.start(this.selection, this.main);
      const pixel = new Uint8Array(4);
      try {
        gl.viewport(-x, -y, w, h);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(u.vp, false, vp);
        gl.uniform1i(u.pass, 2);
        const planes = frustum(vp);
        for (const item of group) {
          if (!visible(planes, item)) continue;
          const { mesh, model, owner } = item;
          gl.bindVertexArray(mesh.vao);
          gl.uniformMatrix4fv(u.model, false, model);
          gl.uniform1i(u.actor, owner ? 1 + people.findIndex((s) => s.person === owner) : 0);
          gl.drawElements(gl.TRIANGLES, mesh.n, mesh.type, 0);
        }
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
      }
      return people[pixel[0] - 1];
    }
    render(frame) {
      const { gl, w, h, high } = this;
      const { eye, at, fov, stage, hero, lamps, feet } = frame;
      const group = this.collect(frame),
        aspect = w / h,
        light = K.daylight(hero.t);
      this.triangles = this.calls = 0;
      const pivot = [hero.x, hero.y, hero.z + 1];
      const sunAt = add(pivot, scale(light.sun, 34));
      const shadowVP = mul(ortho(9, 9, 0.1, 65), view(sunAt, pivot));
      const plane = hero.x < -209.8 && hero.y > 86 ? -1.84 : 0;
      const reflect = (v) => [v[0], v[1], plane * 2 - v[2]];
      const camera = project(fov, aspect, 0.06, 445);
      const mirrorVP = mul(camera, view(reflect(eye), reflect(at), [0, 0, -1]));
      const reflectOn = high && hero.z < 1.3 && eye[2] > plane + 0.2 && hero.y < 153;
      const vp = mul(camera, view(eye, at));
      if (frame.people) this.last = { vp, group, people: frame.people };
      const sorted = lamps
        .map(([x, y, z, r, c]) => ({
          x,
          y,
          z,
          r,
          c,
          d: (x - hero.x) ** 2 + (y - hero.y) ** 2 + (z - hero.z - 1) ** 2,
        }))
        .filter((v) => v.d < (v.r + 7) ** 2)
        .sort((a, b) => a.d - b.d)
        .slice(0, high ? 12 : 6);
      const lamp = sorted.flatMap((v) => [v.x, v.y, v.z, 1 / (v.r * v.r)]),
        bulb = sorted.flatMap((v) => [...v.c, 0]);
      const footprints = feet.slice(0, 12).flatMap((x) => [...x, 1]);
      const key = (u, from) => {
        gl.uniform3fv(u.sun, light.sun);
        gl.uniform3fv(u.sky, light.sky);
        gl.uniform3fv(u.haze, light.haze);
        gl.uniform3fv(u.direct, light.direct);
        gl.uniform1f(u.day, light.edge);
        gl.uniform1f(u.stage, stage % 1800);
        if (u.eye) gl.uniform3fv(u.eye, from);
      };
      if (high) {
        const u = this.start(this.sun, this.shadow);
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        this.draw(group, u, shadowVP, true);
      }
      const world = (framebuffer, from, to, matrix, flip) => {
        const b = this.start(framebuffer, this.sky);
        gl.disable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        key(b, from);
        const f = unit(sub(to, from)),
          right = unit(cross(f, flip ? [0, 0, -1] : up)),
          v = cross(right, f);
        gl.uniform3fv(b.forward, f);
        gl.uniform3fv(b.across, scale(right, aspect * Math.tan(fov / 2)));
        gl.uniform3fv(b.vertical, scale(v, Math.tan(fov / 2)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.DEPTH_TEST);
        const u = this.start(framebuffer, this.main);
        key(u, from);
        gl.uniform3fv(u.ambient, light.ambient);
        gl.uniform3fv(u.subject, [hero.x, hero.y, hero.z]);
        gl.uniform3fv(u.target, at);
        gl.uniform1i(
          u.cutaway,
          eye[2] > hero.z + 3.28 && eye[2] - at[2] > Math.hypot(eye[0] - at[0], eye[1] - at[1])
            ? 2
            : frame.manual
              ? 1
              : 0,
        );
        gl.uniform1i(u.pass, flip ? 1 : 0);
        gl.uniform1f(u.doShadow, high ? 1 : 0);
        gl.uniform1f(u.indoors, frame.indoors);
        gl.uniform1f(u.reflectPlane, reflectOn ? plane : -100);
        gl.uniform1f(u.weather, 0.84);
        gl.uniform1i(u.lamps, sorted.length);
        gl.uniform1i(u.count, footprints.length / 4);
        if (lamp.length) {
          gl.uniform4fv(u.lamp, lamp);
          gl.uniform4fv(u.bulb, bulb);
        }
        if (footprints.length) gl.uniform4fv(u.feet, footprints);
        gl.uniformMatrix4fv(u.shadowVP, false, shadowVP);
        gl.uniformMatrix4fv(u.mirrorVP, false, mirrorVP);
        const tex = [...this.sheets, this.sun.z, flip ? this.sheets[0] : this.reflection.color];
        for (const [slot, name] of [
          'atlas',
          'sleeves',
          'press',
          'portraitAd',
          'wideAd',
          'words',
          'shadowMap',
          'mirror',
        ].entries()) {
          bind(gl, slot, tex[slot]);
          gl.uniform1i(u[name], slot);
        }
        this.draw(group, u, matrix);
      };
      if (reflectOn) world(this.reflection, reflect(eye), reflect(at), mirrorVP, true);
      world(this.smooth ?? this.scene, eye, at, vp, false);
      this.smooth?.resolve();
      gl.disable(gl.DEPTH_TEST);
      for (const first of [true, false]) {
        const u = this.start(first ? this.lights : this.halo, this.blur);
        bind(gl, 0, first ? this.scene.color : this.lights.color);
        gl.uniform1i(u.img, 0);
        gl.uniform1i(u.bright, first ? 1 : 0);
        gl.uniform2f(u.dir, first ? 1 / this.lights.w : 0, first ? 0 : 1 / this.lights.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const u = this.start(null, this.grade);
      gl.uniform1f(u.ambientOcclusion, high ? 1 : 0);
      gl.uniform1f(u.day, light.edge);
      gl.uniform2f(u.stepUV, 1 / w, 1 / h);
      bind(gl, 0, this.scene.color);
      gl.uniform1i(u.img, 0);
      bind(gl, 1, this.halo.color);
      gl.uniform1i(u.light, 1);
      bind(gl, 2, this.scene.z);
      gl.uniform1i(u.depth, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.lastVP = vp;
    }
  }
  K.Renderer = Renderer;
})();
