// PixiJS 7.4.2. Use ordinary WebGL uniform uploads on this page, including
// filter globals and the batch renderer's array of texture units.
(() => {
  'use strict';
  const shader = window.PIXI?.ShaderSystem?.prototype;
  if (!shader) return;

  const scalars = {
    float: 'uniform1f', int: 'uniform1i', bool: 'uniform1i', uint: 'uniform1ui',
    sampler2D: 'uniform1i', sampler2DArray: 'uniform1i', samplerCube: 'uniform1i'
  };
  const vectors = {
    vec2: 'uniform2fv', vec3: 'uniform3fv', vec4: 'uniform4fv',
    ivec2: 'uniform2iv', ivec3: 'uniform3iv', ivec4: 'uniform4iv',
    bvec2: 'uniform2iv', bvec3: 'uniform3iv', bvec4: 'uniform4iv',
    uvec2: 'uniform2uiv', uvec3: 'uniform3uiv', uvec4: 'uniform4uiv'
  };

  // Replaces the built-in check for the code generator as well as its use.
  shader.systemCheck = function () {};
  shader.syncUniforms = function (group, program, sync = { textureCount: 0 }) {
    const { gl, texture } = this.renderer;
    const layout = this.shader.program.uniformData;
    for (const key in group.uniforms) {
      const value = group.uniforms[key];
      const spec = layout[key];
      if (!spec) {
        if (value?.group) {
          if (value.ubo) throw new Error('Sakura requires conventional uniform groups');
          this.syncUniformGroup(value, sync);
        }
        continue;
      }
      const { type, size, isArray } = spec;
      const slot = program.uniformData[key];
      const location = slot.location;
      if (location == null) continue;
      const method = scalars[type];
      if (method) {
        if (size > 1 || isArray) {
          gl[method + 'v'](location, value);
          continue;
        }
        let unit = value;
        if (type.startsWith('sampler') && typeof value !== 'number') {
          unit = sync.textureCount++;
          texture.bind(value, unit);
        }
        if (slot.value !== unit) {
          gl[method](location, unit);
          slot.value = unit;
        }
      } else if (type === 'mat3') {
        gl.uniformMatrix3fv(location, false, value.toArray ? value.toArray(true) : value);
      } else if (type === 'mat4') {
        gl.uniformMatrix4fv(location, false, value);
      } else if (type === 'mat2') {
        gl.uniformMatrix2fv(location, false, value);
      } else if (type === 'vec2' && value.x !== undefined) {
        gl.uniform2f(location, value.x, value.y);
      } else if (type === 'vec4' && value.width !== undefined) {
        gl.uniform4f(location, value.x, value.y, value.width, value.height);
      } else {
        gl[vectors[type]](location, value);
      }
    }
  };
})();
