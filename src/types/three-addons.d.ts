declare module 'three/addons/environments/RoomEnvironment.js' {
  import type { Scene, WebGLRenderer } from 'three';

  export class RoomEnvironment extends Scene {
    constructor(renderer?: WebGLRenderer | null);
    dispose(): void;
  }
}
