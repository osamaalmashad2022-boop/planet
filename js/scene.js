import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sunData } from './planets.js';
import { enqueueTexture } from './textureQueue.js';

export function createScene({ starCount = 5000, quality = 'high' } = {}) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000005);
    scene.fog = new THREE.FogExp2(0x000005, 0.002);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 100, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    const pixelRatioCap = quality === 'low' ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatioCap));
    renderer.shadowMap.enabled = true;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 400;
    controls.minDistance = 20;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x999999); // Significantly increased ambient light
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight(0xffffff, 5, 1000); // Increased intensity to 5, distance to 1000
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Sun Mesh (Glow effect)
    const sunSegments = quality === 'low' ? 24 : 32;
    const sunGeo = new THREE.SphereGeometry(sunData.radius, sunSegments, sunSegments);
    const sunMat = new THREE.MeshBasicMaterial({
        color: sunData.color
    });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.userData = { ...sunData }; // Attach data for interaction
    scene.add(sun);

    const sunTexturePromise = enqueueTexture(sunData.textureUrl).then((texture) => {
        if (texture) {
            sunMat.map = texture;
            sunMat.needsUpdate = true;
        }
        return texture;
    });



    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount * 3; i++) {
        posArray[i] = (Math.random() - 0.5) * 800;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const starMat = new THREE.PointsMaterial({
        size: quality === 'low' ? 0.15 : 0.2,
        color: 0xffffff,
        transparent: true,
        opacity: 0.8,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    return { scene, camera, renderer, controls, sun, sunTexturePromise };
}
