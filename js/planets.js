import * as THREE from 'three';
import { enqueueTexture } from './textureQueue.js';

export const planetData = [
    {
        name: "عطارد",
        description: "أقرب الكواكب إلى الشمس وأصغرها في النظام الشمسي. سطحه مليء بالفوهات ويشبه سطح القمر.",
        radius: 2.4,
        distance: 30,
        speed: 0.02,
        color: 0xA5A5A5,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/30/Mercury_in_color_-_Prockter07_centered.jpg',
        year: "88 يوم",
        diameter: "4,880 كم"
    },
    {
        name: "الزهرة",
        description: "ثاني كوكب من الشمس، يسمى توأم الأرض. غلافه الجوي كثيف جداً ويحبس الحرارة مما يجعله أسخن الكواكب.",
        radius: 6.0,
        distance: 45,
        speed: 0.015,
        color: 0xE3BB76,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e5/Venus-real_color.jpg',
        year: "225 يوم",
        diameter: "12,104 كم"
    },
    {
        name: "الأرض",
        description: "كوكبنا الأزرق، الوحيد المعروف بوجود الحياة عليه. يغطيه الماء بنسبة 71%.",
        radius: 6.3,
        distance: 65,
        speed: 0.01,
        color: 0x22A6F2,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Solarsystemscope_texture_2k_earth_daymap.jpg',
        year: "365.25 يوم",
        diameter: "12,742 كم"
    },
    {
        name: "المريخ",
        description: "الكوكب الأحمر، يتميز بوجود أكبر بركان في المجموعة الشمسية (أوليمبوس مونس).",
        radius: 3.3,
        distance: 85,
        speed: 0.008,
        color: 0xD14A28,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/02/OSIRIS_Mars_true_color.jpg',
        year: "687 يوم",
        diameter: "6,779 كم"
    },
    {
        name: "المشتري",
        description: "أكبر كوكب في المجموعة الشمسية، عملاق غازي يتميز بالبقعة الحمراء العظيمة.",
        radius: 15,
        distance: 120,
        speed: 0.004,
        color: 0xD9C498,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Jupiter.jpg',
        year: "11.8 سنة",
        diameter: "139,820 كم"
    },
    {
        name: "زحل",
        description: "الكوكب الجميل ذو الحلقات المميزة. عملاق غازي وثاني أكبر الكواكب.",
        radius: 12,
        distance: 160,
        speed: 0.003,
        color: 0xF4D03F,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b4/Saturn_%28planet%29_large.jpg',
        hasRings: true,
        year: "29.5 سنة",
        diameter: "116,460 كم"
    },
    {
        name: "أورانوس",
        description: "العملاق الجليدي، يدور على جانبه. لونه أزرق مخضر بسبب غاز الميثان.",
        radius: 8,
        distance: 200,
        speed: 0.002,
        color: 0x4FD0E7,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/3d/Uranus2.jpg',
        year: "84 سنة",
        diameter: "50,724 كم"
    },
    {
        name: "نبتون",
        description: "أبعد الكواكب، عملاق جليدي ذو رياح عاتية ولون أزرق عميق.",
        radius: 7.8,
        distance: 240,
        speed: 0.001,
        color: 0x2E5D9F,
        textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/56/Neptune_Full.jpg',
        year: "165 سنة",
        diameter: "49,244 كم"
    }
];

export function createPlanet(data, { quality = 'high', lazyTextures = true } = {}) {
    const segments = quality === 'low' ? 24 : 32;
    const geometry = new THREE.SphereGeometry(data.radius, segments, segments);

    let material = new THREE.MeshStandardMaterial({
        color: data.color,
        roughness: 0.5, // Kept for nicer light response
        metalness: 0.1
    });

    let texturePromise = null;
    if (data.textureUrl && lazyTextures) {
        // Load textures without blocking initial render.
        texturePromise = enqueueTexture(data.textureUrl).then((texture) => {
            if (texture) {
                material.map = texture;
                material.needsUpdate = true;
            }
            return texture;
        });
    }

    const mesh = new THREE.Mesh(geometry, material);

    // Create an object to hold the planet and its orbit center
    const orbitGroup = new THREE.Group();
    const planetGroup = new THREE.Group(); // Holds planet + rings + moons

    planetGroup.position.x = data.distance;

    // Add rings for Saturn
    if (data.hasRings) {
        const ringSegments = quality === 'low' ? 48 : 64;
        const ringGeo = new THREE.RingGeometry(data.radius * 1.4, data.radius * 2.2, ringSegments);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xA8A8A8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        planetGroup.add(ring);
    }

    mesh.userData = { ...data, type: 'planet' }; // Store data for raycasting
    planetGroup.add(mesh);
    orbitGroup.add(planetGroup);

    // Create Orbit Path (Visual only)
    const pathSegments = quality === 'low' ? 80 : 128;
    const pathGeo = new THREE.RingGeometry(data.distance - 0.2, data.distance + 0.2, pathSegments);
    const pathMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.1
    });
    const path = new THREE.Mesh(pathGeo, pathMat);
    path.rotation.x = Math.PI / 2;

    return { mesh, orbitGroup, planetGroup, path, data, texturePromise };
}

export const sunData = {
    name: "الشمس",
    description: "النجم المركزي للمجموعة الشمسية. وهي كرة ضخمة من البلازما المتوهجة، تمد الأرض بالطاقة اللازمة للحياة.",
    radius: 12,
    distance: 0,
    speed: 0,
    color: 0xFFD700,
    textureUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b4/The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg',
    year: "230 مليون سنة (حول المجرة)",
    diameter: "1,392,700 كم",
    earthRelative: "1.3 مليون مرة حجم الأرض",
    type: 'star'
};
