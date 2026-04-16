import { createScene } from './scene.js';
import { planetData, createPlanet } from './planets.js';

async function start() {
    const user = JSON.parse(localStorage.getItem('solarSystemUser'));
    if (!user || !user.isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }

    const userInfo = document.getElementById('user-info');
    const userNameDisplay = document.getElementById('user-name');
    if (userInfo && userNameDisplay) {
        userInfo.classList.remove('hidden');
        userNameDisplay.textContent = `مرحباً، ${user.name}`;

        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('solarSystemUser');
            window.location.href = 'login.html';
        });
    }

    const motionReduced =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const quality = motionReduced ? 'low' : 'high';
    const starCount = quality === 'low' ? 2000 : 5000;

    const loadingHud = document.getElementById('loading-hud');
    const loadingPercent = document.getElementById('loading-percent');
    const loadingBarFill = document.getElementById('loading-bar-fill');
    if (loadingHud) loadingHud.classList.remove('hidden');

    const {
        scene,
        camera,
        renderer,
        controls: orbitControls,
        sun,
        sunTexturePromise
    } = createScene({ starCount, quality });
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    const planets = [];
    const texturePromises = [];
    planetData.forEach((data) => {
        const planet = createPlanet(data, { quality, lazyTextures: true });
        scene.add(planet.orbitGroup);
        scene.add(planet.path);
        planets.push(planet);
        if (planet.texturePromise) texturePromises.push(planet.texturePromise);
    });
    if (sunTexturePromise) texturePromises.push(sunTexturePromise);

    const controlsMod = await import('./controls.js');
    const appControls = new controlsMod.Controls({
        camera,
        scene,
        controls: orbitControls,
        planets,
        sun,
        domElement: renderer.domElement,
        motionReduced
    });

    await new Promise((res) => requestAnimationFrame(() => res()));
    let hudHidden = false;
    const hideHud = () => {
        if (hudHidden) return;
        hudHidden = true;
        loadingHud?.classList.add('hidden');
    };

    const fallbackHideTimer = window.setTimeout(hideHud, 2200);

    if (texturePromises.length > 0 && loadingPercent && loadingBarFill) {
        const total = texturePromises.length;
        let loaded = 0;

        const updateProgress = () => {
            loaded++;
            const pct = Math.round((loaded / total) * 100);
            loadingPercent.textContent = `${pct}%`;
            loadingBarFill.style.width = `${pct}%`;

            if (loaded >= total) {
                clearTimeout(fallbackHideTimer);
                hideHud();
            }
        };

        texturePromises.forEach((p) => p.then(updateProgress).catch(updateProgress));
    } else {
        setTimeout(hideHud, 450);
    }

    function animate() {
        requestAnimationFrame(animate);

        if (!motionReduced) {
            sun.rotation.y += 0.002;

            planets.forEach((planet) => {
                planet.orbitGroup.rotation.y += planet.data.speed;
                planet.mesh.rotation.y += 0.01;
            });
        }

        appControls.update();
        orbitControls.update();

        renderer.render(scene, camera);
    }

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    animate();
}

start();