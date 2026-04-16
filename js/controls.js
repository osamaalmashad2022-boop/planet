import * as THREE from 'three';

let gsapPromise = null;
function getGsap() {
    if (!gsapPromise) {
        gsapPromise = import('gsap').then((m) => m.default ?? m);
    }
    return gsapPromise;
}

export class Controls {
    constructor({ camera, scene, controls, planets, sun, domElement, motionReduced = false }) {
        this.camera = camera;
        this.scene = scene;
        this.controls = controls;
        this.planets = planets;
        this.sun = sun;
        this.domElement = domElement;
        this.motionReduced = motionReduced;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedPlanet = null;

        this.planetMeshes = this.planets.map((p) => p.mesh);
        if (this.sun) this.planetMeshes.push(this.sun);

        this.infoCard = document.getElementById('planet-info-card');
        this.closeBtn = document.getElementById('close-info');
        this.uiElements = {
            name: document.getElementById('planet-name'),
            desc: document.getElementById('planet-desc'),
            diameter: document.getElementById('planet-diameter'),
            distance: document.getElementById('planet-distance'),
            distanceLabel: document.getElementById('distance-label'),
            year: document.getElementById('planet-year')
        };

        this._tempTarget = new THREE.Vector3();

        this.selectionSeq = 0;
        this.cameraTween = null;
        this.hoverTween = null;

        this.pointerDown = null;
        this.dragThresholdSq = 3 * 3;
        this.lastSelectAt = 0;

        this.hoveredPlanet = null;

        this.init();
    }

    init() {
        this.handlePointerDown = (e) => {
            if (e.button !== 0) return;
            this.pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() };
        };

        this.handlePointerUp = (e) => {
            if (!this.pointerDown) return;

            const dx = e.clientX - this.pointerDown.x;
            const dy = e.clientY - this.pointerDown.y;
            const dt = performance.now() - this.pointerDown.t;
            this.pointerDown = null;

            if (dx * dx + dy * dy > this.dragThresholdSq) return;
            if (dt > 350) return;

            const now = performance.now();
            if (now - this.lastSelectAt < 120) return;
            this.lastSelectAt = now;

            this.raycastSelect(e.clientX, e.clientY);
        };

        this.handlePointerMove = (e) => {
            this.raycastHover(e.clientX, e.clientY);
        };

        const targetEl = this.domElement || window;
        targetEl.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
        targetEl.addEventListener('pointerup', this.handlePointerUp, { passive: true });
        targetEl.addEventListener('pointermove', this.handlePointerMove, { passive: true });

        this.closeBtn?.addEventListener('click', () => this.deselectPlanet());
    }

    raycastSelect(clientX, clientY) {
        this.mouse.x = (clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(clientY / window.innerHeight) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.planetMeshes, false);

        if (intersects.length > 0) {
            this.selectPlanet(intersects[0].object);
        }
    }

    raycastHover(clientX, clientY) {
        this.mouse.x = (clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(clientY / window.innerHeight) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.planetMeshes, false);

        const newHovered = intersects.length > 0 ? intersects[0].object : null;

        if (newHovered === this.hoveredPlanet) return;

        if (this.hoveredPlanet && this.hoveredPlanet !== this.selectedPlanet) {
            this.hoverTween?.kill();
            this.hoveredPlanet.scale.set(1, 1, 1);
            this.hoveredPlanet = null;
        }

        if (newHovered && newHovered !== this.selectedPlanet) {
            this.hoveredPlanet = newHovered;
            this.animateHover(newHovered);
        }

        document.body.style.cursor = newHovered ? 'pointer' : 'default';
    }

    async animateHover(mesh) {
        if (this.motionReduced) {
            mesh.scale.set(1.15, 1.15, 1.15);
            return;
        }

        try {
            const gsap = await getGsap();
            this.hoverTween?.kill();
            this.hoverTween = gsap.to(mesh.scale, {
                duration: 0.3,
                x: 1.15,
                y: 1.15,
                z: 1.15,
                ease: 'back.out(1.7)'
            });
        } catch (e) {
            mesh.scale.set(1.15, 1.15, 1.15);
        }
    }

    selectPlanet(mesh) {
        const planetData = mesh.userData;
        this.selectedPlanet = mesh;
        this.selectionSeq++;
        const seq = this.selectionSeq;

        this.uiElements.name.textContent = planetData.name;
        this.uiElements.desc.textContent = planetData.description;
        this.uiElements.diameter.textContent = planetData.diameter || '-';

        if (planetData.type === 'star') {
            this.uiElements.distanceLabel.textContent = 'الحجم بالنسبة للأرض:';
            this.uiElements.distance.textContent = planetData.earthRelative || '-';
        } else {
            this.uiElements.distanceLabel.textContent = 'المسافة من الشمس:';
            this.uiElements.distance.textContent = `${planetData.distance} مليون كم (مقياس)`;
        }

        this.uiElements.year.textContent = planetData.year || '-';
        this.infoCard.classList.remove('hidden');

        const targetPos = new THREE.Vector3();
        mesh.getWorldPosition(targetPos);

        const offset = new THREE.Vector3(
            planetData.radius * 4,
            planetData.radius * 2,
            planetData.radius * 4
        );
        const camPos = targetPos.clone().add(offset);

        if (this.motionReduced) {
            this.camera.position.set(camPos.x, camPos.y, camPos.z);
            this.controls.target.copy(targetPos);
            this.controls.update();
            return;
        }

        getGsap()
            .then((gsap) => {
                if (seq !== this.selectionSeq) return;

                this.cameraTween?.kill();
                this.cameraTween = gsap.to(this.camera.position, {
                    duration: 1.2,
                    x: camPos.x,
                    y: camPos.y,
                    z: camPos.z,
                    ease: 'power3.out',
                    onUpdate: () => {
                        this.controls.target.copy(targetPos);
                        this.controls.update();
                    }
                });
            })
            .catch(() => {});
    }

    deselectPlanet() {
        this.selectedPlanet = null;
        this.selectionSeq++;
        this.infoCard.classList.add('hidden');

        if (this.hoveredPlanet) {
            this.hoverTween?.kill();
            this.hoveredPlanet.scale.set(1, 1, 1);
            this.hoveredPlanet = null;
        }

        if (this.motionReduced) {
            this.controls.target.set(0, 0, 0);
            this.controls.update();
            this.camera.position.set(0, 100, 200);
            return;
        }

        getGsap()
            .then((gsap) => {
                this.cameraTween?.kill();
                this.cameraTween = gsap.to(this.camera.position, {
                    duration: 1.2,
                    x: 0,
                    y: 100,
                    z: 200,
                    ease: 'power3.out',
                    onUpdate: () => {
                        this.controls.target.set(0, 0, 0);
                        this.controls.update();
                    }
                });
            })
            .catch(() => {});
    }

    update() {
        if (this.selectedPlanet) {
            this.selectedPlanet.getWorldPosition(this._tempTarget);
            this.controls.target.copy(this._tempTarget);
        }
    }
}