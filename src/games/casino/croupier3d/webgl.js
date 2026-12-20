// Aparte de scene.js para no cargar Three.js solo para preguntar si hay WebGL.
/** ¿Puede este navegador dibujar WebGL? */
export const hasWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
};
