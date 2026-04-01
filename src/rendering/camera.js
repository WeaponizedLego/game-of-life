import { DEFAULT_ZOOM, MIN_ZOOM, MAX_ZOOM, PAN_SPEED, SCALE } from '../constants.js';

export function createCamera(canvas) {
  return {
    x: 0,       // world position (center of viewport)
    y: 0,
    zoom: DEFAULT_ZOOM,
    canvas,
    // Input state
    keys: { up: false, down: false, left: false, right: false },
    isPanning: false,
    panStartX: 0,
    panStartY: 0,
    camStartX: 0,
    camStartY: 0,
  };
}

export function screenToWorld(camera, screenX, screenY) {
  const pixelSize = SCALE * camera.zoom;
  const cx = camera.canvas.width / 2;
  const cy = camera.canvas.height / 2;
  const worldX = (screenX - cx) / pixelSize + camera.x;
  const worldY = (screenY - cy) / pixelSize + camera.y;
  return { x: worldX, y: worldY };
}

export function worldToScreen(camera, worldX, worldY) {
  const pixelSize = SCALE * camera.zoom;
  const cx = camera.canvas.width / 2;
  const cy = camera.canvas.height / 2;
  const screenX = (worldX - camera.x) * pixelSize + cx;
  const screenY = (worldY - camera.y) * pixelSize + cy;
  return { x: screenX, y: screenY };
}

export function getVisibleBounds(camera) {
  const pixelSize = SCALE * camera.zoom;
  const halfW = camera.canvas.width / 2 / pixelSize;
  const halfH = camera.canvas.height / 2 / pixelSize;
  return {
    x1: camera.x - halfW,
    y1: camera.y - halfH,
    x2: camera.x + halfW,
    y2: camera.y + halfH,
  };
}

export function zoomAt(camera, screenX, screenY, delta) {
  const oldZoom = camera.zoom;
  const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom * (1 - delta * 0.001)));

  // Zoom toward cursor position
  const pixelSize = SCALE * oldZoom;
  const cx = camera.canvas.width / 2;
  const cy = camera.canvas.height / 2;
  const worldX = (screenX - cx) / pixelSize + camera.x;
  const worldY = (screenY - cy) / pixelSize + camera.y;

  camera.zoom = newZoom;

  const newPixelSize = SCALE * newZoom;
  camera.x = worldX - (screenX - cx) / newPixelSize;
  camera.y = worldY - (screenY - cy) / newPixelSize;
}

export function updateCamera(camera, mapWidth, mapHeight) {
  // Arrow key panning
  const speed = PAN_SPEED / (SCALE * camera.zoom);
  if (camera.keys.up) camera.y -= speed;
  if (camera.keys.down) camera.y += speed;
  if (camera.keys.left) camera.x -= speed;
  if (camera.keys.right) camera.x += speed;

  // Clamp to map bounds with some margin
  const margin = 10;
  camera.x = Math.max(-margin, Math.min(mapWidth + margin, camera.x));
  camera.y = Math.max(-margin, Math.min(mapHeight + margin, camera.y));
}

export function setupCameraInput(camera) {
  const canvas = camera.canvas;

  // Mouse wheel zoom
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(camera, e.offsetX, e.offsetY, e.deltaY);
  }, { passive: false });

  // Right-click / middle-click panning
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1 || e.button === 2) {
      camera.isPanning = true;
      camera.panStartX = e.clientX;
      camera.panStartY = e.clientY;
      camera.camStartX = camera.x;
      camera.camStartY = camera.y;
      e.preventDefault();
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (camera.isPanning) {
      const pixelSize = SCALE * camera.zoom;
      const dx = (e.clientX - camera.panStartX) / pixelSize;
      const dy = (e.clientY - camera.panStartY) / pixelSize;
      camera.x = camera.camStartX - dx;
      camera.y = camera.camStartY - dy;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 1 || e.button === 2) {
      camera.isPanning = false;
    }
  });

  // Prevent context menu on right-click
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Arrow keys
  window.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowUp': case 'w': camera.keys.up = true; break;
      case 'ArrowDown': case 's': camera.keys.down = true; break;
      case 'ArrowLeft': case 'a': camera.keys.left = true; break;
      case 'ArrowRight': case 'd': camera.keys.right = true; break;
    }
  });

  window.addEventListener('keyup', (e) => {
    switch (e.key) {
      case 'ArrowUp': case 'w': camera.keys.up = false; break;
      case 'ArrowDown': case 's': camera.keys.down = false; break;
      case 'ArrowLeft': case 'a': camera.keys.left = false; break;
      case 'ArrowRight': case 'd': camera.keys.right = false; break;
    }
  });
}
